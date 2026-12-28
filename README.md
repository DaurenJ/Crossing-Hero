# Crossing Hero

[Play Crossing Hero](https://daurenj.github.io/Crossing-Hero/)

One-touch 3D traffic game with eight cities, campaign and endless play. Tap or press Space to change the signal. From London onward, hold for 350 ms while pedestrians cross to speed them up.

## Development

The source in `docs/` runs directly in a browser. GitHub Pages uses `main` and `/docs`. No build step or package installation is required.

- Run `python3 -m http.server 8000 --directory docs` and open http://localhost:8000/.
- Run `node test.cjs` for traffic safety and `node models.cjs` for rendering buffers.
- Build the offline edition with `python3 standalone.py Crossing-Hero.html`.

Edit simulation and scoring in `docs/sim.js`, rendering in `docs/world.js`, controls and sound in `docs/app.js`, and postcards in `docs/photos.js`. Preserve city IDs and the localStorage key for existing players.

Photo credits and licenses appear in the in-game album and `docs/photos.js`. See `docs/THREE-LICENSE.txt` and `docs/FONT-LICENSE.txt` and `docs/FONT-RU-LICENSE.txt` for bundled dependencies.
