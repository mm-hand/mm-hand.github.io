# MM-Hand website

The standalone static site for [MM-Hand](https://mm-hand.github.io/). No build step or package manager is needed.

## Preview

From the repository root, run:

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory site
```

Open <http://127.0.0.1:8000/>. Use a local HTTP server rather than opening the HTML file directly so the interactive 3D model can load.

### 3D model and docs images

`site/assets/models/mmhand2.glb` is Draco-compressed (2.1 MB instead of 34 MB of raw geometry). The decoder ships with the site in `site/assets/js/draco/`, so the model loads without reaching `gstatic.com`. Before publishing a replacement model, compress it the same way — otherwise the homepage has to download tens of megabytes:

```sh
npx @gltf-transform/cli dedup in.glb a.glb
npx @gltf-transform/cli prune a.glb b.glb
npx @gltf-transform/cli weld  b.glb c.glb
npx @gltf-transform/cli join  c.glb d.glb
npx @gltf-transform/cli draco d.glb site/assets/models/mmhand2.glb
```

Tutorial screenshots in `site/assets/docs/` are stored at twice their displayed width; do not commit 4K captures, which cost several megabytes each for a 552 px figure.

## Publish

The [Pages workflow](.github/workflows/pages.yml) publishes `site/` at the website root on pushes to `main`. Set **Settings → Pages → Source** to **GitHub Actions**. The pages under `site/research/MM-Hand/` redirect old bookmarks to their new locations without copying the site assets.

Keep internal links and asset paths relative. This allows the same site files to be served under a different path prefix (with a trailing slash at the mount point) without changes to the HTML or JavaScript.

### mmlab.hk path mount

The [Cloudflare Worker](cloudflare/README.md) serves the same files at <https://mmlab.hk/research/MM-Hand/> while keeping visitors on `mmlab.hk`. Content publishing is unchanged: push to `main`, GitHub Pages deploys, and the Worker picks up the new site on demand. The MMLAB website repository does not need a rebuild or any edit when this site changes. The Worker code lives here and only needs redeploying if the routing itself changes.

## Documentation

The [Docs directory](site/doc.html) links to the [published guides](site/docs/). Edit the static HTML there and keep tutorial images in `site/assets/docs/`; the pages do not fetch content or images from the old Wiki. When adding a section, give its heading a stable ID and add the same number and title to the page's “On this page” navigation. Keep existing IDs when renumbering sections.

### Video publishing

**Publish new or replacement videos to both YouTube and Bilibili.** Add or replace the Bilibili upload in the MM-Hand collection (collection ID `9765713`, `member.bilibili.com` → 合集管理). Check both platforms in a signed-out browser with embedding enabled and confirm the upload does not enable “限制游客和外链”; for multi-part Bilibili uploads, verify the exact part (`page` and, if needed, `cid`). Update the single [video map](site/assets/js/videos.js) with both IDs; all current clips are single-part, so `page: 1`. Keep the `data-video` key the same on the English and Chinese pages; remove obsolete entries and collection items when removing a video. Store source media outside this repository.

Current coverage: 17 clips (1 promotional film, 4 teleoperation demos, 12 assembly steps), each with a YouTube ID and a verified Bilibili BV number. The Bilibili figures for these are titles such as `MM-Hand 1.5: 悬挂物体` and `heat-set-inserts`, so match by title and duration rather than upload order.

Video source and page language are independent. When a player is near the viewport and no source has been chosen manually, the browser asks [IP.SB](https://ip.sb/api/) for a country code based on its public exit IP. The service sees that IP; this site does not store it. The result selects Bilibili for `CN` and YouTube for any other known code, and only that choice is cached for 30 minutes in the tab. **If the lookup fails, times out, or returns no usable country code, the player falls back to Bilibili** rather than showing an empty frame, and the source menu stops claiming a detected region. A clip missing from the chosen platform also falls back to the other one. Visitors can always pick a source beside the player; manual choices are saved in the browser across pages. Verify that only the selected player loads and that the video plays on the site in both languages.

### English and Chinese pages

The [English home](site/index.html) is always the default, regardless of IP or browser language. `/zh/` has [Chinese home](site/zh/index.html), Order, Team, WeChat, Docs and its four guides. The last item in the navigation links to the same page in the other language; preserve matching section IDs and `hreflang` links. Link from Chinese pages to other Chinese pages, and share images, the 3D model and scripts with English.

**English is the source of truth.** Update the Chinese counterpart when changing an English page. Both editions are hand-maintained HTML.

Tactile modules are numbered per finger on every hand: tip 0 (T), middle pad 1 (M), proximal pad 2 (P). Do not use the software's 0–14 slot indices as module IDs.
