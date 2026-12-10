# F1 Animation Game — Complete Project

A playable 10-player F1 laps game in 4K, plus a demo of every graphics
technology in the assignment. No build step. Open `index.html` in a browser.

## How to run

1. Unzip the project folder.
2. Double-click `index.html` — or serve it locally:
   ```bash
   python3 -m http.server 8000
   # then open http://localhost:8000
   ```
3. Click **Start Race** and drive.
4. Internet is needed: Three.js, Babylon.js and XTK load from CDN.
   The AR tab needs camera access, so open it over `https` or `localhost`.

## The game

- **10 drivers:** VER, NOR, LEC, PIA, RUS, HAM, ALO, SAI, STR, and **YOU**
- **Laps:** 3, 5 or 10 (select before starting)
- **Track:** closed spline circuit in Three.js, with kerbs, tyre stacks,
  trees, grandstand, clouds and a chequered start line
- **AI:** the 9 AI cars follow the track spline at different speeds with
  gentle variation, so they overtake and fall back
- **Lap detection:** crossing the start line increments the lap; the race
  ends when the selected number of laps is done
- **HUD:** lap, position, speed (km/h), race time — plus a live
  leaderboard and a minimap
- **Cameras:** Chase, Cockpit, Orbit
- **4K:** renderer pixel ratio capped so the drawing buffer reaches up to
  3840 × 2160, ACES tone mapping, sRGB, PCF soft shadows up to 4096.
  Quality selector: 4K Ultra HD / QHD / Full HD, with live RES / FPS /
  DPR / triangles stats.

## Controls — joystick only (no buttons)

There are **no driving buttons** in this project.

- **Virtual joystick** (bottom-right of the race stage, touch + mouse):
  - Drag **up** = throttle
  - Drag **down** = brake
  - Drag **left / right** = steer
  - Analog with dead-zone, exponential shaping, smoothing and
    spring-back to centre; live STEER / THROTTLE / BRAKE readouts
- **Keyboard:** `W` / `↑` throttle, `S` / `↓` brake, `A` / `D` or
  `←` / `→` steer
- Stay on the grey track — grass slows the car down.

## Technologies — where each one lives

| Technology | File | What it does |
|---|---|---|
| Three.js (WebGL) | `js/threejs-race.js` | Main 3D race: track, 10 F1 cars, AI, laps, cameras, 4K |
| Babylon.js + WebGPU | `js/babylon-webgpu.js` | Loads/renders a 3D model with the WebGPU engine, WebGL fallback |
| AR.js + A-Frame | `ar/ar-scene.html` | Browser AR: F1 car on a Hiro marker, webcam |
| XTK | `js/xtk-constellation.js` | Constellation visualization (stars + links, rotating) |
| Raw WebGL | `js/webgl-utils.js` | Hand-written shaders, no framework — the API under Three.js |

## Project structure

```
f1-animation-game-project/
  index.html               Main page — all tabs, race stage, joystick
  README.md                This file
  css/style.css            All styling (HUD, joystick, tabs, leaderboard)
  js/threejs-race.js       Three.js 4K race, 10 cars, joystick, laps
  js/babylon-webgpu.js     Babylon.js WebGPU model viewer
  js/xtk-constellation.js  XTK constellation
  js/webgl-utils.js        Raw WebGL shader demo
  ar/ar-scene.html         AR.js + A-Frame Hiro-marker scene
```

## Notes

- Cars are built from boxes / cylinders / spheres (no external model
  files), so the race works as soon as the CDN libraries load.
- The Babylon tab also tries to load a remote glTF sample (BoomBox) when
  online; offline it keeps the procedural F1 car.
- The XTK tab falls back to a 2D canvas drawing of the same constellation
  if XTK cannot load.
