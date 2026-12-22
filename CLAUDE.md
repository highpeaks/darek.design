# darek.design

Darek Bittner's UX portfolio. Plain HTML, CSS and a little JavaScript: no build step, nothing to install.
Published with GitHub Pages at https://darek.design. Everything in this folder becomes public when published.

## Where things are

- `index.html`: home page
- `design-system.html`, `drive-controls.html`, `chemistry-search-engine.html`, `liquid-handling-robot.html`, `foundry-catalog.html`: case studies
- `css/site.css`: all styles. Colors are variables at the top. Phone is under 800px, tablet 800-1079px, desktop 1080px and up.
- `js/site.js`: menu, scrolling strips, reduced motion, Google Analytics (runs only on darek.design)
- `js/opening.js`: the home page opening, where each scroll changes the words and picture. Its styles are under "The opening" in `css/site.css`.
- `images/<page>/`, `videos/`, `fonts/`: files used by the pages. `images/share/`: 1200x630 link previews.

## Preview

Run `python3 preview.py` and open http://localhost:4173. It needs Python 3, which is already on this Mac.

## Rules

- Never push or publish until Darek has seen the preview and clearly said to publish.
- Never add secrets, API keys, private email addresses or confidential work files.
- Commit with the GitHub noreply email address, not a personal one.
- The header is copied into every page and holds two menus: `.desktop-menu` (1080px and up) and `#menu` (phones and tablets). Change a menu item in both, in all six pages.
- Link to pages without `.html` (`href="drive-controls"`), and use relative paths.
- Typefaces: IBM Plex Sans for headings and interface text, IBM Plex Serif for case study body text. No other typefaces. Keep visual changes subtle.
- The Aeonik font is licensed and must not be added. Its few samples in `design-system.html` are pictures.
- Check changes at phone, tablet and desktop widths, in Firefox as well as Chrome and Safari.

## Common changes

- **Edit text:** change it in the page's HTML file.
- **Add an image:** save it as `.webp` in the page's image folder, about twice its display width, then copy an existing `<figure>`. Set `width` and `height` to the file's real size, `--w` to the display width, and write a short `alt` description.
- **Add a case study:** copy an existing one; update its title, description, link-preview tags and "Next case study" link; add it to the menu on every page, the project cards on the home page and `sitemap.xml`; add a link-preview image.
