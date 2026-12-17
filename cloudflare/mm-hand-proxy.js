/**
 * Serve this static site under https://mmlab.hk/research/MM-Hand/.
 *
 * The browser stays on mmlab.hk; every byte comes from mm-hand.github.io.
 * One Cloudflare Worker route, mmlab.hk/research/MM-Hand*, covers the mount
 * point and its descendants.
 */

const MOUNT = '/research/MM-Hand';
const UPSTREAM = 'https://mm-hand.github.io';
const UPSTREAM_HOST = 'mm-hand.github.io';

const REQUEST_HEADERS = [
  'accept',
  'accept-language',
  'if-modified-since',
  'if-none-match',
  'range',
  'user-agent',
];

/** Map a request path to the mount point or to an upstream path. */
export function mapRequestPath(pathname) {
  if (pathname === MOUNT) return { redirect: `${MOUNT}/` };
  if (!pathname.startsWith(`${MOUNT}/`)) return null;
  // Keep the leading slash: the result is appended to UPSTREAM verbatim.
  return { upstreamPath: pathname.slice(MOUNT.length) };
}

/** Rewrite an upstream Location header to the equivalent mmlab.hk URL. */
export function rewriteLocation(location, upstreamUrl, requestOrigin) {
  let destination;
  try {
    destination = new URL(location, upstreamUrl);
  } catch {
    return location;
  }
  if (destination.hostname !== UPSTREAM_HOST) return location;
  return `${requestOrigin}${MOUNT}${destination.pathname}${destination.search}${destination.hash}`;
}

/** Point absolute self references (currently the hreflang links) back at the mount. */
export function rewriteHtml(html, requestOrigin) {
  const target = `${requestOrigin}${MOUNT}`;
  return html.replace(
    /(?<![\w/:.-])https?:\/\/mm-hand\.github\.io(?=[\/?#"'\\\s<]|$)/gi,
    target,
  );
}

function plainText(status, text, headers = {}) {
  return new Response(text, {
    status,
    headers: { 'content-type': 'text/plain; charset=utf-8', ...headers },
  });
}

export async function handleRequest(request, fetchImpl = fetch) {
  const requestUrl = new URL(request.url);
  const route = mapRequestPath(requestUrl.pathname);

  if (!route) {
    return plainText(404, 'Not Found');
  }

  if (route.redirect) {
    return new Response(null, {
      status: 308,
      headers: { location: route.redirect + requestUrl.search },
    });
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return plainText(405, 'Method Not Allowed', { allow: 'GET, HEAD' });
  }

  // String concatenation (not new URL(rest, UPSTREAM)) keeps a path like
  // //attacker.example on the mm-hand.github.io origin.
  const upstreamUrl = new URL(UPSTREAM + route.upstreamPath + requestUrl.search);
  if (upstreamUrl.hostname !== UPSTREAM_HOST) {
    return plainText(404, 'Not Found');
  }

  const headers = new Headers();
  for (const name of REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }

  const upstreamRequest = new Request(upstreamUrl, {
    method: request.method,
    headers,
    redirect: 'manual',
  });

  let response;
  try {
    response = await fetchImpl(upstreamRequest);
  } catch (error) {
    console.error('mm-hand upstream fetch failed', error);
    return plainText(502, 'Bad Gateway');
  }

  const location = response.headers.get('location');
  if (location !== null) {
    const rewritten = rewriteLocation(location, upstreamUrl, requestUrl.origin);
    if (rewritten !== location) {
      const responseHeaders = new Headers(response.headers);
      responseHeaders.set('location', rewritten);
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: responseHeaders,
      });
    }
    return response;
  }

  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  if (
    request.method === 'GET' &&
    response.status !== 304 &&
    contentType.includes('text/html')
  ) {
    const body = await response.text();
    const responseHeaders = new Headers(response.headers);
    // The runtime has already decoded the body; let the response carry its
    // new length rather than keeping the encoded upstream one.
    responseHeaders.delete('content-encoding');
    responseHeaders.delete('content-length');
    return new Response(rewriteHtml(body, requestUrl.origin), {
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders,
    });
  }

  return response;
}

export default {
  async fetch(request) {
    return handleRequest(request);
  },
};
