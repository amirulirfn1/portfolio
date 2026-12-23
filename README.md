# Portfolio

Amirul Irfan's personal site: one continuous drawing you fall into. Scrolling zooms from a kite in the night sky to a rooftop, an office gate, a desk, the DaulatLabs street and a stage, and back out into the same sky.

- Live: https://amirulirfan.daulatlabs.com
- `index.html` is the built page. Don't edit it by hand.
- `source/` holds the drawing code, text and styles. To rebuild: `cd source && npm install && npm run build`.
- Everything is drawn with Canvas 2D. There is no 3D engine. Without canvas or scripts, the page is plain readable text.
- `source/src/plates.js` pre-draws the zoom frames in a background worker, so flights stay smooth.
- Older versions are in `archive/`.
