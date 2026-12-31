# Built by Yousef

A drawing register of Yousef's architecture projects. Each project opens full-screen from the front page.

- `index.html` is the register (front page).
- Each project lives in `projects/<name>/`.
- Plain files, no build step. GitHub Pages serves the `gh-pages` branch, so push every change to both `main` and `gh-pages`.
- Visit counter: `assets/visits.js` and `assets/count.js` (GoatCounter's own script, ISC licence), loaded by the last script line of `index.html`. When `visits.js` changes, raise the `?v=` number on that line. They exist only in this copy. When syncing `index.html` from the Claude artifact, keep that line, the `V` row (`#visitsN`) in the title block, and the `github.io` check in `SITE_URL`.
- Look: dark is the default; the Light/Dark button by the name switches to the light paper look (`data-look="light"` on `<html>`, kept in this browser as `byy-look`). Same in both copies. Colours are the variables at the top of the main `<style>`; the version before dark is commit `216199e`.
- `status:'prep'` in a project entry lists it as under preparation and keeps it closed; `pin:true` keeps it first in its type.
- Thumbnails: `assets/icons.js`, one sketch per project. When it changes, raise the `?v=` number on its script line in `index.html`.
- Arabic titles: the `AR` list in `index.html`, one per project, set in Aref Ruqaa (a Ruq'ah face from Google Fonts) and always orange (`.ruq`). A new project needs a line there.
- Link preview: the `og:` and `twitter:` tags in the `<head>` of `index.html`, and `assets/preview-ai-logo-4.jpg`. They exist only in this copy, so keep them when syncing `index.html`. If the picture changes, give the file a new name, because X keeps old pictures by address.
- This is a full copy of the Claude artifact at https://claude.ai/artifact/QSM6nXgxm2BLKVUQiWNRUw, last matched 31.12.2026 (28 projects). On GitHub Pages the Share links point to this copy; inside Claude they point to the artifact.

Furniture models and textures in `projects/another-one/models/` are CC0 assets from Poly Haven.

Building outlines, heights and roads in `projects/al-haramain/data/` come from OpenStreetMap contributors (ODbL) via the Overture Maps release 2026-11-18, and terrain from the AWS Terrain Tiles (Mapzen terrarium); they were packed offline into two JSON files per city (the geometry as base64).

`projects/the-cube/` draws its road map of Riyadh from lines traced from OpenStreetMap (© OpenStreetMap contributors, ODbL); its textures are made in code.

`projects/base-boulevard/` draws its map and streets of Tabuk from OpenStreetMap (© OpenStreetMap contributors, ODbL); its textures are made in code. In the Claude artifact this project and `the-cube` are each one bundled `index.html`, because an artifact holds at most 512 files. For the same reason the code of `al-shuaib` is bundled there into `js/landing.js`, `js/main.js` and `js/page.js`; the separate source files are kept here, so edit these and bundle again.

`projects/yemen-exodus/` uses administrative boundaries from geoBoundaries (CC BY 4.0), relief derived from the SRTM30+ elevation model via NOAA CoastWatch ERDDAP, and place coordinates checked against OpenStreetMap (ODbL) and GeoNames (CC BY 4.0).

