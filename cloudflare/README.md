# mmlab.hk path proxy

The small Cloudflare Worker in this directory makes
<https://mmlab.hk/research/MM-Hand/> serve this repository's `site/` from
`https://mm-hand.github.io/`. Visitors stay on `mmlab.hk`; no page redirects
them to the `mm-hand.github.io` domain.

The lab website (`MMLABxHKU/MMLABxHKU.github.io`) does not contain a copy of
this site or the Worker code. Publishing here is still the only content step:
GitHub Pages deploys `site/` on a push to `main`, and the Worker fetches that
same site on demand.

## What it does

- `https://mmlab.hk/research/MM-Hand` permanently redirects to
  `/research/MM-Hand/` so the site's relative paths resolve correctly.
- `/research/MM-Hand/<path>` is fetched from
  `https://mm-hand.github.io/<path>`, with the query string preserved.
- Upstream redirects have their `Location` rewritten to the mmlab.hk prefix.
  HTML self references (the absolute `hreflang` links) are rewritten too.
- Only `GET` and `HEAD` are accepted. Cookies and authorization headers are not
  sent upstream. The upstream origin is fixed, so the Worker cannot act as an
  open proxy.

The Worker does not add its own cache layer. GitHub Pages' cache headers
(`max-age=600` for pages) apply, so an update can take a few minutes to reach a
browser after the Pages deployment finishes.

## Deploy

Requires a Cloudflare account with access to the `mmlab.hk` zone and Workers
enabled. Run from this directory:

```sh
npx wrangler login
npx wrangler deploy
```

`wrangler.toml` attaches the Worker to one route on `mmlab.hk`:

- `mmlab.hk/research/MM-Hand*`

That wildcard covers the bare mount point and every path below it. If someone
else deploys the Worker from the Cloudflare dashboard instead of Wrangler, they
paste the contents of `mm-hand-proxy.js` as the Worker code and add the same
route under **Settings → Domains & Routes → Add → Route**. Wrangler's OAuth
credentials stay in the local user profile; no credential is stored in this
repository. To inspect or remove the Worker later, use the Cloudflare
dashboard or `npx wrangler delete` from this directory.

## Test

```sh
node mm-hand-proxy.test.mjs
```

The tests run the Worker handler with a mock upstream; they need no network or
Cloudflare account.
