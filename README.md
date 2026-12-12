# Akniyet Kaisarbay: portfolio

A static site with no build step: `index.html`, `taskboard.html`, `styles.css`, `main.js` and `assets/`.

**Design:** "Kaisarbay Magazine", chrome edition: black, white and red pages with chrome lettering and four-point star sparkles.
- **Cover:** frosted-glass cover with the name in chrome, a red brush-script surname, a word after "builds" that changes, and cover lines that jump to each project.
- **Showroom** (`showroom.js`): a row of project cards seen through a liquid-glass lens (plain WebGL, the lens shader adapted from the owner's page template). Scroll, drag, arrow keys or the buttons move it; clicking the middle card opens that project. Without JavaScript or WebGL it is a plain row of cards. It only starts when you scroll near it.
- **Scroll scenes:** moving chrome band, a photo that grows to fill the screen, project spreads that stack, strips that turn into pages, and an index whose rows fill with metal on hover.
- **About:** a contents-style page with the facts, the skills and where each was used, and a portrait frame. **To add your photo**, put it at `assets/photo.jpg` and replace the two placeholders marked `PHOTO` in `index.html` (cover and About).
- **Stars:** the chrome star is the owner's image `assets/star-chrome.webp` (cut out of its background, 320px), used as `<img class="spark">` and on the showroom card; red stars are the flat `#spark-red` SVG. Stars with `data-drift` move and turn as you scroll (`main.js`); they stay still for visitors who turn off motion.
- **Languages:** English is the source. The Russian (`ru/`) and Kazakh (`kk/`) pages are generated: after changing any English text, run `python3 i18n/build.py` from the project folder. Translations live in `i18n/strings.json`; the build stops if an English phrase it translates is no longer on the page. Russian and Kazakh pages load Oswald, Unbounded and Caveat for Cyrillic letters, since the display fonts are Latin-only.
- **Fonts:** the owner's own fonts in `assets/fonts/` (WOFF2): Gondens (headlines), Dusty Grunge (cover name, big numbers), Milker (labels, buttons), Bestie Seventy (brush script). Geist for reading text and Geist Mono for page numbers and data (Google Fonts); Anton fills in digits and punctuation Gondens lacks. All four are **personal-use licences** (see the .txt files): buy a commercial licence before using them for paid or company work.
- Without JavaScript every scene shows its finished state; reduced-motion visitors get a still version.

Earlier versions are saved in `../versions/` (`scrapbook-cinematic/`, `halvo-3d/`, `magazine-red/`).

## Run locally

```bash
python3 -m http.server 4321
```

Then open http://localhost:4321.

## Deploy to Vercel

1. Push this folder to a new GitHub repo, for example `akniyet-portfolio`.
2. Go to vercel.com, choose **Add New → Project**, and import the repo. Keep Framework set to **Other** and leave the build command empty.
3. In **Settings → Domains**, rename the project domain to something clean, such as `akniyet.vercel.app` or `akniyet-kaisarbay.vercel.app`.
4. After deploying, change `og:image` in both HTML files to the full URL (`https://<your-domain>/assets/og.png`). Telegram and LinkedIn need an absolute URL for the preview image.

## Updating

- **CV:** replace `assets/akniyet-kaisarbay-cv.pdf` and keep the same file name.
- **New live/demo link:** add an `<li><a href="..." target="_blank" rel="noopener">Live ↗</a></li>` to that project's `.links` list in `index.html`.
- **Colors:** change the tokens at the top of `styles.css`.
- **After deploying:** add `<link rel="alternate" hreflang="…" href="https://your-domain/…">` tags for the three languages, with full URLs.


## CV (EN / RU / KZ)
Text lives in `cv/make.py`, styles in `cv/cv.css`. Run `bash cv/build.sh` to rebuild
`assets/akniyet-kaisarbay-cv.pdf`, `-ru.pdf` and `-kk.pdf`. The RU and KZ site pages link to their own PDF.
