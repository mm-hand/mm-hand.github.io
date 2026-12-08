# MM-Hand website

The standalone static site for [MM-Hand](https://mm-hand.github.io/). No build step or package manager is needed.

## Preview

From the repository root, run:

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory site
```

Open <http://127.0.0.1:8000/>. Use a local HTTP server rather than opening the HTML file directly so the interactive 3D model can load.

## Publish

The [Pages workflow](.github/workflows/pages.yml) publishes `site/` at the website root on pushes to `main`. Set **Settings → Pages → Source** to **GitHub Actions**. The pages under `site/research/MM-Hand/` redirect old bookmarks to their new locations without copying the site assets.

Keep internal links and asset paths relative. This allows the same site files to be served under a different path prefix (with a trailing slash at the mount point) without changes to the HTML or JavaScript.

## Documentation

The [Docs directory](site/doc.html) links to the [published guides](site/docs/). Edit the static HTML there and keep tutorial images in `site/assets/docs/`; the pages do not fetch content or images from the old Wiki. When adding a section, give its heading a stable ID and add the same number and title to the page's “On this page” navigation. Keep existing IDs when renumbering sections.

For new assembly videos, use a YouTube embed URL and check that the video allows embedding. Keep the written steps and their illustrations separate from the player.

### Chinese pages

The Chinese mirror lives in `site/zh/`: `site/zh/doc.html` is the directory and `site/zh/docs/` holds the four guides. Each language page links to its twin through the `EN` / `中文` control in the navigation, and the pair keeps the same heading IDs so a section link survives the switch.

**English is the source of truth.** Change the English page first, then update its Chinese twin; the drafts and the generator that produced them are not part of the published site. Both language directories declare each other with `hreflang` alternates.

Tactile modules are numbered per finger on every hand: tip 0, distal pad 1, proximal pad 2. Do not reintroduce a running 0–14 numbering.
