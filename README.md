# F1 Grand Prix – Interactive 3D Racing Game

![Three.js](https://img.shields.io/badge/Three.js-0.160.0-black?logo=threedotjs&logoColor=white)
![WebGL](https://img.shields.io/badge/WebGL-GPU%20Accelerated-990000?logo=webgl&logoColor=white)
![GLSL](https://img.shields.io/badge/GLSL-Custom%20Shaders-1e3a8a)
![JavaScript](https://img.shields.io/badge/JavaScript-ES5%2FES6-F7DF1E?logo=javascript&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-Canvas%20%26%20Audio-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-Responsive%20UI-1572B6?logo=css3&logoColor=white)
![GitHub Pages](https://img.shields.io/badge/Hosted%20on-GitHub%20Pages-e10600?logo=github&logoColor=white)

**F1 Grand Prix** is a browser-based 3D Formula 1 racing game built with **Three.js**, **WebGL**, **GLSL**, and the **Web Audio API**. Independently developed as a **CS460 Computer Graphics** final project at the University of Massachusetts Boston, the application delivers a complete motorsport experience—from interactive 3D car and driver customization showrooms to multi-lap racing against up to nine rule-based AI opponents across three distinct spline circuits set inside a procedurally generated countryside valley.

The entire application runs **100% on the client side** with zero backend servers, zero build steps, and zero external 3D model, texture, or audio files. Every F1 chassis, driver avatar, terrain heightfield, mountain range, branching tree, ground texture, carbon-fiber weave, tyre sidewall, crowd animation, and engine sound is generated procedurally in real time.

---

## Live Demo & Repository

| Resource | Link |
| :--- | :--- |
| **Play Live Demo (GitHub Pages)** | **[https://rajkumarkannan2603.github.io/CS460-Final-Project/](https://rajkumarkannan2603.github.io/CS460-Final-Project/)** |
| **GitHub Repository** | **[https://github.com/rajkumarkannan2603/CS460-Final-Project](https://github.com/rajkumarkannan2603/CS460-Final-Project)** |

---

## Table of Contents

1. [Game Screenshots](#game-screenshots)
2. [Key Features](#key-features)
3. [Technology Stack](#technology-stack)
4. [Technical System Architecture](#technical-system-architecture)
5. [Project Folder Structure](#project-folder-structure)
6. [Detailed Technical Implementation](#detailed-technical-implementation)
   - [6.1 Procedural F1 Car Modeling](#61-procedural-f1-car-modeling)
   - [6.2 Racing Circuit Generation](#62-racing-circuit-generation)
   - [6.3 Natural Environment Generation](#63-natural-environment-generation)
   - [6.4 AI Opponent Architecture](#64-ai-opponent-architecture)
   - [6.5 Racing Physics and Collision Detection](#65-racing-physics-and-collision-detection)
   - [6.6 Driver and Spectator Modeling](#66-driver-and-spectator-modeling)
   - [6.7 Rendering and Shader Programming](#67-rendering-and-shader-programming)
   - [6.8 Camera Architecture](#68-camera-architecture)
   - [6.9 Audio Engine and Interactive UI Animations](#69-audio-engine-and-interactive-ui-animations)
   - [6.10 Game State and Execution Flow](#610-game-state-and-execution-flow)
7. [Computer Graphics Concepts Applied](#computer-graphics-concepts-applied)
8. [Performance Optimization](#performance-optimization)
9. [Game Controls](#game-controls)
10. [Installation and Local Setup](#installation-and-local-setup)
11. [Technical Challenges and Solutions](#technical-challenges-and-solutions)
12. [Future Enhancements](#future-enhancements)
13. [Acknowledgements](#acknowledgements)

---

## Game Screenshots

| Launch Screen | Cinematic 3D Intro |
| :---: | :---: |
| ![Launch Screen](assets/screenshots/01-launch-screen.png)<br>*Clean Click-to-Launch gate activating Fullscreen, Audio & Intro* | ![Cinematic 3D Intro](assets/screenshots/02-cinematic-intro.png)<br>*Real-time 3D broadcast intro with 10-car launch & Skip Intro* |

| Main Menu | Track Selection |
| :---: | :---: |
| ![Main Menu](assets/screenshots/03-main-menu.png)<br>*Full-screen motorsport hub with Start Race, Quit Game & setup pills* | ![Track Selection](assets/screenshots/04-track-selection.png)<br>*Three spline circuits with live Canvas 2D circuit previews* |

| Car Customization Showroom | Player Customization |
| :---: | :---: |
| ![Car Customization Showroom](assets/screenshots/05-car-customization.png)<br>*Studio-lit 3D rotating turntable with livery, wing & decal controls* | ![Player Customization](assets/screenshots/player-customization.png)<br>*Stylized 3D racing driver avatar, identity, grid size & suit variants* |

| Game & Audio Settings | Live Racing Gameplay |
| :---: | :---: |
| ![Game & Audio Settings](assets/screenshots/06-settings.png)<br>*Laps, camera, live graphics quality, Fullscreen Mode & volume buses* | ![Live Racing Gameplay](assets/screenshots/07-racing-gameplay.png)<br>*Close Chase camera, 353 km/h telemetry HUD, minimap & countryside* |

| Race Results |
| :---: |
| ![Race Results](assets/screenshots/08-race-results.png)<br>*Checkered-flag classification overlay with finish times & Race Again* |

---

## Key Features

- **Three Selectable Racing Circuits:** *Grand Prix Circuit* (balanced sweepers and hairpins), *High-Speed Monza Bowl* (flat-out straights and chicanes), and *Street Hairpin Circuit* (technical double-apex S-bends), all sharing one unified procedural countryside environment.
- **Up to 10 Racing Drivers:** Race against 1 to 9 configurable AI opponents (`VER`, `NOR`, `LEC`, `PIA`, `RUS`, `HAM`, `ALO`, `SAI`, `STR`) with individual team-themed liveries and driving profiles.
- **Rule-Based AI Opponents & Three Difficulty Levels:** *Easy*, *Medium*, and *Hard* settings tune cornering grip, braking points, reaction speed, defensive positioning, overtaking aggression, slipstream speed, and player assist without artificial rubber-banding.
- **Real-Time 3D Car Customization Showroom:** Customize primary body paint, secondary trim, front wing, rear wing, wheel rims, driver helmet, racing number (`1–99`), and five stripe/decal styles (`None`, `Center`, `Twin`, `Chevron`, `Checkered`), or select from 8 quick team presets on a studio-lit rotating turntable.
- **Stylized 3D Driver Avatars & Profile:** Enter a custom driver name, racing number, and opponent grid size, and choose among four visually distinct stylized driver suits and helmets (*Classic Aero*, *Stealth Carbon*, *Neon Striker*, *Gold Champion*) with idle showroom animation.
- **Procedural Natural Countryside Environment:** Multi-octave noise terrain with rolling hills and valleys, an exact unified 3-track distance field that keeps all racing surfaces and buildings flat, two 360° layered mountain ranges, three multi-species branching tree varieties, distant hillside forests, bushes, waving roadside grass tufts, weathered asphalt, and feathered gravel runoff shoulders.
- **Animated Spectators & Synchronized Crowd Cheering:** Up to 188 instanced stylized fans (seated and standing) wearing team jerseys, caps with brims, and sunglasses, waving flags and fan banners, turning their heads to follow passing cars, and cheering louder during proximity fly-bys, overtakes, race launch, and finish celebrations.
- **Three Camera Perspectives:** Close, responsive **Chase** camera, immersive **Cockpit** camera, and panoramic **Orbit** camera, plus an animated starting-grid countdown camera sweep.
- **Continuous Procedural Motorsport Audio & Racing SFX:** A single centralized Web Audio API engine synthesizes a seamless 128-step (8-bar A/B) motorsport soundtrack (electronic beats, driving synth bass, cinematic pads, pulse arp, and lead motif) that plays continuously across every screen without restarting, handles browser autoplay restrictions automatically, smoothly ducks volume during live racing, and pairs with racing-themed UI sound effects (hover tick, mechanical click, F1 Start Race rev, track/car selection cues, back transition, victory fanfare), real-time F1 engine RPM harmonics, gear-shift pops, braking tyre screech, gravel rumble, wind rush, 3-band crowd cheering, and independent volume sliders + master mute.
- **Real-Time 3D Cinematic Launch Intro & Post-Intro Loading Screen:** Starts with the Main Menu hidden from the initial HTML render and displays a clean, minimal **"Click to Launch"** gate (whenever automatic browser fullscreen requires a gesture) that activates **Fullscreen Mode**, **Web Audio**, and a 7-second, 4-act real-time Three.js broadcast intro in a single click—reusing the existing 3D F1 cars, countryside track, lighting, and 4-tap radial motion blur—featuring grid engine startup revs, a full-pack launch fly-by, a 320 km/h DRS overtaking battle, an animated **"F1 GRAND PRIX"** logo reveal, continuous racing soundtrack & engine SFX, and a **Skip Intro** button (`Esc` / `Space` / `Enter`). Immediately after the intro completes (or is skipped), a ~2.4-second cinematic loading screen (`LOADING F1 GRAND PRIX...`) displays an animated F1 car, moving speed lines, and a live `0%–100%` progress bar while preloading menu and track assets before revealing the Main Menu for the first time.
- **Interactive Motorsport UI & Racing Loading Transitions:** GPU-accelerated (`transform`/`opacity`) red-and-black interface with diagonal racing light-sweep hovers, subtle red glow accents, tactile click scaling, animated selection indicators, smooth screen transitions, and racing-themed loading overlays with an animated SVG F1 car, moving speed lines, scrolling kerb dashes, and live `0%–100%` progress bar across launch (`LOADING F1 GRAND PRIX...`), starting a race (`PREPARING YOUR RACE...`), and returning to the main menu (`RETURNING TO MENU...`).
- **Modern Racing HUD & Dual Controls:** Live position, lap counter (`3`, `5`, or `10` laps), race timer, gear and arc speedometer, live leaderboard, pre-baked track minimap, 5 red F1 starting lights, keyboard (`WASD` / Arrow keys + `Esc` pause), and touch/mouse analog **Virtual Joystick**.
- **Default Fullscreen Mode, Quality Presets & Adaptive Resolution:** Fullscreen Mode is enabled by default (`settings.fullscreen = true`) and automatically requested on `document.documentElement` upon the first user interaction—playing the cinematic intro, menus, garages, loading overlays, and races seamlessly in fullscreen without exiting when starting or quitting races, while retaining an ON/OFF toggle in Settings, Pause Menu sync, native `Esc` exit, graceful fallback when restricted by the browser, live-switchable **Low / Medium / High** graphics presets, and smooth adaptive resolution scaling.
- **Persistent Player Preferences, Race Records & Clean Quit Game Flow:** Automatic `localStorage` persistence for track selection, livery colors, driver identity, difficulty, laps, camera, graphics quality, audio levels, and race records (`racesCompleted`, `wins`, `bestPosition`, per-track `bestTimes`). Includes a racing-themed **Quit Game** button on the Main Menu with a confirmation popup (*"Are you sure you want to quit the game?"*), smooth power-down audio cue, complete audio/animation/WebGL shutdown (`RaceAudio.shutdown()` + `F1Race.shutdown()`), Fullscreen exit, browser tab-close attempt (`window.close()`), and a clean shutdown fallback screen (*"Thanks for playing F1 Grand Prix!"* + **Relaunch Game** button).

---

## Technology Stack

Three.js, WebGL, and GLSL operate at distinct layers of the graphics stack in this project:
- **WebGL** is the low-level browser rasterization API that communicates directly with the user's GPU.
- **Three.js** is the high-level 3D scene-graph library built on top of WebGL that manages cameras, `BufferGeometry`, `InstancedMesh`, physically based materials, shadow maps, and `PMREMGenerator` environment maps.
- **GLSL (OpenGL Shading Language)** is the GPU shader language used directly in custom `ShaderMaterial` passes (atmospheric sky dome, radial motion blur) and `onBeforeCompile` vertex/fragment shader injections (GPU vegetation wind sway and world-space terrain anti-tiling).

| Technology | Category | Purpose | Implementation File(s) |
| :--- | :--- | :--- | :--- |
| **Three.js (`0.160.0`)** | 3D Graphics Framework | Scene graph, procedural `BufferGeometry`, `InstancedMesh`, PBR clearcoat materials, `PCFSoftShadowMap`, `PMREMGenerator` IBL, cameras, render targets | [`js/threejs-race.js`](js/threejs-race.js), [`js/natural-environment.js`](js/natural-environment.js), [`js/menu-ui.js`](js/menu-ui.js) |
| **WebGL** | GPU Rendering API | Hardware-accelerated rasterization, depth/shadow passes, instanced draw calls, and offscreen FBO post-processing via `THREE.WebGLRenderer` | [`js/threejs-race.js`](js/threejs-race.js), [`js/menu-ui.js`](js/menu-ui.js) |
| **GLSL** | GPU Shading Language | Custom Rayleigh/Mie atmospheric sky shader, 4-tap radial motion-blur post-processing shader, GPU wind-sway vertex injection, and world-space terrain macro-noise fragment injection | [`js/natural-environment.js`](js/natural-environment.js), [`js/threejs-race.js`](js/threejs-race.js) |
| **JavaScript (ES5/ES6)** | Application Logic | Modular IIFE architecture for racing physics, spline math, rule-based AI, procedural geometry, EDT distance field, HUD updates, and menu routing | [`js/threejs-race.js`](js/threejs-race.js), [`js/natural-environment.js`](js/natural-environment.js), [`js/menu-ui.js`](js/menu-ui.js), [`js/race-audio.js`](js/race-audio.js), [`js/race-storage.js`](js/race-storage.js) |
| **HTML5** | Application Structure | Single-page screen architecture with hidden initial Main Menu, cinematic **Click to Launch** gate (`#launch-gate`), WebGL `<canvas>` stages, SVG speedometer gauge, launch intro overlay (`#screen-intro`), inline SVG F1 loading overlay (`#race-loader`), accessible controls, and HUD overlays | [`index.html`](index.html) |
| **CSS3** | UI Styling & Layout | Motorsport red-and-black theme, Click-to-Launch gate, cinematic intro letterbox/flare/logo-reveal animations, GPU-friendly hover light-sweeps, click scaling, animated selection indicators, racing loading screen animations, transparent HUD cards, custom toggle switches, responsive breakpoints, `prefers-reduced-motion` support, and `:fullscreen` layout rules | [`css/style.css`](css/style.css) |
| **Canvas 2D API** | Procedural Textures & 2D HUD | Runtime synthesis of asphalt/bump/roughness maps, grass/gravel textures, 2×2 twill carbon fiber, tyre treads/sidewalls, car liveries, racing numbers, driver suits, banners, and pre-baked minimap | [`js/natural-environment.js`](js/natural-environment.js), [`js/threejs-race.js`](js/threejs-race.js), [`js/menu-ui.js`](js/menu-ui.js) |
| **Web Audio API** | Procedural Sound Engine | Single-context real-time audio graph with 128-step lookahead motorsport music sequencer, gameplay volume ducking, async browser autoplay unlock, intro ignition/Doppler fly-by/logo cues, multi-harmonic F1 engine, 3-band crowd synth, independent volume buses, and racing-themed UI SFX | [`js/race-audio.js`](js/race-audio.js) |
| **Web Storage (`localStorage`)** | Client-Side Persistence | Saving and restoring car livery, driver avatar, grid size, difficulty, track, laps, camera, graphics quality, audio preferences, and race records (`recordRaceResult`) | [`js/race-storage.js`](js/race-storage.js) |
| **Fullscreen API** | Browser Viewport Control | Default fullscreen (`settings.fullscreen = true`) activated via single-click **Click to Launch** gate or first user interaction on `document.documentElement`, persisting across the intro, loading screen, menus, garages, and gameplay with Settings/Pause sync, `Esc` exit, clean exit on Quit Game, graceful browser restriction fallback, and multi-pass auto-resize | [`js/threejs-race.js`](js/threejs-race.js), [`js/menu-ui.js`](js/menu-ui.js), [`js/race-storage.js`](js/race-storage.js) |
| **Git & GitHub / GitHub Pages** | Version Control & Hosting | Static client-side deployment with cache-busting asset query versioning (`css/style.css?v=13`, scripts `?v=11`) | [`index.html`](index.html) |

> *Note:* Legacy standalone CS460 course demonstration files (`js/babylon-webgpu.js`, `js/webgl-utils.js`, `js/xtk-constellation.js`, `ar/ar-scene.html`) remain in the repository for archival reference but are **not** loaded by `index.html` and are not part of the active racing game stack.

---

## Technical System Architecture

The application follows a **modular, strictly client-side architecture** using namespaced IIFE modules (`window.NaturalEnv`, `window.F1Race`, `window.RaceAudio`, `window.RaceStorage`) with no backend server, no external database, and no runtime bundler.

```mermaid
flowchart TD
    User["Player Input (WASD / Arrows / Touch Joystick / UI Controls)"]

    subgraph UI["HTML5 & CSS3 Presentation Layer"]
        HTML["index.html (Intro Overlay, Screens, Canvases, HUD & Racing Loader)"]
        CSS["css/style.css (Motorsport Theme, Intro Logo Reveal, Loader & Fullscreen)"]
    end

    subgraph Controllers["Configuration, Persistence & Audio"]
        MenuUI["js/menu-ui.js (Launch Intro, Screen Router, Loader, Previews & Showrooms)"]
        Storage["js/race-storage.js (localStorage Persistence)"]
        Audio["js/race-audio.js (Continuous Music, Intro/UI SFX, Engine & Crowd)"]
    end

    subgraph Core["Core Racing Engine — js/threejs-race.js"]
        State["Game State & Loop (Countdown, Laps, Quality, Adaptive DPR, Fullscreen)"]
        Physics["Spline Physics & 2-Pass Collision Resolver"]
        AI["Rule-Based AI Opponent Controller"]
        Cam["Camera Rig (Chase / Cockpit / Orbit + Shake & FOV)"]
        Actors["Procedural Cars, Driver Avatars, Instanced Spectators & Particle Pools"]
        HUD["Cached HUD & Pre-Baked Canvas 2D Minimap"]
    end

    subgraph Env["Natural Environment Engine — js/natural-environment.js"]
        SDF["Unified 3-Track EDT Distance Field & fBm Heightfield"]
        World["Terrain, Layered Mountains, Quadrant Instanced Vegetation, Sky & Clouds"]
    end

    subgraph GPU["Rendering Pipeline"]
        Three["Three.js 0.160.0 (Scene Graph, PBR Clearcoat, PMREM IBL, PCFSoftShadowMap)"]
        WebGL["WebGL & GLSL Shaders (Sky Dome, Wind Sway, Terrain Macro, 4-Tap Radial Blur)"]
    end

    Pages["GitHub Pages Static Hosting"]

    Pages --> HTML
    HTML <--> CSS
    User --> HTML
    User --> MenuUI
    User --> Core

    MenuUI <--> Storage
    MenuUI --> Audio
    MenuUI <--> State
    MenuUI --> Actors

    State --> Physics
    State --> AI
    State --> Cam
    State --> Actors
    State --> HUD
    State --> Audio

    Physics --> Actors
    AI --> Physics
    SDF --> World
    World --> Three
    Actors --> Three
    Cam --> Three
    Three --> WebGL
    WebGL --> HTML
```

### Module Communication Summary
- **`js/natural-environment.js`** loads first and exposes `window.NaturalEnv` for terrain/mountain/vegetation construction, heightfield queries (`getTerrainHeight`), road/gravel texture generation, quality scaling, and per-frame wind/cloud updates.
- **`js/threejs-race.js`** initializes the primary Three.js scene, invokes `NaturalEnv.build(...)`, constructs the active circuit, 10 cars, instanced spectators, and particle pools, and exposes a clean control surface on `window.F1Race`.
- **`js/menu-ui.js`** coordinates all menus and settings, reads/writes preferences through `window.RaceStorage`, triggers UI feedback through `window.RaceAudio`, calls `window.F1Race` methods to update race state live, and manages independent Three.js showroom renderers for the Car Garage and Driver Profile screens.

---

## Project Folder Structure

```text
F1 GRAND PRIX/
├── index.html                   # Active SPA entry point: launch intro, menus, settings, race canvas, HUD & loader
├── README.md                    # Technical project documentation
├── GEMINI.md                    # Persistent workspace development rule (mandatory README sync on updates)
├── assets/
│   ├── menu-bg.svg              # Vector motorsport backdrop graphic for menu screens
│   └── screenshots/             # Live 1280x720 gameplay & UI screenshots embedded in README.md
├── css/
│   └── style.css                # Red-and-black motorsport UI, cinematic intro, light-sweep/loading animations & fullscreen
├── js/
│   ├── natural-environment.js   # Active: procedural terrain, EDT SDF, mountains, trees, grass, sky & shaders
│   ├── threejs-race.js          # Active: core Three.js engine, 3D launch intro, tracks, F1 cars, AI, physics & cameras
│   ├── menu-ui.js               # Active: launch-once intro controller, menu router, autoplay unlock, SFX, loader & showrooms
│   ├── race-audio.js            # Active: continuous lookahead music, intro/UI SFX, F1 engine & crowd synth
│   ├── race-storage.js          # Active: safe localStorage preference persistence
│   ├── babylon-webgpu.js        # Legacy/Inactive: standalone CS460 Babylon.js + WebGPU demo (not loaded)
│   ├── webgl-utils.js           # Legacy/Inactive: standalone raw WebGL shader demo (not loaded)
│   └── xtk-constellation.js     # Legacy/Inactive: standalone XTK visualization demo (not loaded)
├── ar/
│   └── ar-scene.html            # Legacy/Inactive: standalone AR.js + A-Frame marker scene (not loaded)
└── .vscode/
    └── launch.json              # Local VS Code debugging configuration
```

---

## Detailed Technical Implementation

### 6.1 Procedural F1 Car Modeling

Implemented in `getSharedCarGeos()` and `buildCar()` inside [`js/threejs-race.js`](js/threejs-race.js):

- **Lofted Aerodynamic Geometry (`buildLoftedGeo`):** Rather than assembling blocky boxes, the survival cell and drooping modern F1 nose cone (`chassisGeo`), downwash undercut sidepods (`sidepodGeoR` / `sidepodGeoL` via `mirrorGeoX`), and teardrop roll-hoop engine cover (`engineCoverGeo`) are lofted across ordered counter-clockwise cross-section rings along the car's longitudinal `+Z` axis with smooth outward vertex normals and continuous UV coordinates.
- **Sculpted Aero & Safety Details:**
  - *Front Wing:* Cambered, swept airfoil main plane plus two stacked cascade flaps (`makeAirfoilWing`), curved extruded endplates, and outer aero diveplane winglets.
  - *Rear Wing:* Spoon-profile main plane (lower center, raised outer tips), curved `TubeGeometry` swan-neck uprights, lower beam wing, curved endplates, and a **pivoting upper DRS flap** (`drsFlapPivot`) that smoothly tilts open on high-speed straights and snaps shut under braking.
  - *Cockpit & Halo:* Authentic 3D curved titanium Halo arch (`TubeGeometry` along a 7-point `CatmullRomCurve3`) meeting a central pillar, recessed cockpit tub, wing mirrors, a rotating F1 steering wheel (`steerWheelPivot`), and a `LatheGeometry` racing helmet with a wrap-around reflective visor (`SphereGeometry` centered on `+Z`).
  - *Floor, Exhaust & Suspension:* Extruded Venturi ground-effect floor with front T-tray splitter and 4-strake diffuser, central titanium exhaust pipe with throttle-responsive glowing throat, twin wastegate pipes, carbon double-wishbone A-arms, pushrods, brake ducts, glowing carbon brake rotors (`brakeDiscMat`), and painted calipers.
  - *Profiled Slick Tyres & Wheels:* Rounded-shoulder F1 tyres built via `LatheGeometry`, mapped with procedural heat-cycled rubber tread/bump maps, rotating `"APEX P-ZERO / SOFT GP"` crimson sidewall rings, concave metallic rims, and merged 5-twin Y-spoke stars (`buildYSpokeWheelGeo`).
- **Geometry Merging & Shared Reuse:** All shared geometries are tagged with `userData.sharedGeo = true` and reused across all 10 race cars and the showroom. Static same-material sub-components are merged via `mergeCarGeos()` into batched assemblies (`carCarbonStaticGeo`, `carDarkCarbonGeo`, `carSecondaryStaticGeo`, `carFrontAccentGeo`, `carRearEndplatesGeo`, `carBrakeLedsGeo`, `carExhaustGeo`, `carSidepodsGeo`, `carPrimarySolidGeo`, `carNumberPlatesGeo`), reducing each car from 127 meshes to **48 meshes** (~7,456 triangles/car, 8 shadow casters/car).
- **Materials & Real-Time Customization:** Uses `THREE.MeshPhysicalMaterial` (`clearcoat: 1.0`, `clearcoatRoughness: 0.07`, `metalness: 0.42–0.48`) paired with procedural 2×2 twill carbon-fiber albedo/bump maps and Canvas 2D body-hugging livery textures (`makeCarLiveryTexture`, `makeSidepodLiveryTexture`, `getNumberTexture`) that update live whenever the player changes colors, numbers, or stripe styles.
- **Contact Shadows & Wheel Animations:** A multi-lobe silhouette contact shadow (`getContactShadowTexture`) darkens directly beneath the floor and all four tyres, grounding each car on both track asphalt (`y = 0.070`) and the showroom turntable (`y = 0.008`). Wheels spin proportionally to physical travel distance (`distStep / wheelRadius`), front wheels steer with Ackermann bias, and the chassis exhibits subtle cornering roll and braking pitch dive.

---

### 6.2 Racing Circuit Generation

Implemented in `TRACKS`, `buildRoad()`, `carPoseAt()`, and `buildActiveTrack()` inside [`js/threejs-race.js`](js/threejs-race.js):

- **Closed Catmull-Rom Splines:** Each circuit is defined by 19 to 23 3D control waypoints interpolated with `THREE.CatmullRomCurve3(points, true, 'catmullrom', tension)`:
  - `classic` (*Grand Prix Circuit*): 19 control points, `tension = 0.55`
  - `monza` (*High-Speed Monza Bowl*): 19 control points, `tension = 0.50`
  - `technical` (*Street Hairpin Circuit*): 23 control points, `tension = 0.48`
- **Parametric Frame & Procedural Road Ribbon:** For normalized arc-length parameter $u \in [0, 1)$, the centerline point $\mathbf{P}(u)$ and unit tangent $\mathbf{T}(u) = (t_x, 0, t_z)$ define the perpendicular lateral normal in the horizontal plane:

$$\mathbf{N}(u) = \frac{(-t_z,\; 0,\; t_x)}{\sqrt{t_x^2 + t_z^2}}$$

Every road cross-section generates left and right vertices at $\mathbf{P}(u) \pm \frac{W}{2}\mathbf{N}(u)$ ($W = 20\text{ m}$, `TRACK_HALF_WIDTH = 10.0`) across `1,600` segments, assigning upward normals $(0, 1, 0)$, length-scaled UVs (`uvRepeat = round(trackLength / 16)`), and indexed quad triangles.
- **Trackside Furniture & Seamless Verges:**
  - *Gravel Runoff Shoulders:* `NaturalEnv.buildRoadShoulderMesh()` extends pebbled earth/gravel strips from `±10.15 m` to `±16.6 m` with an alpha-feathered outer edge blending into the terrain grass.
  - *Instanced Kerbs, Barriers & Fencing:* Alternating weathered red/white rumble kerbs (`±10.56 m`), galvanized Armco/TecPro barriers (`±13.35 m`), protective catch-fencing (`±13.45 m`), curvature-placed corner braking boards (`150 / 100 / 50`), apex chevrons, rubber skid marks, tyre stacks, pit-lane garages, and a 5-light start/finish gantry.
- **Lap Detection & Shared Environment:** Crossing $u \ge 1.0$ wraps $u \leftarrow u - 1$ and increments `car.lap`. Switching tracks disposes the previous `trackGroup` cleanly while retaining the shared countryside environment and grandstands.

---

### 6.3 Natural Environment Generation

Implemented in [`js/natural-environment.js`](js/natural-environment.js):

- **Deterministic Noise & Terrain Heightfield:** Uses a seeded 2D gradient noise permutation table with quintic Hermite fade $6t^5 - 15t^4 + 10t^3$, multi-octave **Fractal Brownian Motion (fBm)** for rolling pastoral hills, and **ridged multifractal noise** (`1 - |noise|`, squared) for alpine mountain ridges.
- **Unified 3-Track Euclidean Distance Field (Exact 2-Pass EDT):** At initialization, all three circuit splines (`720` samples each) plus pit-complex and grandstand footprints are rasterized onto a `320 × 320` grid covering `[-800, 800] m`. A 2-pass Felzenszwalb 1D Euclidean Distance Transform computes the exact distance $d_{\text{track}}(x, z)$ to the nearest track or structure in ~3 ms.
- **Flat Track Plateau Preservation:** Elevation is strictly clamped to $h(x, z) = 0$ for $d_{\text{track}} \le 28.5\text{ m}$, then smoothly blended upward over $28.5\text{ m} \to 96\text{ m}$ using a smoothstep envelope into gentle infield knolls (up to ~`10.6 m`), surrounding valley hills (`20–104 m`), and outer mountain shoulders. This guarantees zero terrain intersection with tracks, kerbs, barriers, buildings, or spectators across all three circuits.
- **Non-Linear Warped Terrain Mesh & Anti-Tiling Ground:** A `136 × 136` plane (`36,992` triangles) is warped via $w(u) = 1520(0.56u + 0.44u^3)$ so vertex resolution is densest near the circuits while spanning `3,040 × 3,040 m`. Vertex colors blend lush green, sun-warmed yellow-green, dry meadow ochre, woodland moss, steep-slope soil/rock, and manicured trackside verge turf, combined with a seamless wrap-safe `512 × 512` grass/bump texture and a world-space GLSL macro-noise shader hook that eliminates texture repetition.
- **Layered Distant Mountains:** Two continuous 360° annular mountain ranges (`r = 1080–1740 m` rocky pine-clad peaks and `r = 1620–2380 m` blue-grey atmospheric horizon silhouettes) frame the valley.
- **Multi-Species Instanced Vegetation & GPU Wind Sway:**
  - *Near/Midground Trees:* Broadleaf Oaks (trunk + 4 branches + 9 deformed crown lobes), European Spruces (trunk + lower stubs + 5 drooping asymmetrical frond tiers), and Poplars/Birches (pale trunk + vertical foliage plumes).
  - *Distant Forest LODs:* Up to `1,150` lightweight ~76-triangle trees clustered across distant hillsides using density noise below the alpine treeline.
  - *Ground Cover:* Up to `360` multi-lobe bushes, `780` alpha-cutout 3D roadside grass tufts, and `68` hillside rocks—every layer split into **4 spatial quadrants** with tight bounding spheres for Three.js frustum culling.
  - *GPU Wind Animation:* A vertex shader injection displaces upper foliage and grass blades in world-space wind waves via a single shared uniform (`uWindTime`).
- **Atmospheric Sky & Instanced Clouds:** A Rayleigh/Mie-inspired GLSL sky dome shader renders zenith-to-horizon gradients and a directional sun halo aligned with `sunLight`, accompanied by 30 sculpted multi-puff clouds rendered in 3 `InstancedMesh` batches.

---

### 6.4 AI Opponent Architecture

Implemented in `DRIVERS`, `DIFFICULTIES`, and `updateAICar()` inside [`js/threejs-race.js`](js/threejs-race.js). The opponent system uses **deterministic rule-based AI** (not machine learning), giving predictable, fair, and tunable racing behavior:

- **Individual Driver Profiles:** Each of the 9 AI drivers carries distinct multipliers for `speed`, `accel`, `braking`, `cornering`, `aggression`, `reaction`, `defense`, and preferred `lineBias`.
- **Multi-Horizon Curvature Lookahead:** Every frame, each AI car samples spline tangents at meter-normalized distances ahead (`28 m` near, `62 m` mid, `102 m` far), computes angular deflection $\theta = \arccos(\mathbf{T}_0 \cdot \mathbf{T}_{\text{ahead}})$, and derives an effective corner speed cap while detecting corner exits to fire back onto throttle early.
- **Curvature-Aware Racing Line:** Sets up wide on corner entry (`turnEntry`), clips the inside apex through the turn (`turnNow`), and varies straight-line positioning smoothly.
- **Traffic Awareness, Slipstreaming & Defending:** Scans all active opponents within `46 m` ahead and `24 m` behind to check left/right side clearance, select an open passing lane (`overtakeSide`), gain a subtle aerodynamic slipstream boost (`+0.024`) when drafting on straights, lift smoothly if boxed in, or hold a clean inside defensive line when threatened from behind.

```mermaid
flowchart TD
    Start["updateAICar(car, diff, dt)"] --> Lookahead["Sample Track Tangents at +28m, +62m, +102m"]
    Lookahead --> Curv["Compute Corner Angles & Corner-Exit Acceleration Factor"]
    Curv --> SpeedCap["Calculate Target Speed (Driver Pace × Difficulty × Corner Cap)"]
    SpeedCap --> Traffic["Scan Active Cars Ahead (<46m), Beside (<8.5m) & Behind (<24m)"]
    Traffic --> Line["Compute Ideal Racing Line (Wide Entry → Inside Apex)"]
    Line --> Blocker{"Faster Than Car Ahead?"}
    Blocker -->|Yes| Pass["Pick Open Side (Left/Right Room) & Set Overtake Offset"]
    Pass --> Draft{"On Straight & Drafting (5.8m–28m)?"}
    Draft -->|Yes| Slip["Apply Slipstream Speed Bonus"]
    Draft -->|No| Boxed{"Boxed In (<10.2m)?"}
    Slip --> Boxed
    Boxed -->|Yes| Lift["Match/Lift Speed to Avoid Rear-End"]
    Boxed -->|No| Move
    Blocker -->|No| Threat{"Faster Threat Behind & Defense Enabled?"}
    Threat -->|Yes| Defend["Blend Toward Defensive Inside Line"]
    Threat -->|No| Move
    Lift --> Move
    Defend --> Move["Apply Delta-Time Accel / Braking & Smooth Lateral Steering"]
```

---

### 6.5 Racing Physics and Collision Detection

Implemented in `animate()` and `handleCollisions()` inside [`js/threejs-race.js`](js/threejs-race.js). The vehicle dynamics use a **custom spline-constrained arcade physics model** tailored for responsive browser racing (rather than a rigid-body tyre-force simulator):

- **Spline-Space Vehicle Coordinates:** Each car is tracked by longitudinal spline progress $u \in [0, 1)$ and lateral offset $d \in [-11.4, +11.4]\text{ m}$, mapped to world position $(x, z) = \mathbf{P}(u) + d\,\mathbf{N}(u)$ and heading $\psi = \text{atan2}(t_x, t_z)$.
- **Longitudinal Dynamics (Delta-Time Scaled, $s = 60\,\Delta t$):**

$$v_{t+1} = \text{clamp}\!\Big(v_t + \big(a_{\text{throttle}} - a_{\text{brake}} - 0.0022\,v_t - 0.0005 - d_{\text{grass}}\big)\cdot s,\; 0,\; v_{\max}\Big)$$

where off-track drag $d_{\text{grass}}$ activates when $|d| > 9.0\text{ m}$ (`OFF_TRACK_EDGE`) and scales by difficulty (`0.0022` Easy, `0.0038` Medium, `0.0052` Hard).
- **Lateral Steering, Centrifugal Cornering Load & Barriers:** Steering updates $d \leftarrow d + x_{\text{in}}\cdot v\cdot 0.56\cdot s$. In sharp corners at speed, outward centrifugal drift scales quadratically with speed ratio $(v / v_{\max})^2$ and difficulty (`playerCentrifugal`: `0.22` Easy, `0.75` Medium, `1.70` Hard). Contact with safety barriers ($|d| \ge 11.4\text{ m}$) clamps offset, sheds 10% speed, triggers camera shake, metallic sparks, and collision audio.
- **Two-Pass Car-to-Car Collision Resolution (`handleCollisions`):**
  - Tests pairwise bounding overlap in track-aligned space: longitudinal clearance `MIN_CAR_LONG = 5.1 m` and lateral clearance `MIN_CAR_LAT = 2.25 m`.
  - Resolves along the minimum normalized penetration axis (`normLong` vs `normLat`) using velocity-bounded separation steps (`3.5 * dt` longitudinal, `4.2 * dt` lateral) across **two solver passes**, then immediately re-syncs car meshes in the same frame to prevent multi-car pileup flicker or teleportation.
  - Triggers sparks, hit cooldown (`0.45 s`), subtle camera shake, and impact sound on player contact.

---

### 6.6 Driver and Spectator Modeling

- **Stylized 3D Driver Avatars (`buildDriverAvatar` in [`js/threejs-race.js`](js/threejs-race.js)):** Built from tapered athletic torsos, hip bases, FIA belted waists, rounded shoulders with extraction-strap epaulettes, carbon-fiber HANS collars, articulated forearms and racing gloves, and `LatheGeometry` helmets with wrap-around mirror visors. Four distinct variants (*Classic Aero*, *Stealth Carbon*, *Neon Striker*, *Gold Champion*) use custom procedural Nomex suit and helmet livery textures, unique visor tints, and distinct helmet aero fins/wings. The Driver Profile showroom in [`js/menu-ui.js`](js/menu-ui.js) presents the avatar on a rotating studio turntable with lightweight idle breathing, head scanning, and relaxed arm sway.
- **Instanced Spectators & Grandstands (`buildGrandstand`, `initSpectatorRenderer`, `updateSpectators` in [`js/threejs-race.js`](js/threejs-race.js)):**
  - All spectators (up to `188` active on High) share **10 `InstancedMesh` layers**: tapered legs L/R, procedural jersey torsos, oval heads with varied skin tones, merged caps with front visors, wrap-around sunglasses, jersey-matched arms L/R, handheld waving flags, and aloft `"GO APEX GP!"` cheer banners.
  - Main stadium grandstands and compact trackside stands include retaining plinths, concrete tiers with colored bench strips, safety railings, aisles, steel roof trusses, floodlight masts, and fascia banners, populated with a realistic mix of seated (bent-leg) and standing fans. Seven staggered trackside clusters stand safely behind catch-fencing, grounded via `NaturalEnv.getTerrainHeight(x, z)`.
  - Fans perform randomized animations (`clap`, `wave`, `raise`, `jump`, `banner`, and relaxed idle sway), **turn their heads to track passing cars within `115 m`**, and erupt during overtakes, race start, and finish celebrations.

---

### 6.7 Rendering and Shader Programming

The rendering pipeline combines Three.js physically based rendering with custom GLSL shaders:

```mermaid
flowchart LR
    Scene["Three.js Scene Graph (Terrain, Mountains, Instanced Trees/Crowd, 10 Cars, Sky)"]
    Shadow["Shadow Pass (sunLight 2048/1024 PCFSoftShadowMap, ±92m Player Window)"]
    PBR["Main WebGL Render Pass (ACESFilmic Tone Mapping, sRGB, PMREM IBL, FogExp2)"]
    CustomGLSL["Custom GLSL Hooks (Sky Dome Shader, Terrain Macro Noise, GPU Wind Sway)"]
    Check{"Speed > 62% & Med/High?"}
    FBO["Offscreen WebGLRenderTarget (postTarget)"]
    Blur["4-Tap GLSL Radial Motion Blur & Subtle Vignette"]
    Screen["Browser Viewport Canvas"]

    Scene --> Shadow
    Shadow --> PBR
    CustomGLSL --> PBR
    PBR --> Check
    Check -->|No| Screen
    Check -->|Yes| FBO
    FBO --> Blur
    Blur --> Screen
```

- **Lighting, Shadows & Reflections:** Angled golden-white directional sunlight (`sunLight`, `intensity: 2.15`) tracking the player with a tight `±92 m` `PCFSoftShadowMap` frustum, balanced by a sky-to-meadow `HemisphereLight`, cool sky fill light, exponential horizon-matched `THREE.FogExp2`, `ACESFilmicToneMapping` (`exposure: 1.04`), and per-renderer `PMREMGenerator` sky/studio environment maps.
- **Custom GLSL Shaders:**
  1. *Atmospheric Sky Dome (`ShaderMaterial`):* Rayleigh/Mie-inspired gradient with horizon haze and sun glow/disc aligned to `SUN_DIR`.
  2. *Terrain Macro Anti-Tiling (`onBeforeCompile`):* Dual-frequency world-space fragment noise (`vEnvWorldPos.xz`) modulating terrain albedo to remove visible tiling across distant hills.
  3. *GPU Vegetation Wind Sway (`onBeforeCompile`):* Height-weighted multi-sine vertex displacement in world space across tree canopies, bushes, and grass tufts.
  4. *Radial Motion Blur (`ShaderMaterial`):* Fast 4-tap radial blur and subtle edge vignette triggered smoothly above 62% top speed on Medium and High quality.

---

### 6.8 Camera Architecture

Implemented in `animate()` and `resetCarsToGrid()` inside [`js/threejs-race.js`](js/threejs-race.js):

| Camera Mode | Position / Offset | Field of View | Behavior |
| :--- | :--- | :--- | :--- |
| **Chase (Default)** | Distance `5.5 → 5.05`, Height `2.48 → 2.34` behind car | `58° → 66°` | Frame-rate-independent exponential smoothing (`posRate = 12.2`, `lookRate = 14.5`), forward look-ahead (`11.5`), subtle corner banking (`0.11`), collision shake (capped at `0.22`) |
| **Cockpit** | Inside halo (`+0.25` forward, `y = 1.22`) | `74° → 84°` | High-responsiveness first-person tracking (`posRate = 18.0`, `lookRate = 20.0`) with subtle steering roll |
| **Orbit** | Revolving `20 m` radius at `y = 11.5` | `60°` | Panoramic view showcasing the car, pack, grandstands, and countryside terrain |
| **Countdown Sweep** | Sweeps `13.5 → 5.5` over `3.4 s` | `54° → 58°` | Smooth Hermite-eased arc around the starting grid transitioning seamlessly into Chase view at lights out |

Recent chase-camera tuning moved the camera ~25% closer (`7.4 → 5.5`), lowered camera height (`2.95 → 2.48`), tightened high-speed FOV (`62°–76° → 58°–66°`), and increased tracking responsiveness (`9.5 → 12.2`) so the player's car appears prominent while maintaining clear road visibility ahead.

---

### 6.9 Audio Engine and Interactive UI Animations

Implemented in [`js/race-audio.js`](js/race-audio.js), [`js/menu-ui.js`](js/menu-ui.js), and [`css/style.css`](css/style.css) using a single centralized **Web Audio API** `AudioContext` with zero external audio files:

```mermaid
flowchart LR
    subgraph Sources["Procedural Sound Sources"]
        Seq["128-Step Lookahead Motorsport Sequencer (Kick, Snare, Hat, Bass, Pad, Arp, Lead)"]
        EngOsc["F1 V6 Engine Oscillators (Sawtooth + Triangle + Sine)"]
        Noise["Shared White-Noise Buffer"]
        UISfx["Racing UI & Event SFX (Hover, Click, Start Rev, Track/Car, Back, Beeps, Fanfare)"]
    end

    subgraph Shaping["Filters, Ducking & Dynamic Modulation"]
        MusicShape["Warm Lowpass + Dynamic Ducking Gain (Menu 0.28 / Live Race 0.145)"]
        EngLP["Dynamic Lowpass Filter (RPM + Throttle)"]
        ScreechBP["Bandpass / Lowpass (Brake Screech & Gravel)"]
        WindBP["Bandpass Filter (High-Speed Aero Rush)"]
        CrowdBP["3-Band Crowd Synth (540Hz Roar + 1280Hz Voices + 2450Hz Applause)"]
    end

    subgraph Buses["Independent Volume Buses"]
        MusicBus["Music Bus (volMusic + Toggle)"]
        EngineBus["Engine Bus (volEngine)"]
        EnvBus["Environment & SFX Bus (volEnv)"]
    end

    Master["Master Gain (Mute Toggle)"] --> Dest["Single AudioContext Destination"]

    Seq --> MusicShape --> MusicBus
    EngOsc --> EngLP --> EngineBus
    UISfx --> EngineBus
    UISfx --> EnvBus
    Noise --> ScreechBP --> EnvBus
    Noise --> WindBP --> EnvBus
    Noise --> CrowdBP --> EnvBus

    MusicBus --> Master
    EngineBus --> Master
    EnvBus --> Master
```

- **Continuous Background Music Architecture:** A single centralized lookahead sequencer (`126 BPM`, `16th`-note grid, `128`-step / 8-bar A/B cycle in D minor: `Dm → Bb → C → Am/A`) schedules electronic percussion (kick, snare, hi-hats), a rolling sawtooth+sub racing bassline, swelling detuned cinematic pad chords, a 16th-note pulse arpeggio, and a B-section lead motif directly onto `ctx.currentTime` (`140 ms` lookahead, `35 ms` tick, with automatic tab-throttle recovery). `startMusic()` is strictly idempotent and never resets phase or overlaps timers, so the exact same track plays gaplessly across all nine screens (*Main Menu*, *Track Selection*, *Car Customization*, *Driver Selection*, *Difficulty*, *Settings*, *Pause Menu*, *Live Racing*, and *Race Results*).
- **Browser Autoplay Handling & Gameplay Ducking:** On `DOMContentLoaded`, `RaceAudio.tryAutoplay()` attempts immediate playback; if the browser's autoplay policy suspends the `AudioContext`, a single auto-removing gesture listener (`pointerdown`, `keydown`, `touchstart`) in [`js/menu-ui.js`](js/menu-ui.js) unlocks and starts the soundtrack seamlessly on the first interaction without duplicating contexts or listeners. During active driving (`musicContext === 'race'`), `musicGain` smoothly ducks from `0.28` to `0.145` so engine harmonics, gear shifts, tyre screech, and cheering crowds remain clear, then smoothly rises back in menus, pause, and race results.
- **Racing-Themed UI Sound Effects:** Routed through a single delegated `pointerover` hover listener and targeted button/card handlers with short cooldown guards so audio stays subtle and responsive:

| UI Trigger | Method | Sound Design |
| :--- | :--- | :--- |
| **Button / Card Hover** | `playHover()` | Subtle crisp telemetry sine blip (`1240 → 1520 Hz`, `32 ms`, `48 ms` cooldown) |
| **Standard Button Click** | `playClick()` | Clean confirmation triangle pluck (`720 → 1060 Hz`) + micro mechanical transient |
| **Start / Restart Race** | `playStartRace()` | Multi-harmonic F1 engine rev sweep (`105 → 340 → 215 Hz`) + cinematic sub-bass launch drop |
| **Track / Avatar / Difficulty Select** | `playTrackSelect()` | Crisp ascending fifth motorsport telemetry chime (`D5 → A5`) |
| **Car Livery / Stripe / Reset** | `playCarSelect()` | Brief filtered throttle blip (`145 → 295 → 175 Hz`) + paddock switch click |
| **Back / Done / Exit to Menu** | `playBack()` | Smooth descending UI transition tone (`640 → 380 Hz`) |
| **Intro Engine Ignition / Fly-By / Logo** | `playIntroIgnition()`, `playIntroFlyby()`, `playIntroLogoHit()` | V6 twin-blip startup rev, high-speed Doppler pack pass + wind rush, and sub-bass logo impact chord |
| **Quit Game Power-Down** | `playShutdown()` | Smooth descending cockpit power-down tone (`480 → 140 Hz` + sub fade) before `RaceAudio.shutdown()` halts all music and suspends the `AudioContext` |
| **Race Completion** | `playCelebration()` | Checkered-flag D-major synth fanfare (`D5–F#5–A5–D6`) + stadium crowd roar surge |

- **Dynamic Engine & Event-Synchronized Crowd Cheering:** Engine pitch and low-pass cutoff track vehicle speed ratio, gear wrap, and throttle input with upshift/downshift pitch pops (`playGearShift`). `setCrowdLevel()` and `triggerCrowdCheer()` modulate the 3-band crowd synthesizer organically during grandstand fly-bys, overtakes, race launch ("GO!"), and finish celebrations. All audio buses persist via `RaceStorage` and continue seamlessly across Fullscreen transitions.
- **Real-Time 3D Cinematic Launch Intro (`startIntro` / `renderCinematicIntro` / `startLaunchIntro`):** Plays once per game launch (`introHasPlayed` guard) over `7.0 seconds` directly on the primary Three.js scene (`#screen-race.intro-mode` with gameplay HUD hidden and `#screen-intro` overlaid)—avoiding extra WebGL contexts or video assets:
  1. **Act 1 (`0.0–1.85 s`) — Grid Ignition:** Low hero camera orbit around the player's customized F1 car on the starting grid with pulsing exhaust glow, engine vibration micro-shake, and `playIntroIgnition()`.
  2. **Act 2 (`1.85–3.70 s`) — Full Grid Launch:** 10-car pack launches with tyre smoke and active DRS as a low trackside pan cranes upward across the circuit and countryside hills alongside `playIntroFlyby()`.
  3. **Act 3 (`3.70–5.35 s`) — 320 km/h Apex Battle:** Ultra-close banked wheel-level chase camera during a high-speed overtake with sparks, gear-shift bark, radial speed glow, and real GPU **4-tap radial motion blur** (`postMaterial`).
  4. **Act 4 (`5.35–7.00 s`) — Animated Logo Reveal:** Sweeping aerial pullback as **"F1 GRAND PRIX"** reveals with skewed racing bars, diagonal light-beam sweep (`introLogoSweep`), and `playIntroLogoHit()`, then transitions smoothly into the post-intro loading screen (restoring the pristine starting grid via `stopIntro()` behind the opaque loader). Includes a **Skip Intro** button (`Esc` / `Space` / `Enter`), widescreen cinema bars, sunlit lens flare sweep, default Fullscreen Mode on first interaction (`#intro-audio-hint` prompts `"Tap anywhere for Fullscreen & Sound"` when awaiting a browser gesture), `prefers-reduced-motion` handling, and graceful fallback if audio or fullscreen is restricted by the browser.
- **Interactive Motorsport UI Animations & Racing Loading Overlay:** [`css/style.css`](css/style.css) uses strictly GPU-composited `transform` and `opacity` rules—diagonal racing light-sweep hover shimmers (`racingLightSweep`), subtle red motorsport hover glows, tactile `:active` click press scaling (`scale(0.97)`), animated red accent bars on `.selected` cards, smooth cubic-bezier screen/modal transitions, and `@media (prefers-reduced-motion: reduce)` fallbacks.
  - **Cinematic Post-Intro & Race Loading Screen (`#race-loader` / `showLoadingTransition` / `preloadGameAssets`):** Runs immediately after the intro finishes **and** whenever the user skips the intro (`LOADING F1 GRAND PRIX...`, ~2.4 seconds if assets are ready), as well as when starting a race (`PREPARING YOUR RACE...`, ~1.5 seconds) or returning to the Main Menu (`RETURNING TO MENU...`, ~1.5 seconds). Renders a stylized side-profile inline SVG F1 car with spinning slick wheels and pulsing exhaust glow, six staggered horizontal speed lines, scrolling kerb dashes, a GPU-scaled (`scaleX`) gradient progress bar, and a synchronized live `0%–100%` telemetry percentage counter (`#loader-pct`). During the post-intro boot sequence, `preloadGameAssets()` preloads `assets/menu-bg.svg`, awaits font readiness, and pre-warms all three circuit preview splines (`classic`, `monza`, `technical`) and WebGL viewport sizing in staggered micro-slices so the Main Menu and selectors open instantaneously. All CSS animations and the progress `requestAnimationFrame` loop terminate automatically when hidden (`visibility: hidden`), Fullscreen Mode and continuous background music remain uninterrupted throughout, and the fixed full-viewport overlay (`z-index: 120`) supports both windowed and Fullscreen modes cleanly.

---

### 6.10 Game State and Execution Flow

The race engine runs on a continuous `requestAnimationFrame()` loop using delta-time (`dt = Math.min(clock.getDelta(), 0.05)`) so vehicle speeds, AI reactions, animations, and camera smoothing remain consistent across monitor refresh rates.

```mermaid
flowchart TD
    Init["DOMContentLoaded: init() Scene, NaturalEnv, Track, 10 Cars & Audio"] --> Load["RaceStorage.load() Saved Preferences"]
    Load --> LaunchGate["Click to Launch Gate (Hides Initial Menu; Single Click Activates Fullscreen + Audio)"]
    LaunchGate --> Intro["Cinematic 3D Launch Intro (7s, Once Per Launch / Skip Intro)"]
    Intro --> BootLoader["Cinematic Loading Screen (LOADING F1 GRAND PRIX... 0%–100% + Asset Preload)"]
    BootLoader --> Menu["Main Menu (screen-menu)"]
    Menu --> Config["Optional Sub-Screens (Track / Car Showroom / Driver Profile / Difficulty / Settings)"]
    Config --> Menu
    Menu --> QuitConfirm{"Quit Game Confirmed?"}
    QuitConfirm -->|Cancel| Menu
    QuitConfirm -->|Quit| Shutdown["Save Prefs & Records, Stop Audio/RAF/WebGL, Exit Fullscreen, Close Tab or Show Shutdown Screen (Relaunch Game)"]
    Shutdown -->|Relaunch| Init
    Menu --> LoaderStart["Racing Loading Overlay (PREPARING YOUR RACE...)"]
    LoaderStart --> Start["Start Race: Reset Grid & 5 Red Starting Lights Countdown"]
    Start --> Loop["requestAnimationFrame Real-Time Race Loop (Delta-Time dt)"]
    Loop --> Step["Update Input, Player & AI Physics, 2-Pass Collisions, Car/Crowd/Env Animations, Audio, Camera, HUD & WebGL Render"]
    Step --> Pause{"Paused?"}
    Pause -->|Yes| PauseUI["Pause Overlay (Resume / Restart / Camera / Settings / Fullscreen / Exit)"]
    PauseUI -->|Resume| Loop
    PauseUI -->|Exit| LoaderQuit["Racing Loading Overlay (RETURNING TO MENU...)"]
    LoaderQuit --> Menu
    Pause -->|No| Fin{"Player Completed Total Laps?"}
    Fin -->|No| Loop
    Fin -->|Yes| Celebrate["Checkered Flag, Confetti, Crowd Roar & Results Overlay"]
    Celebrate -->|Race Again| Start
    Celebrate -->|Main Menu| LoaderQuit
```

---

## Computer Graphics Concepts Applied

| Computer Graphics Concept | Practical Implementation in F1 Grand Prix |
| :--- | :--- |
| **Procedural 3D Modeling** | Lofted F1 monocoque/sidepods, revolved `LatheGeometry` tyres & helmets, extruded wings/floor/shark fin, branching multi-species trees, and sculpted mountain rings |
| **Geometric Transformations** | Per-frame car translation/heading/roll/pitch, wheel spin, Ackermann steering pivots, DRS flap rotation, and matrix composition for instanced meshes |
| **Hierarchical Modeling** | Nested `THREE.Group` rigs: Car → Wheel Steering Pivot → Wheel Spin Group; Car → DRS Flap Pivot; Driver → Upper Body → Head Pivot & Arm → Forearm → Glove |
| **Parametric Curves** | Closed `CatmullRomCurve3` splines for all three racing circuits, 3D Halo tube path, and swan-neck rear wing uprights |
| **Procedural Mesh Generation** | Custom `BufferGeometry` builders generating vertex positions, outward normals, UVs, vertex colors, and index buffers for roads, gravel verges, terrain, and mountains |
| **Vertex & Fragment Shaders (GLSL)** | Atmospheric Rayleigh/Mie sky dome, 4-tap radial motion blur, GPU wind-sway vertex shader injection, and world-space terrain macro-noise fragment injection |
| **Texture Mapping** | Runtime Canvas 2D albedo, bump, roughness, alpha-cutout, livery, number badge, and contact shadow textures with sRGB color space and anisotropic filtering |
| **Lighting & Shading** | `MeshPhysicalMaterial` metallic clearcoat paints, matte Nomex fabrics, directional sunlight, hemisphere meadow bounce, and fill lighting with `ACESFilmicToneMapping` |
| **Perspective Projection** | `PerspectiveCamera` with speed-dependent dynamic FOV (`58°–66°` Chase, `74°–84°` Cockpit) and automatic aspect ratio recalculation on resize/fullscreen |
| **Camera Transformations** | Exponentially damped chase/cockpit/orbit camera interpolation, look-ahead targeting, corner banking, collision shake, and countdown grid sweep |
| **Environment Mapping (IBL)** | `THREE.PMREMGenerator` prefiltered radiance maps built from the outdoor sky dome (for racing) and studio softbox light-bars (for Car & Driver showrooms) |
| **Shadow Mapping** | Player-tracking `PCFSoftShadowMap` directional sunlight (`2048×2048` High / `1024×1024` Medium) plus multi-lobe ambient occlusion car contact shadows |
| **Particle Systems** | Pre-allocated object pools for braking tyre smoke, off-track gravel dust, velocity-aligned collision sparks, and finish-line confetti |
| **Real-Time Animation** | Delta-time wheel rotation, active DRS flaps, glowing brake rotors, waving cloth flags, drifting clouds, showroom breathing/head-scan idle, and crowd cheering/head-tracking |
| **GPU Instancing** | `THREE.InstancedMesh` batching for kerbs, barriers, catch-fencing, skid marks, tyre stacks, trees, hillside forests, bushes, grass tufts, clouds, and all 10 spectator body layers |
| **Level of Detail (LOD)** | High-detail branching near trees vs. 76-triangle distant hillside LOD forest masses; 60 Hz / 20 Hz / 6 Hz distance-throttled spectator animations; quality-scaled counts |
| **Frustum Culling** | Spatial 4-quadrant splitting of instanced vegetation with tightly computed `boundingSphere` bounds so off-screen quadrants are automatically skipped by Three.js |

---

## Performance Optimization

To sustain smooth real-time rendering on typical laptops while preserving full visual fidelity, the following optimizations are built directly into the engine:

- **Static Car Geometry Batching & Shadow Pruning:** Merging static same-material car sub-components inside `getSharedCarGeos()` reduced per-car draw calls from **127 → 48** (eliminating ~790 draw calls across a 10-car grid) and restricted car shadow casting to the 8 primary silhouette meshes per car.
- **Shared Geometries, Textures & Safe Disposal:** Shared geometries (`userData.sharedGeo`) and shared procedural textures (`userData.sharedTex`) are reused across all vehicles, tracks, and showrooms, while per-livery resources are cleanly disposed on car/track rebuilds via `disposeGroupResources()`.
- **GPU Instancing & 4-Quadrant Frustum Culling:** Thousands of environmental objects (trees, forest LODs, bushes, grass, rocks, clouds, kerbs, barriers, fences, spectators) render in minimal instanced draw calls, with vegetation split into four spatial quadrants for automatic frustum culling.
- **Distance-Based Spectator & Flag Throttling:** Spectators update at 60 Hz within `95 m`, 20 Hz between `95–235 m`, and 6 Hz beyond `235 m`; trackside flags animate at 30 Hz only within `140 m` of the player; high-altitude clouds upload matrices at 20 Hz.
- **Shadow & Terrain Efficiency:** Warped `136 × 136` terrain mesh (`36,992` tris), canopy-only tree shadow casting (cutting tree shadow passes in half), and a tight `±92 m` player-centered shadow frustum.
- **Pre-Baked Minimap, Cached HUD & Zero-GC Hot Loop:** Static minimap track outlines are pre-rendered once per track onto an offscreen canvas and updated with car dots at 30 Hz (eliminating ~8,460 spline `getPointAt()` lookups/sec); HUD DOM nodes are cached and dirty-checked; scratch vectors/objects avoid per-frame garbage collection; particle pools recycle pre-created meshes.
- **Idle Showroom Loop Termination:** Car and Driver showroom `requestAnimationFrame` loops are canceled immediately when navigating away from those screens so zero background rendering runs during gameplay.
- **Optimized Motion Blur & Smooth Adaptive Resolution Scaling:** High-speed radial blur uses a fast 4-tap shader with an `0.85×` FBO on large displays (`> 1600 px`). If rolling frame rate drops below 50 FPS during racing, `adaptiveScale` smoothly steps rendering resolution down (minimum `0.72×`) and gently restores toward `1.0×` once FPS holds at or above 57 FPS.

### Graphics Quality Preset Comparison (Actual Configuration Values)

| Setting | Low | Medium | High |
| :--- | :--- | :--- | :--- |
| **Base Pixel Ratio Cap (`baseQualityDpr`)** | `1.0×` | `1.25×` | `1.55×` (max `2560×1440`) |
| **Dynamic Shadows (`PCFSoftShadowMap`)** | Off (contact shadows stay on) | On (`1024 × 1024`) | On (`2048 × 2048`) |
| **Tree Canopy Shadow Casting** | Off | Off | On |
| **Terrain / Asphalt Bump Detail** | `0.0` / `0.0` | `0.24` / `0.06` | `0.36` / `0.09` |
| **Environment Reflection Intensity (`envMapIntensity`)** | `0.45` | `1.05` | `1.40` |
| **Detailed Trees & Distant Forest Density** | `45%` / `38%` | `78%` / `72%` | `100%` / `100%` |
| **Roadside Bushes & Waving Grass Tufts** | `30%` / Off | `68%` / `55%` | `100%` / `100%` |
| **Active Spectators (Near-Track Prioritized)** | `102` (no sunglasses/banners) | `146` | `188` |
| **High-Speed 4-Tap Radial Motion Blur** | Off | On (`speed > 62%`) | On (`speed > 62%`) |
| **Tyre Smoke / Dust Spawn Interval** | `85 ms` / `95 ms` | `45 ms` / `55 ms` | `32 ms` / `42 ms` |

*(You can inspect live FPS, resolution, draw calls, triangle counts, pixel ratio, and `adaptiveScale` on your own hardware at any time by calling `window.F1Race.getPerfStats()` in the browser DevTools Console.)*

---

## Game Controls

| Control / Input | Action |
| :--- | :--- |
| **`W`** or **`↑` (Up Arrow)** | Accelerate / Throttle |
| **`S`** or **`↓` (Down Arrow)** | Brake / Decelerate |
| **`A`** or **`←` (Left Arrow)** | Steer Left |
| **`D`** or **`→` (Right Arrow)** | Steer Right |
| **Virtual Joystick** *(bottom-right, touch & mouse)* | Analog throttle (up), brake (down), and steering (left/right) with dead-zone and smoothing |
| **`Esc`** / **`Space`** / **`Enter`** *(during Launch Intro)* or **`Skip Intro →`** | Skip the 7-second cinematic intro directly to the Main Menu |
| **`Esc`** or **`⏸ Pause` button** *(during Race)* | Pause / Resume active race (also exits browser fullscreen when active) |
| **Camera Selector** *(Settings or Pause Menu)* | Switch between **Chase**, **Cockpit**, and **Orbit** views |
| **Fullscreen Toggle** *(Settings)* / **`⛶ Fullscreen`** *(Pause Menu)* | Enter or exit full-application Fullscreen Mode |
| **Mouse / Touch Drag** *(Car & Driver Showrooms)* | Rotate and inspect the 3D F1 car or stylized driver avatar |

---

## Installation and Local Setup

No build tools, package managers, or backend servers are required.

### 1. Clone the Repository
```bash
git clone https://github.com/rajkumarkannan2603/CS460-Final-Project.git
cd CS460-Final-Project
```

### 2. Start a Local HTTP Server
Using Python 3:
```bash
python -m http.server 8000
```
*(Or using Node.js: `npx serve .`)*

### 3. Open in Browser
Navigate to:
```text
http://localhost:8000/index.html
```

### Requirements & Compatibility
- **Browser:** Any modern desktop or mobile browser supporting WebGL, ES6, Web Audio API, and Fullscreen API (Chrome, Edge, Firefox, Safari).
- **Network Dependency:** An internet connection is required on first load to fetch **Three.js `0.160.0`** from `cdnjs.cloudflare.com`. All textures, 3D geometries, and sounds are generated locally in the browser.

---

## Technical Challenges and Solutions

| Technical Challenge | Root Cause | Implemented Solution |
| :--- | :--- | :--- |
| **AI Car Collision Flickering** | Single-pass collision corrections or unconstrained separation caused cars in multi-car packs to oscillate and teleport between frames. | Implemented a damped **2-pass pairwise solver** in track-aligned space that resolves along the minimum normalized penetration axis with `dt`-capped steps and immediately re-syncs affected car meshes within the same frame. |
| **Chase Camera Distance & Feel** | The original chase camera (`dist = 7.4`, `FOV 62°–76°`) made the player's car look small and overly pulled back at high speeds. | Tuned the chase rig ~25% closer (`dist = 5.5 → 5.05`, `height = 2.48 → 2.34`), tightened FOV (`58°–66°`), increased damping responsiveness (`12.2` / `14.5`), and aligned the countdown sweep handoff to eliminate transition jumps. |
| **Gameplay Lag After Graphics Upgrade** | Rendering 127 separate meshes per car (~1,270 car draw calls), 4K fullscreen offscreen blur buffers, 141 spline minimap lookups per frame, and hidden showroom RAF loops created CPU/GPU bottlenecks. | Merged static car assemblies into shared geometries (**48 meshes/car**), pre-baked the minimap canvas, cached and dirty-checked HUD DOM writes, stopped hidden showroom RAF loops, pruned distant shadow casters, and added smooth adaptive resolution scaling. |
| **Shared Terrain Across Three Circuits** | Procedurally displaced hills could easily clip through roads, kerbs, pit buildings, or grandstands when switching among three different circuit layouts. | Built a deterministic **2-pass Felzenszwalb Euclidean Distance Transform (`320×320` SDF)** across all three circuit splines and grandstand pads simultaneously, guaranteeing a strictly flat `y = 0` plateau around every track and structure with smooth outward hill ramps. |
| **Spectator Rendering Performance** | Animating hundreds of multi-part 3D human characters individually every frame would overwhelm draw calls and CPU matrix updates. | Consolidated all crowd anatomy into **10 `InstancedMesh` layers** with distance-throttled animation rates (60 Hz near, 20 Hz mid, 6 Hz far) and quality-based LOD prioritizing near-track spectators. |
| **Initial Main Menu Flash (Launch Sequence Bug)** | Having `class="screen active"` on `#screen-menu` in initial HTML caused browsers (especially over GitHub Pages CDN latency) to render the Main Menu before Three.js and the cinematic intro initialized. | Removed `.active` from `#screen-menu` in initial HTML and mounted `#launch-gate` (`class="launch-gate active"`) on first paint so the strict launch order **Click to Launch → 3D Intro → Loading Screen (`0%–100%`) → Main Menu** executes cleanly without any premature menu flash. |
| **Fullscreen Layout & Launch Restrictions** | Entering fullscreen only on the race canvas hid menus/overlays, and all modern browsers block automatic `requestFullscreen()` on page load without a synchronous user click/keydown gesture. | Consolidated fullscreen handling into a single authoritative controller on `document.documentElement` (`threejs-race.js`) with default `settings.fullscreen = true`, a cinematic **"Click to Launch"** gate (`#launch-gate`) that activates Fullscreen, Web Audio, and the 3D Intro in one click, persistent fullscreen across intro/loading/menus/gameplay, real-time Settings & Pause sync, `Esc` exit support, graceful fallback when restricted, and multi-pass `onResize()` / showroom resizing. |
| **Continuous Audio & Autoplay Restrictions** | Modern browsers block unprompted Web Audio on initial load, while naive `setInterval` loops drift, gap, or restart when switching screens. | Built a single-`AudioContext` Web Audio clock lookahead sequencer (`128`-step cycle) with idempotent `startMusic()`, single-click unlock via `#launch-gate` + auto-removing gesture fallback, and smooth volume ducking between menus and active racing. |
| **Unwanted Horizontal & Vertical Scrollbars** | Scaling `.menu-backdrop.dim` (`scale(1.03)`) inside transformed `.screen` scroll containers forced 103% horizontal/vertical overflow on every sub-screen, while stacked single-column Settings rows and fixed 390 px showroom canvas heights exceeded 720p/768p viewports. | Locked `html, body` and `.screen` to `100% × 100dvh` with `overflow: hidden`, removed `scale(1.03)` from `.menu-backdrop.dim`, converted `.sub-screen` / `.sub-shell` and modal popups into viewport-bounded flex containers (`max-height: 100%`) with responsive `clamp()` sizing, refactored Settings into a responsive 2-column grid, and confined internal scrolling strictly to inner content bodies on small/mobile viewports—verified across all 9 screens at `1920×1080`, `1366×768`, `1280×720`, and `390×844`. |
| **GitHub Pages Stale Browser Cache** | After deploying updated JS/CSS builds to GitHub Pages, browsers frequently served older cached scripts. | Added explicit cache-busting query version parameters (`css/style.css?v=13`, scripts `?v=11`) to the stylesheet and all script tags in `index.html`. |

---

## Future Enhancements

The following capabilities are **not currently implemented** and represent potential future expansions:

- **Online Multiplayer:** Real-time WebSocket / WebRTC lobby racing with state synchronization.
- **Additional Racing Circuits:** Night street circuits, elevation-changing tracks (real 3D banking and hills on the racing surface), and custom track editor support.
- **Dynamic Weather & Time-of-Day:** Rain particles, wet-track specular reflections, puddles, and sunset/night floodlit racing modes.
- **Pit-Stop Mechanics, Tyre Wear & Fuel Strategy:** Selectable Soft/Medium/Hard compounds with degradation, pit-lane speed limiters, and animated pit stops.
- **Advanced Vehicle Physics:** Slip-angle grip curves, weight transfer suspension modeling, ERS battery deployment, and manual gear-shifting mode.
- **Online Leaderboards & Championship Season Mode:** Persistent multi-race points standings and fastest-lap ghost replays.

---

## Acknowledgements

- **CS460 – Computer Graphics**, Department of Computer Science, **University of Massachusetts Boston**, for the academic foundation in 3D geometry, transformations, shaders, lighting, and real-time rendering.
- **Three.js** and the open-source WebGL / Web Audio communities for enabling accessible hardware-accelerated 3D graphics in the browser.
- **AI-assisted development tools** were utilized during iterative refactoring, graphics optimization, and documentation review, with all architecture, integration, testing, and project decisions directed and verified independently by the author.
