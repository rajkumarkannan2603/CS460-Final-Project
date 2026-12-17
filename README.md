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
| ![Game & Audio Settings](assets/screenshots/06-settings.png)<br>*Laps, camera, live graphics quality, Fullscreen Mode & volume buses* | ![Live Racing Gameplay](assets/screenshots/07-racing-gameplay.png)<br>*Close Chase camera, live telemetry HUD, minimap & countryside* |

| First-Person Cockpit View | Race Results |
| :---: | :---: |
| ![First-Person Cockpit View](assets/screenshots/cockpit-view.png)<br>*Seated driver perspective with curved 3D Halo, sculpted mirrors, animated racing gloves, compact carbon wheel, live OLED dashboard & front tyres* | ![Race Results](assets/screenshots/08-race-results.png)<br>*Checkered-flag classification overlay with finish times & Race Again* |

---

## Key Features

- **Three Selectable Racing Circuits:** *Grand Prix Circuit* (balanced sweepers and hairpins), *High-Speed Monza Bowl* (flat-out straights and chicanes), and *Street Hairpin Circuit* (technical double-apex S-bends), all sharing one unified procedural countryside environment.
- **Up to 10 Racing Drivers:** Race against 1 to 9 configurable AI opponents (`VER`, `NOR`, `LEC`, `PIA`, `RUS`, `HAM`, `ALO`, `SAI`, `STR`) with individual team-themed liveries and driving profiles.
- **Rule-Based AI Opponents, Bicycle-Model Vehicle Physics & Three Difficulty Levels:** Lightweight delta-time bicycle-model steering and vehicle dynamics (progressive speed-dependent steering lock, Ackermann front wheel & steering wheel rotation, lateral tire grip and inertia, controlled understeer/oversteer, and off-track grip loss) paired with *Easy*, *Medium*, and *Hard* difficulty presets that scale both player handling assistance and AI cornering grip, braking, reaction speed, defense, overtaking aggression, and slipstream behavior without artificial rubber-banding.
- **Real-Time 3D Car Customization Showroom:** Customize primary body paint, secondary trim, front wing, rear wing, wheel rims, driver helmet, racing number (`1–99`), and five stripe/decal styles (`None`, `Center`, `Twin`, `Chevron`, `Checkered`), or select from 8 quick team presets on a studio-lit rotating turntable.
- **Stylized 3D Driver Avatars & Profile:** Enter a custom driver name, racing number, and opponent grid size, and choose among four visually distinct stylized driver suits and helmets (*Classic Aero*, *Stealth Carbon*, *Neon Striker*, *Gold Champion*) with idle showroom animation.
- **Procedural Natural Countryside Environment:** Multi-octave noise terrain with rolling hills and valleys, an exact unified 3-track distance field that keeps all racing surfaces and buildings flat, two 360° layered mountain ranges, three multi-species branching tree varieties, distant hillside forests, bushes, waving roadside grass tufts, weathered asphalt, and feathered gravel runoff shoulders.
- **Animated Spectators & Synchronized Crowd Cheering:** Up to 188 instanced stylized fans (seated and standing) wearing team jerseys, caps with brims, and sunglasses, waving flags and fan banners, turning their heads to follow passing cars, and cheering louder during proximity fly-bys, overtakes, race launch, and finish celebrations.
- **Three Camera Perspectives & Realistic First-Person Cockpit View:** Close, responsive **Chase** camera, panoramic **Orbit** camera, animated starting-grid countdown sweep, and a redesigned seated eye-level **Cockpit** view featuring a properly shaped curved 3D **Halo** safety arch & slim center V-pylon, curved carbon-fiber monocoque tub coaming & Alcantara side bolsters, sculpted aerodynamic teardrop side-view mirrors on curved carbon swan-neck stays, a compact realistically proportioned 3D carbon-fiber Formula steering wheel (synchronized rotation, 8 tactile push buttons, 3 rotary dials, thumb encoders, 15 physical shift LEDs, and animated upshift/downshift paddle shifters) held by **sculpted animated 3D racing gloves and shoulder-articulated forearms**, a live `512 × 288` OLED digital dashboard (speed, gear `1–10`, RPM bar, shift lights, `DRS`/`BRK`, lap, position, and live lap timer), visible car nose, front suspension & turning front slick tyres, subtle speed/acceleration vibration, and non-overlapping HUD management.
- **Realistic Formula 1 Audio Engine, 10-Speed Automatic Gearbox & Continuous Soundtrack:** A centralized Web Audio API engine combines 8 royalty-free seamless WAV audio loops (`assets/audio/*.wav`, with instant in-memory PCM fallback) and real-time DSP to deliver a 4-layer RPM/load-crossfaded F1 engine (idle, mid-load acceleration, high-RPM scream, off-throttle overrun) + MGU-H turbo whine, a synchronized **10-speed automatic transmission** (`0–360 km/h`, `~1.4 s` 0–60 km/h, `~2.6 s` 0–100 km/h, `~6.7 s` 0–200 km/h, instant zero-delay throttle & MGU-K launch torque, `0.66 s` minimum upshift interval, `85 ms` shift power interruption, `125 ms` brisk torque recovery, `2,925–4,600 RPM` upshift drops, downshift rev-match throttle blips, and anti-hunting hysteresis) with live HUD gear/RPM readout & shift-light bar, standing-start launch surge + traction chirp, deceleration exhaust pops, slip-driven tyre squeal, speed/surface asphalt and off-track gravel road noise, quadratic high-speed wind rush, realistic engine startup & shutdown sequences, 3-voice pooled spatialized AI opponent engines with distance attenuation, stereo panning, and Doppler shift, a master `DynamicsCompressorNode` anti-clipping limiter, continuous 128-step motorsport music across all screens with gameplay ducking, 3-band crowd cheering, racing UI SFX, and independent Engine / Music / SFX volume sliders + mute.
- **Real-Time 3D Cinematic Launch Intro & Post-Intro Loading Screen:** Starts with the Main Menu hidden from the initial HTML render and displays a clean, minimal **"Click to Launch"** gate (whenever automatic browser fullscreen requires a gesture) that activates **Fullscreen Mode**, **Web Audio**, and a 7-second, 4-act real-time Three.js broadcast intro in a single click—reusing the existing 3D F1 cars, countryside track, lighting, and 4-tap radial motion blur—featuring grid engine startup revs, a full-pack launch fly-by, a 320 km/h DRS overtaking battle, an animated **"F1 GRAND PRIX"** logo reveal, continuous racing soundtrack & engine SFX, and a **Skip Intro** button (`Esc` / `Space` / `Enter`). Immediately after the intro completes (or is skipped), a ~2.4-second cinematic loading screen (`LOADING F1 GRAND PRIX...`) displays an animated F1 car, moving speed lines, and a live `0%–100%` progress bar while preloading menu and track assets before revealing the Main Menu for the first time.
- **Interactive Motorsport UI & Racing Loading Transitions:** GPU-accelerated (`transform`/`opacity`) red-and-black interface with diagonal racing light-sweep hovers, subtle red glow accents, tactile click scaling, animated selection indicators, smooth screen transitions, and racing-themed loading overlays with an animated SVG F1 car, moving speed lines, scrolling kerb dashes, and live `0%–100%` progress bar across launch (`LOADING F1 GRAND PRIX...`), starting a race (`PREPARING YOUR RACE...`), and returning to the main menu (`RETURNING TO MENU...`).
- **Modern Racing HUD & Dual Controls:** Live position, lap counter (`3`, `5`, or `10` laps), race timer, arc speedometer (`0–360 km/h`) with synchronized 10-speed gear indicator (`N`, `G1–G10`), live RPM readout & color-shifting RPM bar, live leaderboard, pre-baked track minimap, 5 red F1 starting lights, keyboard (`WASD` / Arrow keys + `Esc` pause), and touch/mouse analog **Virtual Joystick**.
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
| **Web Audio API** | Hybrid Sample + DSP Sound Engine | Single-context audio graph with 8 seamless royalty-free WAV loops (`assets/audio/*.wav`) + in-memory fallback, 4-layer RPM/throttle F1 engine, MGU-H turbo whine, upshift/downshift gearbox + exhaust pops, slip-driven tyre squeal, asphalt/gravel road noise, aero wind, startup/shutdown sequences, 3-voice AI StereoPanner + Doppler audio, `DynamicsCompressorNode` limiter, 128-step motorsport soundtrack with gameplay ducking, 3-band crowd synth, independent Music/Engine/SFX buses, and racing UI SFX | [`js/race-audio.js`](js/race-audio.js), [`assets/audio/`](assets/audio/) |
| **Web Storage (`localStorage`)** | Client-Side Persistence | Saving and restoring car livery, driver avatar, grid size, difficulty, track, laps, camera, graphics quality, audio preferences, and race records (`recordRaceResult`) | [`js/race-storage.js`](js/race-storage.js) |
| **Fullscreen API** | Browser Viewport Control | Default fullscreen (`settings.fullscreen = true`) activated via single-click **Click to Launch** gate or first user interaction on `document.documentElement`, persisting across the intro, loading screen, menus, garages, and gameplay with Settings/Pause sync, `Esc` exit, clean exit on Quit Game, graceful browser restriction fallback, and multi-pass auto-resize | [`js/threejs-race.js`](js/threejs-race.js), [`js/menu-ui.js`](js/menu-ui.js), [`js/race-storage.js`](js/race-storage.js) |
| **Git & GitHub / GitHub Pages** | Version Control & Hosting | Static client-side deployment with cache-busting asset query versioning (`css/style.css?v=16`, `js/threejs-race.js?v=20`, `js/race-audio.js?v=17`, `js/menu-ui.js?v=12`, other scripts `?v=11`) | [`index.html`](index.html) |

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
│   ├── audio/                   # 8 royalty-free seamless WAV loops (F1 idle/mid/high/decel, tyre, asphalt, gravel, wind)
│   ├── menu-bg.svg              # Vector motorsport backdrop graphic for menu screens
│   └── screenshots/             # Live 1280x720 gameplay & UI screenshots embedded in README.md
├── css/
│   └── style.css                # Red-and-black motorsport UI, cinematic intro, light-sweep/loading animations & fullscreen
├── js/
│   ├── natural-environment.js   # Active: procedural terrain, EDT SDF, mountains, trees, grass, sky & shaders
│   ├── threejs-race.js          # Active: core Three.js engine, 3D launch intro, tracks, F1 cars, AI, physics & cameras
│   ├── menu-ui.js               # Active: launch-once intro controller, menu router, autoplay unlock, SFX, loader & showrooms
│   ├── race-audio.js            # Active: hybrid WAV/DSP F1 engine, gearbox/pops, AI Stereo+Doppler, music & UI SFX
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

Implemented in `animate()` and `handleCollisions()` inside [`js/threejs-race.js`](js/threejs-race.js). The player car uses a **lightweight, delta-time bicycle-model steering and traction solver** projected onto spline-relative curvilinear track coordinates (avoiding heavy external physics engines while delivering smooth, realistic F1 handling):

- **Spline-Space Vehicle Coordinates:** Each car is tracked by longitudinal spline progress $u \in [0, 1)$, lateral offset $d \in [-11.4, +11.4]\text{ m}$, relative chassis heading $\psi_{\text{rel}}$, yaw rate $\dot{\psi}$, lateral velocity $v_{\text{lat}}$, and rear slip angle $\beta$, mapped to world position $(x, z) = \mathbf{P}(u) + d\,\mathbf{N}(u)$ and visual yaw $\psi_{\text{car}} = \psi_{\text{track}} - \psi_{\text{rel}} - 0.72\,\beta$.
- **Smooth Speed-Dependent Steering & Front-Wheel Ackermann:** Maximum steering angle narrows smoothly with speed ratio $r = v / v_{\max}$ from `0.46 rad` (~26.4° for tight low-speed hairpins) down to `0.122 rad` (~7.0° at `360 km/h`) via $\delta_{\max}(r) = \text{lerp}(0.46,\, 0.122,\, r^{0.74})$. Steering angle $\delta$ ramps smoothly toward input using frame-rate-independent exponential damping (`1 - exp(-rate * dt)`), with boosted counter-steer responsiveness (`1.45×`) and speed-dependent neutral self-centering (`6.5 → 11.4 /s`) when keys are released. Front wheel pivots (`steeringPivots`) rotate directly from $\delta$ with inner-wheel Ackermann bias (`1.16×` inner, `0.96×` outer), synchronized with the cockpit steering wheel (`steerWheelPivot`).
- **Bicycle-Model Kinematics, Grip Limits, Understeer & Oversteer:**
  With true world physical speed $v = 66.0 \cdot s_{\text{car}}$ (`CAR_SPEED_SCALE = 66.0`, `TOP_SPEED = 0.98` mapped to `MAX_KMH = 360 km/h` for both player and AI so actual road movement matches the speedometer) and effective F1 wheelbase $L = 3.4$, ideal kinematic yaw rate is computed as:

$$\dot{\psi}_{\text{ideal}} = \frac{v}{L}\tan(\delta)$$

  Available tire lateral acceleration (`32.8 * playerGrip * surfaceGrip`) scales with aerodynamic downforce $(1 + 0.62\,r^2)$ and surface grip (smoothly dropping across the kerb onto grass/gravel to `62%` Easy, `46%` Medium, `36%` Hard):
  - *Controlled Understeer:* When steering plus corner curvature demand exceeds front grip (`frontLoad > 0.85`), effective yaw rate saturates smoothly via a soft grip curve scaled by `playerUndersteer`, preventing twitchy high-speed snapping.
  - *Controlled Oversteer:* Forward weight transfer under braking while cornering, aggressive corner-exit throttle, or off-track traction loss reduces rear grip and builds a bounded rear slip angle $\beta$ (scaled by `playerOversteer`, triggering rear tyre smoke/screech audio) that can be caught smoothly via counter-steering or releasing the brake.
- **10-Speed Automatic Transmission & Explosive Standing-Start Launch (`0–360 km/h`):**
  Zero-delay full throttle input (`1.0` keyboard, fast `34 /s` joystick throttle response), low rolling friction (`0.00006`), stronger mechanical torque in Gears 1–3 (`1.38× / 1.24× / 1.12×`), and MGU-K hybrid launch boost (`0–55 km/h`) deliver a crisp standing start (**`0–60 km/h` in `~1.4 s`**, **`0–100 km/h` in `~2.6 s`**, **`0–200 km/h` in `~6.7 s`**, **`0–360 km/h` in `~15.4 s`**) without artificial speed jumps. Every gear builds RPM cleanly (`0.77–2.25 s` per gear, with an enforced **`0.66 s` minimum upshift interval** that never restricts launch). Each upshift applies an **`85 ms` seamless power interruption** (`SHIFT_CUT_DURATION = 0.085 s`) followed by a **`125 ms` smoothstep torque restoration** (`42% → 100%`) while higher gears continue pulling strongly to exact `360 km/h`. AI opponents use a matching launch-weighted progressive acceleration curve (`aiGearCurve`) scaled across Easy (`~266 km/h`), Medium (`~335 km/h`), and Hard (`~359 km/h`):

| Gear | Speed Range | Typical Pull Time | Upshift RPM Drop |
| :--- | :--- | :--- | :--- |
| **G1** | `0 – 40 km/h` | `~0.77 s` | `~4,530 RPM` |
| **G2** | `40 – 75 km/h` | `~0.97 s` | `~4,600 RPM` |
| **G3** | `75 – 110 km/h` | `~1.08 s` | `~4,265 RPM` |
| **G4** | `110 – 145 km/h` | `~1.35 s` | `~4,110 RPM` |
| **G5** | `145 – 180 km/h` | `~1.50 s` | `~3,885 RPM` |
| **G6** | `180 – 215 km/h` | `~1.63 s` | `~3,640 RPM` |
| **G7** | `215 – 250 km/h` | `~1.73 s` | `~3,395 RPM` |
| **G8** | `250 – 285 km/h` | `~1.87 s` | `~3,165 RPM` |
| **G9** | `285 – 325 km/h` | `~2.25 s` | `~2,925 RPM` |
| **G10** | `325 – 360 km/h` | `~2.28 s` | Strong climb to `360 km/h` cap |

- **Heading-Driven Motion, Lateral Inertia & Longitudinal Dynamics:**
  Forward progress advances along the heading vector $v_{\text{long}} = v\cos(\psi_{\text{rel}})(1 - 0.28|\beta|)$ and lateral velocity $v_{\text{lat}}$ smoothly tracks $v\sin(\psi_{\text{rel}}) + v_{\text{centrifugal}}$ at grip-dependent rate `latGripRate` (creating authentic lateral inertia, smoother chicane weight transfer, and looser off-track traction). Longitudinal speed integrates gear-scaled throttle, aero-assisted difficulty-scaled braking, quadratic aerodynamic drag, tire scrub drag, and off-track grass drag (`OFF_TRACK_EDGE = 9.0 m`).
- **Difficulty Handling Integration:**
  - *Easy:* Higher grip (`1.26`), strong stability/self-centering (`5.2`), gentle edge-recovery steering assist (`0.24`), and minimal slip (`0.16`).
  - *Medium:* Balanced grip (`1.08`), responsive stability (`3.4`), light assist (`0.06`), and controllable understeer/oversteer (`0.58` / `0.48`).
  - *Hard:* Reduced assistance (`0.0`), tighter grip envelope (`0.96`), lower artificial stabilization (`2.1`), full physical cornering load (`0.96`), and sharper off-track grip drop (`0.36`).
- **Two-Pass Car-to-Car Collision Resolution (`handleCollisions`):**
  - Tests pairwise bounding overlap in track-aligned space (`MIN_CAR_LONG = 5.1 m`, `MIN_CAR_LAT = 2.25 m`), resolves along the minimum normalized penetration axis across **two damped solver passes**, softly dampens player lateral velocity and heading angle on side-to-side contact, re-syncs meshes in the same frame, and triggers sparks, hit cooldown (`0.45 s`), damped camera shake, and impact audio. Barrier contact ($|d| \ge 11.4\text{ m}$) absorbs lateral momentum and realigns the nose cleanly along the wall.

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
| **Chase (Default)** | Distance `5.5 → 5.05`, Height `2.48 → 2.34` behind car | `58° → 66°` | Circular-interpolated corner heading tracking (`camHeading`, rate `7.6`), frame-rate-independent smoothing (`posRate = 11.8`, `lookRate = 13.5`), turn-in look-ahead (`11.5`), lateral-G corner banking (`±0.068 rad`), and damped multi-frequency collision shake (capped at `0.16`) |
| **Cockpit** | Car-locked seated driver eye (`(0, 0.955, 0.14)` local) | `58° → 64°` | Zero-lag local-frame first-person view framed cleanly through the curved 3D Halo arch over the compact carbon steering wheel, animated racing gloves, live OLED dashboard, sculpted teardrop mirrors, front suspension, car nose & turning front tyres, with subtle speed/acceleration vibration, apex look anticipation, and non-overlapping `.cockpit-mode` HUD |
| **Orbit** | Revolving `20 m` radius at `y = 11.5` | `60°` | Panoramic view showcasing the car, pack, grandstands, and countryside terrain |
| **Countdown Sweep** | Sweeps `13.5 → 5.5` over `3.4 s` | `54° → 58°` | Smooth Hermite-eased arc around the starting grid transitioning seamlessly into Chase view at lights out |

Recent chase-camera tuning moved the camera ~25% closer (`7.4 → 5.5`), lowered camera height (`2.95 → 2.48`), tightened high-speed FOV (`62°–76° → 58°–66°`), and increased tracking responsiveness (`9.5 → 11.8`) so the player's car appears prominent while maintaining clear road visibility ahead.

- **First-Person 3D Cockpit Architecture (`buildCockpitRig`, `updateCockpitDashboard`, `syncCockpitVisibility`):**
  - *Curved 3D Halo, Monocoque Tub & Aerodynamic Mirrors:* Built from smooth `TubeGeometry` curves with exact shared structural joints (avoiding bulky boxes or floating parts)—featuring a curved carbon-fiber monocoque coaming rim with flush team-color pinstripe, contoured inner Alcantara padding bolsters, a curved carbon dash scuttle & footwell shroud, a properly proportioned 3D **Halo safety arch** crowning above the driver's sightline with a fused crown fairing and slim center V-pylon descending cleanly into the nose scuttle (while hiding the lower exterior `exteriorHalo` and driver helmet in Cockpit Mode to prevent double-geometry clipping), and **sculpted aerodynamic teardrop racing mirrors** (oval hemisphere shells, dark metallic bezels, recessed reflective oval lenses, upper aero vortex winglet bridges, and curved carbon swan-neck stays anchored into the monocoque).
  - *Compact 3D Formula Steering Wheel & Animated Racing Gloves:* Realistically scaled (`0.76`) and positioned in the lower center of the seated view (`(0, 0.748, 0.680)`, tilted `+0.27 rad`), featuring an extruded beveled carbon-fiber butterfly faceplate (`THREE.ExtrudeGeometry`), Alcantara grips, 8 color-coded push buttons, 3 knurled rotary dials, 2 thumbwheel encoders, 15 physical emissive shift-light LED domes, and animated left (`DOWN -`) / right (`UP +`) carbon paddle shifters. **Sculpted 3D racing gloves** (Nomex back-of-hand, team-color knuckle stripes, curved thumbs, wrapped fingers, and dedicated paddle-actuating index fingers) grip the wheel and rotate smoothly (`±62°` lock) in sync with `player.steerAngle`, connected to **dynamically shoulder-articulated forearms** anchored at seated driver shoulders `(±0.245, 0.565, 0.16)` every frame.
  - *Live `512 × 288` OLED Digital Dashboard (`CanvasTexture`):* Recessed cleanly into the steering wheel center, rate-limited to ~24 Hz and dirty-checked (only updated while Cockpit View is active), displaying live speed (`0–360 km/h`), gear (`N`, `1–10`), RPM readout + gradient RPM bar, 15 sequential LED shift lights with redline flash (`≥ 14,000 RPM`), `DRS`/`BRK` badges, current lap, race position (`P1/10`), and live lap timer (`M:SS.dd`).
  - *Seated Sightlines, Vibration & Non-Overlapping HUD:* Provides an unobstructed view of the upcoming track, apexes, painted car nose, front suspension arms, and spinning/steering front slick tyres, adds subtle acceleration/high-speed/off-track vibration, hides redundant HUD panels via `.cockpit-mode` so the wheel dashboard never overlaps HUD elements, and cleanly detaches/re-attaches across live car customization changes.

---

### 6.9 Audio Engine and Interactive UI Animations

Implemented in [`js/race-audio.js`](js/race-audio.js), [`assets/audio/`](assets/audio/), [`js/threejs-race.js`](js/threejs-race.js), [`js/menu-ui.js`](js/menu-ui.js), and [`css/style.css`](css/style.css) using a single centralized **Web Audio API** `AudioContext` combining **8 royalty-free seamless PCM WAV loops** (`f1_idle.wav`, `f1_mid_load.wav`, `f1_high_rpm.wav`, `f1_decel.wav`, `tyre_squeal.wav`, `road_asphalt.wav`, `road_gravel.wav`, `wind_rush.wav` — ~599 KB total, preloaded during the boot loader with automatic zero-failure in-memory PCM fallback for offline/`file://` use) and real-time DSP shaping:

```mermaid
flowchart LR
    subgraph Sources["Seamless WAV Loops & Procedural Sources"]
        EngLoops["4-Layer F1 Engine Loops (Idle / Mid-Load / High-RPM / Decel) + MGU-H Turbo"]
        AIEng["3-Voice Pooled AI Opponent Engine Loops"]
        ShiftPop["Gear Shifts (Upshift Cut / Downshift Blip), Exhaust Pops, Startup & Shutdown"]
        SurfLoops["Tyre Squeal, Asphalt Road, Gravel Crunch & High-Speed Wind Loops"]
        Seq["128-Step Motorsport Music Sequencer + 3-Band Crowd + UI SFX"]
    end

    subgraph Shaping["Dynamic DSP, Filtering & Spatialization"]
        EngDSP["Lowpass + Exhaust Formant Peaking EQ + Soft WaveShaper"]
        AISpatial["Distance Attenuation + Air Lowpass + StereoPanner + Doppler Pitch"]
        SurfDSP["Slip-Modulated Bandpass / Surface Crossfade / Aero Wind Filter"]
        MusicShape["Warm Lowpass + Gameplay Ducking (Menu 0.27 / Race 0.135)"]
    end

    subgraph Buses["Independent Volume Buses & Anti-Clipping"]
        EngineBus["Engine & Gear Bus (volEngine)"]
        EnvBus["Sound Effects Bus (volEnv)"]
        MusicBus["Music Bus (volMusic + Toggle)"]
    end

    Limiter["DynamicsCompressorNode (-8 dB Soft Limiter)"] --> Master["Master Gain (Mute Toggle)"] --> Dest["Single AudioContext Destination"]

    EngLoops --> EngDSP --> EngineBus
    ShiftPop --> EngineBus
    AIEng --> AISpatial --> EngineBus
    SurfLoops --> SurfDSP --> EnvBus
    Seq --> MusicShape --> MusicBus
    Seq --> EnvBus

    EngineBus --> Limiter
    EnvBus --> Limiter
    MusicBus --> Limiter
```

- **Realistic 4-Layer F1 Engine & Exhaust DSP:** Continuously crossfades four phase-locked seamless loops (`idle` @ 4,200 RPM, `mid` @ 8,800 RPM, `high` @ 13,600 RPM, `decel` overrun @ 9,600 RPM) according to live engine RPM and throttle load, dynamically pitch-tracking `playbackRate` while driving a lowpass filter (`680–7,600 Hz`), resonant exhaust formant peaking EQ, soft asymmetric `WaveShaperNode` saturation, and an MGU-H turbo whine oscillator.
- **Synchronized 10-Speed Automatic Gearbox & Live HUD Telemetry:** In [`js/threejs-race.js`](js/threejs-race.js), a close-ratio 10-speed automatic F1 transmission (`0–40`, `40–75`, `75–110`, `110–145`, `145–180`, `180–215`, `215–250`, `250–285`, `285–325`, `325–360 km/h`, `4,200–15,000 RPM`) shifts smoothly based on `computeGearRpm()`, throttle, and braking with a **`0.66 s` minimum upshift interval** (`0.50 s` on G1 launch), an explicit RPM hysteresis band (`840 RPM` coasting / `380 RPM` braking), and directional cooldowns (`0.36 s` post-upshift anti-bounce, `0.12 s` responsive sequential braking downshift, `0.28 s` coasting downshift):
  - *Standing-Start Launch Surge (`playLaunchSurge`):* Pressing hard throttle from standstill triggers an exhaust launch bite + subtle rear-tyre traction chirp synced to instant MGU-K launch torque.
  - *Upshifts:* Trigger naturally around `14,050–14,370 RPM` with an **`85 ms` seamless power interruption** (synchronized audio ignition cut + exhaust bark + clutch re-engagement latch), **`125 ms` brisk torque restoration**, and a noticeable **`2,925–4,600 RPM` drop** across every gear change through G10.
  - *Downshifts:* Stay responsive during braking (`0.12 s` sequential cadence) with an automatic `+1,750 RPM` rev-match throttle blip, rising/falling exhaust bark, and overrun exhaust crackle.
  - *HUD Integration:* Displays the live speed (`0–360 km/h`), gear pill (`N`, `G1–G10`), formatted numeric RPM (`#hud-rpm`), and color-shifting RPM bar (`#hud-rpm-bar`, green → amber → redline above `13,400 RPM`) inside the bottom-left speedometer card with dirty-checked DOM updates.
- **Additional Racing & Surface Sounds:**
  - *Deceleration Exhaust Pops (`playExhaustPop`):* Multi-tap low-mid pressure thumps and filtered crackles triggered when lifting off throttle at high RPM (`> 8,400 RPM`) or downshifting hard.
  - *Slip-Driven Tyre Squeal:* Driven continuously by combined heavy-braking lockup and bicycle-model cornering slip (`slipAngle`, `understeer`, and `latG`), modulating pitch and bandpass resonance.
  - *Surface-Aware Road & Wind Noise:* Speed-scaled tarmac rolling noise (`road_asphalt.wav`) smoothly crossfades into gravel/grass crunch (`road_gravel.wav`) across `OFF_TRACK_EDGE`, paired with quadratic high-speed aerodynamic wind rush (`wind_rush.wav`).
  - *Engine Startup & Shutdown (`playEngineStartup` / `playEngineShutdown`):* Authentic starter crank → combustion catch → rev flare → idle settle on race launch, and decelerating engine kill-switch + turbo coast-down on Quit Game before `RaceAudio.shutdown()` silences every loop, AI voice, and bus and suspends the `AudioContext`.
- **Spatialized AI Opponent Audio (`updateAIOpponents`):** Tracks up to the 3 closest active AI opponents within `120 m` using a fixed zero-GC pool of 3 voices with inverse-distance volume rolloff, air-absorption lowpass filtering, camera-relative `StereoPannerNode` left/right positioning, and radial velocity **Doppler pitch shift** ($f_{\text{doppler}} = f \cdot \frac{343}{343 - 1.45\,v_{\text{closing}}}$, clamped to `0.72–1.38×`).
- **Continuous Background Music Architecture:** A single centralized lookahead sequencer (`126 BPM`, `16th`-note grid, `128`-step / 8-bar A/B cycle in D minor: `Dm → Bb → C → Am/A`) schedules electronic percussion, driving racing bass, cinematic pad chords, a 16th-note pulse arpeggio, and a B-section lead motif directly onto `ctx.currentTime` (`140 ms` lookahead, `35 ms` tick). `startMusic()` is strictly idempotent so the soundtrack plays gaplessly across every screen and smoothly ducks during live racing (`0.27 → 0.135`).
- **Browser Autoplay Handling, Independent Buses & Anti-Distortion:** `RaceAudio.tryAutoplay()` attempts immediate start on load with a single auto-removing gesture fallback in [`js/menu-ui.js`](js/menu-ui.js). Separate **Background Music**, **Engine & Gear**, and **Sound Effects** volume sliders plus **Mute All Audio** persist via `RaceStorage`, while a master `DynamicsCompressorNode` prevents clipping when multiple engines, shifts, pops, tyre squeal, crowd cheering, and music overlap.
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
| **Quit Game Power-Down** | `playShutdown()` / `playEngineShutdown()` | Realistic F1 engine kill-switch & MGU-H turbo spin-down + cockpit power-down fade before `RaceAudio.shutdown()` silences all loops, AI voices, and music and suspends the `AudioContext` |
| **Race Completion** | `playCelebration()` | Checkered-flag D-major synth fanfare (`D5–F#5–A5–D6`) + stadium crowd roar surge |

- **Event-Synchronized Crowd Cheering:** `setCrowdLevel()` and `triggerCrowdCheer()` modulate the 3-band crowd synthesizer organically during grandstand fly-bys, overtakes, race launch ("GO!"), and finish celebrations. All audio buses persist via `RaceStorage` and continue seamlessly across Fullscreen transitions. You can inspect live loaded WAV assets, RPM, active AI voices, and bus volumes anytime via `window.RaceAudio.getAudioTelemetry()`.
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
| **Perspective Projection** | `PerspectiveCamera` with speed-dependent dynamic FOV (`58°–66°` Chase, `58°–64°` Cockpit) and automatic aspect ratio recalculation on resize/fullscreen |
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

*(You can inspect live FPS, resolution, draw calls, triangle counts, pixel ratio, and `adaptiveScale` on your own hardware at any time via `window.F1Race.getPerfStats()`, and live steering/physics telemetry via `window.F1Race.getVehicleTelemetry()` in the browser DevTools Console.)*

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
| **Unrealistic Sideways Steering Feel** | Direct linear lateral shifting (`offset += input.x * speed * k`) caused abrupt sideways crabbing at high speed with no wheel-angle ramp, yaw rotation, tire inertia, or understeer/oversteer. | Replaced linear shifting with a delta-time **lightweight bicycle-model physics solver** (`steerAngle`, speed-dependent max lock `0.46 → 0.14 rad`, kinematic yaw rate `(v / L) * tan(steerAngle)`, front/rear grip limits for controlled understeer & oversteer, lateral inertia, smooth off-track grip drop, Easy/Medium/Hard assist scaling) and circular-smoothed cornering camera heading tracking (`camHeading`). |
| **GitHub Pages Stale Browser Cache** | After deploying updated JS/CSS builds to GitHub Pages, browsers frequently served older cached scripts. | Added explicit cache-busting query version parameters (`css/style.css?v=16`, `js/threejs-race.js?v=20`, `js/race-audio.js?v=17`, `js/menu-ui.js?v=12`, other scripts `?v=11`, audio loops `?v=1`) across `index.html` and `js/race-audio.js`. |

---

## Future Enhancements

The following capabilities are **not currently implemented** and represent potential future expansions:

- **Online Multiplayer:** Real-time WebSocket / WebRTC lobby racing with state synchronization.
- **Additional Racing Circuits:** Night street circuits, elevation-changing tracks (real 3D banking and hills on the racing surface), and custom track editor support.
- **Dynamic Weather & Time-of-Day:** Rain particles, wet-track specular reflections, puddles, and sunset/night floodlit racing modes.
- **Pit-Stop Mechanics, Tyre Wear & Fuel Strategy:** Selectable Soft/Medium/Hard compounds with degradation, pit-lane speed limiters, and animated pit stops.
- **Advanced Vehicle Physics:** Full 6-DOF rigid-body suspension modeling, tyre temperature/degradation curves, ERS battery deployment, and manual gear-shifting mode.
- **Online Leaderboards & Championship Season Mode:** Persistent multi-race points standings and fastest-lap ghost replays.

---

## Acknowledgements

- **CS460 – Computer Graphics**, Department of Computer Science, **University of Massachusetts Boston**, for the academic foundation in 3D geometry, transformations, shaders, lighting, and real-time rendering.
- **Three.js** and the open-source WebGL / Web Audio communities for enabling accessible hardware-accelerated 3D graphics in the browser.
- **AI-assisted development tools** were utilized during iterative refactoring, graphics optimization, and documentation review, with all architecture, integration, testing, and project decisions directed and verified independently by the author.
