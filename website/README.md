# secretsauce.food

The public intro page for Secret Sauce. It's plain HTML and CSS: no build step, no JavaScript and no third-party requests.

- `index.html`: the page. Look for `EDIT:` and `TODO:` comments for the placeholders.
- `styles.css`: design tokens copied from the app's default theme (Aura · Tomato) and the layout.
- `fonts/`: iA Writer Quattro, copied from `shell/src/assets/fonts/`, with its SIL OFL licence.
- `icons.svg`: the [Lucide](https://lucide.dev) icons used on the page, as one sprite (licence in `icons-LICENSE.txt`). To add one, copy its `<path>`s from lucide.dev into a new `<symbol id="name" viewBox="0 0 24 24">` and use it with `<svg class="icon" aria-hidden="true"><use href="icons.svg#name"></use></svg>`.
- Screenshots: put them in `img/` and swap them in for the placeholder `<figure>`.

Preview locally through a server (opening `index.html` directly from disk hides the icons, because browsers block `icons.svg` on `file://`):

```bash
python -m http.server 8000 --directory website
```

Deploy: see "Optional: public intro website" in [docs/DEPLOY_PODMAN.md](../docs/DEPLOY_PODMAN.md).

Keep it cookie-free. Don't set cookies with `Domain=secretsauce.food` or HSTS `includeSubDomains`; both would reach every household subdomain.
