import test from 'node:test';
import assert from 'node:assert/strict';
import {
  handleRequest,
  mapRequestPath,
  rewriteHtml,
  rewriteLocation,
} from './mm-hand-proxy.js';

const ORIGIN = 'https://mmlab.hk';
const MOUNT = `${ORIGIN}/research/MM-Hand`;
const UPSTREAM = 'https://mm-hand.github.io';

function mockFetch(responder) {
  const calls = [];
  const fetchImpl = async request => {
    calls.push(request);
    return responder(request);
  };
  fetchImpl.calls = calls;
  return fetchImpl;
}

test('maps the mount point and its descendants only', () => {
  assert.deepEqual(mapRequestPath('/research/MM-Hand'), {
    redirect: '/research/MM-Hand/',
  });
  assert.deepEqual(mapRequestPath('/research/MM-Hand/'), { upstreamPath: '/' });
  assert.deepEqual(mapRequestPath('/research/MM-Hand/zh/course/01/'), {
    upstreamPath: '/zh/course/01/',
  });
  assert.equal(mapRequestPath('/research/MM-Handish'), null);
  assert.equal(mapRequestPath('/research/mm-hand/'), null);
  assert.equal(mapRequestPath('/research/'), null);
});

test('the bare mount point redirects to its trailing-slash form, keeping the query', async () => {
  const fetchImpl = mockFetch(() => {
    throw new Error('the mount point must not be fetched');
  });
  const response = await handleRequest(
    new Request(`${MOUNT}?utm_source=lab`),
    fetchImpl,
  );
  assert.equal(response.status, 308);
  assert.equal(response.headers.get('location'), '/research/MM-Hand/?utm_source=lab');
  assert.equal(fetchImpl.calls.length, 0);
});

test('proxies a deep link and its query string to mm-hand.github.io', async () => {
  const fetchImpl = mockFetch(request => {
    assert.equal(request.url, `${UPSTREAM}/zh/course/01/?v=2`);
    assert.equal(request.method, 'GET');
    return new Response('<html>课程</html>', {
      status: 200,
      headers: { 'content-type': 'text/html; charset=utf-8' },
    });
  });
  const response = await handleRequest(
    new Request(`${MOUNT}/zh/course/01/?v=2`),
    fetchImpl,
  );
  assert.equal(response.status, 200);
  assert.equal(await response.text(), '<html>课程</html>');
  assert.equal(fetchImpl.calls.length, 1);
});

test('forwards only safe request headers and supports byte ranges', async () => {
  const fetchImpl = mockFetch(request => {
    assert.equal(request.headers.get('range'), 'bytes=0-99');
    assert.equal(request.headers.get('if-none-match'), '"v1"');
    assert.equal(request.headers.get('accept'), 'model/gltf-binary');
    assert.equal(request.headers.get('cookie'), null);
    assert.equal(request.headers.get('authorization'), null);
    return new Response('0123456789', {
      status: 206,
      headers: {
        'content-type': 'application/octet-stream',
        'content-range': 'bytes 0-9/100',
        'cache-control': 'max-age=600',
      },
    });
  });
  const response = await handleRequest(
    new Request(`${MOUNT}/assets/models/mmhand2.glb`, {
      headers: {
        range: 'bytes=0-99',
        'if-none-match': '"v1"',
        accept: 'model/gltf-binary',
        cookie: 'session=secret',
        authorization: 'Bearer secret',
      },
    }),
    fetchImpl,
  );
  assert.equal(response.status, 206);
  assert.equal(response.headers.get('content-range'), 'bytes 0-9/100');
  assert.equal(await response.text(), '0123456789');
});

test('rewrites an upstream directory redirect to the mmlab prefix', async () => {
  const fetchImpl = mockFetch(request => {
    assert.equal(request.url, `${UPSTREAM}/course/01?x=1`);
    assert.equal(request.redirect, 'manual');
    return new Response(null, {
      status: 301,
      headers: { location: `${UPSTREAM}/course/01/?x=1` },
    });
  });
  const response = await handleRequest(
    new Request(`${MOUNT}/course/01?x=1`),
    fetchImpl,
  );
  assert.equal(response.status, 301);
  assert.equal(
    response.headers.get('location'),
    `${MOUNT}/course/01/?x=1`,
  );
});

test('rewrites a relative upstream redirect and leaves external ones alone', async () => {
  const upstreamUrl = new URL(`${UPSTREAM}/docs/guide`);
  assert.equal(
    rewriteLocation('/zh/docs/guide.html?q=1#top', upstreamUrl, ORIGIN),
    `${MOUNT}/zh/docs/guide.html?q=1#top`,
  );
  assert.equal(
    rewriteLocation('https://example.com/moved', upstreamUrl, ORIGIN),
    'https://example.com/moved',
  );
});

test('rewrites self-host URLs in HTML and keeps external links untouched', async () => {
  const upstreamHtml =
    '<link rel="alternate" hreflang="en" href="https://mm-hand.github.io/">' +
    '<link rel="alternate" hreflang="zh-CN" href="https://mm-hand.github.io/zh/">' +
    '<a href="https://github.com/mm-hand/mm-hand.github.io">GitHub</a>' +
    '<a href="https://mm-hand.github.io.example.org/">not ours</a>';
  const fetchImpl = mockFetch(
    () =>
      new Response(upstreamHtml, {
        status: 200,
        headers: {
          'content-type': 'text/html; charset=UTF-8',
          'content-encoding': 'gzip',
          'content-length': '999',
          'cache-control': 'max-age=600',
          etag: '"html-v1"',
        },
      }),
  );
  const response = await handleRequest(new Request(`${MOUNT}/`), fetchImpl);
  const html = await response.text();
  assert.ok(html.includes(`href="${MOUNT}/"`));
  assert.ok(html.includes(`href="${MOUNT}/zh/"`));
  assert.ok(html.includes('href="https://github.com/mm-hand/mm-hand.github.io"'));
  assert.ok(html.includes('href="https://mm-hand.github.io.example.org/"'));
  assert.equal(response.headers.get('content-encoding'), null);
  assert.equal(response.headers.get('content-length'), null);
  assert.equal(response.headers.get('cache-control'), 'max-age=600');
  assert.equal(response.headers.get('etag'), '"html-v1"');
});

test('leaves non-HTML bodies and status codes byte-for-byte alone', async () => {
  const bytes = new Uint8Array([0, 1, 2, 253, 254, 255]);
  const fetchImpl = mockFetch(
    () =>
      new Response(bytes, {
        status: 200,
        headers: {
          'content-type': 'application/javascript',
          'content-encoding': 'br',
        },
      }),
  );
  const response = await handleRequest(
    new Request(`${MOUNT}/assets/js/main-v3.js`),
    fetchImpl,
  );
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), bytes);
  assert.equal(response.headers.get('content-encoding'), 'br');
});

test('preserves upstream 404 and 304 responses', async () => {
  const notFound = mockFetch(
    () =>
      new Response('<link href="https://mm-hand.github.io/x">', {
        status: 404,
        headers: { 'content-type': 'text/html; charset=utf-8' },
      }),
  );
  const notFoundResponse = await handleRequest(
    new Request(`${MOUNT}/missing-page`),
    notFound,
  );
  assert.equal(notFoundResponse.status, 404);
  assert.equal(
    await notFoundResponse.text(),
    `<link href="${MOUNT}/x">`,
  );

  const notModified = mockFetch(request => {
    assert.equal(request.headers.get('if-none-match'), '"cached"');
    return new Response(null, {
      status: 304,
      headers: { etag: '"cached"', 'cache-control': 'max-age=600' },
    });
  });
  const notModifiedResponse = await handleRequest(
    new Request(`${MOUNT}/doc.html`, {
      headers: { 'if-none-match': '"cached"' },
    }),
    notModified,
  );
  assert.equal(notModifiedResponse.status, 304);
  assert.equal(notModifiedResponse.body, null);
  assert.equal(notModifiedResponse.headers.get('etag'), '"cached"');
});

test('passes HEAD through without reading a body', async () => {
  const fetchImpl = mockFetch(request => {
    assert.equal(request.method, 'HEAD');
    return new Response(null, {
      status: 200,
      headers: { 'content-type': 'text/html', 'content-length': '42' },
    });
  });
  const response = await handleRequest(
    new Request(`${MOUNT}/`, { method: 'HEAD' }),
    fetchImpl,
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-length'), '42');
  assert.equal(response.body, null);
});

test('rejects other methods and paths outside the mount', async () => {
  const fetchImpl = mockFetch(() => new Response('unexpected'));
  const post = await handleRequest(
    new Request(`${MOUNT}/`, { method: 'POST', body: 'x' }),
    fetchImpl,
  );
  assert.equal(post.status, 405);
  assert.equal(post.headers.get('allow'), 'GET, HEAD');
  const outside = await handleRequest(
    new Request('https://mmlab.hk/research/MM-Handish/'),
    fetchImpl,
  );
  assert.equal(outside.status, 404);
  assert.equal(fetchImpl.calls.length, 0);
});

test('keeps a protocol-relative-looking path on the fixed upstream host', async () => {
  const fetchImpl = mockFetch(request => {
    assert.equal(new URL(request.url).hostname, 'mm-hand.github.io');
    assert.equal(new URL(request.url).pathname, '//evil.example/payload');
    return new Response('missing', { status: 404 });
  });
  const response = await handleRequest(
    new Request(`${MOUNT}//evil.example/payload`),
    fetchImpl,
  );
  assert.equal(response.status, 404);
});

test('returns 502 when the upstream cannot be reached', async () => {
  const originalError = console.error;
  console.error = () => {};
  try {
    const response = await handleRequest(
      new Request(`${MOUNT}/`),
      async () => {
        throw new Error('network down');
      },
    );
    assert.equal(response.status, 502);
  } finally {
    console.error = originalError;
  }
});

test('rewriteHtml is limited to the mm-hand.github.io hostname', () => {
  const html =
    'https://mm-hand.github.io/a https://mm-hand.github.io.evil.example/b ' +
    'https://example.com/https://mm-hand.github.io';
  assert.equal(
    rewriteHtml(html, ORIGIN),
    `${MOUNT}/a https://mm-hand.github.io.evil.example/b ` +
      `https://example.com/https://mm-hand.github.io`,
  );
});
