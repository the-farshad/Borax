# Borax – UTM Remover for ChatGPT

<img src="extension/icons/icon-128.png" width="64" alt="">

Borax gets the stains out of your clothes. This Firefox add-on gets the
`?utm_source=chatgpt.com` tag out of every link ChatGPT gives you, on every website.

    https://www.ebay.com/itm/358109804849?utm_source=chatgpt.com
    →  https://www.ebay.com/itm/358109804849

Other parameters are kept (`?x=1&utm_source=chatgpt.com&y=2` → `?x=1&y=2`), and other
`utm_source` values (e.g. `newsletter`) are left alone.

It uses a single declarativeNetRequest rule (`extension/rules.json`), so there is no
background script and it doesn't read any page content or browsing history.

## Project layout

| Path | What it is |
| --- | --- |
| `extension/` | The add-on: `manifest.json`, `rules.json`, `icons/` (`icon.svg` is the source for the PNGs) |
| `build.sh` | Builds `dist/borax-<version>.zip` for uploading to addons.mozilla.org |
| `test/firefox-test.mjs` | Loads the add-on in headless Firefox and checks that links are cleaned |

## Build and test

    ./build.sh                    # → dist/borax-1.0.0.zip
    node test/firefox-test.mjs    # needs Node 22+ and Firefox 140+

## Try it locally

**Quick test (removed when Firefox restarts):** open `about:debugging#/runtime/this-firefox`,
click **Load Temporary Add-on…** and pick `extension/manifest.json`.

**Permanent install on your own machine only:** regular Firefox only installs signed
add-ons. Upload the zip at https://addons.mozilla.org/developers/ and choose
**On your own**. Then download the signed `.xpi` and install it from `about:addons`
(gear icon, then **Install Add-on From File…**).

## Publish on addons.mozilla.org

1. Run `./build.sh`
2. At https://addons.mozilla.org/developers/, choose **Submit a New Add-on**, then
   **On this site**, and upload the zip
3. Select both **Firefox** (desktop, 140+) and **Firefox for Android** (142+) as platforms.
   When asked about source code, answer **No**: the add-on has no minified or generated code
4. Category: **Privacy & Security**. License: **GNU General Public License v3.0**, which
   matches `LICENSE`. A privacy policy isn't needed because the add-on collects no data

To release an update, increase `version` in `extension/manifest.json`, run `./build.sh`,
and upload the new zip under **Manage My Submissions**.

The add-on ID `borax@the-farshad` is permanent once uploaded. Don't change it.

## License

GPL-3.0. See [LICENSE](LICENSE).
