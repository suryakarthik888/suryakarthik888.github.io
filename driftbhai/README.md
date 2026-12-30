# Drift Bhai

3D arcade drift racer across Indian roads. Play: https://suryakarthik888.github.io/driftbhai/

© 2026 Surya Karthik. All rights reserved.

## How the code is laid out

| File | What it owns |
| --- | --- |
| `index.html` | Page markup only: loader, HUD, garage, upgrade panel, results, SVG title filters |
| `style.css` | All styling. Type system: body Inter, headings Unbounded, H1 titles Kanit Black Italic with the sticker outline (`filter:url(#stk)`) |
| `src/00-setup.js` | Imports, DOM and math helpers |
| `src/01-save-maps.js` | Paints, upgrade costs, the 6 maps (track shape, sky, city settings, local lines), save data |
| `src/02-renderer.js` | Renderer, scene, camera, bloom, sky, lights, `bake()` mesh merger |
| `src/03-track-world.js` | Track curve, road, terrain, mountains, trees, lamps, flags, signboards, snowfall |
| `src/04-city-world.js` | Bangalore flyovers, buildings, Vizag/Marine Drive sea and coast, traffic models |
| `src/05-crowds-chevrons.js` | People, LED turn chevrons, crowds behind barricades |
| `src/06-landmarks-bake.js` | Promenade, submarine; merges the static world for speed |
| `src/07-cars.js` | Car models (Chotu, Knapper, King, rival coupe) |
| `src/08-car-dressing.js` | Rims, calipers, bonnet scoop, player car, loader scene, rivals |
| `src/09-audio-music.js` | Engine, tyre sounds, crowd, punk rock BGM |
| `src/10-game-state.js` | Speech bubbles, race state, input, reset |
| `src/10a-tilt.js` | Tilt steering (phone tilt as analog steering, permission, recentre) |
| `src/11-icons-3d.js` | 3D icons rendered once into images |
| `src/12-powerups.js` | Mystery bubbles and the 4 power-ups, rival attacks |
| `src/13-race-loop.js` | Per-frame race step: physics, drifting, laps, rivals |
| `src/14-garage-scene.js` | Garage showroom scene and camera |
| `src/15-camera-hud.js` | Race camera, finish photo, HUD, minimap, arrows |
| `src/16-results.js` | Results screen and coin flight |
| `src/17-garage-panels.js` | Garage icons, upgrade panel, drag-to-spin |
| `src/18-garage-ui.js` | Car switching, paint/maps/settings sheets, launch |
| `src/18b-laptop-fx.js` | Laptop only: reflections, rain/snow, image based light, beams, blur, colour grade |
| `src/18c-laptop-city.js` | Laptop only: detailed instanced city (shops, rooms, signs, trees, people) |
| `src/19-boot.js` | Boot, auto quality, main loop |

## Rules

1. Edit files in `src/`, never `game.js` (it is generated).
2. After editing, run `node tools/build.mjs` from this folder to rebuild `game.js`.
3. The `src` files share one scope and load in name order, so a new file gets a number that puts it after everything it uses.
4. Static scenery is merged by `bake()` at load. Anything that moves must be added after `06-landmarks-bake.js` or be skipped there.
5. Format with Prettier using `.prettierrc` before committing.
6. No real brand names or logos on cars; all music is generated in code.
