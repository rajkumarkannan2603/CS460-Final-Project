/* ============================================================================
   js/threejs-race.js — Three.js (WebGL) F1 race
   10 drivers, 3 selectable spline circuits, 3 / 5 / 10 laps, 4K rendering,
   virtual joystick ONLY for on-screen driving (+ keyboard WASD / arrows).
   Includes low-poly F1 cars with rotating/steering wheels & brake lights,
   5 red starting lights, tyre smoke, off-track dust, collisions + shake,
   animated checkered flag + confetti, and Web Audio API integration.
   ============================================================================ */
(function () {
  'use strict';

  // ---------- Drivers: 9 AI + YOU (player, index 9) ----------
  var DRIVERS = [
    { code: 'VER', name: 'Max Verstappen', num: 1, color: 0x1e41ff, speed: 1.000, accel: 1.03, braking: 1.03, cornering: 1.03, aggression: 0.92, reaction: 1.04, defense: 0.92, lineBias: -0.18 },
    { code: 'NOR', name: 'Lando Norris', num: 4, color: 0xff8000, speed: 0.994, accel: 1.02, braking: 1.01, cornering: 1.02, aggression: 0.86, reaction: 1.02, defense: 0.84, lineBias: 0.14 },
    { code: 'LEC', name: 'Charles Leclerc', num: 16, color: 0xe10600, speed: 0.990, accel: 1.01, braking: 1.02, cornering: 1.01, aggression: 0.88, reaction: 1.00, defense: 0.82, lineBias: -0.08 },
    { code: 'PIA', name: 'Oscar Piastri', num: 81, color: 0xff8000, speed: 0.985, accel: 1.00, braking: 1.00, cornering: 1.00, aggression: 0.78, reaction: 0.98, defense: 0.80, lineBias: 0.22 },
    { code: 'RUS', name: 'George Russell', num: 63, color: 0x00f5d0, speed: 0.980, accel: 0.98, braking: 0.99, cornering: 0.99, aggression: 0.74, reaction: 0.97, defense: 0.78, lineBias: -0.22 },
    { code: 'HAM', name: 'Lewis Hamilton', num: 44, color: 0xe10600, speed: 0.976, accel: 0.98, braking: 1.01, cornering: 1.00, aggression: 0.82, reaction: 0.99, defense: 0.86, lineBias: 0.06 },
    { code: 'ALO', name: 'Fernando Alonso', num: 14, color: 0x006f62, speed: 0.970, accel: 0.96, braking: 0.99, cornering: 0.98, aggression: 0.80, reaction: 0.96, defense: 0.94, lineBias: -0.14 },
    { code: 'SAI', name: 'Carlos Sainz', num: 55, color: 0x1e41ff, speed: 0.965, accel: 0.95, braking: 0.97, cornering: 0.96, aggression: 0.68, reaction: 0.94, defense: 0.74, lineBias: 0.18 },
    { code: 'STR', name: 'Lance Stroll', num: 18, color: 0x006f62, speed: 0.955, accel: 0.93, braking: 0.94, cornering: 0.94, aggression: 0.56, reaction: 0.90, defense: 0.64, lineBias: 0.00 },
    { code: 'YOU', name: 'You (Player)', num: 7, color: 0xffd700, speed: 1.000, player: true }
  ];

  // ---------- 3 Extended Selectable Track Layouts (reusing shared environment) ----------
  var TRACKS = {
    classic: {
      name: 'Grand Prix Circuit',
      tension: 0.55,
      points: [
        [-210, 0, -380], [0, 0, -380], [230, 0, -380],
        [375, 0, -335], [435, 0, -215], [380, 0, -90], [255, 0, -40],
        [285, 0, 85], [415, 0, 155], [395, 0, 295], [245, 0, 375],
        [35, 0, 340], [-75, 0, 215], [-215, 0, 280], [-365, 0, 340],
        [-435, 0, 215], [-375, 0, 40], [-425, 0, -135], [-365, 0, -315]
      ]
    },
    monza: {
      name: 'High-Speed Monza Bowl',
      tension: 0.5,
      points: [
        [-220, 0, -380], [0, 0, -380], [290, 0, -380],
        [395, 0, -355], [420, 0, -275], [360, 0, -225], [435, 0, -150],
        [450, 0, 20], [390, 0, 200], [260, 0, 325],
        [55, 0, 360], [-205, 0, 360],
        [-335, 0, 340], [-380, 0, 260], [-315, 0, 205], [-410, 0, 115],
        [-425, 0, -75], [-375, 0, -260], [-305, 0, -355]
      ]
    },
    technical: {
      name: 'Street Hairpin Circuit',
      tension: 0.48,
      points: [
        [-175, 0, -380], [0, 0, -380], [190, 0, -380],
        [330, 0, -360], [370, 0, -275], [235, 0, -230], [150, 0, -165],
        [295, 0, -95], [410, 0, -20], [385, 0, 110], [215, 0, 110],
        [120, 0, 205], [280, 0, 310], [230, 0, 390], [35, 0, 360],
        [-70, 0, 230], [-200, 0, 325], [-360, 0, 350], [-425, 0, 225],
        [-295, 0, 120], [-410, 0, 10], [-400, 0, -175], [-295, 0, -295]
      ]
    }
  };

  var MAX_KMH = 360;
  var TOP_SPEED = 0.98;
  var KMH_PER_SPEED = MAX_KMH / TOP_SPEED; // exact 360 km/h at TOP_SPEED
  var TRACK_HALF_WIDTH = 10.0;
  var OFF_TRACK_EDGE = 9.0;
  var BARRIER_LIMIT = 11.4;

  var DIFFICULTIES = {
    easy: {
      label: 'Easy',
      aiTopFactor: 0.74,
      aiCornerGrip: 0.86,
      aiCornerFloor: 0.56,
      aiAccel: 0.00084,
      aiBrake: 0.018,
      aiReaction: 0.055,
      aiAggression: 0.35,
      aiLineSkill: 0.38,
      aiDefense: 0.25,
      playerBrakeMult: 1.16,
      playerGrassDrag: 0.00085,
      playerSteerAssist: 0.24,
      playerCentrifugal: 0.34,
      playerGrip: 1.26,
      playerStability: 5.2,
      playerUndersteer: 0.32,
      playerOversteer: 0.16,
      playerOffTrackGrip: 0.62
    },
    medium: {
      label: 'Medium',
      aiTopFactor: 0.93,
      aiCornerGrip: 1.22,
      aiCornerFloor: 0.75,
      aiAccel: 0.00112,
      aiBrake: 0.026,
      aiReaction: 0.105,
      aiAggression: 0.70,
      aiLineSkill: 0.78,
      aiDefense: 0.62,
      playerBrakeMult: 1.05,
      playerGrassDrag: 0.00135,
      playerSteerAssist: 0.06,
      playerCentrifugal: 0.68,
      playerGrip: 1.08,
      playerStability: 3.4,
      playerUndersteer: 0.58,
      playerOversteer: 0.48,
      playerOffTrackGrip: 0.46
    },
    hard: {
      label: 'Hard',
      aiTopFactor: 0.996,
      aiCornerGrip: 1.56,
      aiCornerFloor: 0.85,
      aiAccel: 0.00134,
      aiBrake: 0.034,
      aiReaction: 0.155,
      aiAggression: 0.96,
      aiLineSkill: 1.0,
      aiDefense: 0.94,
      playerBrakeMult: 1.00,
      playerGrassDrag: 0.00185,
      playerSteerAssist: 0.0,
      playerCentrifugal: 0.96,
      playerGrip: 0.96,
      playerStability: 2.1,
      playerUndersteer: 0.84,
      playerOversteer: 0.84,
      playerOffTrackGrip: 0.36
    }
  };

  var state = {
    started: false, finished: false, countingDown: false, paused: false, inRaceView: false,
    totalLaps: 3, raceTime: 0, trackId: 'classic', aiCount: 9, difficulty: 'medium',
    quality: 'high', cameraMode: 'chase', fps: 0, frames: 0, fpsTime: 0
  };

  var scene, camera, renderer, trackCurve, trackLength, sunLight;
  var trackGroup = null;
  var trackBounds = { minX: -115, maxX: 115, minZ: -125, maxZ: 125 };
  var startLightMeshes = [];
  var finishFlag = null;
  var trackFlags = [];
  var cloudGroups = [];
  var sharedSpectators = [];
  var trackSpectators = [];
  var allSpectators = [];
  var sharedCrowdZones = [];
  var crowdZones = [];
  var specLegLInst = null;
  var specLegRInst = null;
  var specTorsoInst = null;
  var specHeadInst = null;
  var specCapInst = null;
  var specGlassesInst = null;
  var specArmLInst = null;
  var specArmRInst = null;
  var specFlagInst = null;
  var specBannerInst = null;
  var MAX_SPECTATORS = 340;
  var MAX_SPEC_FLAGS = 68;
  var MAX_SPEC_BANNERS = 36;
  var specFrameTick = 0;
  var crowdSurge = 0;
  var lastPlayerPos = -1;
  var lastOvertakeAt = 0;
  var countdownTimers = [];
  var cars = [];
  var player = null;
  var keys = {};
  var joy = { x: 0, y: 0, active: false, sx: 0, sy: 0, tx: 0, ty: 0 };
  var clock = null;
  var minimapCtx = null;
  var minimapBgCanvas = null;
  var minimapTransform = { scale: 1, ox: 0, oz: 0 };
  var activeCarList = [];
  var raceOrderBuf = [];
  var hudEls = null;
  var lastHud = {};
  var renderFrameTick = 0;

  // Smooth adaptive resolution scaling state (maintains stable ~60 FPS without quality drops)
  var adaptiveScale = 1.0;
  var baseQualityDpr = 1.5;
  var perfSampleTime = 0;
  var perfSampleFrames = 0;
  var highFpsStreak = 0;

  // Camera smoothing + collision shake
  var camPos = new THREE.Vector3(0, 10, -110);
  var camLook = new THREE.Vector3(0, 1, -90);
  var camHeading = 0;
  var camShake = 0;
  var camShakePhase = 0;
  var camBank = 0;

  // Lightweight bicycle-model vehicle physics constants
  var CAR_SPEED_SCALE = 66.0; // true physical world movement scale matching 0-360 km/h speedometer
  var CAR_WHEELBASE = 3.4;    // effective F1 wheelbase (scene meters)
  var STEER_MAX_LOW = 0.46;   // ~26.4 deg max front wheel angle at low speeds
  var STEER_MAX_HIGH = 0.120; // ~6.9 deg max front wheel angle at 360 km/h top speed

  // 10-speed automatic F1 transmission & realistic shift timing constants (0 = Neutral, 1..10 = Gears)
  // Speed bands: G1 0-40, G2 40-75, G3 75-110, G4 110-145, G5 145-180,
  //              G6 180-215, G7 215-250, G8 250-285, G9 285-325, G10 325-360 km/h
  var GEAR_COUNT = 10;
  var GEAR_MIN_KMH = [0,  0, 40,  75, 110, 145, 180, 215, 250, 285, 325];
  var GEAR_MAX_KMH = [0, 40, 75, 110, 145, 180, 215, 250, 285, 325, 360];
  var GEAR_TORQUE  = [0, 1.38, 1.24, 1.12, 0.94, 0.88, 0.86, 0.87, 0.88, 0.90, 0.90];
  var UPSHIFT_MIN_INTERVAL = 0.66;  // crisp 0.6-0.9 s minimum interval (never restricts launch)
  var SHIFT_CUT_DURATION   = 0.085; // 85 ms (80-120 ms) seamless shift power interruption
  var SHIFT_RECOVER_TIME   = 0.125; // 125 ms brisk progressive torque restoration after shift cut
  var ENGINE_IDLE_RPM = 4200;
  var ENGINE_REDLINE_RPM = 14400;
  var ENGINE_MAX_RPM = 15000;

  // Close-ratio 10-speed RPM model: maps each gear's speed band cleanly up to 14,400 RPM
  // with distinct 3,000-4,800 RPM upshift drops and continuous below-band downshift scaling
  function computeGearRpm(gear, kmh) {
    if (gear <= 1) {
      return ENGINE_IDLE_RPM + (kmh / GEAR_MAX_KMH[1]) * (ENGINE_REDLINE_RPM - ENGINE_IDLE_RPM);
    }
    var gMin = GEAR_MIN_KMH[gear];
    var gMax = GEAR_MAX_KMH[gear];
    var entryRpm = lerp(9200, 11350, (gear - 2) / (GEAR_COUNT - 2));
    if (kmh >= gMin) {
      var frac = (kmh - gMin) / Math.max(1, gMax - gMin);
      return entryRpm + frac * (ENGINE_REDLINE_RPM - entryRpm);
    }
    return ENGINE_IDLE_RPM + (kmh / Math.max(1, gMin)) * (entryRpm - ENGINE_IDLE_RPM);
  }

  // Reusable zero-GC scratch objects for RaceAudio telemetry & top-3 spatialized AI voices
  var _audioPayload = {
    speedRatio: 0, rpm: ENGINE_IDLE_RPM, maxRpm: ENGINE_MAX_RPM, gear: 0,
    throttle: 0, braking: false, offTrackBlend: 0, tyreSlip: 0,
    raceActive: false, inRaceView: false, countingDown: false, revBlip: 0
  };
  var _aiAudioSlots = [
    { dist: 999, pan: 0, doppler: 1, speedRatio: 0 },
    { dist: 999, pan: 0, doppler: 1, speedRatio: 0 },
    { dist: 999, pan: 0, doppler: 1, speedRatio: 0 }
  ];
  var _aiAudioOut = [];

  // Reusable scratch vectors & objects (zero per-frame GC allocations)
  var _posePt = new THREE.Vector3();
  var _poseTan = new THREE.Vector3();
  var _poseOut = { x: 0, z: 0, heading: 0 };
  var _poseOutB = { x: 0, z: 0, heading: 0 };
  var _inputOut = { x: 0, y: 0 };
  var _desiredPos = new THREE.Vector3();
  var _desiredLook = new THREE.Vector3();
  var _minimapPt = new THREE.Vector3();
  var _cockpitEye = new THREE.Vector3();
  var _cockpitLook = new THREE.Vector3();
  var cockpitRig = null;
  var cockpitVibPhase = 0;
  var cockpitLastDashTick = -1;
  var cockpitLastDashKey = '';
  var cockpitHudActive = false;

  // Particle pools
  var smokePool = [];
  var sparkPool = [];
  var confettiPool = [];
  var smokeTimer = 0;
  var dustTimer = 0;
  var confettiActive = false;
  var countdownElapsed = 0;
  var lastGear = 0;

  // Lightweight Three.js RenderTarget post-processing (radial high-speed blur)
  var postTarget = null;
  var postScene = null;
  var postCamera = null;
  var postMaterial = null;
  var asphaltTex = null;
  var grassTex = null;
  var checkerTex = null;
  var skyTex = null;
  var shadowTex = null;
  var bannerTextures = [];
  var envMapTex = null;
  var sharedCarGeos = null;

  // ---------- Helpers ----------
  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function lerpAngle(a, b, t) {
    var diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    return a + diff * t;
  }
  function shape(v) {
    var dead = 0.08, s = Math.abs(v) < dead ? 0 : (Math.abs(v) - dead) / (1 - dead);
    return Math.sign(v) * s * s * (3 - 2 * s);
  }
  function fmtTime(s) {
    if (!isFinite(s)) return '--:--.---';
    var m = Math.floor(s / 60), sec = s - m * 60;
    return m + ':' + (sec < 10 ? '0' : '') + sec.toFixed(3);
  }
  function cssColor(hex) { return '#' + ('000000' + hex.toString(16)).slice(-6); }
  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  // ---------- Procedural Canvas Textures (no external files) ----------
  function getAsphaltTexture() {
    if (asphaltTex) return asphaltTex;
    var cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#252932';
    ctx.fillRect(0, 0, cv.width, cv.height);

    // Dual racing groove + darker edge rubbering
    var groove = ctx.createLinearGradient(0, 0, cv.width, 0);
    groove.addColorStop(0.0, 'rgba(14,16,22,0.28)');
    groove.addColorStop(0.18, 'rgba(18,20,28,0.0)');
    groove.addColorStop(0.36, 'rgba(10,12,16,0.26)');
    groove.addColorStop(0.5, 'rgba(12,14,20,0.34)');
    groove.addColorStop(0.64, 'rgba(10,12,16,0.26)');
    groove.addColorStop(0.82, 'rgba(18,20,28,0.0)');
    groove.addColorStop(1.0, 'rgba(14,16,22,0.28)');
    ctx.fillStyle = groove;
    ctx.fillRect(0, 0, cv.width, cv.height);

    // Fine mineral aggregate + micro tarmac seams
    for (var i = 0; i < 9500; i++) {
      var x = Math.random() * cv.width, y = Math.random() * cv.height;
      var v = 24 + Math.floor(Math.random() * 34);
      ctx.fillStyle = 'rgb(' + v + ',' + (v + 2) + ',' + (v + 7) + ')';
      ctx.fillRect(x, y, i % 5 === 0 ? 2 : 1.5, i % 5 === 0 ? 2 : 1.5);
    }
    ctx.strokeStyle = 'rgba(12, 14, 18, 0.25)';
    ctx.lineWidth = 1.2;
    for (var cr = 0; cr < 8; cr++) {
      ctx.beginPath();
      var cy = (cr * 64) + 18;
      ctx.moveTo(40, cy);
      ctx.bezierCurveTo(180, cy + 6, 330, cy - 8, 470, cy + 2);
      ctx.stroke();
    }

    // Bright FIA white edge lines
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(10, 0, 12, cv.height);
    ctx.fillRect(cv.width - 22, 0, 12, cv.height);

    // Subtle centerline dashes
    ctx.fillStyle = 'rgba(240, 244, 250, 0.30)';
    for (var d = 16; d < cv.height; d += 64) {
      ctx.fillRect(cv.width / 2 - 3, d, 6, 26);
    }

    asphaltTex = new THREE.CanvasTexture(cv);
    asphaltTex.wrapS = THREE.ClampToEdgeWrapping;
    asphaltTex.wrapT = THREE.RepeatWrapping;
    asphaltTex.colorSpace = THREE.SRGBColorSpace;
    asphaltTex.anisotropy = 8;
    return asphaltTex;
  }

  function getGrassTexture() {
    if (grassTex) return grassTex;
    var cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#2d8237';
    ctx.fillRect(0, 0, 512, 512);
    // Soft organic meadow patches (avoids harsh repetitive grid stripes)
    for (var p = 0; p < 18; p++) {
      var px = (p * 137) % 512, py = (p * 193) % 512;
      var rad = 75 + (p % 4) * 35;
      var gr = ctx.createRadialGradient(px, py, 6, px, py, rad);
      gr.addColorStop(0, p % 2 === 0 ? 'rgba(68, 166, 74, 0.28)' : 'rgba(26, 98, 38, 0.24)');
      gr.addColorStop(1, 'rgba(45, 130, 55, 0)');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, 512, 512);
    }
    // Fine turf grain & clover highlights
    for (var i = 0; i < 6500; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(130, 210, 110, 0.08)' : 'rgba(8, 34, 14, 0.09)';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2.5, 2.5);
    }
    grassTex = new THREE.CanvasTexture(cv);
    grassTex.wrapS = THREE.RepeatWrapping;
    grassTex.wrapT = THREE.RepeatWrapping;
    grassTex.repeat.set(96, 96);
    grassTex.colorSpace = THREE.SRGBColorSpace;
    grassTex.anisotropy = 4;
    return grassTex;
  }

  function getCheckerTexture() {
    if (checkerTex) return checkerTex;
    var cv = document.createElement('canvas');
    cv.width = 128; cv.height = 64;
    var ctx = cv.getContext('2d');
    var size = 16;
    for (var y = 0; y < cv.height; y += size) {
      for (var x = 0; x < cv.width; x += size) {
        ctx.fillStyle = ((x / size + y / size) % 2 === 0) ? '#ffffff' : '#111318';
        ctx.fillRect(x, y, size, size);
      }
    }
    checkerTex = new THREE.CanvasTexture(cv);
    checkerTex.colorSpace = THREE.SRGBColorSpace;
    return checkerTex;
  }

  function getSkyTexture() {
    if (skyTex) return skyTex;
    var cv = document.createElement('canvas');
    cv.width = 64; cv.height = 256;
    var ctx = cv.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.0, '#16468b');
    g.addColorStop(0.28, '#3f84cf');
    g.addColorStop(0.49, '#93ccf2');
    g.addColorStop(0.56, '#d9eefc');
    g.addColorStop(0.66, '#a9cfe2');
    g.addColorStop(1.0, '#2d7a36');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 256);
    skyTex = new THREE.CanvasTexture(cv);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    return skyTex;
  }

  function getBannerTextures() {
    if (bannerTextures.length) return bannerTextures;
    var specs = [
      { bg: '#e10600', fg: '#ffffff', accent: '#ffd700', text: 'APEX GP' },
      { bg: '#0f172a', fg: '#22d3ee', accent: '#e10600', text: 'AERO TECH' },
      { bg: '#f59e0b', fg: '#0b0e14', accent: '#ffffff', text: 'NITRO FUEL' },
      { bg: '#1e3a8a', fg: '#ffffff', accent: '#38bdf8', text: 'VELOCITY' }
    ];
    bannerTextures = specs.map(function (sp) {
      var cv = document.createElement('canvas');
      cv.width = 256; cv.height = 64;
      var ctx = cv.getContext('2d');
      ctx.fillStyle = sp.bg;
      ctx.fillRect(0, 0, 256, 64);
      ctx.fillStyle = sp.accent;
      ctx.fillRect(0, 0, 14, 64);
      ctx.fillRect(242, 0, 14, 64);
      ctx.fillStyle = sp.fg;
      ctx.font = 'bold 28px system-ui, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sp.text, 128, 34);
      var tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    });
    return bannerTextures;
  }

  function applyEnvironmentMap(targetScene, targetRenderer) {
    if (!targetScene || !targetRenderer || typeof THREE.PMREMGenerator === 'undefined') return;
    if (window.NaturalEnv && window.NaturalEnv.applyEnvironmentMap) {
      window.NaturalEnv.applyEnvironmentMap(targetScene, targetRenderer);
      return;
    }
    if (!envMapTex) {
      var pmrem = new THREE.PMREMGenerator(targetRenderer);
      var envScene = new THREE.Scene();
      var dome = new THREE.Mesh(
        new THREE.SphereGeometry(30, 16, 12),
        new THREE.MeshBasicMaterial({ map: getSkyTexture(), side: THREE.BackSide })
      );
      envScene.add(dome);
      var sunOrb = new THREE.Mesh(
        new THREE.SphereGeometry(2.4, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xfff5db })
      );
      sunOrb.position.set(16, 20, 8);
      envScene.add(sunOrb);
      envMapTex = pmrem.fromScene(envScene, 0.035).texture;
      dome.geometry.dispose();
      dome.material.dispose();
      sunOrb.geometry.dispose();
      sunOrb.material.dispose();
      pmrem.dispose();
    }
    targetScene.environment = envMapTex;
  }

  // ---------- Track & Road Geometry ----------
  function buildTrackPoints(trackId) {
    var spec = TRACKS[trackId] || TRACKS.classic;
    return spec.points.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); });
  }

  function buildRoad(curve, segments, width, lengthHint) {
    var positions = [], normals = [], uvs = [], indices = [];
    var pt = new THREE.Vector3(), tan = new THREE.Vector3();
    var uvRepeat = Math.max(40, Math.round((lengthHint || 1600) / 16));
    for (var i = 0; i <= segments; i++) {
      var u = i / segments;
      curve.getPointAt(u, pt); curve.getTangentAt(u, tan);
      var nx = -tan.z, nz = tan.x;
      var len = Math.hypot(nx, nz) || 1; nx /= len; nz /= len;
      positions.push(pt.x - nx * width / 2, 0.06, pt.z - nz * width / 2);
      positions.push(pt.x + nx * width / 2, 0.06, pt.z + nz * width / 2);
      normals.push(0, 1, 0, 0, 1, 0);
      uvs.push(0, u * uvRepeat, 1, u * uvRepeat);
      if (i < segments) {
        var a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    return g;
  }

  function makeDistanceBoardTexture(label) {
    var cv = document.createElement('canvas');
    cv.width = 128; cv.height = 96;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 128, 96);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 120, 88);
    ctx.fillStyle = '#e10600';
    ctx.fillRect(8, 8, 112, 16);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 46px system-ui, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 64, 58);
    var tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeChevronTexture(dirRight) {
    var cv = document.createElement('canvas');
    cv.width = 128; cv.height = 96;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, 128, 96);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.strokeRect(3, 3, 122, 90);
    ctx.fillStyle = '#e10600';
    for (var x = 14; x < 104; x += 38) {
      ctx.beginPath();
      if (dirRight) {
        ctx.moveTo(x, 16); ctx.lineTo(x + 22, 48); ctx.lineTo(x, 80);
        ctx.lineTo(x + 14, 80); ctx.lineTo(x + 36, 48); ctx.lineTo(x + 14, 16);
      } else {
        ctx.moveTo(x + 36, 16); ctx.lineTo(x + 14, 48); ctx.lineTo(x + 36, 80);
        ctx.lineTo(x + 22, 80); ctx.lineTo(x, 48); ctx.lineTo(x + 22, 16);
      }
      ctx.closePath();
      ctx.fill();
    }
    var tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  var fenceTex = null;
  function getCatchFenceTexture() {
    if (fenceTex) return fenceTex;
    var cv = document.createElement('canvas');
    cv.width = 64; cv.height = 64;
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, 64, 64);
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
    ctx.lineWidth = 2;
    for (var i = 0; i <= 64; i += 16) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 64); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(64, i); ctx.stroke();
    }
    fenceTex = new THREE.CanvasTexture(cv);
    fenceTex.wrapS = THREE.RepeatWrapping;
    fenceTex.wrapT = THREE.RepeatWrapping;
    fenceTex.repeat.set(4, 2);
    return fenceTex;
  }

  function carPoseAt(u, lateral, out) {
    var uu = ((u % 1) + 1) % 1;
    trackCurve.getPointAt(uu, _posePt);
    trackCurve.getTangentAt(uu, _poseTan);
    var nx = -_poseTan.z, nz = _poseTan.x, len = Math.hypot(nx, nz) || 1; nx /= len; nz /= len;
    var target = out || _poseOut;
    target.x = _posePt.x + nx * lateral;
    target.z = _posePt.z + nz * lateral;
    target.heading = Math.atan2(_poseTan.x, _poseTan.z);
    return target;
  }

  function computeTrackBounds() {
    var minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (var i = 0; i <= 160; i++) {
      var p = trackCurve.getPointAt(i / 160);
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    }
    var pad = 16;
    trackBounds = {
      minX: minX - pad, maxX: maxX + pad,
      minZ: minZ - pad, maxZ: maxZ + pad
    };
  }

  // ---------- Procedural Number, Carbon, Tyre, Livery & Contact Shadow Textures ----------
  var numberTexCache = {};
  var carbonTexSet = null;
  var tyreTreadTexSet = null;
  var tyreSidewallTex = null;

  function markSharedTex(tex) {
    if (tex) tex.userData = Object.assign(tex.userData || {}, { sharedTex: true });
    return tex;
  }

  function getNumberTexture(num, bgHex) {
    var label = String(num || 1);
    var key = label + '_' + bgHex;
    if (numberTexCache[key]) return numberTexCache[key];
    var cv = document.createElement('canvas');
    cv.width = 160; cv.height = 160;
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, 160, 160);

    // Sleek angled motorsport number badge
    ctx.fillStyle = '#0e121a';
    ctx.beginPath();
    ctx.moveTo(22, 18); ctx.lineTo(148, 18); ctx.lineTo(138, 142); ctx.lineTo(12, 142);
    ctx.closePath();
    ctx.fill();

    // Accent racing stripe bar
    ctx.fillStyle = cssColor(bgHex);
    ctx.beginPath();
    ctx.moveTo(22, 18); ctx.lineTo(148, 18); ctx.lineTo(146, 36); ctx.lineTo(20, 36);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(22, 18); ctx.lineTo(148, 18); ctx.lineTo(138, 142); ctx.lineTo(12, 142);
    ctx.closePath();
    ctx.stroke();

    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 900 76px system-ui, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 78, 90);
    ctx.restore();

    var tex = markSharedTex(new THREE.CanvasTexture(cv));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    numberTexCache[key] = tex;
    return tex;
  }

  function getCarbonFiberTextures() {
    if (carbonTexSet) return carbonTexSet;
    var S = 128;
    var cv = document.createElement('canvas');
    cv.width = S; cv.height = S;
    var ctx = cv.getContext('2d');
    var bCv = document.createElement('canvas');
    bCv.width = S; bCv.height = S;
    var bCtx = bCv.getContext('2d');

    ctx.fillStyle = '#181c23';
    ctx.fillRect(0, 0, S, S);
    bCtx.fillStyle = '#707070';
    bCtx.fillRect(0, 0, S, S);

    // 2x2 diagonal twill carbon-fiber weave pattern
    var cell = 8;
    for (var y = 0; y < S; y += cell) {
      for (var x = 0; x < S; x += cell) {
        var phase = ((x / cell) + (y / cell)) % 4;
        var bright = (phase === 0 || phase === 1);
        var grad = ctx.createLinearGradient(x, y, x + cell, y + cell);
        if (bright) {
          grad.addColorStop(0.0, '#232833');
          grad.addColorStop(0.5, '#353d4d');
          grad.addColorStop(1.0, '#1e232c');
        } else {
          grad.addColorStop(0.0, '#13161c');
          grad.addColorStop(0.5, '#1e232d');
          grad.addColorStop(1.0, '#101318');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, cell - 0.6, cell - 0.6);

        bCtx.fillStyle = bright ? '#b6b6b6' : '#4a4a4a';
        bCtx.fillRect(x, y, cell - 0.6, cell - 0.6);
      }
    }

    var map = markSharedTex(new THREE.CanvasTexture(cv));
    map.wrapS = THREE.RepeatWrapping; map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(8, 8);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;

    var bump = markSharedTex(new THREE.CanvasTexture(bCv));
    bump.wrapS = THREE.RepeatWrapping; bump.wrapT = THREE.RepeatWrapping;
    bump.repeat.set(8, 8);
    bump.anisotropy = 4;

    carbonTexSet = { map: map, bumpMap: bump };
    return carbonTexSet;
  }

  function getTyreTreadTexture() {
    if (tyreTreadTexSet) return tyreTreadTexSet;
    var S = 256;
    var cv = document.createElement('canvas');
    cv.width = S; cv.height = S;
    var ctx = cv.getContext('2d');
    var bCv = document.createElement('canvas');
    bCv.width = S; bCv.height = S;
    var bCtx = bCv.getContext('2d');

    ctx.fillStyle = '#181a1f';
    ctx.fillRect(0, 0, S, S);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, S, S);

    // Heat-cycled slick rubber sheen bands across tread width
    var band = ctx.createLinearGradient(0, 0, 0, S);
    band.addColorStop(0.0, '#111317');
    band.addColorStop(0.22, '#22252c');
    band.addColorStop(0.50, '#2a2d34');
    band.addColorStop(0.78, '#22252c');
    band.addColorStop(1.0, '#111317');
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, S, S);

    // Subtle longitudinal scrub streaks & fine rubber grain (makes tyre spin readable)
    for (var i = 0; i < 4200; i++) {
      var x = (i * 73) % S;
      var y = (i * 139) % S;
      var v = 20 + (i % 24);
      ctx.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 3) + ')';
      ctx.fillRect(x, y, 5, 1.5);
      var bv = 95 + (i % 65);
      bCtx.fillStyle = 'rgb(' + bv + ',' + bv + ',' + bv + ')';
      bCtx.fillRect(x, y, 4, 1.5);
    }
    // Subtle wear indicator dimples around tread circumference
    ctx.fillStyle = 'rgba(10,11,14,0.65)';
    for (var d = 16; d < S; d += 64) {
      ctx.beginPath(); ctx.arc(d, 96, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(d, 160, 2.5, 0, Math.PI * 2); ctx.fill();
    }

    var map = markSharedTex(new THREE.CanvasTexture(cv));
    map.wrapS = THREE.RepeatWrapping; map.wrapT = THREE.ClampToEdgeWrapping;
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;

    var bump = markSharedTex(new THREE.CanvasTexture(bCv));
    bump.wrapS = THREE.RepeatWrapping; bump.wrapT = THREE.ClampToEdgeWrapping;

    tyreTreadTexSet = { map: map, bumpMap: bump };
    return tyreTreadTexSet;
  }

  function getTyreSidewallTexture() {
    if (tyreSidewallTex) return tyreSidewallTex;
    var S = 256, C = S / 2;
    var cv = document.createElement('canvas');
    cv.width = S; cv.height = S;
    var ctx = cv.getContext('2d');

    ctx.fillStyle = '#14161b';
    ctx.fillRect(0, 0, S, S);

    // Subtle molded concentric rubber sidewall ridges
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 2;
    [82, 92, 114, 122].forEach(function (r) {
      ctx.beginPath(); ctx.arc(C, C, r, 0, Math.PI * 2); ctx.stroke();
    });

    // Iconic F1 soft-compound crimson sidewall arcs + crisp radial markings
    ctx.strokeStyle = '#e10600';
    ctx.lineWidth = 8.5;
    ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.arc(C, C, 104, 0.28, Math.PI - 0.28); ctx.stroke();
    ctx.beginPath(); ctx.arc(C, C, 104, Math.PI + 0.28, Math.PI * 2 - 0.28); ctx.stroke();

    // Crisp sidewall lettering along opposite arcs (makes wheel rotation pop visually!)
    function drawArcText(text, radius, startAng, stepAng, color) {
      ctx.save();
      ctx.fillStyle = color;
      ctx.font = '900 13px system-ui, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (var i = 0; i < text.length; i++) {
        var a = startAng + i * stepAng;
        ctx.save();
        ctx.translate(C + Math.cos(a) * radius, C + Math.sin(a) * radius);
        ctx.rotate(a + Math.PI / 2);
        ctx.fillText(text[i], 0, 0);
        ctx.restore();
      }
      ctx.restore();
    }
    drawArcText('APEX P-ZERO', 104, -0.44, 0.088, '#f8fafc');
    drawArcText('SOFT GP', 104, Math.PI - 0.28, 0.095, '#ffd700');

    tyreSidewallTex = markSharedTex(new THREE.CanvasTexture(cv));
    tyreSidewallTex.colorSpace = THREE.SRGBColorSpace;
    tyreSidewallTex.anisotropy = 4;
    return tyreSidewallTex;
  }

  function makeCarLiveryTexture(primaryHex, secondaryHex, stripeStyle) {
    var cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512;
    var ctx = cv.getContext('2d');
    var pCol = cssColor(primaryHex);
    var sCol = cssColor(secondaryHex);

    // Base primary paint
    ctx.fillStyle = pCol;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle dark carbon-fiber lower chassis sill along bottom edges (u near 0 and 1)
    ctx.fillStyle = '#161a22';
    ctx.fillRect(0, 0, 62, 512);
    ctx.fillRect(450, 0, 62, 512);
    ctx.fillStyle = sCol;
    ctx.fillRect(62, 0, 12, 512);
    ctx.fillRect(438, 0, 12, 512);

    // Body-hugging stripes aligned to top spine (x = 256 -> u = 0.5)
    // Canvas y = 0 maps to nose tip (+Z), y = 512 maps to rear cowling (-Z)
    if (stripeStyle === 'center') {
      ctx.fillStyle = sCol;
      ctx.fillRect(224, 18, 64, 494);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(216, 26, 5, 486);
      ctx.fillRect(291, 26, 5, 486);
    } else if (stripeStyle === 'twin') {
      ctx.fillStyle = sCol;
      ctx.fillRect(216, 16, 28, 496);
      ctx.fillRect(268, 16, 28, 496);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(247, 24, 4, 488);
      ctx.fillRect(261, 24, 4, 488);
    } else if (stripeStyle === 'chevron') {
      ctx.fillStyle = sCol;
      for (var c = 0; c < 3; c++) {
        var cy = 62 + c * 68;
        ctx.beginPath();
        ctx.moveTo(256, cy);
        ctx.lineTo(356, cy + 46);
        ctx.lineTo(356, cy + 72);
        ctx.lineTo(256, cy + 26);
        ctx.lineTo(156, cy + 72);
        ctx.lineTo(156, cy + 46);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(252, 0, 8, 512);
    } else if (stripeStyle === 'checkered') {
      var sq = 16;
      for (var gy = 36; gy < 460; gy += sq) {
        for (var gx = 208; gx < 304; gx += sq) {
          var odd = (((gx / sq) + (gy / sq)) % 2 === 0);
          ctx.fillStyle = odd ? '#f8fafc' : '#12151c';
          ctx.fillRect(gx, gy, sq, sq);
        }
      }
      ctx.fillStyle = sCol;
      ctx.fillRect(202, 36, 6, 424);
      ctx.fillRect(304, 36, 6, 424);
    }

    // Subtle nose-tip aero trim & engine-cover cooling gill panel lines
    ctx.fillStyle = sCol;
    ctx.fillRect(140, 0, 232, 22);
    ctx.strokeStyle = 'rgba(10, 14, 22, 0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(74, 158); ctx.lineTo(438, 158); // Nose bulkhead seam
    ctx.moveTo(74, 340); ctx.lineTo(438, 340); // Engine cover seam
    ctx.stroke();

    // Subtle rear engine cooling louvres
    ctx.fillStyle = 'rgba(10, 12, 18, 0.52)';
    for (var lv = 0; lv < 6; lv++) {
      ctx.fillRect(142, 362 + lv * 14, 42, 5);
      ctx.fillRect(328, 362 + lv * 14, 42, 5);
    }

    var tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  function makeSidepodLiveryTexture(primaryHex, secondaryHex, stripeStyle) {
    var cv = document.createElement('canvas');
    cv.width = 256; cv.height = 256;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = cssColor(primaryHex);
    ctx.fillRect(0, 0, 256, 256);

    // Swept aerodynamic sidepod slash
    ctx.fillStyle = cssColor(secondaryHex);
    ctx.beginPath();
    ctx.moveTo(0, 170); ctx.lineTo(256, 86); ctx.lineTo(256, 132); ctx.lineTo(0, 214);
    ctx.closePath();
    ctx.fill();

    if (stripeStyle === 'checkered') {
      for (var x = 24; x < 232; x += 16) {
        ctx.fillStyle = ((x / 16) % 2 === 0) ? '#f8fafc' : '#111318';
        ctx.fillRect(x, 128, 16, 14);
        ctx.fillStyle = ((x / 16) % 2 === 0) ? '#111318' : '#f8fafc';
        ctx.fillRect(x, 142, 16, 14);
      }
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = 'italic 900 22px system-ui, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('APEX GP', 128, 126);
    }

    // Subtle top radiator cooling louvre slots
    ctx.fillStyle = 'rgba(12,15,22,0.55)';
    for (var l = 0; l < 6; l++) {
      ctx.fillRect(42 + l * 28, 36, 18, 6);
    }

    var tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function makeRearWingDecalTexture(bgHex) {
    var cv = document.createElement('canvas');
    cv.width = 256; cv.height = 64;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = cssColor(bgHex);
    ctx.fillRect(0, 0, 256, 64);

    // Dynamic contrast text (white on dark wings, dark slate on bright wings)
    var r = (bgHex >> 16) & 255, g = (bgHex >> 8) & 255, b = bgHex & 255;
    var luma = (r * 0.299 + g * 0.587 + b * 0.114);
    ctx.fillStyle = luma > 165 ? '#10141c' : '#f8fafc';
    ctx.font = 'italic 900 26px system-ui, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('APEX RACING', 128, 34);

    var tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  // ---------- Stylized Modern 3D Driver Avatar Builder (4 Distinct Variants) ----------
  function makeDriverSuitTexture(avatarId, pal) {
    var cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512;
    var ctx = cv.getContext('2d');
    var baseCol = cssColor(pal.suit);
    var panelCol = cssColor(pal.panel);
    var accentCol = cssColor(pal.accent);

    // Matte Nomex fabric base
    ctx.fillStyle = baseCol;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle quilted Nomex vertical stitch grain
    ctx.strokeStyle = 'rgba(255,255,255,0.035)';
    ctx.lineWidth = 2;
    for (var x = 8; x < 512; x += 16) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke();
    }

    // CylinderGeometry UV wraps x = 256 at +Z (front chest), x = 0 / 512 at -Z (back)
    // Side athletic color-blocking flank panels
    ctx.fillStyle = panelCol;
    ctx.fillRect(72, 0, 92, 512);
    ctx.fillRect(348, 0, 92, 512);

    // Variant-specific chest geometry & racing graphics
    if (avatarId === 'carbon') {
      // Diagonal stealth carbon slashes across front chest
      ctx.fillStyle = accentCol;
      ctx.beginPath();
      ctx.moveTo(156, 130); ctx.lineTo(356, 56); ctx.lineTo(356, 84); ctx.lineTo(156, 158);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.moveTo(156, 170); ctx.lineTo(356, 96); ctx.lineTo(356, 108); ctx.lineTo(156, 182);
      ctx.closePath(); ctx.fill();
    } else if (avatarId === 'neon') {
      // Aggressive geometric cyber V-panels
      ctx.fillStyle = accentCol;
      ctx.beginPath();
      ctx.moveTo(164, 70); ctx.lineTo(256, 185); ctx.lineTo(348, 70);
      ctx.lineTo(348, 104); ctx.lineTo(256, 220); ctx.lineTo(164, 104);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(164, 290, 184, 10);
    } else if (avatarId === 'champion') {
      // Royal gold championship chest yoke + twin pinstripes
      ctx.fillStyle = accentCol;
      ctx.fillRect(156, 48, 200, 42);
      ctx.beginPath();
      ctx.moveTo(164, 90); ctx.lineTo(256, 156); ctx.lineTo(348, 90);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(156, 42, 200, 5);
      ctx.fillRect(244, 156, 24, 356);
    } else {
      // Classic Aero: crisp motorsport chest bar + white chevron shoulder yoke
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(156, 58, 200, 32);
      ctx.fillStyle = accentCol;
      ctx.fillRect(156, 90, 200, 34);
      ctx.fillRect(154, 0, 10, 512);
      ctx.fillRect(348, 0, 10, 512);
    }

    // Center front suit zipper seam & subtle rib stitching
    ctx.strokeStyle = 'rgba(8,10,16,0.65)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(256, 0); ctx.lineTo(256, 512); ctx.stroke();

    // Subtle sponsor text across upper chest
    ctx.fillStyle = (avatarId === 'champion') ? '#151208' : '#f8fafc';
    ctx.font = 'italic 900 24px system-ui, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('APEX GP', 256, avatarId === 'champion' ? 68 : 107);

    // Back collar sponsor patch (near x = 0 / 512)
    ctx.fillStyle = accentCol;
    ctx.fillRect(0, 88, 64, 24);
    ctx.fillRect(448, 88, 64, 24);

    var tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function makeHelmetLiveryTexture(avatarId, pal) {
    var cv = document.createElement('canvas');
    cv.width = 512; cv.height = 256;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = cssColor(pal.helmet);
    ctx.fillRect(0, 0, 512, 256);

    // Lower dark rim trim
    ctx.fillStyle = '#121620';
    ctx.fillRect(0, 212, 512, 44);

    // Dynamic swept side accent stripes wrapping cleanly around the Lathe helmet
    ctx.fillStyle = cssColor(pal.accent);
    if (avatarId === 'carbon') {
      ctx.fillRect(0, 92, 512, 18);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 114, 512, 6);
      ctx.fillStyle = cssColor(pal.accent);
      ctx.fillRect(0, 198, 512, 14);
    } else if (avatarId === 'neon') {
      ctx.beginPath();
      ctx.moveTo(0, 128); ctx.lineTo(128, 80); ctx.lineTo(256, 128);
      ctx.lineTo(384, 80); ctx.lineTo(512, 128); ctx.lineTo(512, 160);
      ctx.lineTo(384, 112); ctx.lineTo(256, 160); ctx.lineTo(128, 112);
      ctx.lineTo(0, 160);
      ctx.closePath(); ctx.fill();
    } else if (avatarId === 'champion') {
      // Metallic gold band & laurel crest accents
      ctx.fillRect(0, 56, 512, 24);
      ctx.fillStyle = '#141720';
      ctx.fillRect(0, 82, 512, 14);
      ctx.fillStyle = cssColor(pal.accent);
      ctx.fillRect(0, 186, 512, 18);
    } else {
      // Classic Aero: twin crimson/charcoal sweep bands
      ctx.fillRect(0, 74, 512, 22);
      ctx.fillStyle = '#141822';
      ctx.fillRect(0, 98, 512, 12);
      ctx.fillStyle = cssColor(pal.accent);
      ctx.fillRect(0, 196, 512, 12);
    }

    var tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function buildDriverAvatar(avatarId, helmetHex, suitHex, num) {
    var g = new THREE.Group();
    var id = avatarId || 'classic';
    var customHelm = helmetHex !== undefined ? Number(helmetHex) : 0xf4f6f9;
    var customSuit = suitHex !== undefined ? Number(suitHex) : 0x1c2230;

    // 4 visually distinct driver variants (suit blocks, visor tint, trim, gloves & helmet aero)
    var pal = {
      suit: customSuit,
      panel: 0x141822,
      accent: 0xe10600,
      helmet: customHelm,
      visor: 0x0b1324,
      glove: 0xe10600,
      buckle: 0xe2e8f0
    };
    if (id === 'classic') {
      pal.suit = 0x1a202c;
      pal.panel = 0xc81414;
      pal.accent = 0xe10600;
      pal.visor = 0x0c1426;
      pal.glove = 0xd61c1c;
    } else if (id === 'carbon') {
      pal.suit = 0x141923;
      pal.panel = 0x0c1018;
      pal.accent = 0x22d3ee;
      pal.helmet = 0x18202e;
      pal.visor = 0x1d4ed8;
      pal.glove = 0x0e1420;
      pal.buckle = 0x38bdf8;
    } else if (id === 'neon') {
      pal.suit = 0x1b1236;
      pal.panel = 0x120d22;
      pal.accent = 0x22c55e;
      pal.helmet = 0x1f1938;
      pal.visor = 0x059669;
      pal.glove = 0x16a34a;
      pal.buckle = 0x4ade80;
    } else if (id === 'champion') {
      pal.suit = 0x18140d;
      pal.panel = 0x2a200d;
      pal.accent = 0xffcf33;
      pal.helmet = 0xfaf6ec;
      pal.visor = 0xb4780a;
      pal.glove = 0xf8fafc;
      pal.buckle = 0xffd700;
    }

    var cf = getCarbonFiberTextures();
    var GlossMat = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;

    // Matte Nomex racing suit (subtle fabric response, never flat plastic)
    var suitTex = makeDriverSuitTexture(id, pal);
    var suitMat = new THREE.MeshStandardMaterial({
      map: suitTex, roughness: 0.80, metalness: 0.06, envMapIntensity: 0.55
    });
    var suitSolidMat = new THREE.MeshStandardMaterial({
      color: pal.suit, roughness: 0.80, metalness: 0.06, envMapIntensity: 0.55
    });
    var panelMat = new THREE.MeshStandardMaterial({
      color: pal.panel, roughness: 0.76, metalness: 0.08, envMapIntensity: 0.6
    });
    var trimMat = new THREE.MeshStandardMaterial({
      color: pal.accent, roughness: 0.42, metalness: 0.28, envMapIntensity: 0.9
    });
    var carbonMat = new GlossMat({
      map: cf.map, bumpMap: cf.bumpMap, bumpScale: 0.01,
      color: 0xd0d6e0, roughness: 0.36, metalness: 0.38, clearcoat: 0.55, envMapIntensity: 1.0
    });
    var gloveMat = new THREE.MeshStandardMaterial({
      color: pal.glove, roughness: 0.72, metalness: 0.08
    });
    var metalMat = new THREE.MeshStandardMaterial({
      color: pal.buckle, roughness: 0.22, metalness: 0.88, envMapIntensity: 1.35
    });
    var helmTex = makeHelmetLiveryTexture(id, pal);
    var helmMat = new GlossMat({
      map: helmTex, roughness: 0.14, metalness: 0.26,
      clearcoat: 1.0, clearcoatRoughness: 0.06, envMapIntensity: 1.45
    });
    var visorMat = new GlossMat({
      color: pal.visor, roughness: 0.05, metalness: 0.93,
      clearcoat: 1.0, clearcoatRoughness: 0.03, envMapIntensity: 1.75
    });

    // 1. Lower Hip Base & FIA Racing Belt (grounded neatly on turntable at y = 0)
    var hipBase = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.26, 18), panelMat);
    hipBase.scale.set(1.04, 1.0, 0.68);
    hipBase.position.set(0, 0.13, 0);
    hipBase.castShadow = true; hipBase.receiveShadow = true;
    g.add(hipBase);

    var belt = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.095, 18), carbonMat);
    belt.scale.set(1.06, 1.0, 0.70);
    belt.position.set(0, 0.27, 0);
    g.add(belt);

    var buckle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.085, 0.045), metalMat);
    buckle.position.set(0, 0.27, 0.265);
    g.add(buckle);
    var buckleInner = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.042, 0.052), trimMat);
    buckleInner.position.set(0, 0.27, 0.268);
    g.add(buckleInner);

    // 2. Upper Body Pivot (drives subtle breathing animation in showroom)
    var upperBody = new THREE.Group();
    upperBody.position.set(0, 0.28, 0);
    g.add(upperBody);

    // Tapered athletic racing suit torso (smooth rounded chest & narrow waist)
    var torso = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.34, 0.68, 18), suitMat);
    torso.scale.set(1.06, 1.0, 0.66);
    torso.position.set(0, 0.34, 0);
    torso.castShadow = true; torso.receiveShadow = true;
    upperBody.add(torso);

    // Upper pectoral chest contour & clavicle yoke
    var chestYoke = new THREE.Mesh(new THREE.SphereGeometry(0.43, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), suitSolidMat);
    chestYoke.scale.set(1.08, 0.44, 0.68);
    chestYoke.position.set(0, 0.60, 0);
    chestYoke.castShadow = true;
    upperBody.add(chestYoke);

    // Crisp angled chest racing number badge
    var numPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.28, 0.28),
      new THREE.MeshStandardMaterial({ map: getNumberTexture(num || 7, pal.accent), transparent: true, roughness: 0.42 })
    );
    numPlate.position.set(0.16, 0.30, 0.275);
    numPlate.rotation.y = 0.18;
    upperBody.add(numPlate);

    // Subtle left-chest FIA/team crest patch
    var badgeBase = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.018), trimMat);
    badgeBase.position.set(-0.18, 0.34, 0.275);
    badgeBase.rotation.y = -0.18;
    upperBody.add(badgeBase);

    // Sculpted Carbon-Fiber HANS Collar & Fireproof Neck Balaclava
    var hansYoke = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 10, 20, Math.PI * 1.35), carbonMat);
    hansYoke.rotation.x = Math.PI / 2 + 0.14;
    hansYoke.rotation.z = -Math.PI * 0.18;
    hansYoke.position.set(0, 0.72, -0.02);
    hansYoke.castShadow = true;
    upperBody.add(hansYoke);

    [-0.14, 0.14].forEach(function (hx) {
      var strap = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.24, 0.03), trimMat);
      strap.position.set(hx, 0.62, 0.21);
      strap.rotation.x = -0.45;
      upperBody.add(strap);
    });

    var neckCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.22, 0.14, 14), trimMat);
    neckCollar.position.set(0, 0.73, 0);
    upperBody.add(neckCollar);

    var balaclava = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.165, 0.18, 14), new THREE.MeshStandardMaterial({ color: 0x11141b, roughness: 0.9 }));
    balaclava.position.set(0, 0.84, 0);
    upperBody.add(balaclava);

    // 3. Contoured Shoulders, Extraction Straps, Articulated Arms & Racing Gloves
    var armPivots = [];
    [-1, 1].forEach(function (side) {
      // Shoulder deltoid cap + iconic F1 extraction-strap epaulette
      var shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.185, 12, 10), panelMat);
      shoulder.scale.set(1.0, 0.92, 0.95);
      shoulder.position.set(side * 0.50, 0.60, 0);
      shoulder.castShadow = true;
      upperBody.add(shoulder);

      var epaulette = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.038, 0.095), trimMat);
      epaulette.position.set(side * 0.42, 0.72, 0);
      epaulette.rotation.z = side * -0.24;
      upperBody.add(epaulette);

      // Articulated arm group (upper arm -> elbow -> forearm -> racing glove)
      var armGrp = new THREE.Group();
      armGrp.position.set(side * 0.52, 0.58, 0);
      armGrp.rotation.z = side * 0.16;
      armGrp.rotation.x = 0.08;
      upperBody.add(armGrp);
      armPivots.push(armGrp);

      var upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.11, 0.40, 12), suitSolidMat);
      upperArm.position.set(0, -0.20, 0);
      upperArm.castShadow = true;
      armGrp.add(upperArm);

      var sleeveStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.12, 0.055, 12), trimMat);
      sleeveStripe.position.set(0, -0.22, 0);
      armGrp.add(sleeveStripe);

      var elbow = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), panelMat);
      elbow.position.set(0, -0.40, 0);
      armGrp.add(elbow);

      // Forward-bent forearm in confident ready-to-race pose
      var forearmGrp = new THREE.Group();
      forearmGrp.position.set(0, -0.40, 0);
      forearmGrp.rotation.x = -0.58;
      forearmGrp.rotation.z = side * -0.18;
      armGrp.add(forearmGrp);

      var forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.082, 0.34, 12), panelMat);
      forearm.position.set(0, -0.17, 0);
      forearm.castShadow = true;
      forearmGrp.add(forearm);

      // Sculpted racing glove (cuff + padded palm + armored knuckle guard)
      var cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.090, 0.088, 0.07, 10), trimMat);
      cuff.position.set(0, -0.34, 0);
      forearmGrp.add(cuff);

      var hand = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), gloveMat);
      hand.scale.set(0.82, 1.18, 0.96);
      hand.position.set(0, -0.44, 0.015);
      hand.castShadow = true;
      forearmGrp.add(hand);

      var knuckles = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 0.065), carbonMat);
      knuckles.position.set(0, -0.45, 0.055);
      forearmGrp.add(knuckles);
    });

    // 4. Sculpted Aerodynamic Racing Helmet, Curved Mirror Visor & Variant Aero Crest
    var headPivot = new THREE.Group();
    headPivot.position.set(0, 0.90, 0);
    upperBody.add(headPivot);

    var hProfile = [
      new THREE.Vector2(0.01, -0.24),
      new THREE.Vector2(0.24, -0.23),
      new THREE.Vector2(0.32, -0.12),
      new THREE.Vector2(0.355, 0.02),
      new THREE.Vector2(0.34,  0.16),
      new THREE.Vector2(0.26,  0.27),
      new THREE.Vector2(0.12,  0.33),
      new THREE.Vector2(0.01,  0.345)
    ];
    var helmetShell = new THREE.Mesh(new THREE.LatheGeometry(hProfile, 26), helmMat);
    helmetShell.scale.set(0.95, 1.0, 1.12);
    helmetShell.position.set(0, 0.24, 0.01);
    helmetShell.castShadow = true;
    headPivot.add(helmetShell);

    // Contoured chin bar & carbon front chin air-vent scoop
    var chinGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.14, 16, 1, false, -Math.PI * 0.42, Math.PI * 0.84), helmMat);
    chinGuard.position.set(0, 0.11, 0.16);
    headPivot.add(chinGuard);

    var chinVent = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.06), carbonMat);
    chinVent.position.set(0, 0.11, 0.39);
    headPivot.add(chinVent);

    // Curved wrap-around mirror visor (+Z centered at phi = +PI/2)
    var visorShell = new THREE.Mesh(
      new THREE.SphereGeometry(0.362, 22, 12, Math.PI * 0.5 - 0.92, 1.84, Math.PI * 0.34, Math.PI * 0.27),
      visorMat
    );
    visorShell.scale.set(0.96, 1.0, 1.13);
    visorShell.position.set(0, 0.25, 0.025);
    headPivot.add(visorShell);

    // Visor brow strip & side pivot bolts
    var browStrip = new THREE.Mesh(
      new THREE.SphereGeometry(0.366, 20, 6, Math.PI * 0.5 - 0.88, 1.76, Math.PI * 0.32, Math.PI * 0.06),
      trimMat
    );
    browStrip.scale.set(0.96, 1.0, 1.13);
    browStrip.position.set(0, 0.255, 0.025);
    headPivot.add(browStrip);

    [-0.33, 0.33].forEach(function (vx) {
      var bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.025, 10), metalMat);
      bolt.rotation.z = Math.PI / 2;
      bolt.position.set(vx, 0.25, 0.09);
      headPivot.add(bolt);
    });

    // Rear helmet aerodynamic spoiler & variant-distinct crown details
    var rearSpoiler = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.045, 0.16), carbonMat);
    rearSpoiler.position.set(0, 0.44, -0.29);
    rearSpoiler.rotation.x = 0.28;
    headPivot.add(rearSpoiler);

    if (id === 'carbon') {
      // Twin stealth carbon aero blades along helmet crown
      [-0.10, 0.10].forEach(function (bx) {
        var blade = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.085, 0.44), trimMat);
        blade.position.set(bx, 0.56, -0.04);
        headPivot.add(blade);
      });
    } else if (id === 'neon') {
      // Swept dual-element neon aero wing + twin side intake pods
      var neonWing = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.042, 0.16), trimMat);
      neonWing.position.set(0, 0.51, -0.28);
      neonWing.rotation.x = 0.30;
      headPivot.add(neonWing);
      [-0.22, 0.22].forEach(function (px) {
        var pod = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.24), trimMat);
        pod.position.set(px, 0.48, -0.10);
        headPivot.add(pod);
      });
    } else if (id === 'champion') {
      // Sculpted metallic gold championship crown crest & rear diffuser wing
      var crownFin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.50), metalMat);
      crownFin.position.set(0, 0.57, -0.05);
      headPivot.add(crownFin);
      var goldWing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.16), metalMat);
      goldWing.position.set(0, 0.49, -0.30);
      goldWing.rotation.x = 0.26;
      headPivot.add(goldWing);
    } else {
      // Classic Aero: sleek central dorsal aero ridge
      var classicCrest = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.075, 0.46), trimMat);
      classicCrest.position.set(0, 0.56, -0.04);
      headPivot.add(classicCrest);
    }

    // Expose lightweight idle animation pivots for the showroom preview loop
    g.userData.anim = {
      upperBody: upperBody,
      headPivot: headPivot,
      armL: armPivots[0],
      armR: armPivots[1]
    };
    return g;
  }
  function getContactShadowTexture() {
    if (shadowTex) return shadowTex;
    var W = 256, H = 512;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, W, H);

    function softEllipse(cx, cy, rx, ry, alpha) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(rx, ry);
      var grad = ctx.createRadialGradient(0, 0, 0.12, 0, 0, 1.0);
      grad.addColorStop(0.0, 'rgba(3, 5, 10, ' + alpha + ')');
      grad.addColorStop(0.55, 'rgba(3, 5, 10, ' + (alpha * 0.48) + ')');
      grad.addColorStop(1.0, 'rgba(3, 5, 10, 0.0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(0, 0, 1.0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Soft outer ambient shadow under full chassis + front/rear wings
    softEllipse(128, 256, 114, 232, 0.44);
    // Deep Venturi floor & monocoque underbody core shadow
    softEllipse(128, 266, 76, 152, 0.68);
    // Front wing overhang soft shadow (+Z maps toward top of shadow plane)
    softEllipse(128, 80, 108, 42, 0.48);
    // Rear diffuser & rear wing shadow
    softEllipse(128, 428, 86, 48, 0.52);
    // Crisp dark ambient-occlusion contact patches directly under all 4 tyres
    softEllipse(54, 152, 28, 48, 0.85);
    softEllipse(202, 152, 28, 48, 0.85);
    softEllipse(52, 376, 33, 52, 0.88);
    softEllipse(204, 376, 33, 52, 0.88);

    shadowTex = markSharedTex(new THREE.CanvasTexture(cv));
    return shadowTex;
  }

  // Smooth multi-station aerodynamic loft builder (CCW section rings from rear -Z to front +Z -> outward normals)
  function buildLoftedGeo(sections, capRear, capFront) {
    var ringLen = sections[0].pts.length;
    var numSec = sections.length;
    var positions = [];
    var uvs = [];
    var indices = [];

    for (var s = 0; s < numSec; s++) {
      var sec = sections[s];
      var v = s / Math.max(1, numSec - 1);
      for (var p = 0; p <= ringLen; p++) {
        var pt = sec.pts[p % ringLen];
        positions.push(pt[0], pt[1], sec.z);
        uvs.push(p / ringLen, v);
      }
    }

    var stride = ringLen + 1;
    for (var s2 = 0; s2 < numSec - 1; s2++) {
      for (var p2 = 0; p2 < ringLen; p2++) {
        var a = s2 * stride + p2;
        var b = a + 1;
        var c = (s2 + 1) * stride + p2;
        var d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }

    function addCap(secIdx, flip) {
      var secC = sections[secIdx];
      var cx = 0, cy = 0;
      for (var i = 0; i < ringLen; i++) { cx += secC.pts[i][0]; cy += secC.pts[i][1]; }
      cx /= ringLen; cy /= ringLen;
      var centerIdx = positions.length / 3;
      positions.push(cx, cy, secC.z);
      uvs.push(0.5, secIdx === 0 ? 0 : 1);
      var base = secIdx * stride;
      for (var k = 0; k < ringLen; k++) {
        if (flip) indices.push(centerIdx, base + k + 1, base + k);
        else indices.push(centerIdx, base + k, base + k + 1);
      }
    }
    if (capRear !== false) addCap(0, true);
    if (capFront !== false) addCap(numSec - 1, false);

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  function mirrorGeoX(srcGeo) {
    var g = srcGeo.clone();
    var pos = g.attributes.position;
    for (var i = 0; i < pos.count; i++) pos.setX(i, -pos.getX(i));
    if (g.index) {
      var idx = g.index.array;
      for (var t = 0; t < idx.length; t += 3) {
        var tmp = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = tmp;
      }
      g.index.needsUpdate = true;
    }
    g.computeVertexNormals();
    return g;
  }

  // Symmetrical rounded super-ellipse cross-section helper (CCW starting bottom-center)
  function makeHullRing(z, halfW, yBot, yMid, yTop, topNarrow, shoulderFull) {
    var hw = halfW;
    var tw = halfW * (topNarrow || 0.72);
    var sh = shoulderFull || 0.94;
    return {
      z: z,
      pts: [
        [0, yBot],
        [hw * 0.62, yBot + 0.01],
        [hw * 0.96, lerp(yBot, yMid, 0.45)],
        [hw, yMid],
        [hw * sh, lerp(yMid, yTop, 0.58)],
        [tw, lerp(yMid, yTop, 0.90)],
        [0, yTop],
        [-tw, lerp(yMid, yTop, 0.90)],
        [-hw * sh, lerp(yMid, yTop, 0.58)],
        [-hw, yMid],
        [-hw * 0.96, lerp(yBot, yMid, 0.45)],
        [-hw * 0.62, yBot + 0.01]
      ]
    };
  }

  function mergeCarGeos(geos) {
    var total = 0;
    var norm = geos.map(function (g) {
      var ni = g.index ? g.toNonIndexed() : g.clone();
      if (!ni.attributes.normal) ni.computeVertexNormals();
      total += ni.attributes.position.count;
      return ni;
    });
    var pos = new Float32Array(total * 3);
    var nrm = new Float32Array(total * 3);
    var uvs = new Float32Array(total * 2);
    var off = 0;
    norm.forEach(function (ng) {
      var cnt = ng.attributes.position.count;
      pos.set(ng.attributes.position.array, off * 3);
      nrm.set(ng.attributes.normal.array, off * 3);
      if (ng.attributes.uv) uvs.set(ng.attributes.uv.array, off * 2);
      off += cnt;
      ng.dispose();
    });
    var out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
    out.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    return out;
  }

  function placeGeo(src, px, py, pz, rx, ry, rz, sx, sy, sz) {
    var g = src.clone();
    if (sx !== undefined || sy !== undefined || sz !== undefined) {
      g.scale(sx !== undefined ? sx : 1, sy !== undefined ? sy : 1, sz !== undefined ? sz : 1);
    }
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    if (px || py || pz) g.translate(px || 0, py || 0, pz || 0);
    return g;
  }

  function buildYSpokeWheelGeo(radius) {
    var parts = [];
    var spokeLen = radius * 0.54;
    for (var sp = 0; sp < 5; sp++) {
      var baseAng = (sp * Math.PI * 2) / 5;
      [-0.14, 0.14].forEach(function (split) {
        var g = new THREE.BoxGeometry(0.032, spokeLen, 0.022);
        var a = baseAng + split;
        g.rotateX(a);
        g.translate(0, Math.cos(a) * (spokeLen * 0.52), Math.sin(a) * (spokeLen * 0.52));
        parts.push(g);
      });
    }
    return mergeCarGeos(parts);
  }

  // Profiled rounded-shoulder F1 slick tyre (revolved around X axle)
  function buildF1TyreGeo(r, w) {
    var pts = [
      new THREE.Vector2(r * 0.55, -w * 0.43),
      new THREE.Vector2(r * 0.76, -w * 0.49),
      new THREE.Vector2(r * 0.91, -w * 0.50),
      new THREE.Vector2(r * 0.975, -w * 0.46),
      new THREE.Vector2(r * 1.00, -w * 0.37),
      new THREE.Vector2(r * 1.00, w * 0.37),
      new THREE.Vector2(r * 0.975, w * 0.46),
      new THREE.Vector2(r * 0.91, w * 0.50),
      new THREE.Vector2(r * 0.76, w * 0.49),
      new THREE.Vector2(r * 0.55, w * 0.43)
    ];
    var geo = new THREE.LatheGeometry(pts, 26);
    geo.rotateZ(Math.PI / 2);
    return geo;
  }

  function getSharedCarGeos() {
    if (sharedCarGeos) return sharedCarGeos;
    var mark = function (geo) { geo.userData.sharedGeo = true; return geo; };

    // 1. Continuous sculpted aerodynamic monocoque survival cell + drooping modern F1 nose cone
    var chassisGeo = mark(buildLoftedGeo([
      makeHullRing(-1.62, 0.16, 0.24, 0.34, 0.46, 0.72, 0.90), // Tight coke-bottle rear tail
      makeHullRing(-1.18, 0.28, 0.22, 0.38, 0.56, 0.74, 0.92), // Rear gearbox fairing
      makeHullRing(-0.55, 0.40, 0.21, 0.42, 0.62, 0.78, 0.94), // Engine cowling waist
      makeHullRing(0.05, 0.42, 0.21, 0.44, 0.61, 0.80, 0.95), // Cockpit shoulder surround
      makeHullRing(0.65, 0.38, 0.21, 0.43, 0.59, 0.80, 0.95), // Forward cockpit bulkhead
      makeHullRing(1.28, 0.32, 0.22, 0.39, 0.52, 0.74, 0.92), // Front suspension bulkhead
      makeHullRing(1.92, 0.23, 0.21, 0.33, 0.42, 0.68, 0.90), // Sloping aero nose bridge
      makeHullRing(2.46, 0.15, 0.19, 0.26, 0.32, 0.64, 0.88), // Drooping nose tip
      makeHullRing(2.74, 0.08, 0.19, 0.22, 0.25, 0.60, 0.85)  // Rounded FIA nose cap
    ], true, true));

    // 2. Sculpted 2024/2025-spec downwash undercut sidepod (Right side + exact mirrored Left side)
    function makePodRing(z, xIn, xOut, yBot, yUnder, yTop, topInset) {
      return {
        z: z,
        pts: [
          [xIn, yBot],
          [lerp(xIn, xOut, 0.55), yBot + 0.015],
          [xOut * 0.96, yUnder],
          [xOut, lerp(yUnder, yTop, 0.56)],
          [lerp(xIn, xOut, topInset), yTop],
          [xIn, yTop + 0.025],
          [xIn, lerp(yBot, yTop, 0.5)]
        ]
      };
    }
    var sidepodGeoR = mark(buildLoftedGeo([
      makePodRing(-1.32, 0.19, 0.31, 0.23, 0.27, 0.39, 0.55), // Tapered coke-bottle exit
      makePodRing(-0.88, 0.25, 0.52, 0.23, 0.30, 0.48, 0.66), // Downwash ramp slope
      makePodRing(-0.34, 0.32, 0.72, 0.23, 0.33, 0.56, 0.74), // Broad sidepod shoulder
      makePodRing(0.18, 0.34, 0.79, 0.24, 0.36, 0.57, 0.78), // Deep undercut mid-waist
      makePodRing(0.54, 0.33, 0.75, 0.31, 0.39, 0.55, 0.80), // Overhanging inlet lip
      makePodRing(0.64, 0.32, 0.66, 0.37, 0.42, 0.52, 0.78)  // Sculpted cooling scoop hood
    ], true, true));
    var sidepodGeoL = mark(mirrorGeoX(sidepodGeoR));

    // 3. Sculpted Teardrop Roll-Hoop Airbox & Tapered Engine Spine
    var engineCoverGeo = mark(buildLoftedGeo([
      makeHullRing(-1.54, 0.05, 0.44, 0.50, 0.56, 0.72, 0.90),
      makeHullRing(-1.05, 0.10, 0.51, 0.60, 0.70, 0.70, 0.90),
      makeHullRing(-0.48, 0.16, 0.55, 0.68, 0.83, 0.72, 0.92),
      makeHullRing(-0.08, 0.18, 0.56, 0.72, 0.88, 0.74, 0.94),
      makeHullRing(0.04, 0.15, 0.61, 0.74, 0.86, 0.74, 0.92)
    ], true, true));

    // 4. Tapered Aerodynamic Dorsal Shark Fin (spans z = -1.46..-0.22 behind roll hoop)
    var finShape = new THREE.Shape();
    finShape.moveTo(-1.46, 0.54);
    finShape.lineTo(-0.22, 0.78);
    finShape.lineTo(-0.22, 0.94);
    finShape.quadraticCurveTo(-0.88, 0.97, -1.46, 0.88);
    finShape.closePath();
    var sharkFinGeo = mark(new THREE.ExtrudeGeometry(finShape, {
      depth: 0.036, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1
    }));
    sharkFinGeo.rotateY(-Math.PI / 2);
    sharkFinGeo.translate(0.018, 0, 0);

    // 5. Sculpted Venturi Ground-Effect Floor Plank with T-tray front splitter
    var floorShape = new THREE.Shape();
    floorShape.moveTo(-0.56, -1.66);
    floorShape.lineTo(0.56, -1.66);
    floorShape.lineTo(0.84, -1.05);
    floorShape.lineTo(0.86, 0.58);
    floorShape.quadraticCurveTo(0.80, 0.92, 0.48, 1.02);
    floorShape.lineTo(0.24, 1.26);
    floorShape.lineTo(-0.24, 1.26);
    floorShape.lineTo(-0.48, 1.02);
    floorShape.quadraticCurveTo(-0.80, 0.92, -0.86, 0.58);
    floorShape.lineTo(-0.84, -1.05);
    floorShape.closePath();
    var floorGeo = mark(new THREE.ExtrudeGeometry(floorShape, {
      depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1
    }));
    floorGeo.rotateX(Math.PI / 2);

    // 6. Swept Cambered Front Wing Main Plane & Upper Cascade Flaps
    function makeAirfoilWing(span, chord, camber, thickness, sweepBack, dihedral) {
      var shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.quadraticCurveTo(chord * 0.45, camber + thickness, chord, 0.008);
      shape.lineTo(chord, -0.012);
      shape.quadraticCurveTo(chord * 0.45, camber - thickness * 0.45, 0, -0.018);
      shape.closePath();
      var g = new THREE.ExtrudeGeometry(shape, { depth: span, steps: 6, bevelEnabled: false });
      // rotateY(+PI/2): (x,y,z) -> (z,y,-x) => span along +X (0..span), chord along -Z (0..-chord)
      g.rotateY(Math.PI / 2);
      var p = g.attributes.position;
      for (var i = 0; i < p.count; i++) {
        var x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        var t = clamp(x / Math.max(0.01, span), 0, 1);
        p.setXYZ(i, x, y + dihedral * t * t, z - sweepBack * t);
      }
      g.computeVertexNormals();
      return g;
    }
    var frontMainR = mark(makeAirfoilWing(1.06, 0.44, 0.032, 0.022, 0.16, 0.02));
    var frontMainL = mark(mirrorGeoX(frontMainR));
    var frontFlap1R = mark(makeAirfoilWing(1.00, 0.24, 0.026, 0.016, 0.14, 0.05));
    var frontFlap1L = mark(mirrorGeoX(frontFlap1R));
    var frontFlap2R = mark(makeAirfoilWing(0.94, 0.18, 0.022, 0.013, 0.13, 0.08));
    var frontFlap2L = mark(mirrorGeoX(frontFlap2R));

    // Curved modern F1 front wing endplate (spans local z = -0.29..+0.29)
    var fepShape = new THREE.Shape();
    fepShape.moveTo(-0.29, 0);
    fepShape.lineTo(0.29, 0.01);
    fepShape.quadraticCurveTo(0.30, 0.16, 0.18, 0.24);
    fepShape.lineTo(-0.22, 0.30);
    fepShape.quadraticCurveTo(-0.32, 0.18, -0.29, 0);
    fepShape.closePath();
    var frontEndplateGeo = mark(new THREE.ExtrudeGeometry(fepShape, {
      depth: 0.032, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1
    }));
    frontEndplateGeo.rotateY(-Math.PI / 2);
    frontEndplateGeo.translate(0.016, 0, 0);

    // 7. Spoon-Profile Rear Wing Main Plane, Pivoting DRS Flap & Curved Endplates
    var rearMainShape = new THREE.Shape();
    rearMainShape.moveTo(-0.22, 0.01);
    rearMainShape.quadraticCurveTo(0, -0.055, 0.22, 0.02);
    rearMainShape.lineTo(0.22, 0.055);
    rearMainShape.quadraticCurveTo(0, -0.01, -0.22, 0.045);
    rearMainShape.closePath();
    var rearMainGeo = mark(new THREE.ExtrudeGeometry(rearMainShape, { depth: 1.72, steps: 10, bevelEnabled: false }));
    rearMainGeo.rotateY(Math.PI / 2);
    rearMainGeo.translate(-0.86, 0, 0);
    // Apply subtle F1 spoon curve (center slightly lower for higher downforce, outer tips lifted)
    var rmPos = rearMainGeo.attributes.position;
    for (var ri = 0; ri < rmPos.count; ri++) {
      var rx = rmPos.getX(ri);
      var spoon = Math.pow(Math.abs(rx) / 0.86, 2.2) * 0.055;
      rmPos.setY(ri, rmPos.getY(ri) + spoon);
    }
    rearMainGeo.computeVertexNormals();

    var rearFlapGeo = mark(new THREE.BoxGeometry(1.68, 0.042, 0.27));
    var beamWingGeo = mark(new THREE.BoxGeometry(1.26, 0.036, 0.24));

    var repShape = new THREE.Shape();
    repShape.moveTo(-0.34, 0.0);
    repShape.lineTo(0.26, 0.08);
    repShape.quadraticCurveTo(0.32, 0.34, 0.28, 0.62);
    repShape.lineTo(-0.30, 0.64);
    repShape.quadraticCurveTo(-0.38, 0.36, -0.34, 0.0);
    repShape.closePath();
    var rearEndplateGeo = mark(new THREE.ExtrudeGeometry(repShape, {
      depth: 0.036, bevelEnabled: true, bevelThickness: 0.009, bevelSize: 0.009, bevelSegments: 1
    }));
    rearEndplateGeo.rotateY(-Math.PI / 2);
    rearEndplateGeo.translate(0.018, -0.30, 0);

    // Curved swan-neck rear wing upright
    var swanCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.38, -1.52),
      new THREE.Vector3(0, 0.68, -1.56),
      new THREE.Vector3(0, 0.92, -1.60),
      new THREE.Vector3(0, 0.91, -1.72)
    ]);
    var swanNeckGeo = mark(new THREE.TubeGeometry(swanCurve, 12, 0.024, 6, false));

    // 8. Authentic 3D Curved Titanium Halo Safety Arch
    var haloCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.31, 0.62, -0.06),
      new THREE.Vector3(-0.31, 0.74, 0.18),
      new THREE.Vector3(-0.22, 0.77, 0.48),
      new THREE.Vector3(0.00, 0.75, 0.66),
      new THREE.Vector3(0.22, 0.77, 0.48),
      new THREE.Vector3(0.31, 0.74, 0.18),
      new THREE.Vector3(0.31, 0.62, -0.06)
    ]);
    var haloGeo = mark(new THREE.TubeGeometry(haloCurve, 28, 0.034, 8, false));

    var haloPostCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.56, 0.78),
      new THREE.Vector3(0, 0.66, 0.71),
      new THREE.Vector3(0, 0.75, 0.65)
    ]);
    var haloPillarGeo = mark(new THREE.TubeGeometry(haloPostCurve, 8, 0.026, 6, false));

    // 9. Sculpted Aerodynamic Driver Helmet + Curved Mirror Visor
    var helmProfile = [
      new THREE.Vector2(0.01, -0.15),
      new THREE.Vector2(0.145, -0.14),
      new THREE.Vector2(0.182, -0.06),
      new THREE.Vector2(0.194, 0.03),
      new THREE.Vector2(0.180, 0.12),
      new THREE.Vector2(0.130, 0.175),
      new THREE.Vector2(0.01, 0.195)
    ];
    var helmetGeo = mark(new THREE.LatheGeometry(helmProfile, 22));
    // phi = +PI/2 points directly forward (+Z) in Three.js SphereGeometry
    var visorGeo = mark(new THREE.SphereGeometry(0.197, 18, 10, Math.PI * 0.5 - Math.PI * 0.38, Math.PI * 0.76, Math.PI * 0.36, Math.PI * 0.25));

    // 10. Profiled Rounded-Shoulder F1 Tyres, Sidewalls, Concave Rims, Y-Spokes & Suspension
    var frontTyreGeo = mark(buildF1TyreGeo(0.35, 0.36));
    var rearTyreGeo = mark(buildF1TyreGeo(0.38, 0.45));
    var frontSidewallGeo = mark(new THREE.RingGeometry(0.35 * 0.54, 0.35 * 0.93, 24));
    var rearSidewallGeo = mark(new THREE.RingGeometry(0.38 * 0.54, 0.38 * 0.93, 24));
    var frontRimGeo = mark(new THREE.CylinderGeometry(0.35 * 0.56, 0.35 * 0.56, 0.30, 18));
    frontRimGeo.rotateZ(Math.PI / 2);
    var rearRimGeo = mark(new THREE.CylinderGeometry(0.38 * 0.56, 0.38 * 0.56, 0.38, 18));
    rearRimGeo.rotateZ(Math.PI / 2);
    var frontSpokesGeo = mark(buildYSpokeWheelGeo(0.35));
    var rearSpokesGeo = mark(buildYSpokeWheelGeo(0.38));
    var rotorGeo = mark(new THREE.CylinderGeometry(0.19, 0.19, 0.045, 16));
    rotorGeo.rotateZ(Math.PI / 2);
    var wishboneGeo = mark(new THREE.BoxGeometry(0.56, 0.022, 0.048));
    var pushrodGeo = mark(new THREE.CylinderGeometry(0.014, 0.016, 0.56, 6));
    var hubNutGeo = mark(new THREE.CylinderGeometry(0.055, 0.068, 0.08, 10));
    hubNutGeo.rotateZ(Math.PI / 2);
    var exhaustMainGeo = mark(new THREE.CylinderGeometry(0.056, 0.062, 0.30, 12));
    exhaustMainGeo.rotateX(Math.PI / 2);
    var exhaustWasteGeo = mark(new THREE.CylinderGeometry(0.026, 0.030, 0.24, 8));
    exhaustWasteGeo.rotateX(Math.PI / 2);
    var shadowPlaneGeo = mark(new THREE.PlaneGeometry(2.55, 5.45));

    // Merge static same-material car sub-parts into shared batched geometries (cuts ~850 draw calls across 10 cars!)
    var wheelCoordsRef = [
      { x: -0.76, z: 1.38, front: true, r: 0.35, w: 0.36 },
      { x: 0.76, z: 1.38, front: true, r: 0.35, w: 0.36 },
      { x: -0.78, z: -1.14, front: false, r: 0.38, w: 0.45 },
      { x: 0.78, z: -1.14, front: false, r: 0.38, w: 0.45 }
    ];

    // Batched static carbon-fiber assembly (floor, front/rear wing main planes, halo, uprights, stalks & all wishbones)
    var carbonParts = [
      placeGeo(floorGeo, 0, 0.21, 0),
      placeGeo(frontMainR, 0, 0.16, 2.74),
      placeGeo(frontMainL, 0, 0.16, 2.74),
      placeGeo(swanNeckGeo, -0.14, 0, 0),
      placeGeo(swanNeckGeo, 0.14, 0, 0),
      placeGeo(new THREE.CylinderGeometry(0.036, 0.046, 0.36, 10), 0, 0.94, -1.68, Math.PI / 2, 0, 0),
      placeGeo(beamWingGeo, 0, 0.50, -1.66, 0.16, 0, 0),
      placeGeo(rearMainGeo, 0, 0.85, -1.66),
      placeGeo(new THREE.BoxGeometry(0.028, 0.14, 0.30), -0.12, 0.21, 2.50),
      placeGeo(new THREE.BoxGeometry(0.028, 0.14, 0.30), 0.12, 0.21, 2.50),
      placeGeo(new THREE.BoxGeometry(0.075, 0.018, 0.28), -1.11, 0.27, 2.36, -0.22, 0, 0),
      placeGeo(new THREE.BoxGeometry(0.075, 0.018, 0.28), 1.11, 0.27, 2.36, -0.22, 0, 0),
      placeGeo(new THREE.BoxGeometry(0.26, 0.02, 0.042), -0.44, 0.61, 0.54, 0, 0, -0.12),
      placeGeo(new THREE.BoxGeometry(0.26, 0.02, 0.042), 0.44, 0.61, 0.54, 0, 0, 0.12)
    ];
    wheelCoordsRef.forEach(function (wc) {
      var side = wc.x < 0 ? -1 : 1;
      [-0.075, 0.075].forEach(function (armY) {
        carbonParts.push(placeGeo(wishboneGeo, wc.x * 0.60, wc.r + armY, wc.z + 0.10, 0, side * -0.18, 0));
        carbonParts.push(placeGeo(wishboneGeo, wc.x * 0.60, wc.r + armY, wc.z - 0.10, 0, side * 0.18, 0));
      });
      carbonParts.push(placeGeo(pushrodGeo, wc.x * 0.56, wc.r + 0.06, wc.z + (wc.front ? -0.02 : 0.04), 0, 0, side * 1.08));
    });
    var carCarbonStaticGeo = mark(mergeCarGeos(carbonParts));

    // Batched static dark-carbon parts (diffuser, Venturi fences, radiator inlets, air intake, T-cam, cockpit tub)
    var darkCarbonParts = [
      placeGeo(new THREE.BoxGeometry(0.025, 0.17, 0.48), -0.66, 0.27, 0.72, 0, -0.16, 0),
      placeGeo(new THREE.BoxGeometry(0.025, 0.17, 0.48), 0.66, 0.27, 0.72, 0, 0.16, 0),
      placeGeo(new THREE.BoxGeometry(1.06, 0.04, 0.48), 0, 0.28, -1.56, 0.28, 0, 0),
      placeGeo(new THREE.BoxGeometry(0.032, 0.18, 0.46), -0.42, 0.24, -1.60),
      placeGeo(new THREE.BoxGeometry(0.032, 0.18, 0.46), -0.15, 0.24, -1.60),
      placeGeo(new THREE.BoxGeometry(0.032, 0.18, 0.46), 0.15, 0.24, -1.60),
      placeGeo(new THREE.BoxGeometry(0.032, 0.18, 0.46), 0.42, 0.24, -1.60),
      placeGeo(new THREE.BoxGeometry(0.32, 0.14, 0.09), -0.52, 0.44, 0.56, 0.22, 0.16, 0),
      placeGeo(new THREE.BoxGeometry(0.32, 0.14, 0.09), 0.52, 0.44, 0.56, 0.22, -0.16, 0),
      placeGeo(new THREE.CylinderGeometry(0.115, 0.125, 0.12, 12), 0, 0.74, 0.03, Math.PI / 2, 0, 0, 1.05, 1.0, 0.85),
      placeGeo(new THREE.BoxGeometry(0.04, 0.09, 0.08), 0, 0.92, -0.06),
      placeGeo(new THREE.BoxGeometry(0.32, 0.04, 0.09), 0, 0.97, -0.06),
      placeGeo(new THREE.BoxGeometry(0.14, 0.15, 0.10), 0, 0.34, -1.74),
      placeGeo(new THREE.BoxGeometry(0.50, 0.15, 0.88), 0, 0.56, 0.24)
    ];
    var carDarkCarbonGeo = mark(mergeCarGeos(darkCarbonParts));

    // Batched static secondary-trim parts (floor edge wings, shark fin, front cascade flap 2, headrests, shoulders, helmet spoiler)
    var secParts = [
      placeGeo(new THREE.BoxGeometry(0.045, 0.075, 1.85), -0.84, 0.22, -0.18, 0, 0, 0.18),
      placeGeo(new THREE.BoxGeometry(0.045, 0.075, 1.85), 0.84, 0.22, -0.18, 0, 0, -0.18),
      sharkFinGeo.clone(),
      placeGeo(frontFlap2R, 0.06, 0.25, 2.38, -0.32, 0, 0),
      placeGeo(frontFlap2L, -0.06, 0.25, 2.38, -0.32, 0, 0),
      placeGeo(new THREE.BoxGeometry(0.08, 0.12, 0.54), -0.25, 0.62, 0.18),
      placeGeo(new THREE.BoxGeometry(0.08, 0.12, 0.54), 0.25, 0.62, 0.18),
      placeGeo(new THREE.BoxGeometry(0.42, 0.16, 0.24), 0, 0.55, 0.14),
      placeGeo(new THREE.BoxGeometry(0.16, 0.045, 0.12), 0, 0.80, 0.03, 0.25, 0, 0)
    ];
    var carSecondaryStaticGeo = mark(mergeCarGeos(secParts));

    // Batched static front-accent parts (front cascade flap 1 L/R + curved front endplates L/R)
    var carFrontAccentGeo = mark(mergeCarGeos([
      placeGeo(frontFlap1R, 0.04, 0.20, 2.54, -0.18, 0, 0),
      placeGeo(frontFlap1L, -0.04, 0.20, 2.54, -0.18, 0, 0),
      placeGeo(frontEndplateGeo, -1.07, 0.15, 2.36, 0, 0, 0.12),
      placeGeo(frontEndplateGeo, 1.07, 0.15, 2.36, 0, 0, -0.12)
    ]));

    // Batched rear wing endplates, brake LEDs, exhaust pipes, sidepods & primary solid cowling
    var carRearEndplatesGeo = mark(mergeCarGeos([
      placeGeo(rearEndplateGeo, -0.87, 0.78, -1.68),
      placeGeo(rearEndplateGeo, 0.87, 0.78, -1.68)
    ]));
    var carBrakeLedsGeo = mark(mergeCarGeos([
      placeGeo(new THREE.BoxGeometry(0.10, 0.11, 0.04), 0, 0.34, -1.785),
      placeGeo(new THREE.BoxGeometry(0.044, 0.34, 0.045), -0.87, 0.78, -2.01),
      placeGeo(new THREE.BoxGeometry(0.044, 0.34, 0.045), 0.87, 0.78, -2.01)
    ]));
    var carExhaustGeo = mark(mergeCarGeos([
      placeGeo(exhaustMainGeo, 0, 0.46, -1.66),
      placeGeo(exhaustWasteGeo, -0.085, 0.43, -1.64),
      placeGeo(exhaustWasteGeo, 0.085, 0.43, -1.64),
      placeGeo(new THREE.PlaneGeometry(0.12, 0.046), -0.57, 0.63, 0.493, 0, Math.PI, 0),
      placeGeo(new THREE.PlaneGeometry(0.12, 0.046), 0.57, 0.63, 0.493, 0, Math.PI, 0)
    ]));
    var carSidepodsGeo = mark(mergeCarGeos([sidepodGeoR, sidepodGeoL]));
    var carPrimarySolidGeo = mark(mergeCarGeos([
      engineCoverGeo.clone(),
      placeGeo(new THREE.BoxGeometry(0.15, 0.062, 0.09), -0.57, 0.63, 0.54, 0, 0.12, 0),
      placeGeo(new THREE.BoxGeometry(0.15, 0.062, 0.09), 0.57, 0.63, 0.54, 0, -0.12, 0)
    ]));
    var carNumberPlatesGeo = mark(mergeCarGeos([
      placeGeo(new THREE.PlaneGeometry(0.30, 0.30), 0, 0.468, 1.70, -Math.PI / 2 + 0.155, 0, Math.PI),
      placeGeo(new THREE.PlaneGeometry(0.42, 0.28), -0.028, 0.81, -0.84, 0, -Math.PI / 2, 0),
      placeGeo(new THREE.PlaneGeometry(0.42, 0.28), 0.028, 0.81, -0.84, 0, Math.PI / 2, 0)
    ]));
    var exhaustCoreGeo = mark(placeGeo(new THREE.CylinderGeometry(0.044, 0.044, 0.04, 10), 0, 0.46, -1.80, Math.PI / 2, 0, 0));

    // Per-wheel merged sidewall pairs (outer + inner) & rim+hubNut (left/right symmetric)
    var frontSidewallsGeo = mark(mergeCarGeos([
      placeGeo(frontSidewallGeo, -0.36 * 0.495, 0, 0, 0, -Math.PI / 2, 0),
      placeGeo(frontSidewallGeo, 0.36 * 0.495, 0, 0, 0, Math.PI / 2, 0)
    ]));
    var rearSidewallsGeo = mark(mergeCarGeos([
      placeGeo(rearSidewallGeo, -0.45 * 0.495, 0, 0, 0, -Math.PI / 2, 0),
      placeGeo(rearSidewallGeo, 0.45 * 0.495, 0, 0, 0, Math.PI / 2, 0)
    ]));
    var frontRimNutL = mark(mergeCarGeos([frontRimGeo.clone(), placeGeo(hubNutGeo, -0.36 * 0.40, 0, 0)]));
    var frontRimNutR = mark(mergeCarGeos([frontRimGeo.clone(), placeGeo(hubNutGeo, 0.36 * 0.40, 0, 0)]));
    var rearRimNutL = mark(mergeCarGeos([rearRimGeo.clone(), placeGeo(hubNutGeo, -0.45 * 0.40, 0, 0)]));
    var rearRimNutR = mark(mergeCarGeos([rearRimGeo.clone(), placeGeo(hubNutGeo, 0.45 * 0.40, 0, 0)]));
    var caliperGeo = mark(new THREE.BoxGeometry(0.075, 0.15, 0.12));
    var brakeDuctGeo = mark(new THREE.BoxGeometry(0.04, 0.24, 0.24));
    var rearDecalPlateGeo = mark(placeGeo(new THREE.PlaneGeometry(1.56, 0.24), 0, 0.023, 0, -Math.PI / 2, 0, Math.PI));
    var steerWheelGeo = mark(new THREE.BoxGeometry(0.24, 0.13, 0.032));
    var steerScreenGeo = mark(placeGeo(new THREE.PlaneGeometry(0.12, 0.055), 0, 0.012, -0.018, 0, Math.PI, 0));
    var steerLedGeo = mark(placeGeo(new THREE.BoxGeometry(0.14, 0.016, 0.036), 0, 0.052, 0));

    var carHaloGeo = mark(mergeCarGeos([haloGeo.clone(), haloPillarGeo.clone()]));

    sharedCarGeos = {
      chassisGeo: chassisGeo,
      carCarbonStaticGeo: carCarbonStaticGeo,
      carHaloGeo: carHaloGeo,
      carDarkCarbonGeo: carDarkCarbonGeo,
      carSecondaryStaticGeo: carSecondaryStaticGeo,
      carFrontAccentGeo: carFrontAccentGeo,
      carRearEndplatesGeo: carRearEndplatesGeo,
      carBrakeLedsGeo: carBrakeLedsGeo,
      carExhaustGeo: carExhaustGeo,
      carSidepodsGeo: carSidepodsGeo,
      carPrimarySolidGeo: carPrimarySolidGeo,
      carNumberPlatesGeo: carNumberPlatesGeo,
      exhaustCoreGeo: exhaustCoreGeo,
      rearFlapGeo: rearFlapGeo,
      rearDecalPlateGeo: rearDecalPlateGeo,
      steerWheelGeo: steerWheelGeo,
      steerScreenGeo: steerScreenGeo,
      steerLedGeo: steerLedGeo,
      helmetGeo: helmetGeo,
      visorGeo: visorGeo,
      frontTyreGeo: frontTyreGeo,
      rearTyreGeo: rearTyreGeo,
      frontSidewallsGeo: frontSidewallsGeo,
      rearSidewallsGeo: rearSidewallsGeo,
      frontRimNutL: frontRimNutL,
      frontRimNutR: frontRimNutR,
      rearRimNutL: rearRimNutL,
      rearRimNutR: rearRimNutR,
      frontSpokesGeo: frontSpokesGeo,
      rearSpokesGeo: rearSpokesGeo,
      rotorGeo: rotorGeo,
      caliperGeo: caliperGeo,
      brakeDuctGeo: brakeDuctGeo,
      shadowPlaneGeo: shadowPlaneGeo
    };
    return sharedCarGeos;
  }

  // ---------- Modern Semi-Realistic Aerodynamic F1 Car Builder ----------
  function buildCar(colorOrCfg) {
    var cfg = (typeof colorOrCfg === 'object' && colorOrCfg !== null)
      ? colorOrCfg
      : { primary: colorOrCfg };
    var primary = cfg.primary !== undefined ? Number(cfg.primary) : 0xffd700;
    var secondary = cfg.secondary !== undefined ? Number(cfg.secondary) : 0x151820;
    var frontWingCol = cfg.frontWing !== undefined ? Number(cfg.frontWing) : primary;
    var rearWingCol = cfg.rearWing !== undefined ? Number(cfg.rearWing) : primary;
    var rimCol = cfg.rim !== undefined ? Number(cfg.rim) : primary;
    var helmetCol = cfg.helmet !== undefined ? Number(cfg.helmet) : 0xffffff;
    var raceNum = cfg.number !== undefined ? cfg.number : 1;
    var stripeStyle = cfg.stripe || 'twin';

    var g = new THREE.Group();
    var geos = getSharedCarGeos();
    var cf = getCarbonFiberTextures();
    var tread = getTyreTreadTexture();
    var sidewallTex = getTyreSidewallTexture();

    var GlossMat = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
    var envInt = state.quality === 'low' ? 0.55 : (state.quality === 'medium' ? 1.15 : 1.55);

    // Metallic clearcoat livery paint mapped smoothly onto sculpted bodywork
    var liveryTex = makeCarLiveryTexture(primary, secondary, stripeStyle);
    var sidepodTex = makeSidepodLiveryTexture(primary, secondary, stripeStyle);
    var rearDecalTex = makeRearWingDecalTexture(rearWingCol);

    var chassisPaint = new GlossMat({
      map: liveryTex, metalness: 0.48, roughness: 0.17,
      clearcoat: 1.0, clearcoatRoughness: 0.07, envMapIntensity: envInt
    });
    var sidepodPaint = new GlossMat({
      map: sidepodTex, metalness: 0.46, roughness: 0.18,
      clearcoat: 1.0, clearcoatRoughness: 0.08, envMapIntensity: envInt
    });
    var paintSolid = new GlossMat({
      color: primary, metalness: 0.48, roughness: 0.17,
      clearcoat: 1.0, clearcoatRoughness: 0.07, envMapIntensity: envInt
    });
    var secMat = new GlossMat({
      color: secondary, metalness: 0.44, roughness: 0.21,
      clearcoat: 0.92, clearcoatRoughness: 0.10, envMapIntensity: envInt * 0.95
    });
    var frontAccent = new GlossMat({
      color: frontWingCol, metalness: 0.42, roughness: 0.19,
      clearcoat: 0.94, clearcoatRoughness: 0.09, envMapIntensity: envInt * 0.95
    });
    var rearAccent = new GlossMat({
      color: rearWingCol, metalness: 0.42, roughness: 0.19,
      clearcoat: 0.94, clearcoatRoughness: 0.09, envMapIntensity: envInt * 0.95
    });
    var rearFlapMat = new GlossMat({
      map: rearDecalTex, metalness: 0.36, roughness: 0.22,
      clearcoat: 0.90, clearcoatRoughness: 0.10, envMapIntensity: envInt * 0.9
    });
    var carbon = new GlossMat({
      map: cf.map, bumpMap: cf.bumpMap, bumpScale: 0.012,
      color: 0xd8dde6, metalness: 0.36, roughness: 0.36,
      clearcoat: 0.55, clearcoatRoughness: 0.22, envMapIntensity: envInt * 0.8
    });
    var darkCarbon = new THREE.MeshStandardMaterial({
      map: cf.map, color: 0x8e96a3, metalness: 0.42, roughness: 0.44, envMapIntensity: envInt * 0.65
    });
    var titanium = new THREE.MeshStandardMaterial({
      color: 0xc8d1dc, metalness: 0.88, roughness: 0.22, envMapIntensity: envInt
    });
    var exhaustGlowMat = new THREE.MeshStandardMaterial({
      color: 0x2a1812, emissive: 0xff5a1f, emissiveIntensity: 0.18, metalness: 0.7, roughness: 0.35
    });
    var tyreMat = new THREE.MeshStandardMaterial({
      map: tread.map, bumpMap: tread.bumpMap, bumpScale: 0.008,
      color: 0xd0d4dc, roughness: 0.86, metalness: 0.05
    });
    var sidewallMat = new THREE.MeshStandardMaterial({
      map: sidewallTex, roughness: 0.74, metalness: 0.06
    });
    var rimMat = new THREE.MeshStandardMaterial({
      color: rimCol, metalness: 0.82, roughness: 0.18, envMapIntensity: envInt
    });
    var brakeDiscMat = new THREE.MeshStandardMaterial({
      color: 0x525862, emissive: 0xff3b00, emissiveIntensity: 0.0,
      metalness: 0.78, roughness: 0.34, envMapIntensity: envInt * 0.6
    });
    var caliperMat = new THREE.MeshStandardMaterial({ color: 0xe10600, metalness: 0.48, roughness: 0.24 });
    var brakeMat = new THREE.MeshStandardMaterial({
      color: 0x7a0606, emissive: 0xff1600, emissiveIntensity: 0.24, roughness: 0.20
    });

    // 1. Multi-Lobe Car-Silhouette Contact Shadow (naturally grounds car + all 4 tyres)
    var contactShadow = new THREE.Mesh(
      geos.shadowPlaneGeo,
      new THREE.MeshBasicMaterial({ map: getContactShadowTexture(), transparent: true, opacity: 0.82, depthWrite: false })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.set(0, cfg.inShowroom ? 0.008 : 0.070, 0.36);
    g.add(contactShadow);

    // 2. Merged Static Aero Assemblies (100% identical visuals, ~66% fewer draw calls per car!)
    var carbonStatic = new THREE.Mesh(geos.carCarbonStaticGeo, carbon);
    carbonStatic.castShadow = true; carbonStatic.receiveShadow = true;
    g.add(carbonStatic);

    var exteriorHalo = new THREE.Mesh(geos.carHaloGeo, carbon);
    exteriorHalo.castShadow = true; exteriorHalo.receiveShadow = true;
    g.add(exteriorHalo);

    var darkCarbonStatic = new THREE.Mesh(geos.carDarkCarbonGeo, darkCarbon);
    g.add(darkCarbonStatic);

    var chassis = new THREE.Mesh(geos.chassisGeo, chassisPaint);
    chassis.castShadow = true; chassis.receiveShadow = true;
    g.add(chassis);

    var sidepods = new THREE.Mesh(geos.carSidepodsGeo, sidepodPaint);
    sidepods.castShadow = true; sidepods.receiveShadow = true;
    g.add(sidepods);

    var primarySolid = new THREE.Mesh(geos.carPrimarySolidGeo, paintSolid);
    primarySolid.receiveShadow = true;
    g.add(primarySolid);

    var secondaryStatic = new THREE.Mesh(geos.carSecondaryStaticGeo, secMat);
    g.add(secondaryStatic);

    var frontAccentStatic = new THREE.Mesh(geos.carFrontAccentGeo, frontAccent);
    g.add(frontAccentStatic);

    var rearEndplates = new THREE.Mesh(geos.carRearEndplatesGeo, rearAccent);
    rearEndplates.castShadow = true;
    g.add(rearEndplates);

    var exhaustPipes = new THREE.Mesh(geos.carExhaustGeo, titanium);
    g.add(exhaustPipes);
    var exhaustCore = new THREE.Mesh(geos.exhaustCoreGeo, exhaustGlowMat);
    g.add(exhaustCore);

    var brakeLeds = new THREE.Mesh(geos.carBrakeLedsGeo, brakeMat);
    g.add(brakeLeds);

    // 3. Pivoting Active Rear-Wing DRS Flap (opens on high-speed straights, snaps shut on braking)
    var drsFlapPivot = new THREE.Group();
    drsFlapPivot.position.set(0, 0.98, -1.78);
    g.add(drsFlapPivot);
    var rearFlap = new THREE.Mesh(geos.rearFlapGeo, rearAccent);
    rearFlap.position.set(0, 0.0, 0.04);
    rearFlap.rotation.x = 0.34;
    drsFlapPivot.add(rearFlap);
    var rearDecalPlate = new THREE.Mesh(geos.rearDecalPlateGeo, rearFlapMat);
    rearFlap.add(rearDecalPlate);

    // 4. Rotating Cockpit F1 Steering Wheel, Sculpted Helmet & Reflective Mirror Visor
    var steerWheelPivot = new THREE.Group();
    steerWheelPivot.position.set(0, 0.63, 0.54);
    steerWheelPivot.rotation.x = -0.32;
    g.add(steerWheelPivot);
    steerWheelPivot.add(new THREE.Mesh(geos.steerWheelGeo, carbon));
    steerWheelPivot.add(new THREE.Mesh(geos.steerScreenGeo, new THREE.MeshBasicMaterial({ color: 0x38bdf8 })));
    steerWheelPivot.add(new THREE.Mesh(geos.steerLedGeo, new THREE.MeshBasicMaterial({ color: 0x22c55e })));

    var helmetMat = new GlossMat({
      color: helmetCol, metalness: 0.30, roughness: 0.12,
      clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: envInt * 1.1
    });
    var visorMat = new GlossMat({
      color: 0x0a1628, metalness: 0.94, roughness: 0.05,
      clearcoat: 1.0, clearcoatRoughness: 0.03, envMapIntensity: envInt * 1.35
    });
    var helmet = new THREE.Mesh(geos.helmetGeo, helmetMat);
    helmet.position.set(0, 0.69, 0.18);
    helmet.scale.set(0.94, 1.0, 1.08);
    g.add(helmet);

    var visor = new THREE.Mesh(geos.visorGeo, visorMat);
    visor.position.set(0, 0.70, 0.195);
    visor.scale.set(0.96, 1.0, 1.08);
    g.add(visor);

    // 5. Crisp Angled Racing Number Plates (Nose Cone + Shark Fin Sides merged into 1 draw call)
    var numTex = getNumberTexture(raceNum, primary);
    var numMat = new THREE.MeshStandardMaterial({ map: numTex, transparent: true, roughness: 0.28, metalness: 0.15 });
    g.add(new THREE.Mesh(geos.carNumberPlatesGeo, numMat));

    // 6. Articulated 4-Wheel Steering & Spin Assemblies (Profiled Slicks, Sidewalls, Concave Rims & Y-Spokes)
    var steeringPivots = [];
    var wheelSpins = [];
    var wheelCoords = [
      { x: -0.76, z: 1.38, front: true, r: 0.35, w: 0.36 },
      { x: 0.76, z: 1.38, front: true, r: 0.35, w: 0.36 },
      { x: -0.78, z: -1.14, front: false, r: 0.38, w: 0.45 },
      { x: 0.78, z: -1.14, front: false, r: 0.38, w: 0.45 }
    ];
    wheelCoords.forEach(function (wc) {
      var side = wc.x < 0 ? -1 : 1;

      var pivot = new THREE.Group();
      pivot.position.set(wc.x, wc.r, wc.z);
      g.add(pivot);
      if (wc.front) steeringPivots.push(pivot);

      // Non-spinning ventilated carbon brake rotor, caliper & cooling duct
      var rotor = new THREE.Mesh(geos.rotorGeo, brakeDiscMat);
      rotor.position.x = -side * 0.085;
      pivot.add(rotor);
      var caliper = new THREE.Mesh(geos.caliperGeo, caliperMat);
      caliper.position.set(-side * 0.09, 0.05, -0.11);
      pivot.add(caliper);
      var brakeDuct = new THREE.Mesh(geos.brakeDuctGeo, darkCarbon);
      brakeDuct.position.set(-side * 0.14, 0.0, 0.02);
      pivot.add(brakeDuct);

      var spin = new THREE.Group();
      spin.userData.radius = wc.r;
      pivot.add(spin);
      wheelSpins.push(spin);

      // Profiled rounded-shoulder F1 slick tyre + merged sidewalls + merged rim/nut + merged Y-spokes
      var tyre = new THREE.Mesh(wc.front ? geos.frontTyreGeo : geos.rearTyreGeo, tyreMat);
      tyre.castShadow = true;
      spin.add(tyre);

      spin.add(new THREE.Mesh(wc.front ? geos.frontSidewallsGeo : geos.rearSidewallsGeo, sidewallMat));

      var rimGeo = wc.front ? (side < 0 ? geos.frontRimNutL : geos.frontRimNutR) : (side < 0 ? geos.rearRimNutL : geos.rearRimNutR);
      spin.add(new THREE.Mesh(rimGeo, rimMat));

      var spokes = new THREE.Mesh(wc.front ? geos.frontSpokesGeo : geos.rearSpokesGeo, titanium);
      spokes.position.x = side * (wc.w * 0.36);
      spin.add(spokes);
    });

    return {
      group: g,
      steeringPivots: steeringPivots,
      wheelSpins: wheelSpins,
      brakeMat: brakeMat,
      brakeDiscMat: brakeDiscMat,
      exhaustGlowMat: exhaustGlowMat,
      drsFlapPivot: drsFlapPivot,
      steerWheelPivot: steerWheelPivot,
      helmet: helmet,
      visor: visor,
      exteriorHalo: exteriorHalo,
      contactShadow: contactShadow
    };
  }

  // ---------- Redesigned Sculpted First-Person F1 Cockpit Rig (Mounted on Player Car) ----------
  var _armWristLocal = new THREE.Vector3();
  var _armShoulderLocal = new THREE.Vector3();
  var _armMid = new THREE.Vector3();
  var _armDir = new THREE.Vector3();
  var _armUp = new THREE.Vector3(0, 1, 0);

  function buildCockpitRig() {
    if (cockpitRig) return cockpitRig;
    var root = new THREE.Group();
    root.visible = false;

    var cf = getCarbonFiberTextures();
    var carbonGloss = new THREE.MeshPhysicalMaterial({
      map: cf.map, bumpMap: cf.bumpMap, bumpScale: 0.014,
      color: 0xcfd6e2, metalness: 0.38, roughness: 0.26,
      clearcoat: 0.80, clearcoatRoughness: 0.14
    });
    var carbonMatte = new THREE.MeshStandardMaterial({
      map: cf.map, bumpMap: cf.bumpMap, bumpScale: 0.016,
      color: 0x767f8c, metalness: 0.32, roughness: 0.56
    });
    var alcantaraMat = new THREE.MeshStandardMaterial({
      color: 0x15181f, roughness: 0.96, metalness: 0.02
    });
    var gloveNomexMat = new THREE.MeshStandardMaterial({
      color: 0x1b2029, roughness: 0.88, metalness: 0.06
    });
    var glovePalmMat = new THREE.MeshStandardMaterial({
      color: 0x0f1218, roughness: 0.94, metalness: 0.04
    });
    var metalMat = new THREE.MeshStandardMaterial({
      color: 0xd1dbe6, metalness: 0.90, roughness: 0.20
    });
    var darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x222832, metalness: 0.80, roughness: 0.28
    });
    var accentMat = new THREE.MeshPhysicalMaterial({
      color: 0xe10600, metalness: 0.44, roughness: 0.18, clearcoat: 0.96
    });
    var mirrorGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x9ec0de, metalness: 0.96, roughness: 0.05, clearcoat: 1.0
    });

    // 1. Curved Sculpted Carbon-Fiber Monocoque Tub, Alcantara Bolsters & Scuttle Cowling (Zero Floating Parts)
    var coamingCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.335, 0.71, 0.02),
      new THREE.Vector3(-0.330, 0.745, 0.36),
      new THREE.Vector3(-0.275, 0.735, 0.68),
      new THREE.Vector3(-0.165, 0.715, 0.88),
      new THREE.Vector3( 0.000, 0.705, 0.95),
      new THREE.Vector3( 0.165, 0.715, 0.88),
      new THREE.Vector3( 0.275, 0.735, 0.68),
      new THREE.Vector3( 0.330, 0.745, 0.36),
      new THREE.Vector3( 0.335, 0.71, 0.02)
    ]);
    var coamingGeo = new THREE.TubeGeometry(coamingCurve, 44, 0.042, 12, false);
    var coamingMesh = new THREE.Mesh(coamingGeo, carbonGloss);
    coamingMesh.receiveShadow = true;
    root.add(coamingMesh);

    // Flush team-color pinstripe hugging the top-outer crest of the carbon monocoque rim
    var trimCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.352, 0.746, 0.04),
      new THREE.Vector3(-0.346, 0.781, 0.36),
      new THREE.Vector3(-0.290, 0.771, 0.68),
      new THREE.Vector3(-0.174, 0.751, 0.88),
      new THREE.Vector3( 0.000, 0.741, 0.95),
      new THREE.Vector3( 0.174, 0.751, 0.88),
      new THREE.Vector3( 0.290, 0.771, 0.68),
      new THREE.Vector3( 0.346, 0.781, 0.36),
      new THREE.Vector3( 0.352, 0.746, 0.04)
    ]);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(trimCurve, 40, 0.007, 8, false), accentMat));

    // Contoured inner Alcantara cockpit padding bolsters (left & right, flush inside carbon tub)
    [-1, 1].forEach(function (side) {
      var padCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.292, 0.71, 0.04),
        new THREE.Vector3(side * 0.288, 0.74, 0.34),
        new THREE.Vector3(side * 0.244, 0.72, 0.62)
      ]);
      root.add(new THREE.Mesh(new THREE.TubeGeometry(padCurve, 18, 0.032, 10, false), alcantaraMat));
    });

    // Smooth curved carbon dash scuttle & footwell shroud (blends flush into nose bulkhead)
    var scuttleGeo = new THREE.CylinderGeometry(0.22, 0.30, 0.36, 18, 1, false, -Math.PI * 0.45, Math.PI * 0.90);
    scuttleGeo.rotateX(Math.PI / 2 + 0.10);
    var scuttleMesh = new THREE.Mesh(scuttleGeo, carbonMatte);
    scuttleMesh.position.set(0, 0.51, 0.82);
    scuttleMesh.receiveShadow = true;
    root.add(scuttleMesh);

    // Lower inner carbon cockpit floor/bulkhead depth shroud
    var footwellGeo = new THREE.CylinderGeometry(0.27, 0.29, 0.62, 16, 1, true, Math.PI * 0.15, Math.PI * 0.70);
    footwellGeo.rotateX(Math.PI / 2);
    footwellGeo.rotateZ(Math.PI);
    var footwellMesh = new THREE.Mesh(footwellGeo, alcantaraMat);
    footwellMesh.position.set(0, 0.64, 0.44);
    root.add(footwellMesh);

    // Steering column shaft & anodized quick-release collar integrated into scuttle
    var column = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.021, 0.19, 12), darkMetalMat);
    column.rotation.x = Math.PI / 2 - 0.26;
    column.position.set(0, 0.714, 0.762);
    root.add(column);

    var qrCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.018, 14), accentMat);
    qrCollar.rotation.x = Math.PI / 2 - 0.26;
    qrCollar.position.set(0, 0.732, 0.712);
    root.add(qrCollar);

    // 2. Properly Shaped Curved 3D F1 Halo Safety Structure (Seamlessly Joined Arch + Slim V-Pylon)
    var haloArchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.340, 0.74, 0.02),
      new THREE.Vector3(-0.320, 0.96, 0.22),
      new THREE.Vector3(-0.245, 1.11, 0.46),
      new THREE.Vector3(-0.115, 1.16, 0.62),
      new THREE.Vector3( 0.000, 1.17, 0.665),
      new THREE.Vector3( 0.115, 1.16, 0.62),
      new THREE.Vector3( 0.245, 1.11, 0.46),
      new THREE.Vector3( 0.320, 0.96, 0.22),
      new THREE.Vector3( 0.340, 0.74, 0.02)
    ]);
    var haloArchMesh = new THREE.Mesh(new THREE.TubeGeometry(haloArchCurve, 48, 0.022, 12, false), carbonGloss);
    haloArchMesh.castShadow = true;
    root.add(haloArchMesh);

    // Slim center V-pylon anchored directly into the Halo crown (0, 1.17, 0.665) and nose scuttle (0, 0.70, 0.95)
    var haloPylonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.170, 0.665),
      new THREE.Vector3(0, 1.035, 0.775),
      new THREE.Vector3(0, 0.865, 0.875),
      new THREE.Vector3(0, 0.695, 0.955)
    ]);
    var haloPylonMesh = new THREE.Mesh(new THREE.TubeGeometry(haloPylonCurve, 20, 0.0125, 10, false), carbonGloss);
    haloPylonMesh.castShadow = true;
    root.add(haloPylonMesh);

    // Smooth fused collar fairing where center pylon meets Halo crown
    var haloCrownJoint = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 10), carbonGloss);
    haloCrownJoint.position.set(0, 1.168, 0.668);
    haloCrownJoint.scale.set(1.15, 0.85, 1.3);
    root.add(haloCrownJoint);

    // Flush team-color pinstripe hugging the Halo arch
    var haloTrimCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.345, 0.760, 0.02),
      new THREE.Vector3(-0.326, 0.980, 0.22),
      new THREE.Vector3(-0.250, 1.130, 0.46),
      new THREE.Vector3( 0.000, 1.190, 0.665),
      new THREE.Vector3( 0.250, 1.130, 0.46),
      new THREE.Vector3( 0.326, 0.980, 0.22),
      new THREE.Vector3( 0.345, 0.760, 0.02)
    ]);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(haloTrimCurve, 36, 0.0045, 6, false), accentMat));

    // 3. Sculpted Aerodynamic Teardrop F1 Side-View Racing Mirrors (Cleanly Attached to Monocoque Tub)
    [-1, 1].forEach(function (side) {
      // Swept curved carbon swan-neck mirror stay anchored directly inside monocoque coaming
      var stayCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.270, 0.735, 0.69),
        new THREE.Vector3(side * 0.365, 0.768, 0.77),
        new THREE.Vector3(side * 0.445, 0.810, 0.84)
      ]);
      root.add(new THREE.Mesh(new THREE.TubeGeometry(stayCurve, 14, 0.0095, 8, false), carbonMatte));

      // Upper aero vortex winglet bridge over mirror housing
      var wingCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.395, 0.834, 0.845),
        new THREE.Vector3(side * 0.460, 0.850, 0.855),
        new THREE.Vector3(side * 0.525, 0.832, 0.845)
      ]);
      root.add(new THREE.Mesh(new THREE.TubeGeometry(wingCurve, 12, 0.0048, 6, false), carbonGloss));

      // Smooth teardrop airfoil mirror housing (sculpted oval dome, zero blocky edges)
      var mirrorGrp = new THREE.Group();
      mirrorGrp.position.set(side * 0.460, 0.818, 0.852);
      mirrorGrp.rotation.y = side * -0.22;
      root.add(mirrorGrp);

      var shellGeo = new THREE.SphereGeometry(0.052, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56);
      shellGeo.rotateX(Math.PI / 2);
      shellGeo.scale(1.24, 0.46, 1.18);
      var shellMesh = new THREE.Mesh(shellGeo, carbonGloss);
      shellMesh.castShadow = true;
      mirrorGrp.add(shellMesh);

      var rimGeo = new THREE.TorusGeometry(0.050, 0.0042, 8, 22);
      rimGeo.scale(1.22, 0.46, 1.0);
      var rimMesh = new THREE.Mesh(rimGeo, darkMetalMat);
      rimMesh.position.set(0, 0, -0.005);
      mirrorGrp.add(rimMesh);

      var glassGeo = new THREE.CircleGeometry(0.047, 20);
      glassGeo.scale(1.20, 0.44, 1.0);
      var glassMesh = new THREE.Mesh(glassGeo, mirrorGlassMat);
      glassMesh.position.set(0, 0, -0.006);
      glassMesh.rotation.y = Math.PI;
      mirrorGrp.add(glassMesh);
    });

    // 4. Realistically Proportioned Compact 3D Formula Steering Wheel (Lower Center)
    var wheelMount = new THREE.Group();
    wheelMount.position.set(0, 0.748, 0.680);
    wheelMount.rotation.x = 0.27; // natural angle facing seated driver's eyes
    wheelMount.scale.set(0.76, 0.76, 0.76);
    root.add(wheelMount);

    var wheelPivot = new THREE.Group();
    wheelMount.add(wheelPivot);

    // Sculpted F1 butterfly carbon faceplate with realistic cutout ergonomics
    var swShape = new THREE.Shape();
    swShape.moveTo(-0.118,  0.086);
    swShape.lineTo( 0.118,  0.086);
    swShape.quadraticCurveTo( 0.156,  0.082,  0.160,  0.044);
    swShape.lineTo( 0.150, -0.054);
    swShape.quadraticCurveTo( 0.144, -0.090,  0.102, -0.092);
    swShape.lineTo( 0.066, -0.076);
    swShape.lineTo(-0.066, -0.076);
    swShape.lineTo(-0.102, -0.092);
    swShape.quadraticCurveTo(-0.144, -0.090, -0.150, -0.054);
    swShape.lineTo(-0.160,  0.044);
    swShape.quadraticCurveTo(-0.156,  0.082, -0.118,  0.086);

    var plateGeo = new THREE.ExtrudeGeometry(swShape, {
      depth: 0.020,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2
    });
    plateGeo.translate(0, 0, -0.010);
    var wheelPlate = new THREE.Mesh(plateGeo, carbonGloss);
    wheelPlate.castShadow = true;
    wheelPivot.add(wheelPlate);

    // Contoured Ergonomic Left & Right Alcantara Grips + Anodized Trim Rings + Thumb Encoders
    [-1, 1].forEach(function (side) {
      var grip = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.021, 0.136, 12), alcantaraMat);
      grip.position.set(side * 0.152, -0.006, -0.004);
      grip.rotation.z = side * 0.06;
      wheelPivot.add(grip);

      var ringTop = new THREE.Mesh(new THREE.TorusGeometry(0.020, 0.0028, 6, 14), accentMat);
      ringTop.rotation.x = Math.PI / 2;
      ringTop.position.set(side * 0.155, 0.050, -0.004);
      wheelPivot.add(ringTop);

      var ringBot = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0028, 6, 14), accentMat);
      ringBot.rotation.x = Math.PI / 2;
      ringBot.position.set(side * 0.148, -0.064, -0.004);
      wheelPivot.add(ringBot);

      var enc = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.018, 10), metalMat);
      enc.rotation.z = Math.PI / 2;
      enc.position.set(side * 0.118, 0.058, -0.014);
      wheelPivot.add(enc);
    });

    // Sleek curved carbon brow shading the 15 physical LED gear-shift lights
    var browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.092, 0.084, -0.016),
      new THREE.Vector3( 0.000, 0.091, -0.018),
      new THREE.Vector3( 0.092, 0.084, -0.016)
    ]);
    var browGeo = new THREE.TubeGeometry(browCurve, 16, 0.0065, 8, false);
    browGeo.scale(1.0, 0.75, 1.8);
    wheelPivot.add(new THREE.Mesh(browGeo, carbonMatte));

    var shiftLeds = [];
    var ledGeo = new THREE.SphereGeometry(0.0038, 8, 6);
    for (var li = 0; li < 15; li++) {
      var lx = 0.072 - (li / 14) * 0.144;
      var baseHex = li < 5 ? 0x22c55e : (li < 10 ? 0xef4444 : 0x38bdf8);
      var lMat = new THREE.MeshBasicMaterial({ color: 0x1b2029 });
      var lMesh = new THREE.Mesh(ledGeo, lMat);
      lMesh.position.set(lx, 0.077, -0.0155);
      lMesh.userData.onColor = baseHex;
      wheelPivot.add(lMesh);
      shiftLeds.push(lMesh);
    }

    // Recessed OLED Digital Dashboard Frame & Live CanvasTexture Screen
    var screenBezel = new THREE.Mesh(new THREE.BoxGeometry(0.176, 0.102, 0.007), darkMetalMat);
    screenBezel.position.set(0, 0.016, -0.013);
    wheelPivot.add(screenBezel);

    var dashCanvas = document.createElement('canvas');
    dashCanvas.width = 512;
    dashCanvas.height = 288;
    var dashCtx = dashCanvas.getContext('2d');
    var dashTex = new THREE.CanvasTexture(dashCanvas);
    dashTex.colorSpace = THREE.SRGBColorSpace;
    dashTex.minFilter = THREE.LinearFilter;
    dashTex.magFilter = THREE.LinearFilter;
    var dashMat = new THREE.MeshBasicMaterial({ map: dashTex });
    var dashScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.168, 0.095), dashMat);
    dashScreen.position.set(0, 0.016, -0.0175);
    dashScreen.rotation.y = Math.PI;
    wheelPivot.add(dashScreen);

    // 8 Color-Coded Tactile Push Buttons with Metallic Bezels (4 Left, 4 Right)
    var btnBezelGeo = new THREE.CylinderGeometry(0.0088, 0.0094, 0.005, 12);
    var btnCapGeo = new THREE.CylinderGeometry(0.0064, 0.0070, 0.0065, 12);
    var buttonSpecs = [
      { x:  0.104, y:  0.044, col: 0xef4444 },
      { x:  0.110, y:  0.018, col: 0xfacc15 },
      { x:  0.108, y: -0.008, col: 0x3b82f6 },
      { x:  0.102, y: -0.036, col: 0x22c55e },
      { x: -0.104, y:  0.044, col: 0xf97316 },
      { x: -0.110, y:  0.018, col: 0x06b6d4 },
      { x: -0.108, y: -0.008, col: 0xf8fafc },
      { x: -0.102, y: -0.036, col: 0xa855f7 }
    ];
    for (var bi = 0; bi < buttonSpecs.length; bi++) {
      var bs = buttonSpecs[bi];
      var bz = new THREE.Mesh(btnBezelGeo, metalMat);
      bz.rotation.x = Math.PI / 2;
      bz.position.set(bs.x, bs.y, -0.0145);
      wheelPivot.add(bz);

      var bCap = new THREE.Mesh(btnCapGeo, new THREE.MeshStandardMaterial({
        color: bs.col, emissive: bs.col, emissiveIntensity: 0.28, roughness: 0.25, metalness: 0.25
      }));
      bCap.rotation.x = Math.PI / 2;
      bCap.position.set(bs.x, bs.y, -0.0175);
      wheelPivot.add(bCap);
    }

    // 3 Knurled Multi-Position Rotary Dial Switches Across Lower Faceplate
    var dialBaseGeo = new THREE.CylinderGeometry(0.013, 0.014, 0.007, 16);
    var dialKnobGeo = new THREE.CylinderGeometry(0.009, 0.0105, 0.009, 12);
    var dialTickGeo = new THREE.BoxGeometry(0.0026, 0.0075, 0.0035);
    var dialSpecs = [
      { x:  0.055, col: 0xef4444, ang: -0.45 },
      { x:  0.000, col: 0x38bdf8, ang:  0.15 },
      { x: -0.055, col: 0xfacc15, ang:  0.55 }
    ];
    for (var di = 0; di < dialSpecs.length; di++) {
      var ds = dialSpecs[di];
      var dBase = new THREE.Mesh(dialBaseGeo, metalMat);
      dBase.rotation.x = Math.PI / 2;
      dBase.position.set(ds.x, -0.054, -0.0145);
      wheelPivot.add(dBase);

      var dKnob = new THREE.Mesh(dialKnobGeo, darkMetalMat);
      dKnob.rotation.x = Math.PI / 2;
      dKnob.position.set(ds.x, -0.054, -0.0185);
      wheelPivot.add(dKnob);

      var dTick = new THREE.Mesh(dialTickGeo, new THREE.MeshBasicMaterial({ color: ds.col }));
      dTick.position.set(ds.x, -0.054, -0.023);
      dTick.rotation.z = ds.ang;
      wheelPivot.add(dTick);
    }

    // 5. Animated Carbon-Fiber Paddle Shifters Behind Wheel (Right = UP +, Left = DOWN -)
    var paddleArmGeo = new THREE.BoxGeometry(0.112, 0.020, 0.005);
    var paddleTipGeo = new THREE.BoxGeometry(0.028, 0.042, 0.006);

    var paddleUpPivot = new THREE.Group();
    paddleUpPivot.position.set(-0.048, 0.020, 0.017);
    wheelPivot.add(paddleUpPivot);
    var pUpArm = new THREE.Mesh(paddleArmGeo, carbonMatte);
    pUpArm.position.set(-0.056, 0, 0);
    paddleUpPivot.add(pUpArm);
    var pUpTip = new THREE.Mesh(paddleTipGeo, carbonGloss);
    pUpTip.position.set(-0.118, 0.004, -0.004);
    paddleUpPivot.add(pUpTip);

    var paddleDownPivot = new THREE.Group();
    paddleDownPivot.position.set(0.048, 0.020, 0.017);
    wheelPivot.add(paddleDownPivot);
    var pDnArm = new THREE.Mesh(paddleArmGeo, carbonMatte);
    pDnArm.position.set(0.056, 0, 0);
    paddleDownPivot.add(pDnArm);
    var pDnTip = new THREE.Mesh(paddleTipGeo, carbonGloss);
    pDnTip.position.set(0.118, 0.004, -0.004);
    paddleDownPivot.add(pDnTip);

    // 6. Realistic Sculpted 3D Racing Gloves Holding the Wheel + Shoulder-Articulated Forearms
    var wristAnchors = [];
    var fingerShiftPivots = [];
    var forearmMeshes = [];

    // Build Left (+1) and Right (-1) sculpted Formula racing gloves attached directly to wheelPivot
    [1, -1].forEach(function (side) {
      var gloveGrp = new THREE.Group();
      gloveGrp.position.set(side * 0.160, -0.008, -0.016);
      gloveGrp.rotation.z = side * 0.08;
      wheelPivot.add(gloveGrp);

      // Contoured Nomex back-of-hand shell
      var handBackGeo = new THREE.SphereGeometry(0.036, 14, 10);
      handBackGeo.scale(0.86, 1.28, 0.88);
      var handBack = new THREE.Mesh(handBackGeo, gloveNomexMat);
      handBack.position.set(side * 0.012, -0.006, -0.008);
      handBack.castShadow = true;
      gloveGrp.add(handBack);

      // Team-color knuckle / back-of-hand racing stripe overlay
      var knuckleGeo = new THREE.SphereGeometry(0.024, 12, 8);
      knuckleGeo.scale(0.85, 1.05, 0.55);
      var knuckle = new THREE.Mesh(knuckleGeo, accentMat);
      knuckle.position.set(side * 0.018, 0.008, -0.024);
      gloveGrp.add(knuckle);

      // Sculpted Thumb curving naturally inward onto upper Alcantara grip bolster
      var thumbCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.006, 0.012, -0.016),
        new THREE.Vector3(side * -0.012, 0.030, -0.014),
        new THREE.Vector3(side * -0.030, 0.034, -0.006)
      ]);
      var thumbMesh = new THREE.Mesh(new THREE.TubeGeometry(thumbCurve, 10, 0.0115, 8, false), gloveNomexMat);
      gloveGrp.add(thumbMesh);

      var thumbTip = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), glovePalmMat);
      thumbTip.position.set(side * -0.030, 0.034, -0.006);
      gloveGrp.add(thumbTip);

      // 3 Wrapped gripping fingers curling snugly around the Alcantara handle
      for (var fi = 0; fi < 3; fi++) {
        var fy = 0.010 - fi * 0.020;
        var fCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.010, fy, -0.012),
          new THREE.Vector3(side * 0.004, fy, 0.016),
          new THREE.Vector3(side * -0.018, fy - 0.002, 0.018)
        ]);
        var fMesh = new THREE.Mesh(new THREE.TubeGeometry(fCurve, 8, 0.0092, 7, false), glovePalmMat);
        gloveGrp.add(fMesh);
      }

      // Dedicated Paddle-Shifter Index Finger (flexes back toward paddle on upshift/downshift)
      var shiftFingerPivot = new THREE.Group();
      shiftFingerPivot.position.set(side * 0.004, 0.026, 0.002);
      gloveGrp.add(shiftFingerPivot);
      var sfCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(side * -0.006, 0.002, 0.024),
        new THREE.Vector3(side * -0.026, 0.002, 0.030)
      ]);
      shiftFingerPivot.add(new THREE.Mesh(new THREE.TubeGeometry(sfCurve, 8, 0.0088, 7, false), glovePalmMat));
      fingerShiftPivots.push(shiftFingerPivot);

      // Elasticated racing glove wrist cuff (with team accent band)
      var cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.030, 0.056, 12), gloveNomexMat);
      cuff.rotation.x = Math.PI / 2 - 0.25;
      cuff.position.set(side * 0.020, -0.024, -0.044);
      gloveGrp.add(cuff);

      var cuffStripe = new THREE.Mesh(new THREE.TorusGeometry(0.0285, 0.0032, 6, 14), accentMat);
      cuffStripe.rotation.x = -0.25;
      cuffStripe.position.set(side * 0.020, -0.020, -0.030);
      gloveGrp.add(cuffStripe);

      // Anchor point at back of wrist for dynamic shoulder-connected forearm sleeve
      var wristAnchor = new THREE.Object3D();
      wristAnchor.position.set(side * 0.022, -0.032, -0.062);
      gloveGrp.add(wristAnchor);
      wristAnchors.push({ obj: wristAnchor, side: side });

      // Racing-suit forearm sleeve connecting wrist smoothly to driver's seated shoulder
      var armGeo = new THREE.CylinderGeometry(0.025, 0.036, 1.0, 12);
      var armMesh = new THREE.Mesh(armGeo, gloveNomexMat);
      armMesh.castShadow = true;
      root.add(armMesh);
      forearmMeshes.push({
        mesh: armMesh,
        side: side,
        shoulder: new THREE.Vector3(side * 0.245, 0.565, 0.16)
      });
    });

    cockpitRig = {
      group: root,
      wheelMount: wheelMount,
      wheelPivot: wheelPivot,
      paddleUpPivot: paddleUpPivot,
      paddleDownPivot: paddleDownPivot,
      fingerShiftPivots: fingerShiftPivots, // [0] = Left/Down, [1] = Right/Up
      wristAnchors: wristAnchors,
      forearmMeshes: forearmMeshes,
      shiftLeds: shiftLeds,
      accentMat: accentMat,
      dashCanvas: dashCanvas,
      dashCtx: dashCtx,
      dashTex: dashTex
    };
    return cockpitRig;
  }

  function attachCockpitRig(car) {
    if (!car || !car.group) return;
    var rig = buildCockpitRig();
    if (rig.group.parent && rig.group.parent !== car.group) {
      rig.group.parent.remove(rig.group);
    }
    if (rig.group.parent !== car.group) {
      car.group.add(rig.group);
    }
    if (rig.accentMat && car.driver) {
      rig.accentMat.color.setHex(car.driver.color !== undefined ? car.driver.color : 0xe10600);
    }
  }

  function syncCockpitVisibility() {
    var active = !!(state.cameraMode === 'cockpit' && state.inRaceView && !state.countingDown && !state.introActive);
    if (cockpitRig) cockpitRig.group.visible = active;
    if (player) {
      if (player.helmet) player.helmet.visible = !active;
      if (player.visor) player.visor.visible = !active;
      if (player.steerWheelPivot) player.steerWheelPivot.visible = !active;
      if (player.exteriorHalo) player.exteriorHalo.visible = !active;
    }
    if (cockpitHudActive !== active) {
      cockpitHudActive = active;
      var sr = $('screen-race');
      if (sr) sr.classList.toggle('cockpit-mode', active);
    }
  }

  function fmtLapTimer(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    var m = Math.floor(sec / 60);
    var s = sec - m * 60;
    return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2);
  }

  function updateCockpitDashboard(liveOrder, nowClock) {
    if (!cockpitRig || !cockpitRig.group.visible || !player) return;

    // Rate-limit canvas redraw to ~24 Hz and dirty-check telemetry state
    var tick = Math.floor((nowClock || performance.now() * 0.001) * 24);
    if (tick === cockpitLastDashTick) return;
    cockpitLastDashTick = tick;

    var kmh = Math.min(MAX_KMH, Math.round(player.speed * KMH_PER_SPEED));
    var gearNum = player.gear || 0;
    var gearStr = gearNum === 0 ? 'N' : String(gearNum);
    var rpm = Math.round((player.rpm || ENGINE_IDLE_RPM) / 50) * 50;
    var rpmNorm = clamp((rpm - ENGINE_IDLE_RPM) / (ENGINE_REDLINE_RPM - ENGINE_IDLE_RPM), 0, 1);
    var order = liveOrder || raceOrder();
    var pos = order.indexOf(player) + 1;
    var totalCars = order.length || 10;
    var dispLap = clamp(Math.max(1, player.lap), 1, state.totalLaps);
    var lapSec = state.started ? Math.max(0, state.raceTime - (player.lapStartTime || 0)) : 0;
    var lapTimeStr = fmtLapTimer(lapSec);
    var drsOn = (player.drsVisual || 0) > 0.5;
    var brkOn = !!player.braking;
    var flashOn = rpm >= 14000 ? (Math.floor((nowClock || 0) * 14) % 2 === 0) : false;

    // Update physical 3D LED shift domes on the steering wheel brow
    var litCount = rpm >= 8200 ? Math.round(clamp((rpm - 8200) / (14300 - 8200), 0, 1) * 15) : 0;
    for (var i = 0; i < cockpitRig.shiftLeds.length; i++) {
      var led = cockpitRig.shiftLeds[i];
      var isLit = rpm >= 14000 ? flashOn : (i < litCount);
      led.material.color.setHex(isLit ? led.userData.onColor : 0x1b2029);
    }

    var key = kmh + '|' + gearStr + '|' + rpm + '|' + pos + '|' + dispLap + '|' + lapTimeStr + '|' + (drsOn ? 1 : 0) + '|' + (brkOn ? 1 : 0) + '|' + (flashOn ? 1 : 0);
    if (key === cockpitLastDashKey) return;
    cockpitLastDashKey = key;

    var ctx = cockpitRig.dashCtx;
    var W = 512, H = 288;

    // Matte OLED background with subtle top glow
    ctx.fillStyle = '#07090e';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, W - 8, H - 8);

    // 1. Top Strip: 15 Live LED Gear-Shift Lights
    ctx.fillStyle = '#0d111a';
    ctx.fillRect(14, 12, W - 28, 30);
    for (var j = 0; j < 15; j++) {
      var cx = 34 + j * 31.7;
      var cy = 27;
      var on = rpm >= 14000 ? flashOn : (j < litCount);
      var col = j < 5 ? '#22c55e' : (j < 10 ? '#ef4444' : '#38bdf8');
      ctx.beginPath();
      ctx.arc(cx, cy, 8.5, 0, Math.PI * 2);
      ctx.fillStyle = on ? col : '#1c2230';
      ctx.fill();
      if (on) {
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }

    // 2. Horizontal RPM Bar directly below shift LEDs
    var barX = 16, barY = 50, barW = W - 32, barH = 14;
    ctx.fillStyle = '#151b26';
    ctx.fillRect(barX, barY, barW, barH);
    var grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    grad.addColorStop(0.0, '#22c55e');
    grad.addColorStop(0.55, '#f59e0b');
    grad.addColorStop(0.85, '#ef4444');
    grad.addColorStop(1.0, '#38bdf8');
    ctx.fillStyle = grad;
    ctx.fillRect(barX, barY, Math.max(8, barW * rpmNorm), barH);

    // 3. Center Column: Giant Gear Indicator (N, 1-10)
    ctx.fillStyle = '#111622';
    ctx.fillRect(184, 74, 144, 140);
    ctx.strokeStyle = rpm >= 13900 ? '#ff3b30' : '#e10600';
    ctx.lineWidth = 3;
    ctx.strokeRect(184, 74, 144, 140);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 16px system-ui, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('GEAR', 256, 80);

    ctx.fillStyle = gearNum === 0 ? '#facc15' : '#ffffff';
    ctx.font = gearStr.length > 1 ? '900 84px system-ui, Arial, sans-serif' : '900 100px system-ui, Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(gearStr, 256, 152);

    // 4. Left Column: Live Speed (km/h) + Status Badges
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 16px system-ui, Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('SPEED', 22, 82);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 62px system-ui, Arial, sans-serif';
    ctx.fillText(String(kmh), 20, 102);

    ctx.fillStyle = '#64748b';
    ctx.font = '700 15px system-ui, Arial, sans-serif';
    ctx.fillText('KM/H', 22, 168);

    // DRS / BRK pill badges
    ctx.fillStyle = drsOn ? '#16a34a' : '#1b2230';
    ctx.fillRect(20, 190, 62, 24);
    ctx.fillStyle = drsOn ? '#ffffff' : '#64748b';
    ctx.font = '800 14px system-ui, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DRS', 51, 202);

    ctx.fillStyle = brkOn ? '#dc2626' : '#1b2230';
    ctx.fillRect(90, 190, 62, 24);
    ctx.fillStyle = brkOn ? '#ffffff' : '#64748b';
    ctx.fillText('BRK', 121, 202);

    // 5. Right Column: Live RPM + Race Position
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 16px system-ui, Arial, sans-serif';
    ctx.fillText('RPM', W - 22, 82);

    ctx.fillStyle = rpm >= 13600 ? '#ff4d42' : '#38bdf8';
    ctx.font = '900 38px system-ui, Arial, sans-serif';
    ctx.fillText(rpm.toLocaleString ? rpm.toLocaleString('en-US') : String(rpm), W - 20, 104);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 15px system-ui, Arial, sans-serif';
    ctx.fillText('POSITION', W - 22, 152);

    ctx.fillStyle = pos === 1 ? '#facc15' : (pos === 2 ? '#e2e8f0' : (pos === 3 ? '#f59e0b' : '#ffffff'));
    ctx.font = '900 36px system-ui, Arial, sans-serif';
    ctx.fillText('P' + pos + '/' + totalCars, W - 20, 172);

    // 6. Bottom Telemetry Strip: Current Lap & Lap Timer
    ctx.fillStyle = '#111622';
    ctx.fillRect(14, 226, W - 28, 48);
    ctx.strokeStyle = '#263042';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 226, W - 28, 48);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 16px system-ui, Arial, sans-serif';
    ctx.fillText('LAP', 28, 250);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 26px system-ui, Arial, sans-serif';
    ctx.fillText(dispLap + '/' + state.totalLaps, 72, 250);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 16px system-ui, Arial, sans-serif';
    ctx.fillText('LAP TIME', W - 156, 250);
    ctx.fillStyle = '#22c55e';
    ctx.font = '900 28px system-ui, Arial, sans-serif';
    ctx.fillText(lapTimeStr, W - 26, 250);

    cockpitRig.dashTex.needsUpdate = true;
  }

  // ---------- Build / Rebuild Selected Track ----------
  function disposeGroupResources(grp) {
    if (!grp) return;
    grp.traverse(function (obj) {
      var isSharedGeo = (obj.userData && obj.userData.sharedGeo) ||
        (obj.geometry && obj.geometry.userData && obj.geometry.userData.sharedGeo);
      if (obj.geometry && !isSharedGeo) obj.geometry.dispose();
      if (obj.material) {
        var mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach(function (m) {
          if (!m) return;
          if (m.map && (!m.map.userData || !m.map.userData.sharedTex)) m.map.dispose();
          if (m.dispose) m.dispose();
        });
      }
    });
  }

  function clearTrackGroup() {
    if (!trackGroup) return;
    disposeGroupResources(trackGroup);
    scene.remove(trackGroup);
    trackGroup = null;
    startLightMeshes = [];
    finishFlag = null;
    trackFlags = [];
  }

  function buildActiveTrack(trackId) {
    clearTrackGroup();
    state.trackId = trackId;
    var spec = TRACKS[trackId] || TRACKS.classic;
    trackCurve = new THREE.CatmullRomCurve3(buildTrackPoints(trackId), true, 'catmullrom', spec.tension);
    trackLength = trackCurve.getLength();
    computeTrackBounds();

    trackGroup = new THREE.Group();
    scene.add(trackGroup);

    // Asphalt road with weathered procedural tarmac, rubbered racing line & bump/roughness maps
    var asphaltSet = (window.NaturalEnv && window.NaturalEnv.getAsphaltTextures)
      ? window.NaturalEnv.getAsphaltTextures()
      : { map: getAsphaltTexture(), bumpMap: null, roughnessMap: null };
    var roadMat = new THREE.MeshStandardMaterial({
      map: asphaltSet.map,
      bumpMap: asphaltSet.bumpMap || null,
      bumpScale: state.quality === 'low' ? 0.0 : (state.quality === 'medium' ? 0.06 : 0.09),
      roughnessMap: asphaltSet.roughnessMap || null,
      roughness: 0.90,
      metalness: 0.04
    });
    roadMat.userData.isRoadMat = true;
    var road = new THREE.Mesh(buildRoad(trackCurve, 1600, TRACK_HALF_WIDTH * 2, trackLength), roadMat);
    road.receiveShadow = true;
    trackGroup.add(road);

    // Seamless gravel & compacted-earth runoff shoulders feathering naturally into meadow grass
    if (window.NaturalEnv && window.NaturalEnv.buildRoadShoulderMesh) {
      var shoulder = window.NaturalEnv.buildRoadShoulderMesh(
        trackCurve, 1000, TRACK_HALF_WIDTH + 0.15, TRACK_HALF_WIDTH + 6.6, trackLength
      );
      trackGroup.add(shoulder);
    }

    // Checkered Start / Finish Line + pre-line markings
    var start = carPoseAt(0, 0, { x: 0, z: 0, heading: 0 });
    var line = new THREE.Mesh(
      new THREE.BoxGeometry(TRACK_HALF_WIDTH * 2, 0.04, 2.2),
      new THREE.MeshStandardMaterial({ map: getCheckerTexture(), roughness: 0.7 })
    );
    line.position.set(start.x, 0.08, start.z);
    line.rotation.y = start.heading;
    line.receiveShadow = true;
    trackGroup.add(line);

    // Painted F1 Starting Grid Boxes for all 10 slots (generous spacing)
    var gridMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });
    for (var gi = 0; gi < 10; gi++) {
      var gu = 1 - (11 + gi * 9.5) / trackLength;
      var glat = (gi % 2 ? 4.2 : -4.2);
      var gp = carPoseAt(gu, glat);
      var slotBar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.02, 0.22), gridMat);
      slotBar.position.set(gp.x + Math.sin(gp.heading) * 2.1, 0.08, gp.z + Math.cos(gp.heading) * 2.1);
      slotBar.rotation.y = gp.heading;
      trackGroup.add(slotBar);
      [-1.05, 1.05].forEach(function (sx) {
        var sideBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 1.4), gridMat);
        sideBar.position.set(
          gp.x + Math.sin(gp.heading) * 1.4 - Math.cos(gp.heading) * sx,
          0.08,
          gp.z + Math.cos(gp.heading) * 1.4 + Math.sin(gp.heading) * sx
        );
        sideBar.rotation.y = gp.heading;
        trackGroup.add(sideBar);
      });
    }

    // Continuous Weathered Red-and-White Rumble Kerbs along both edges (InstancedMesh)
    var kerbSteps = Math.round(trackLength / 3.2);
    if (kerbSteps % 2 === 1) kerbSteps++;
    var kerbLen = (trackLength / kerbSteps) * 0.97;
    var kerbGeo = new THREE.BoxGeometry(1.38, 0.13, kerbLen);
    var kerbRedTex = (window.NaturalEnv && window.NaturalEnv.getKerbTexture) ? window.NaturalEnv.getKerbTexture('#c92822') : null;
    var kerbWhiteTex = (window.NaturalEnv && window.NaturalEnv.getKerbTexture) ? window.NaturalEnv.getKerbTexture('#e9ecf0') : null;
    var kerbRed = new THREE.InstancedMesh(
      kerbGeo,
      new THREE.MeshStandardMaterial({ map: kerbRedTex, color: kerbRedTex ? 0xffffff : 0xc92822, roughness: 0.68 }),
      kerbSteps
    );
    var kerbWhite = new THREE.InstancedMesh(
      kerbGeo,
      new THREE.MeshStandardMaterial({ map: kerbWhiteTex, color: kerbWhiteTex ? 0xffffff : 0xe9ecf0, roughness: 0.68 }),
      kerbSteps
    );
    kerbRed.receiveShadow = true; kerbWhite.receiveShadow = true;

    var dummy = new THREE.Object3D();
    var rIdx = 0, wIdx = 0;
    for (var i = 0; i < kerbSteps; i++) {
      var u = i / kerbSteps;
      var pL = carPoseAt(u, -(TRACK_HALF_WIDTH + 0.56));
      var pR = carPoseAt(u, TRACK_HALF_WIDTH + 0.56, _poseOutB);
      var isRed = (i % 2 === 0);

      dummy.position.set(pL.x, 0.08, pL.z);
      dummy.rotation.set(0, pL.heading, 0);
      dummy.updateMatrix();
      if (isRed) kerbRed.setMatrixAt(rIdx++, dummy.matrix);
      else kerbWhite.setMatrixAt(wIdx++, dummy.matrix);

      dummy.position.set(pR.x, 0.08, pR.z);
      dummy.rotation.set(0, pR.heading, 0);
      dummy.updateMatrix();
      if (isRed) kerbRed.setMatrixAt(rIdx++, dummy.matrix);
      else kerbWhite.setMatrixAt(wIdx++, dummy.matrix);
    }
    kerbRed.count = rIdx; kerbWhite.count = wIdx;
    kerbRed.instanceMatrix.needsUpdate = true; kerbWhite.instanceMatrix.needsUpdate = true;
    trackGroup.add(kerbRed); trackGroup.add(kerbWhite);

    // Enhanced Galvanized Armco + TecPro Safety Barriers along both sides (InstancedMesh)
    var railSteps = Math.round(trackLength / 7.5);
    if (railSteps % 2 === 1) railSteps++;
    var segLen = (trackLength / railSteps) * 0.96;
    var railGeo = new THREE.BoxGeometry(0.36, 0.68, segLen);
    var railCapGeo = new THREE.BoxGeometry(0.44, 0.14, segLen);
    var postGeo = new THREE.BoxGeometry(0.18, 0.92, 0.18);
    var railMatR = new THREE.MeshStandardMaterial({ color: 0xb82420, roughness: 0.60, metalness: 0.08 });
    var railMatW = new THREE.MeshStandardMaterial({ color: 0xdce1e8, roughness: 0.58, metalness: 0.12 });
    var capMat = new THREE.MeshStandardMaterial({ color: 0x7b8694, metalness: 0.62, roughness: 0.42 });
    var railRed = new THREE.InstancedMesh(railGeo, railMatR, railSteps);
    var railWhite = new THREE.InstancedMesh(railGeo, railMatW, railSteps);
    var railCaps = new THREE.InstancedMesh(railCapGeo, capMat, railSteps * 2);
    var railPosts = new THREE.InstancedMesh(postGeo, capMat, railSteps * 2);
    railRed.castShadow = true; railWhite.castShadow = true;
    railRed.receiveShadow = true; railWhite.receiveShadow = true;

    var rr = 0, rw = 0, rc = 0;
    for (var j = 0; j < railSteps; j++) {
      var uu = j / railSteps;
      var bL = carPoseAt(uu, -(TRACK_HALF_WIDTH + 3.35));
      var bR = carPoseAt(uu, TRACK_HALF_WIDTH + 3.35, _poseOutB);
      var redRail = (j % 2 === 0);

      dummy.position.set(bL.x, 0.42, bL.z);
      dummy.rotation.set(0, bL.heading, 0);
      dummy.updateMatrix();
      if (redRail) railRed.setMatrixAt(rr++, dummy.matrix);
      else railWhite.setMatrixAt(rw++, dummy.matrix);
      dummy.position.y = 0.80; dummy.updateMatrix();
      railCaps.setMatrixAt(rc, dummy.matrix);
      dummy.position.y = 0.44; dummy.updateMatrix();
      railPosts.setMatrixAt(rc++, dummy.matrix);

      dummy.position.set(bR.x, 0.42, bR.z);
      dummy.rotation.set(0, bR.heading, 0);
      dummy.updateMatrix();
      if (redRail) railRed.setMatrixAt(rr++, dummy.matrix);
      else railWhite.setMatrixAt(rw++, dummy.matrix);
      dummy.position.y = 0.80; dummy.updateMatrix();
      railCaps.setMatrixAt(rc, dummy.matrix);
      dummy.position.y = 0.44; dummy.updateMatrix();
      railPosts.setMatrixAt(rc++, dummy.matrix);
    }
    railRed.count = rr; railWhite.count = rw; railCaps.count = rc; railPosts.count = rc;
    railRed.instanceMatrix.needsUpdate = true; railWhite.instanceMatrix.needsUpdate = true;
    railCaps.instanceMatrix.needsUpdate = true; railPosts.instanceMatrix.needsUpdate = true;
    trackGroup.add(railRed); trackGroup.add(railWhite); trackGroup.add(railCaps); trackGroup.add(railPosts);

    // Protective Catch-Fencing Panels & Stanchions along barriers (InstancedMesh)
    var fenceSteps = Math.round(railSteps / 2);
    var fenceLen = (trackLength / fenceSteps) * 0.96;
    var fencePanelMat = new THREE.MeshBasicMaterial({
      map: getCatchFenceTexture(), transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false
    });
    var fenceMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(fenceLen, 1.45), fencePanelMat, fenceSteps * 2);
    var stanchionInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.10, 2.35, 0.10), capMat, fenceSteps * 2);
    var fIdx = 0;
    for (var fs = 0; fs < fenceSteps; fs++) {
      var fu = fs / fenceSteps;
      [-1, 1].forEach(function (sideS) {
        var fp = carPoseAt(fu, sideS * (TRACK_HALF_WIDTH + 3.45));
        dummy.position.set(fp.x, 1.56, fp.z);
        dummy.rotation.set(0, fp.heading + Math.PI / 2, 0);
        dummy.updateMatrix();
        fenceMesh.setMatrixAt(fIdx, dummy.matrix);
        dummy.position.set(fp.x, 1.18, fp.z);
        dummy.rotation.set(0, fp.heading, 0);
        dummy.updateMatrix();
        stanchionInst.setMatrixAt(fIdx, dummy.matrix);
        fIdx++;
      });
    }
    fenceMesh.count = fIdx; stanchionInst.count = fIdx;
    fenceMesh.instanceMatrix.needsUpdate = true; stanchionInst.instanceMatrix.needsUpdate = true;
    trackGroup.add(fenceMesh); trackGroup.add(stanchionInst);

    // Tyre Skid Marks along Braking Zones & Corner Apexes (InstancedMesh)
    var skidGeo = new THREE.PlaneGeometry(0.46, 3.6);
    var skidMat = new THREE.MeshBasicMaterial({ color: 0x090b0f, transparent: true, opacity: 0.48, depthWrite: false });
    var maxSkids = 340;
    var skidInst = new THREE.InstancedMesh(skidGeo, skidMat, maxSkids);
    var skIdx = 0;
    var sTanA = new THREE.Vector3(), sTanB = new THREE.Vector3();
    for (var su = 0; su < 220 && skIdx < maxSkids - 2; su++) {
      var uCur = su / 220;
      trackCurve.getTangentAt(uCur, sTanA);
      trackCurve.getTangentAt((uCur + 0.012) % 1, sTanB);
      var turnSigned = sTanA.x * sTanB.z - sTanA.z * sTanB.x;
      if (Math.abs(turnSigned) > 0.048) {
        var apexLat = Math.sign(turnSigned) * (TRACK_HALF_WIDTH - 2.6);
        [-0.58, 0.58].forEach(function (wOff) {
          var skPose = carPoseAt(uCur, apexLat + wOff);
          dummy.position.set(skPose.x, 0.072, skPose.z);
          dummy.rotation.set(-Math.PI / 2, 0, skPose.heading);
          // Rotate order safely for flat decal: use Y-up quaternion or Euler YXZ
          dummy.rotation.order = 'YXZ';
          dummy.rotation.set(-Math.PI / 2, skPose.heading, 0);
          dummy.updateMatrix();
          skidInst.setMatrixAt(skIdx++, dummy.matrix);
        });
      }
    }
    skidInst.count = skIdx;
    skidInst.instanceMatrix.needsUpdate = true;
    dummy.rotation.order = 'XYZ';
    trackGroup.add(skidInst);

    // Pit Lane Garage Complex & Race Control Tower along Start/Finish Infield
    var pitPose = carPoseAt(0.0, TRACK_HALF_WIDTH + 9.2);
    var pitGroup = new THREE.Group();
    pitGroup.position.set(pitPose.x, 0, pitPose.z);
    pitGroup.rotation.y = pitPose.heading + Math.PI / 2;
    var pitConcrete = new THREE.MeshStandardMaterial({ color: 0xd8dee9, roughness: 0.78 });
    var pitTrim = new THREE.MeshStandardMaterial({ color: 0xe10600, roughness: 0.42 });
    var pitBayMat = new THREE.MeshStandardMaterial({ color: 0x161b26, metalness: 0.4, roughness: 0.5 });
    var pitGlass = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.75, roughness: 0.15 });
    var pitMain = new THREE.Mesh(new THREE.BoxGeometry(46, 5.2, 8.5), pitConcrete);
    pitMain.position.set(0, 2.6, 0); pitMain.castShadow = true; pitMain.receiveShadow = true; pitGroup.add(pitMain);
    var pitRoof = new THREE.Mesh(new THREE.BoxGeometry(47.4, 0.7, 9.8), pitTrim);
    pitRoof.position.set(0, 5.5, 0); pitRoof.castShadow = true; pitGroup.add(pitRoof);
    for (var bay = 0; bay < 6; bay++) {
      var bx = -17.5 + bay * 7.0;
      var door = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.0, 0.3), pitBayMat);
      door.position.set(bx, 1.5, -4.2); pitGroup.add(door);
      var win = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.1, 0.25), pitGlass);
      win.position.set(bx, 4.1, -4.2); pitGroup.add(win);
    }
    var tower = new THREE.Mesh(new THREE.BoxGeometry(6.5, 11.5, 6.5), pitBayMat);
    tower.position.set(27, 5.75, 0.8); tower.castShadow = true; pitGroup.add(tower);
    var towerGlass = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.4, 6.8), pitGlass);
    towerGlass.position.set(27, 9.6, 0.8); pitGroup.add(towerGlass);
    trackGroup.add(pitGroup);

    // Trackside Advertising Banners
    var bTexList = getBannerTextures();
    var boardGeo = new THREE.BoxGeometry(0.18, 1.55, 8.2);
    var boardFrameMat = new THREE.MeshStandardMaterial({ color: 0x161a24, metalness: 0.4, roughness: 0.5 });
    for (var b = 0; b < 24; b++) {
      var bu = (b + 0.35) / 24;
      var side = (b % 2 === 0) ? (TRACK_HALF_WIDTH + 4.6) : -(TRACK_HALF_WIDTH + 4.6);
      var bp = carPoseAt(bu, side);
      var bMat = new THREE.MeshStandardMaterial({ map: bTexList[b % bTexList.length], roughness: 0.45 });
      var banner = new THREE.Mesh(boardGeo, [bMat, bMat, boardFrameMat, boardFrameMat, boardFrameMat, boardFrameMat]);
      banner.position.set(bp.x, 1.2, bp.z);
      banner.rotation.y = bp.heading;
      banner.castShadow = true;
      trackGroup.add(banner);
    }

    // Braking Distance Markers (150, 100, 50) ahead of sharp corners
    var distBoardTex = {
      150: makeDistanceBoardTexture('150'),
      100: makeDistanceBoardTexture('100'),
      50: makeDistanceBoardTexture('50')
    };
    var distBoardGeo = new THREE.BoxGeometry(1.4, 1.0, 0.14);
    var tanA = new THREE.Vector3(), tanB = new THREE.Vector3();
    var placedMarkers = [];
    for (var cs = 12; cs < 96; cs += 6) {
      var u0 = cs / 100;
      trackCurve.getTangentAt(u0, tanA);
      trackCurve.getTangentAt((u0 + 0.03) % 1, tanB);
      var turnSharpness = 1 - tanA.dot(tanB);
      if (turnSharpness > 0.085) {
        var tooClose = placedMarkers.some(function (pm) { return Math.abs(pm - u0) < 0.14; });
        if (tooClose) continue;
        placedMarkers.push(u0);
        var turnCross = tanA.x * tanB.z - tanA.z * tanB.x;
        var chevTex = makeChevronTexture(turnCross > 0);
        var chevMat = new THREE.MeshStandardMaterial({ map: chevTex, roughness: 0.45 });
        var chevSign = new THREE.Mesh(
          new THREE.BoxGeometry(2.6, 1.25, 0.16),
          [boardFrameMat, boardFrameMat, boardFrameMat, boardFrameMat, chevMat, chevMat]
        );
        var outsideSide = turnCross > 0 ? -(TRACK_HALF_WIDTH + 4.5) : (TRACK_HALF_WIDTH + 4.5);
        var cpSign = carPoseAt((u0 + 0.014) % 1, outsideSide);
        chevSign.position.set(cpSign.x, 1.35, cpSign.z);
        chevSign.rotation.y = cpSign.heading;
        trackGroup.add(chevSign);

        [150, 100, 50].forEach(function (distLabel, idx) {
          var backU = ((u0 - (0.045 - idx * 0.013)) + 1) % 1;
          var mp = carPoseAt(backU, -(TRACK_HALF_WIDTH + 4.3));
          var dm = new THREE.Mesh(
            distBoardGeo,
            [boardFrameMat, boardFrameMat, boardFrameMat, boardFrameMat,
              new THREE.MeshStandardMaterial({ map: distBoardTex[distLabel] }),
              new THREE.MeshStandardMaterial({ map: distBoardTex[distLabel] })]
          );
          dm.position.set(mp.x, 1.15, mp.z);
          dm.rotation.y = mp.heading;
          trackGroup.add(dm);
        });
      }
    }

    // Trackside Waving Racing Flags
    var poleMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ee, metalness: 0.7, roughness: 0.3 });
    var poleGeo = new THREE.CylinderGeometry(0.06, 0.08, 4.6, 8);
    var flagColors = [0xe10600, 0xffd700, 0x22d3ee, 0xffffff, 0xe10600, 0x22c55e, 0xff8000, 0x22d3ee];
    for (var fl = 0; fl < 8; fl++) {
      var fp = carPoseAt((fl * 0.125 + 0.02) % 1, (fl % 2 === 0 ? TRACK_HALF_WIDTH + 4.9 : -(TRACK_HALF_WIDTH + 4.9)));
      var pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(fp.x, 2.3, fp.z);
      pole.castShadow = true;
      trackGroup.add(pole);

      var fGeo = new THREE.PlaneGeometry(1.85, 1.0, 8, 3);
      var fMat = new THREE.MeshStandardMaterial({ color: flagColors[fl], side: THREE.DoubleSide, roughness: 0.5 });
      var flagM = new THREE.Mesh(fGeo, fMat);
      flagM.position.set(fp.x + 0.925, 4.05, fp.z);
      flagM.userData.basePos = fGeo.attributes.position.array.slice();
      flagM.userData.phase = fl * 1.1;
      trackGroup.add(flagM);
      trackFlags.push(flagM);
    }

    // Tyre Stacks outside key corners
    var tyreStackMat = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.92 });
    var tyreStackGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.72, 12);
    var tyreCount = 84;
    var tyreInst = new THREE.InstancedMesh(tyreStackGeo, tyreStackMat, tyreCount);
    tyreInst.castShadow = true;
    for (var t = 0; t < tyreCount; t++) {
      var tp = carPoseAt(t / tyreCount, (t % 2 ? TRACK_HALF_WIDTH + 4.4 : -(TRACK_HALF_WIDTH + 4.4)));
      dummy.position.set(tp.x, 0.36, tp.z);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      tyreInst.setMatrixAt(t, dummy.matrix);
    }
    tyreInst.instanceMatrix.needsUpdate = true;
    trackGroup.add(tyreInst);

    // 3D Starting Light Gantry + Checkered Finish Flag over Start Line
    var gantry = new THREE.Group();
    gantry.position.set(start.x, 0, start.z);
    gantry.rotation.y = start.heading;
    var steel = new THREE.MeshStandardMaterial({ color: 0x1c2029, metalness: 0.6, roughness: 0.35 });
    [-(TRACK_HALF_WIDTH + 2.0), TRACK_HALF_WIDTH + 2.0].forEach(function (gx) {
      var post = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5.6, 0.5), steel);
      post.position.set(gx, 2.8, 0); post.castShadow = true; gantry.add(post);
    });
    var beam = new THREE.Mesh(new THREE.BoxGeometry((TRACK_HALF_WIDTH + 2.2) * 2, 0.58, 0.65), steel);
    beam.position.set(0, 5.4, 0); beam.castShadow = true; gantry.add(beam);
    var lightBox = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.0, 0.72), steel);
    lightBox.position.set(0, 4.9, 0); gantry.add(lightBox);

    for (var l = 0; l < 5; l++) {
      var lMat = new THREE.MeshStandardMaterial({
        color: 0x330505, emissive: 0xff0000, emissiveIntensity: 0.08, roughness: 0.2
      });
      var bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.16, 14), lMat);
      bulb.rotation.x = Math.PI / 2;
      bulb.position.set(-2.2 + l * 1.1, 4.9, -0.38);
      gantry.add(bulb);
      startLightMeshes.push(lMat);
    }

    var flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 8), steel);
    flagPole.position.set(TRACK_HALF_WIDTH + 2.1, 6.6, 0); gantry.add(flagPole);
    var flagGeo = new THREE.PlaneGeometry(2.4, 1.4, 10, 4);
    var flagMat = new THREE.MeshStandardMaterial({
      map: getCheckerTexture(), side: THREE.DoubleSide, roughness: 0.5
    });
    finishFlag = new THREE.Mesh(flagGeo, flagMat);
    finishFlag.position.set(TRACK_HALF_WIDTH + 3.3, 7.3, 0);
    finishFlag.userData.basePos = flagGeo.attributes.position.array.slice();
    gantry.add(finishFlag);

    trackGroup.add(gantry);

    // Upgraded Trackside Grandstands & Natural Barrier Spectator Clusters
    crowdZones = sharedCrowdZones.slice();
    trackSpectators = [];
    var standMat = new THREE.MeshStandardMaterial({ color: 0xc8d0dc, roughness: 0.80 });
    var railMetal = new THREE.MeshStandardMaterial({ color: 0x262e3c, metalness: 0.62, roughness: 0.36 });
    var seatPalette = [0xc81e1a, 0x2455a4, 0xe0b528];
    var shirtPalette = [0xe10600, 0xffd700, 0x06b6d4, 0xf8fafc, 0xff7b00, 0x16a34a, 0x2563eb, 0x334155];
    var styles = ['wave', 'clap', 'jump', 'raise', 'banner'];
    var fasciaTex = getGrandstandFasciaTexture();

    // 2 upgraded compact trackside spectator stands outside outer barriers
    [0.44, 0.85].forEach(function (standU, sIdx) {
      var sp = carPoseAt(standU, -(TRACK_HALF_WIDTH + 9.6));
      var standRot = sp.heading + Math.PI / 2; // local -Z faces road
      var miniStand = new THREE.Group();
      miniStand.position.set(sp.x, 0, sp.z);
      miniStand.rotation.y = standRot;
      var sBase = new THREE.Mesh(new THREE.BoxGeometry(23.5, 1.0, 6.8), standMat);
      sBase.position.set(0, 0.5, 0); sBase.castShadow = true; sBase.receiveShadow = true; miniStand.add(sBase);

      // Front safety railing bar & stanchions
      var frontRail = new THREE.Mesh(new THREE.BoxGeometry(22.4, 0.08, 0.08), railMetal);
      frontRail.position.set(0, 1.65, -3.15); miniStand.add(frontRail);
      for (var rp = -10.5; rp <= 10.5; rp += 3.5) {
        var rPost = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.08), railMetal);
        rPost.position.set(rp, 1.32, -3.15); miniStand.add(rPost);
      }

      // Canopy support columns along rear corners & mid-span
      [-10.8, 0, 10.8].forEach(function (cx) {
        var colM = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 5.2, 8), railMetal);
        colM.position.set(cx, 2.6, 3.0); colM.castShadow = true; miniStand.add(colM);
      });

      for (var st = 0; st < 3; st++) {
        var tierM = new THREE.Mesh(
          new THREE.BoxGeometry(22.0, 0.92, 1.85),
          new THREE.MeshStandardMaterial({ color: 0xbac4d2, roughness: 0.82 })
        );
        tierM.position.set(0, 1.44 + st * 0.94, -1.95 + st * 1.88);
        tierM.castShadow = true; tierM.receiveShadow = true;
        miniStand.add(tierM);

        // Colored grandstand seating bench strip along front lip of tier
        var seatStrip = new THREE.Mesh(
          new THREE.BoxGeometry(21.6, 0.16, 0.55),
          new THREE.MeshStandardMaterial({ color: seatPalette[st], roughness: 0.58 })
        );
        seatStrip.position.set(0, 1.94 + st * 0.94, -2.35 + st * 1.88);
        miniStand.add(seatStrip);

        // 6 varied seated/standing spectators per tier (natural gaps, realistic density)
        for (var col = 0; col < 6; col++) {
          if ((col === 3 && st === 1) || (col === 1 && st === 2 && sIdx === 1)) continue;
          var jitterX = ((col * 17 + st * 11) % 5 - 2) * 0.24;
          var lx = -9.2 + col * 3.65 + (st % 2) * 0.65 + jitterX;
          var lz = -2.15 + st * 1.88;
          var wx = sp.x + lx * Math.cos(standRot) + lz * Math.sin(standRot);
          var wz = sp.z - lx * Math.sin(standRot) + lz * Math.cos(standRot);
          var isStanding = (st === 2 && col % 2 === 0) || (st === 0 && col === 4);
          trackSpectators.push({
            x: wx, y: 1.96 + st * 0.94, z: wz,
            rotY: standRot + Math.PI,
            color: shirtPalette[(col * 3 + st * 2 + sIdx) % shirtPalette.length],
            phase: (col * 1.37 + st * 0.95 + sIdx * 2.1),
            hasFlag: (st === 2 && col % 2 === 1),
            hasBanner: (st === 1 && col === 2),
            seated: !isStanding,
            nearTrack: true,
            style: styles[(col + st + sIdx) % styles.length]
          });
        }
      }
      var roofM = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.36, 7.6), new THREE.MeshStandardMaterial({ color: 0xc41c18, roughness: 0.48 }));
      roofM.position.set(0, 5.25, 0.25); roofM.rotation.x = 0.07; roofM.castShadow = true; miniStand.add(roofM);
      var fascia = new THREE.Mesh(new THREE.PlaneGeometry(23.6, 0.72), new THREE.MeshStandardMaterial({ map: fasciaTex, roughness: 0.45 }));
      fascia.position.set(0, 5.05, -3.56); fascia.rotation.y = Math.PI; miniStand.add(fascia);
      trackGroup.add(miniStand);
      crowdZones.push({ x: sp.x, z: sp.z });
    });

    // 7 Natural Trackside Standing Spectator Clusters behind safety barriers & fencing
    [0.04, 0.17, 0.31, 0.54, 0.67, 0.79, 0.94].forEach(function (cu, idx) {
      var sideSign = (idx % 2 === 0) ? 1 : -1;
      var cp = carPoseAt(cu, sideSign * (TRACK_HALF_WIDTH + 5.15));
      crowdZones.push({ x: cp.x, z: cp.z });
      var faceRot = cp.heading + (sideSign < 0 ? Math.PI / 2 : -Math.PI / 2);
      var nx = -Math.cos(cp.heading), nz = Math.sin(cp.heading);
      var groupSize = (idx === 0 || idx === 6) ? 12 : 9;
      for (var k = 0; k < groupSize; k++) {
        var row = k % 2;
        var along = (k - (groupSize - 1) * 0.5) * 1.48 + ((k * 7) % 3 - 1) * 0.22;
        var depthBack = row * 0.95 + ((k * 5) % 3) * 0.16;
        var sx = cp.x + Math.sin(cp.heading) * along + nx * (sideSign * depthBack);
        var sz = cp.z + Math.cos(cp.heading) * along + nz * (sideSign * depthBack);
        var gy = (window.NaturalEnv && window.NaturalEnv.getTerrainHeight) ? window.NaturalEnv.getTerrainHeight(sx, sz) : 0;
        trackSpectators.push({
          x: sx, y: gy, z: sz,
          rotY: faceRot + ((k % 5) - 2) * 0.08,
          color: shirtPalette[(k * 2 + idx * 3) % shirtPalette.length],
          phase: k * 0.87 + idx * 1.4,
          hasFlag: (k % 4 === 1),
          hasBanner: (k === 3 || k === 8),
          seated: false,
          nearTrack: true,
          style: styles[(k + idx) % styles.length]
        });
      }
    });

    rebuildSpectatorInstances();
    bakeMinimapTrack();
  }

  // ---------- Particle Pools (Tyre Smoke, Off-Track Dust, Finish Confetti) ----------
  function initParticles() {
    var puffGeo = new THREE.SphereGeometry(0.28, 7, 6);
    for (var i = 0; i < 75; i++) {
      var mat = new THREE.MeshBasicMaterial({ color: 0xdce2ec, transparent: true, opacity: 0 });
      var mesh = new THREE.Mesh(puffGeo, mat);
      mesh.visible = false;
      scene.add(mesh);
      smokePool.push({ mesh: mesh, vel: new THREE.Vector3(), life: 0, maxLife: 1 });
    }

    var confGeo = new THREE.BoxGeometry(0.22, 0.04, 0.34);
    var confColors = [0xffd700, 0xe10600, 0x22d3ee, 0x22c55e, 0xffffff, 0xff8000];
    for (var j = 0; j < 90; j++) {
      var cMat = new THREE.MeshBasicMaterial({ color: confColors[j % confColors.length] });
      var cMesh = new THREE.Mesh(confGeo, cMat);
      cMesh.visible = false;
      scene.add(cMesh);
      confettiPool.push({ mesh: cMesh, vel: new THREE.Vector3(), rot: new THREE.Vector3(), life: 0 });
    }

    // Metallic orange/gold collision sparks pool
    var sparkGeo = new THREE.BoxGeometry(0.18, 0.045, 0.045);
    var sparkColors = [0xffd166, 0xff9f1c, 0xff5400];
    for (var s = 0; s < 48; s++) {
      var sMat = new THREE.MeshBasicMaterial({ color: sparkColors[s % sparkColors.length] });
      var sMesh = new THREE.Mesh(sparkGeo, sMat);
      sMesh.visible = false;
      scene.add(sMesh);
      sparkPool.push({ mesh: sMesh, vel: new THREE.Vector3(), life: 0 });
    }
  }

  function spawnSparks(x, y, z, count) {
    var spawned = 0;
    for (var i = 0; i < sparkPool.length && spawned < (count || 10); i++) {
      var sp = sparkPool[i];
      if (sp.life <= 0) {
        sp.life = 0.28 + Math.random() * 0.22;
        sp.mesh.visible = true;
        sp.mesh.position.set(x, y, z);
        sp.vel.set((Math.random() - 0.5) * 14, 2.5 + Math.random() * 5.5, (Math.random() - 0.5) * 14);
        sp.mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
        spawned++;
      }
    }
  }

  function spawnPuff(x, y, z, colorHex, scaleStart, vx, vy, vz, maxLife) {
    for (var i = 0; i < smokePool.length; i++) {
      var p = smokePool[i];
      if (p.life <= 0) {
        p.life = maxLife;
        p.maxLife = maxLife;
        p.mesh.material.color.setHex(colorHex);
        p.mesh.material.opacity = 0.65;
        p.mesh.position.set(x, y, z);
        p.mesh.scale.setScalar(scaleStart);
        p.mesh.visible = true;
        p.vel.set(vx, vy, vz);
        return;
      }
    }
  }

  function triggerConfetti(centerPos) {
    confettiActive = true;
    confettiPool.forEach(function (c) {
      c.life = 3.2 + Math.random() * 1.8;
      c.mesh.visible = true;
      c.mesh.position.set(
        centerPos.x + (Math.random() - 0.5) * 14,
        4.5 + Math.random() * 5,
        centerPos.z + (Math.random() - 0.5) * 14
      );
      c.vel.set((Math.random() - 0.5) * 9, 4 + Math.random() * 7, (Math.random() - 0.5) * 9);
      c.rot.set(Math.random() * 8, Math.random() * 8, Math.random() * 8);
    });
  }

  function updateParticles(dt) {
    for (var i = 0; i < smokePool.length; i++) {
      var p = smokePool[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      p.mesh.position.addScaledVector(p.vel, dt);
      var ratio = p.life / p.maxLife;
      p.mesh.scale.addScalar(dt * 1.9);
      p.mesh.material.opacity = ratio * 0.55;
    }

    if (confettiActive) {
      var anyAlive = false;
      for (var j = 0; j < confettiPool.length; j++) {
        var c = confettiPool[j];
        if (c.life <= 0) continue;
        anyAlive = true;
        c.life -= dt;
        c.vel.y -= 9.5 * dt;
        c.mesh.position.addScaledVector(c.vel, dt);
        c.mesh.rotation.x += c.rot.x * dt;
        c.mesh.rotation.y += c.rot.y * dt;
        c.mesh.rotation.z += c.rot.z * dt;
        if (c.mesh.position.y < 0.1 || c.life <= 0) {
          c.life = 0;
          c.mesh.visible = false;
        }
      }
      if (!anyAlive) confettiActive = false;
    }

    for (var k = 0; k < sparkPool.length; k++) {
      var sp = sparkPool[k];
      if (sp.life <= 0) continue;
      sp.life -= dt;
      sp.vel.y -= 22 * dt;
      sp.mesh.position.addScaledVector(sp.vel, dt);
      if (sp.mesh.position.y < 0.08) {
        sp.mesh.position.y = 0.08;
        sp.vel.y *= -0.35;
      }
      // Align spark streak along velocity vector for crisp dynamic sparks
      sp.mesh.lookAt(sp.mesh.position.x + sp.vel.x, sp.mesh.position.y + sp.vel.y, sp.mesh.position.z + sp.vel.z);
      sp.mesh.scale.z = clamp(sp.vel.length() * 0.22, 0.8, 3.2);
      if (sp.life <= 0) sp.mesh.visible = false;
    }
  }

  // ---------- Procedural Spectator & Grandstand Textures ----------
  var specJerseyTex = null;
  var fanBannerTex = null;
  var grandstandFasciaTex = null;

  function getSpectatorJerseyTexture() {
    if (specJerseyTex) return specJerseyTex;
    var cv = document.createElement('canvas');
    cv.width = 128; cv.height = 128;
    var ctx = cv.getContext('2d');
    // Light neutral jersey base so instanceColor tints each fan cleanly
    ctx.fillStyle = '#eceff3';
    ctx.fillRect(0, 0, 128, 128);
    // Collar trim & subtle motorsport chest band
    ctx.fillStyle = '#202632';
    ctx.fillRect(0, 0, 128, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.fillRect(0, 38, 128, 18);
    ctx.fillStyle = 'rgba(15,18,26,0.22)';
    ctx.fillRect(0, 56, 128, 8);
    // Subtle vertical side piping
    ctx.fillStyle = 'rgba(15,18,26,0.28)';
    ctx.fillRect(28, 0, 6, 128);
    ctx.fillRect(94, 0, 6, 128);
    specJerseyTex = markSharedTex(new THREE.CanvasTexture(cv));
    specJerseyTex.colorSpace = THREE.SRGBColorSpace;
    return specJerseyTex;
  }

  function getFanBannerTexture() {
    if (fanBannerTex) return fanBannerTex;
    var cv = document.createElement('canvas');
    cv.width = 256; cv.height = 64;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#111622';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#e10600';
    ctx.fillRect(0, 0, 26, 64);
    ctx.fillRect(230, 0, 26, 64);
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(26, 0, 6, 64);
    ctx.fillRect(224, 0, 6, 64);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'italic 900 28px system-ui, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GO APEX GP!', 128, 34);
    fanBannerTex = markSharedTex(new THREE.CanvasTexture(cv));
    fanBannerTex.colorSpace = THREE.SRGBColorSpace;
    return fanBannerTex;
  }

  function getGrandstandFasciaTexture() {
    if (grandstandFasciaTex) return grandstandFasciaTex;
    var cv = document.createElement('canvas');
    cv.width = 512; cv.height = 64;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#111622';
    ctx.fillRect(0, 0, 512, 64);
    ctx.fillStyle = '#e10600';
    ctx.fillRect(0, 0, 512, 10);
    ctx.fillRect(0, 54, 512, 10);
    // Checkered accent end blocks
    for (var x = 0; x < 48; x += 12) {
      for (var y = 12; y < 52; y += 12) {
        ctx.fillStyle = (((x / 12) + Math.floor(y / 12)) % 2 === 0) ? '#f8fafc' : '#111622';
        ctx.fillRect(x, y, 12, 12);
        ctx.fillRect(512 - 48 + x, y, 12, 12);
      }
    }
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'italic 900 26px system-ui, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('F1 GRAND PRIX · CHAMPIONSHIP STAND', 256, 33);
    grandstandFasciaTex = markSharedTex(new THREE.CanvasTexture(cv));
    grandstandFasciaTex.colorSpace = THREE.SRGBColorSpace;
    return grandstandFasciaTex;
  }

  function buildCapWithBrimGeo() {
    var crown = new THREE.SphereGeometry(0.155, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.55);
    var brim = new THREE.BoxGeometry(0.24, 0.024, 0.14);
    brim.translate(0, 0.01, 0.14);
    return mergeCarGeos([crown, brim]);
  }

  function buildHandFlagGeo() {
    var pole = new THREE.CylinderGeometry(0.016, 0.018, 1.05, 5);
    pole.translate(0, 0.40, 0);
    var cloth = new THREE.BoxGeometry(0.72, 0.44, 0.018);
    cloth.translate(0.36, 0.70, 0);
    return mergeCarGeos([pole, cloth]);
  }

  // ---------- Shared Environment Scenery (Sky, Mountains, Stadium, Trees, Clouds) ----------
  function buildGrandstand(x, z, rotY) {
    var grp = new THREE.Group();
    grp.position.set(x, 0, z);
    grp.rotation.y = rotY;

    var concrete = new THREE.MeshStandardMaterial({ color: 0xc2cad4, roughness: 0.84 });
    var plinthMat = new THREE.MeshStandardMaterial({ color: 0x8a877d, roughness: 0.92 });
    var darkSteel = new THREE.MeshStandardMaterial({ color: 0x222936, metalness: 0.58, roughness: 0.38 });
    var roofMat = new THREE.MeshStandardMaterial({ color: 0xc21c18, roughness: 0.48 });
    var tierColors = [0xc22723, 0xe8edf2, 0x2554a6, 0xdfb428];

    // Landscaped concrete & stone retaining plinth grounding the grandstand cleanly into terrain
    var plinth = new THREE.Mesh(new THREE.BoxGeometry(52, 0.7, 15.5), plinthMat);
    plinth.position.set(0, 0.15, 0.8); plinth.receiveShadow = true; grp.add(plinth);

    var base = new THREE.Mesh(new THREE.BoxGeometry(46, 2.2, 10.4), concrete);
    base.position.set(0, 1.1, 0); base.castShadow = true; base.receiveShadow = true; grp.add(base);

    // Front safety railing along lower promenade
    var fRail = new THREE.Mesh(new THREE.BoxGeometry(45.2, 0.09, 0.09), darkSteel);
    fRail.position.set(0, 2.85, -4.9); grp.add(fRail);
    for (var rx = -22; rx <= 22; rx += 5.5) {
      var post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.75, 0.09), darkSteel);
      post.position.set(rx, 2.5, -4.9); grp.add(post);
    }

    // 4 stepped seating tiers with distinct concrete decks & colored seat benches
    for (var t = 0; t < 4; t++) {
      var tier = new THREE.Mesh(new THREE.BoxGeometry(44.4, 1.32, 2.15), concrete);
      tier.position.set(0, 2.58 + t * 1.34, -3.2 + t * 2.02);
      tier.castShadow = true; tier.receiveShadow = true;
      grp.add(tier);

      var bench = new THREE.Mesh(
        new THREE.BoxGeometry(43.8, 0.20, 0.62),
        new THREE.MeshStandardMaterial({ color: tierColors[t], roughness: 0.62 })
      );
      bench.position.set(0, 3.30 + t * 1.34, -3.65 + t * 2.02);
      bench.receiveShadow = true;
      grp.add(bench);
    }

    // Central stairwell aisle accent
    var aisle = new THREE.Mesh(new THREE.BoxGeometry(2.8, 5.6, 8.6), new THREE.MeshStandardMaterial({ color: 0x9aa4b2, roughness: 0.88 }));
    aisle.position.set(0, 4.4, 0.1); aisle.rotation.x = -0.58; grp.add(aisle);

    var backWall = new THREE.Mesh(new THREE.BoxGeometry(46, 9.6, 1.1), concrete);
    backWall.position.set(0, 4.8, 4.7); backWall.castShadow = true; grp.add(backWall);

    // Cantilever steel roof trusses & canopy with motorsport fascia header
    [-21, -10.5, 0, 10.5, 21].forEach(function (tx) {
      var truss = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.45, 11.4), darkSteel);
      truss.position.set(tx, 9.45, 0.2); truss.rotation.x = 0.08; grp.add(truss);
      var col = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 9.5, 8), darkSteel);
      col.position.set(tx, 4.75, 4.35); grp.add(col);
    });
    var canopy = new THREE.Mesh(new THREE.BoxGeometry(48.4, 0.52, 11.8), roofMat);
    canopy.position.set(0, 9.85, 0.2); canopy.rotation.x = 0.08; canopy.castShadow = true; grp.add(canopy);
    var header = new THREE.Mesh(
      new THREE.PlaneGeometry(46.8, 1.25),
      new THREE.MeshStandardMaterial({ map: getGrandstandFasciaTexture(), roughness: 0.44 })
    );
    header.position.set(0, 9.25, -5.65); header.rotation.y = Math.PI; grp.add(header);

    // Stadium floodlight towers flanking the grandstand
    var lampMat = new THREE.MeshBasicMaterial({ color: 0xfff7dc });
    [-24.4, 24.4].forEach(function (fx) {
      var mast = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 22, 8), darkSteel);
      mast.position.set(fx, 11, 2.5); mast.castShadow = true; grp.add(mast);
      var head = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.6, 0.8), darkSteel);
      head.position.set(fx, 21.8, 2.2); grp.add(head);
      var panel = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.2), lampMat);
      panel.position.set(fx, 21.8, 1.78); panel.rotation.y = Math.PI; grp.add(panel);
    });
    scene.add(grp);

    // Populate grandstand seating tiers with varied seated & standing spectators + natural gaps
    var shirtPalette = [0xe10600, 0xffd700, 0x06b6d4, 0xf8fafc, 0xff7b00, 0x16a34a, 0x2563eb, 0x334155];
    var styles = ['wave', 'clap', 'jump', 'raise', 'banner'];
    sharedCrowdZones.push({ x: x, z: z });
    for (var st = 0; st < 4; st++) {
      for (var col = 0; col < 14; col++) {
        // Leave realistic aisle gap in center & occasional empty seats for natural crowd density
        if (col === 6 || col === 7) continue;
        if (((col * 13 + st * 7) % 11) === 0) continue;
        var lx = -20.2 + col * 3.1 + ((col * 5 + st * 3) % 3 - 1) * 0.25;
        var lz = -3.55 + st * 2.02;
        var wx = x + lx * Math.cos(rotY) + lz * Math.sin(rotY);
        var wz = z - lx * Math.sin(rotY) + lz * Math.cos(rotY);
        var standUp = (st === 3 && col % 3 === 0) || (st === 0 && col % 4 === 1);
        sharedSpectators.push({
          x: wx, y: 3.38 + st * 1.34, z: wz,
          rotY: rotY + Math.PI,
          color: shirtPalette[(col * 3 + st * 2) % shirtPalette.length],
          phase: col * 0.73 + st * 1.18,
          hasFlag: (st >= 2 && col % 4 === 0),
          hasBanner: (st === 1 && (col === 3 || col === 10)),
          seated: !standUp,
          nearTrack: false,
          style: styles[(col + st) % styles.length]
        });
      }
    }
  }

  function initSpectatorRenderer() {
    if (specTorsoInst) return;
    var pantsMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86 });
    var torsoMat = new THREE.MeshStandardMaterial({ map: getSpectatorJerseyTexture(), color: 0xffffff, roughness: 0.78 });
    var headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.68 });
    var capMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.56 });
    var glassesMat = new THREE.MeshStandardMaterial({ color: 0x0b111e, metalness: 0.85, roughness: 0.14 });
    var armMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.80 });
    var flagMat = new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.52 });
    var bannerMat = new THREE.MeshStandardMaterial({ map: getFanBannerTexture(), side: THREE.DoubleSide, roughness: 0.55 });

    // Stylized rounded low-poly human spectator geometries (shared across all instances)
    var legGeo = new THREE.CylinderGeometry(0.086, 0.066, 0.66, 7);
    var torsoGeo = new THREE.CylinderGeometry(0.22, 0.17, 0.56, 8);
    torsoGeo.scale(1.04, 1.0, 0.68);
    var headGeo = new THREE.SphereGeometry(0.145, 9, 7);
    headGeo.scale(0.92, 1.06, 0.96);
    var capGeo = buildCapWithBrimGeo();
    var glassesGeo = new THREE.BoxGeometry(0.23, 0.055, 0.055);
    var armGeo = new THREE.CylinderGeometry(0.056, 0.046, 0.44, 7);
    var flagGeo = buildHandFlagGeo();
    var bannerGeo = new THREE.PlaneGeometry(1.02, 0.34);

    specLegLInst = new THREE.InstancedMesh(legGeo, pantsMat, MAX_SPECTATORS);
    specLegRInst = new THREE.InstancedMesh(legGeo, pantsMat, MAX_SPECTATORS);
    specTorsoInst = new THREE.InstancedMesh(torsoGeo, torsoMat, MAX_SPECTATORS);
    specHeadInst = new THREE.InstancedMesh(headGeo, headMat, MAX_SPECTATORS);
    specCapInst = new THREE.InstancedMesh(capGeo, capMat, MAX_SPECTATORS);
    specGlassesInst = new THREE.InstancedMesh(glassesGeo, glassesMat, MAX_SPECTATORS);
    specArmLInst = new THREE.InstancedMesh(armGeo, armMat, MAX_SPECTATORS);
    specArmRInst = new THREE.InstancedMesh(armGeo, armMat, MAX_SPECTATORS);
    specFlagInst = new THREE.InstancedMesh(flagGeo, flagMat, MAX_SPEC_FLAGS);
    specBannerInst = new THREE.InstancedMesh(bannerGeo, bannerMat, MAX_SPEC_BANNERS);

    [specLegLInst, specLegRInst, specTorsoInst, specHeadInst, specCapInst, specGlassesInst, specArmLInst, specArmRInst, specFlagInst, specBannerInst].forEach(function (inst) {
      inst.frustumCulled = false;
      scene.add(inst);
    });
  }

  function applySpectatorQualityLOD(mode) {
    if (!specTorsoInst || !allSpectators.length) return;
    var norm = mode || state.quality || 'high';
    var ratio = norm === 'low' ? 0.50 : (norm === 'medium' ? 0.78 : 1.0);
    var activeN = Math.max(Math.min(trackSpectators.length, allSpectators.length), Math.floor(allSpectators.length * ratio));
    specLegLInst.count = activeN;
    specLegRInst.count = activeN;
    specTorsoInst.count = activeN;
    specHeadInst.count = activeN;
    specArmLInst.count = activeN;
    specArmRInst.count = activeN;

    // Count caps, sunglasses, flags & banners belonging to active spectators
    var caps = 0, gls = 0, flg = 0, ban = 0;
    for (var i = 0; i < activeN; i++) {
      var sp = allSpectators[i];
      if (sp.capIdx >= 0) caps = Math.max(caps, sp.capIdx + 1);
      if (sp.glassIdx >= 0) gls = Math.max(gls, sp.glassIdx + 1);
      if (sp.flagIdx >= 0) flg = Math.max(flg, sp.flagIdx + 1);
      if (sp.bannerIdx >= 0) ban = Math.max(ban, sp.bannerIdx + 1);
    }
    specCapInst.count = caps;
    specGlassesInst.count = norm === 'low' ? 0 : gls;
    specFlagInst.count = flg;
    specBannerInst.count = norm === 'low' ? 0 : ban;
    updateSpectators(0, 0.25, true);
  }

  function rebuildSpectatorInstances() {
    if (!specTorsoInst) return;
    // Trackside near-track fans first so Low/Medium LOD preserves close-up detail
    allSpectators = trackSpectators.concat(sharedSpectators).slice(0, MAX_SPECTATORS);
    var colObj = new THREE.Color();
    var flagColors = [0xe10600, 0xffd700, 0x06b6d4, 0xf8fafc, 0x22c55e, 0xff7b00];
    var capColors = [0xe10600, 0x1e293b, 0xffd700, 0x2563eb, 0x06b6d4, 0xf8fafc, 0x15803d, 0x3b281c, 0x1a1512];
    var pantsPalette = [0x1e293b, 0x2b3a4f, 0x3f3c36, 0x1f242c, 0x4b4638, 0x26344a];
    var skinPalette = [0xf5cfa6, 0xe8b88a, 0xd49664, 0xa86c43, 0x6f4328];
    var fIdx = 0, cIdx = 0, gIdx = 0, bIdx = 0;

    for (var i = 0; i < allSpectators.length; i++) {
      var sp = allSpectators[i];
      sp.wScale = 0.86 + ((i * 37) % 10) * 0.030;
      sp.hScale = 0.90 + ((i * 53) % 10) * 0.024;
      sp.headYaw = sp.rotY;

      colObj.setHex(pantsPalette[(i * 5) % pantsPalette.length]);
      specLegLInst.setColorAt(i, colObj);
      specLegRInst.setColorAt(i, colObj);

      colObj.setHex(sp.color);
      specTorsoInst.setColorAt(i, colObj);
      specArmLInst.setColorAt(i, colObj);
      specArmRInst.setColorAt(i, colObj);

      colObj.setHex(skinPalette[i % skinPalette.length]);
      specHeadInst.setColorAt(i, colObj);

      // Cap or styled dark hair for ~78% of fans
      if (i % 5 !== 0) {
        sp.capIdx = cIdx;
        colObj.setHex(capColors[i % capColors.length]);
        specCapInst.setColorAt(cIdx, colObj);
        cIdx++;
      } else {
        sp.capIdx = -1;
      }

      // Sleek sunglasses for ~45% of fans (especially near track)
      if ((sp.nearTrack && i % 2 === 0) || (!sp.nearTrack && i % 3 === 0)) {
        sp.glassIdx = gIdx;
        gIdx++;
      } else {
        sp.glassIdx = -1;
      }

      if (sp.hasFlag && fIdx < MAX_SPEC_FLAGS) {
        sp.flagIdx = fIdx;
        colObj.setHex(flagColors[fIdx % flagColors.length]);
        specFlagInst.setColorAt(fIdx, colObj);
        fIdx++;
      } else {
        sp.flagIdx = -1;
      }

      if (sp.hasBanner && !sp.hasFlag && bIdx < MAX_SPEC_BANNERS) {
        sp.bannerIdx = bIdx;
        bIdx++;
      } else {
        sp.bannerIdx = -1;
      }
    }

    [specLegLInst, specLegRInst, specTorsoInst, specHeadInst, specCapInst, specArmLInst, specArmRInst, specFlagInst].forEach(function (inst) {
      if (inst && inst.instanceColor) inst.instanceColor.needsUpdate = true;
    });
    applySpectatorQualityLOD(state.quality);
  }

  var specDummy = new THREE.Object3D();
  specDummy.rotation.order = 'YXZ';
  function updateSpectators(timeSec, excitement, forceAll) {
    if (!specTorsoInst || !allSpectators.length) return;
    specFrameTick++;
    var boost = state.finished ? 1.0 : clamp(excitement, 0, 1);
    var activeCount = specTorsoInst.count;
    var hasPlayer = !!(player && player.group);
    var px = hasPlayer ? player.group.position.x : 0;
    var pz = hasPlayer ? player.group.position.z : 0;
    var anyUpdated = false;

    for (var i = 0; i < activeCount; i++) {
      var sp = allSpectators[i];
      var dist = hasPlayer ? Math.hypot(px - sp.x, pz - sp.z) : 40;

      // Distance-based animation LOD throttling (near=60Hz, mid=20Hz, far=6Hz)
      if (!forceAll) {
        if (dist > 235 && ((specFrameTick + i) % 10 !== 0)) continue;
        if (dist > 95 && dist <= 235 && ((specFrameTick + i) % 3 !== 0)) continue;
      }
      anyUpdated = true;

      var ph = sp.phase;
      var ws = sp.wScale || 1;
      var hs = sp.hScale || 1;
      var localExcite = state.finished ? 1.0 : Math.max(boost * 0.45, clamp(1 - dist / 140, 0, 1) * (0.35 + boost * 0.65));

      // Natural randomized cheering & idle bob
      var jump = 0;
      if (state.finished || (sp.style === 'jump' && localExcite > 0.25)) {
        jump = Math.abs(Math.sin(timeSec * (5.2 + localExcite * 3.8) + ph)) * (0.08 + localExcite * (sp.seated ? 0.14 : 0.28));
      } else {
        jump = Math.abs(Math.sin(timeSec * 2.6 + ph)) * (0.015 + localExcite * 0.045);
      }

      var sway = Math.sin(timeSec * 1.9 + ph) * (0.03 + localExcite * 0.04);
      var sinY = Math.sin(sp.rotY), cosY = Math.cos(sp.rotY);

      // Head turning to track passing F1 cars smoothly
      var targetHeadYaw = sp.rotY + Math.sin(timeSec * 0.9 + ph) * 0.12;
      if (hasPlayer && dist < 115) {
        var toCar = Math.atan2(px - sp.x, pz - sp.z);
        var angDiff = Math.atan2(Math.sin(toCar - sp.rotY), Math.cos(toCar - sp.rotY));
        if (Math.abs(angDiff) < 1.45) {
          targetHeadYaw = sp.rotY + clamp(angDiff, -0.72, 0.72);
        }
      }
      sp.headYaw = forceAll ? targetHeadYaw : lerp(sp.headYaw || sp.rotY, targetHeadYaw, 0.22);
      var hSin = Math.sin(sp.headYaw), hCos = Math.cos(sp.headYaw);

      var hipY, torsoY, headY, shoulderY;
      if (sp.seated) {
        hipY = sp.y + jump * 0.6;
        torsoY = hipY + 0.34 * hs;
        headY = hipY + 0.77 * hs;
        shoulderY = hipY + 0.54 * hs;

        // Seated bent legs draped naturally forward over grandstand bench
        [-1, 1].forEach(function (side) {
          specDummy.position.set(
            sp.x + cosY * (side * 0.10 * ws) + sinY * 0.18,
            hipY + 0.02,
            sp.z - sinY * (side * 0.10 * ws) + cosY * 0.18
          );
          specDummy.rotation.set(-1.12, sp.rotY, 0);
          specDummy.scale.set(ws, hs * 0.78, ws);
          specDummy.updateMatrix();
          if (side < 0) specLegLInst.setMatrixAt(i, specDummy.matrix);
          else specLegRInst.setMatrixAt(i, specDummy.matrix);
        });
      } else {
        hipY = sp.y + jump;
        torsoY = hipY + 0.92 * hs;
        headY = hipY + 1.35 * hs;
        shoulderY = hipY + 1.12 * hs;

        // Standing legs firmly planted on terrain
        [-1, 1].forEach(function (side) {
          specDummy.position.set(
            sp.x + cosY * (side * 0.095 * ws),
            hipY + 0.33 * hs,
            sp.z - sinY * (side * 0.095 * ws)
          );
          specDummy.rotation.set(0, sp.rotY, side * -0.03);
          specDummy.scale.set(ws, hs, ws);
          specDummy.updateMatrix();
          if (side < 0) specLegLInst.setMatrixAt(i, specDummy.matrix);
          else specLegRInst.setMatrixAt(i, specDummy.matrix);
        });
      }

      // Contoured Torso
      specDummy.position.set(sp.x, torsoY, sp.z);
      specDummy.rotation.set(0, sp.rotY, sway);
      specDummy.scale.set(ws, hs, ws);
      specDummy.updateMatrix();
      specTorsoInst.setMatrixAt(i, specDummy.matrix);

      // Head (tracks passing cars!)
      specDummy.position.set(sp.x, headY, sp.z);
      specDummy.rotation.set(0, sp.headYaw, sway * 0.5);
      specDummy.scale.set(1, 1, 1);
      specDummy.updateMatrix();
      specHeadInst.setMatrixAt(i, specDummy.matrix);

      // Stylized Cap with Brim (turns with head)
      if (sp.capIdx >= 0 && sp.capIdx < specCapInst.count) {
        specDummy.position.set(sp.x, headY + 0.075, sp.z);
        specDummy.rotation.set(-0.08, sp.headYaw, sway * 0.5);
        specDummy.scale.set(1, 1, 1);
        specDummy.updateMatrix();
        specCapInst.setMatrixAt(sp.capIdx, specDummy.matrix);
      }

      // Sunglasses (tracks with head, hidden on Low quality)
      if (sp.glassIdx >= 0 && sp.glassIdx < specGlassesInst.count) {
        specDummy.position.set(sp.x + hSin * 0.125, headY + 0.018, sp.z + hCos * 0.125);
        specDummy.rotation.set(0, sp.headYaw, sway * 0.5);
        specDummy.scale.set(1, 1, 1);
        specDummy.updateMatrix();
        specGlassesInst.setMatrixAt(sp.glassIdx, specDummy.matrix);
      }

      // Varied Natural Arm Animations (clap, raise, wave, jump, hold fan banner, or relaxed idle)
      var armLRotZ = 0.14, armRRotZ = -0.14, armLRotX = 0, armRRotX = 0;
      if (sp.bannerIdx >= 0 && sp.bannerIdx < specBannerInst.count) {
        var bLift = 0.25 + localExcite * 0.35;
        armLRotZ = 2.65 + Math.sin(timeSec * 4.5 + ph) * 0.12;
        armRRotZ = -2.65 - Math.sin(timeSec * 4.5 + ph) * 0.12;
        armLRotX = -bLift; armRRotX = -bLift;
      } else if (sp.style === 'clap' && localExcite > 0.18) {
        var clap = Math.sin(timeSec * (8.5 + localExcite * 3.5) + ph) * 0.34;
        armLRotX = -1.15; armRRotX = -1.15;
        armLRotZ = -0.34 + clap; armRRotZ = 0.34 - clap;
      } else if (sp.style === 'raise' || state.finished) {
        var pump = Math.sin(timeSec * (5.0 + localExcite * 4.0) + ph) * (0.28 + localExcite * 0.35);
        armLRotZ = 2.75 + pump;
        armRRotZ = -2.75 - pump;
      } else if (localExcite > 0.20 || sp.flagIdx >= 0) {
        var amp = 0.38 + localExcite * 0.62;
        armLRotZ = 2.35 + Math.sin(timeSec * 6.5 + ph) * amp;
        armRRotZ = -2.35 - Math.cos(timeSec * 6.5 + ph) * amp;
      } else {
        // Calm natural idle posture when cars are far away
        armLRotZ = 0.16 + Math.sin(timeSec * 1.8 + ph) * 0.08;
        armRRotZ = -0.16 - Math.cos(timeSec * 1.8 + ph) * 0.08;
      }

      specDummy.position.set(sp.x - cosY * (0.25 * ws), shoulderY, sp.z + sinY * (0.25 * ws));
      specDummy.rotation.set(armLRotX, sp.rotY, armLRotZ);
      specDummy.scale.set(1, hs, 1);
      specDummy.updateMatrix();
      specArmLInst.setMatrixAt(i, specDummy.matrix);

      specDummy.position.set(sp.x + cosY * (0.25 * ws), shoulderY, sp.z - sinY * (0.25 * ws));
      specDummy.rotation.set(armRRotX, sp.rotY, armRRotZ);
      specDummy.updateMatrix();
      specArmRInst.setMatrixAt(i, specDummy.matrix);

      // Handheld Waving Team Flag
      if (sp.flagIdx >= 0 && sp.flagIdx < specFlagInst.count) {
        var wave = Math.sin(timeSec * (6.5 + localExcite * 3.5) + ph) * (0.28 + localExcite * 0.34);
        specDummy.position.set(sp.x + cosY * (0.34 * ws), shoulderY + 0.32 * hs, sp.z - sinY * (0.34 * ws));
        specDummy.rotation.set(0, sp.rotY + wave, -0.22 + wave * 0.55);
        specDummy.scale.set(1, 1, 1);
        specDummy.updateMatrix();
        specFlagInst.setMatrixAt(sp.flagIdx, specDummy.matrix);
      }

      // Handheld Fan Cheer Banner / Scarf held aloft
      if (sp.bannerIdx >= 0 && sp.bannerIdx < specBannerInst.count) {
        var bBob = Math.sin(timeSec * (4.8 + localExcite * 3.0) + ph) * (0.06 + localExcite * 0.10);
        specDummy.position.set(sp.x + sinY * 0.14, headY + 0.36 + bBob, sp.z + cosY * 0.14);
        specDummy.rotation.set(0, sp.rotY, Math.sin(timeSec * 3.5 + ph) * 0.10);
        specDummy.scale.set(1, 1, 1);
        specDummy.updateMatrix();
        specBannerInst.setMatrixAt(sp.bannerIdx, specDummy.matrix);
      }
    }

    if (anyUpdated) {
      specLegLInst.instanceMatrix.needsUpdate = true;
      specLegRInst.instanceMatrix.needsUpdate = true;
      specTorsoInst.instanceMatrix.needsUpdate = true;
      specHeadInst.instanceMatrix.needsUpdate = true;
      if (specCapInst.count > 0) specCapInst.instanceMatrix.needsUpdate = true;
      if (specGlassesInst.count > 0) specGlassesInst.instanceMatrix.needsUpdate = true;
      specArmLInst.instanceMatrix.needsUpdate = true;
      specArmRInst.instanceMatrix.needsUpdate = true;
      if (specFlagInst.count > 0) specFlagInst.instanceMatrix.needsUpdate = true;
      if (specBannerInst.count > 0) specBannerInst.instanceMatrix.needsUpdate = true;
    }
  }

  var extraVegGroup = null;

  function buildSharedEnvironment() {
    // Shared procedural countryside terrain, layered mountains, multi-species trees,
    // roadside bushes/grass tufts, atmospheric sky shader & drifting clouds
    var sharedGrandstandPads = [
      { x: -15, z: -432, radius: 44 },
      { x: 525, z: 0, radius: 44 }
    ];
    if (window.NaturalEnv && window.NaturalEnv.build) {
      window.NaturalEnv.build(scene, TRACKS, sharedGrandstandPads);
    }

    // Stadium Grandstands & Floodlights naturally integrated into the countryside valley
    buildGrandstand(-15, -432, Math.PI);
    buildGrandstand(525, 0, Math.PI / 2);
  }

  // ---------- Scene Initialization ----------
  function init() {
    var canvas = $('race-canvas');
    if (!canvas || typeof THREE === 'undefined') {
      var el = $('race-error'); if (el) el.style.display = 'block';
      return;
    }
    scene = new THREE.Scene();
    var horizonCol = (window.NaturalEnv && window.NaturalEnv.HORIZON_COLOR) || 0xc8deee;
    scene.background = new THREE.Color(horizonCol);
    scene.fog = new THREE.FogExp2(horizonCol, 0.00046);

    camera = new THREE.PerspectiveCamera(68, canvas.clientWidth / Math.max(1, canvas.clientHeight), 0.1, 3600);
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    applyEnvironmentMap(scene, renderer);

    // Natural Daylight Lighting (Sky/Meadow Hemisphere + Angled Golden Sun + Cool Sky Fill)
    scene.add(new THREE.HemisphereLight(0xcbe2fa, 0x5c6e46, 0.96));
    var sunOff = (window.NaturalEnv && window.NaturalEnv.SUN_OFFSET) || { x: 155, y: 112, z: 105 };
    sunLight = new THREE.DirectionalLight(0xfff1d6, 2.15);
    sunLight.position.set(sunOff.x, sunOff.y, sunOff.z);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.left = -92; sunLight.shadow.camera.right = 92;
    sunLight.shadow.camera.top = 92; sunLight.shadow.camera.bottom = -92;
    sunLight.shadow.camera.far = 420;
    sunLight.shadow.bias = -0.0003;
    sunLight.shadow.normalBias = 0.032;
    scene.add(sunLight);
    scene.add(sunLight.target);

    var fillLight = new THREE.DirectionalLight(0x9bc2ea, 0.34);
    fillLight.position.set(-110, 75, -90);
    scene.add(fillLight);

    buildSharedEnvironment();
    initSpectatorRenderer();

    // Build initial track & particles
    buildActiveTrack(state.trackId);
    initParticles();
    initPostProcessing();

    // Build all 10 F1 Cars (distinct team liveries for AI + custom livery for player)
    var AI_LIVERIES = [
      { secondary: 0x0f172a, frontWing: 0xe10600, rearWing: 0xfacc15, rim: 0xfacc15, helmet: 0xf8fafc, stripe: 'chevron' },
      { secondary: 0x11151d, frontWing: 0x11151d, rearWing: 0xff8000, rim: 0xff8000, helmet: 0xd9f99d, stripe: 'twin' },
      { secondary: 0x111318, frontWing: 0xe10600, rearWing: 0x111318, rim: 0xfacc15, helmet: 0xe10600, stripe: 'center' },
      { secondary: 0x11151d, frontWing: 0xff8000, rearWing: 0x11151d, rim: 0x38bdf8, helmet: 0x38bdf8, stripe: 'twin' },
      { secondary: 0x121822, frontWing: 0x121822, rearWing: 0x00f5d0, rim: 0x00f5d0, helmet: 0x22d3ee, stripe: 'chevron' },
      { secondary: 0x12141a, frontWing: 0xe10600, rearWing: 0xfacc15, rim: 0xe10600, helmet: 0xfacc15, stripe: 'center' },
      { secondary: 0x10221f, frontWing: 0x006f62, rearWing: 0xd9f99d, rim: 0xd9f99d, helmet: 0x38bdf8, stripe: 'center' },
      { secondary: 0x0f172a, frontWing: 0xf8fafc, rearWing: 0x1e41ff, rim: 0xf8fafc, helmet: 0xe10600, stripe: 'twin' },
      { secondary: 0x10221f, frontWing: 0xd9f99d, rearWing: 0x006f62, rim: 0xd9f99d, helmet: 0xf8fafc, stripe: 'center' }
    ];
    DRIVERS.forEach(function (d, idx) {
      var aiLiv = AI_LIVERIES[idx] || {};
      var carSpec = d.player && d.carConfig ? d.carConfig : {
        primary: d.color,
        secondary: aiLiv.secondary || 0x151820,
        frontWing: aiLiv.frontWing || d.color,
        rearWing: aiLiv.rearWing || d.color,
        rim: aiLiv.rim || d.color,
        helmet: aiLiv.helmet || 0xffffff,
        number: d.num,
        stripe: aiLiv.stripe || (idx % 2 ? 'twin' : 'center')
      };
      var model = buildCar(carSpec);
      scene.add(model.group);
      var car = {
        driver: d,
        group: model.group,
        steeringPivots: model.steeringPivots,
        wheelSpins: model.wheelSpins,
        brakeMat: model.brakeMat,
        brakeDiscMat: model.brakeDiscMat,
        exhaustGlowMat: model.exhaustGlowMat,
        drsFlapPivot: model.drsFlapPivot,
        steerWheelPivot: model.steerWheelPivot,
        helmet: model.helmet,
        visor: model.visor,
        exteriorHalo: model.exteriorHalo,
        u: 0.985 - idx * 0.006,
        lap: 0,
        lapStartTime: 0,
        speed: 0,
        offset: (idx % 2 ? 3.2 : -3.2),
        finished: false,
        finishTime: 0,
        steerVisual: 0,
        steerAngle: 0,
        maxSteer: STEER_MAX_LOW,
        headingOffset: 0,
        yawRate: 0,
        latVel: 0,
        slipAngle: 0,
        latG: 0,
        understeer: 0,
        offTrack: false,
        offTrackBlend: 0,
        tyreSlip: 0,
        gear: 0,
        rpm: ENGINE_IDLE_RPM,
        upshiftTimer: 0,
        downshiftCooldown: 0,
        shiftCutTimer: 0,
        shiftRecoverTimer: 0,
        revBlipTimer: 0,
        paddleUpAnim: 0,
        paddleDownAnim: 0,
        launchSoundArmed: true,
        drsVisual: 0,
        brakeHeat: 0,
        targetOffset: 0,
        overtakeSide: (idx % 2 ? 1 : -1),
        overtakeTimer: 0,
        defendTimer: 0,
        hitCooldown: 0,
        active: d.player ? true : (idx < state.aiCount),
        phase: Math.random() * Math.PI * 2
      };
      model.group.visible = car.active;
      cars.push(car);
      if (d.player) {
        player = car;
        attachCockpitRig(player);
      }
    });

    rebuildActiveCarsCache();
    cacheHudElements();
    resetCarsToGrid();
    applyQuality(state.quality);
    clock = new THREE.Clock();
    minimapCtx = $('minimap') ? $('minimap').getContext('2d') : null;
    bakeMinimapTrack();
    buildBoard(); updateHUD(); drawMinimap();
    animate();
    window.addEventListener('resize', onResize);
  }

  function rebuildActiveCarsCache() {
    activeCarList.length = 0;
    for (var i = 0; i < cars.length; i++) {
      if (cars[i].active !== false) activeCarList.push(cars[i]);
    }
  }

  function activeCars() {
    if (!activeCarList.length && cars.length) rebuildActiveCarsCache();
    return activeCarList;
  }

  function resetCarsToGrid() {
    var len = trackLength || 1600;
    var slot = 0;
    cars.forEach(function (c) {
      if (!c.active) {
        c.group.visible = false;
        c.speed = 0;
        return;
      }
      c.group.visible = true;
      c.u = 1 - (11 + slot * 9.5) / len;
      c.lap = 0;
      c.lapStartTime = 0;
      c.speed = 0;
      c.finished = false;
      c.finishTime = 0;
      c.offset = (slot % 2 ? 4.2 : -4.2);
      c.targetOffset = c.offset;
      c.overtakeTimer = 0;
      c.defendTimer = 0;
      c.hitCooldown = 0;
      c.steerVisual = 0;
      c.steerAngle = 0;
      c.maxSteer = STEER_MAX_LOW;
      c.headingOffset = 0;
      c.yawRate = 0;
      c.latVel = 0;
      c.slipAngle = 0;
      c.latG = 0;
      c.understeer = 0;
      c.offTrack = false;
      c.offTrackBlend = 0;
      c.tyreSlip = 0;
      c.gear = 0;
      c.rpm = ENGINE_IDLE_RPM;
      c.upshiftTimer = 0;
      c.downshiftCooldown = 0;
      c.shiftCutTimer = 0;
      c.shiftRecoverTimer = 0;
      c.revBlipTimer = 0;
      c.paddleUpAnim = 0;
      c.paddleDownAnim = 0;
      c.launchSoundArmed = true;
      var pose = carPoseAt(c.u, c.offset);
      c.group.position.set(pose.x, 0, pose.z);
      c.group.rotation.set(0, pose.heading, 0);
      slot++;
    });
    if (player) {
      var p = carPoseAt(player.u, player.offset);
      var hx = Math.sin(p.heading), hz = Math.cos(p.heading);
      camPos.set(p.x - hx * 5.5, 2.48, p.z - hz * 5.5);
      camLook.set(p.x + hx * 11.5, 1.02, p.z + hz * 11.5);
      camHeading = p.heading;
      camBank = 0;
      camShake = 0;
      camera.fov = 58;
      camera.updateProjectionMatrix();
      camera.position.copy(camPos);
      camera.lookAt(camLook);
    }
  }

  function selectTrack(trackId) {
    if (!scene || !TRACKS[trackId]) return;
    clearCountdown();
    var speedLines = $('speed-lines'); if (speedLines) speedLines.style.opacity = '0';
    state.started = false;
    state.finished = false;
    state.raceTime = 0;
    confettiActive = false;
    confettiPool.forEach(function (c) { c.life = 0; c.mesh.visible = false; });
    var msg = $('race-message'); if (msg) msg.classList.remove('show');

    buildActiveTrack(trackId);
    resetCarsToGrid();
    if (window.RaceAudio && window.RaceAudio.playEngineStartup) {
      window.RaceAudio.playEngineStartup();
    }
    buildBoard(); updateHUD(); drawMinimap();
  }

  function setPlayerConfig(cfg) {
    if (!cfg) return;
    if (typeof cfg === 'number') cfg = { primary: cfg };
    var pDriver = DRIVERS[DRIVERS.length - 1];
    pDriver.color = Number(cfg.primary !== undefined ? cfg.primary : pDriver.color);
    if (cfg.number !== undefined) pDriver.num = cfg.number;
    pDriver.carConfig = cfg;

    if (!scene || !player) return;
    var pos = player.group.position.clone();
    var rot = player.group.rotation.clone();
    if (cockpitRig && cockpitRig.group.parent === player.group) {
      player.group.remove(cockpitRig.group);
    }
    disposeGroupResources(player.group);
    scene.remove(player.group);
    var model = buildCar(cfg);
    model.group.position.copy(pos);
    model.group.rotation.copy(rot);
    scene.add(model.group);
    player.group = model.group;
    player.steeringPivots = model.steeringPivots;
    player.wheelSpins = model.wheelSpins;
    player.brakeMat = model.brakeMat;
    player.brakeDiscMat = model.brakeDiscMat;
    player.exhaustGlowMat = model.exhaustGlowMat;
    player.drsFlapPivot = model.drsFlapPivot;
    player.steerWheelPivot = model.steerWheelPivot;
    player.helmet = model.helmet;
    player.visor = model.visor;
    player.exteriorHalo = model.exteriorHalo;
    attachCockpitRig(player);
    syncCockpitVisibility();
    buildBoard();
    drawMinimap();
  }

  function setDifficulty(level) {
    if (DIFFICULTIES[level]) {
      state.difficulty = level;
      var chip = $('stat-diff');
      if (chip) chip.textContent = DIFFICULTIES[level].label;
    }
  }

  // Reusable tangent vectors for curvature-aware AI & player cornering physics
  var aiTanNow = new THREE.Vector3();
  var aiTanNear = new THREE.Vector3();
  var aiTanMid = new THREE.Vector3();
  var aiTanFar = new THREE.Vector3();

  function updateAICar(c, diff, dt) {
    c.braking = false;
    if (!state.started) {
      c.speed = 0;
      return;
    }

    var dAccel = c.driver.accel || 1;
    var dBrake = c.driver.braking || 1;
    var dCorner = c.driver.cornering || 1;
    var dAggr = c.driver.aggression || 0.7;
    var dReact = c.driver.reaction || 1;
    var dDef = c.driver.defense || 0.7;
    var lineBias = c.driver.lineBias || 0;

    // Meter-normalized lookahead so corner speeds scale accurately with track length
    var u0 = ((c.u % 1) + 1) % 1;
    var lookNear = Math.min(0.03, 28 / trackLength);
    var lookMid = Math.min(0.06, 62 / trackLength);
    var lookFar = Math.min(0.095, 102 / trackLength);
    trackCurve.getTangentAt(u0, aiTanNow);
    trackCurve.getTangentAt((u0 + lookNear) % 1, aiTanNear);
    trackCurve.getTangentAt((u0 + lookMid) % 1, aiTanMid);
    trackCurve.getTangentAt((u0 + lookFar) % 1, aiTanFar);

    var angNow = Math.acos(clamp(aiTanNow.dot(aiTanNear), -1, 1));
    var angMid = Math.acos(clamp(aiTanNow.dot(aiTanMid), -1, 1));
    var angFar = Math.acos(clamp(aiTanNear.dot(aiTanFar), -1, 1));

    // Only brake/lift meaningfully for true corners, keeping sweeping bends fast
    var effCurv = Math.max(0, Math.max(angNow * 1.25, angMid * 0.72, angFar * 0.45) - 0.105);
    var cornerFactor = clamp(1 - (effCurv * 0.44) / (diff.aiCornerGrip * dCorner), diff.aiCornerFloor || 0.58, 1.0);
    // Corner-exit detection: fire hard back onto throttle once past the apex
    if (angNow < angMid * 0.65 && angNow < 0.24) {
      cornerFactor = Math.max(cornerFactor, 0.91);
    }

    var straightCap = TOP_SPEED * diff.aiTopFactor * c.driver.speed;
    var rhythm = 1 + 0.006 * Math.sin(state.raceTime * 0.34 + c.phase);
    var targetSpeed = Math.min(TOP_SPEED, Math.min(straightCap * rhythm, TOP_SPEED * cornerFactor));

    // Traffic scan: nearest blocker ahead, fastest threat behind, and side clearance
    var nearestAhead = null;
    var nearestDist = 46;
    var nearestBehind = null;
    var behindDist = 24;
    var leftBlocked = false;
    var rightBlocked = false;
    var list = activeCars();
    for (var i = 0; i < list.length; i++) {
      var other = list[i];
      if (other === c || other.finished) continue;
      var du = other.u - c.u;
      if (du > 0.5) du -= 1;
      if (du < -0.5) du += 1;
      var distLong = du * trackLength;
      var latDiff = other.offset - c.offset;

      if (Math.abs(distLong) < 8.5) {
        if (latDiff < -1.3 && latDiff > -4.5) leftBlocked = true;
        if (latDiff > 1.3 && latDiff < 4.5) rightBlocked = true;
      }
      if (distLong > 1.2 && distLong < nearestDist && Math.abs(latDiff) < 3.1) {
        nearestDist = distLong;
        nearestAhead = other;
      }
      if (distLong < -1.5 && -distLong < behindDist) {
        behindDist = -distLong;
        nearestBehind = other;
      }
    }

    // Curvature-aware racing line: outside entry -> inside apex -> varied straight position
    var safeHalf = TRACK_HALF_WIDTH - 1.65;
    var turnNow = aiTanNow.x * aiTanNear.z - aiTanNow.z * aiTanNear.x;
    var turnEntry = aiTanNow.x * aiTanMid.z - aiTanNow.z * aiTanMid.x;
    var lineSkill = diff.aiLineSkill || 0.7;

    var desiredOffset = (lineBias * 3.0 + Math.sin(state.raceTime * 0.22 + c.phase) * 1.35) * lineSkill;
    if (Math.abs(turnNow) > 0.08) {
      // Clip inside apex of active turn
      desiredOffset = Math.sign(turnNow) * 5.8 * lineSkill + lineBias * 0.9;
    } else if (Math.abs(turnEntry) > 0.16) {
      // Set up wide on corner entry before diving to apex
      desiredOffset = -Math.sign(turnEntry) * 4.4 * lineSkill;
    }
    desiredOffset = clamp(desiredOffset, -safeHalf, safeHalf);

    if (nearestAhead && c.speed >= nearestAhead.speed - 0.04) {
      if (c.overtakeTimer <= 0) {
        var roomLeft = nearestAhead.offset - (-safeHalf);
        var roomRight = safeHalf - nearestAhead.offset;
        var preferSign = 0;
        if (!rightBlocked && leftBlocked) preferSign = 1;
        else if (!leftBlocked && rightBlocked) preferSign = -1;
        else preferSign = roomRight >= roomLeft ? 1 : -1;

        c.overtakeSide = preferSign;
        c.overtakeTimer = 0.85 + 0.45 * dAggr;
      }

      var passOffset = clamp(nearestAhead.offset + c.overtakeSide * 3.9, -safeHalf, safeHalf);
      if (Math.abs(passOffset - nearestAhead.offset) < 2.75) {
        passOffset = clamp(nearestAhead.offset - c.overtakeSide * 3.9, -safeHalf, safeHalf);
      }
      desiredOffset = passOffset;

      // Aerodynamic slipstream when trailing cleanly on a straight before pulling out
      if (nearestDist > 5.8 && nearestDist < 28 && effCurv < 0.08) {
        targetSpeed = Math.min(TOP_SPEED, targetSpeed + 0.018 * (diff.aiAggression || 0.6) * dAggr);
      }

      // Only lift/match speed when directly boxed behind another car without lateral room yet
      if (nearestDist < 10.2 && Math.abs(nearestAhead.offset - c.offset) < 2.25 && c.speed > nearestAhead.speed) {
        var gapFactor = clamp((nearestDist - 5.2) / 5.0, 0.80, 0.99);
        targetSpeed = Math.min(targetSpeed, nearestAhead.speed * gapFactor);
      }
    } else if (nearestBehind && nearestBehind.speed >= c.speed - 0.03 && diff.aiDefense > 0.25) {
      // Natural defensive driving: hold an inside defensive line without erratic weaving
      if (c.defendTimer <= 0) {
        c.defendTimer = 1.4;
      }
      var defWeight = clamp(diff.aiDefense * dDef, 0.2, 0.95);
      var blockTarget = Math.abs(turnEntry) > 0.10
        ? Math.sign(turnEntry) * 5.2
        : clamp(nearestBehind.offset * 0.65, -safeHalf * 0.76, safeHalf * 0.76);
      desiredOffset = lerp(desiredOffset, blockTarget, defWeight * 0.65);
    }

    if (c.overtakeTimer > 0) c.overtakeTimer = Math.max(0, c.overtakeTimer - dt);
    if (c.defendTimer > 0) c.defendTimer = Math.max(0, c.defendTimer - dt);

    // Progressive 10-speed-matched delta-time acceleration, aero braking & post-collision recovery
    var stepScale = dt * 60;
    var aiSpeedRatio = clamp(c.speed / TOP_SPEED, 0, 1);
    var aiGearCurve = lerp(1.52, 0.68, Math.pow(aiSpeedRatio, 0.72));
    var recoveryBoost = c.speed < targetSpeed * 0.74 ? 1.14 : 1.0;
    if (c.speed < targetSpeed) {
      c.speed = Math.min(targetSpeed, c.speed + diff.aiAccel * dAccel * aiGearCurve * recoveryBoost * stepScale);
    } else if (c.speed > targetSpeed + 0.012) {
      var aiAeroBrake = 0.80 + 0.42 * aiSpeedRatio;
      c.speed = Math.max(targetSpeed, c.speed - diff.aiBrake * dBrake * aiAeroBrake * stepScale);
      c.braking = true;
    }

    c.targetOffset = clamp(desiredOffset, -safeHalf, safeHalf);
    var latStep = clamp(diff.aiReaction * dReact * stepScale * 0.34, 0.025, 0.16);
    var nextOffset = lerp(c.offset, c.targetOffset, latStep);
    var maxLatMove = (0.20 + 0.04 * dReact) * stepScale;
    c.offset = clamp(c.offset + clamp(nextOffset - c.offset, -maxLatMove, maxLatMove), -safeHalf, safeHalf);
  }

  function setPlayerColor(hexColor) {
    setPlayerConfig({ primary: hexColor });
  }

  function setPlayerProfile(profile) {
    if (!profile) return;
    var pDriver = DRIVERS[DRIVERS.length - 1];
    var cleanName = String(profile.name || 'You').trim().slice(0, 18) || 'You';
    pDriver.name = cleanName;
    pDriver.code = cleanName.toUpperCase().slice(0, 3);
    if (profile.number !== undefined) {
      pDriver.num = clamp(parseInt(profile.number, 10) || 7, 1, 99);
      if (pDriver.carConfig) pDriver.carConfig.number = pDriver.num;
    }
    if (profile.aiCount !== undefined) {
      state.aiCount = clamp(parseInt(profile.aiCount, 10) || 9, 1, 9);
    }
    cars.forEach(function (c, idx) {
      c.active = c.driver.player ? true : (idx < state.aiCount);
      c.group.visible = c.active;
    });
    rebuildActiveCarsCache();
    if (pDriver.carConfig && scene && player) {
      setPlayerConfig(pDriver.carConfig);
    }
    resetCarsToGrid();
    buildBoard();
    updateHUD();
    drawMinimap();
  }

  var resultsTimer = null;

  function hideResultsOverlay() {
    if (resultsTimer) {
      clearTimeout(resultsTimer);
      resultsTimer = null;
    }
    var ov = $('results-overlay');
    if (ov) ov.classList.remove('show');
  }

  function showResultsOverlay(playerCar) {
    var ov = $('results-overlay');
    if (!ov || !playerCar) return;
    var order = raceOrder();
    var pos = order.indexOf(playerCar) + 1;
    var set = function (id, v) { var e = $(id); if (e) e.textContent = v; };

    set('res-tag', pos === 1 ? '🏆 GRAND PRIX WINNER' : (pos <= 3 ? '🥉 PODIUM FINISH' : '🏁 CHECKERED FLAG'));
    set('res-headline', pos === 1 ? 'Victory — P1!' : 'Finished P' + pos + ' of ' + order.length);
    set('res-pos', 'P' + pos + ' / ' + order.length);
    set('res-time', fmtTime(playerCar.finishTime));
    set('res-driver', '#' + (playerCar.driver.num || 7) + ' ' + (playerCar.driver.name || 'You'));
    set('res-track', (TRACKS[state.trackId] && TRACKS[state.trackId].name) || state.trackId);
    set('res-diff', (DIFFICULTIES[state.difficulty] && DIFFICULTIES[state.difficulty].label) || 'Medium');

    var tbody = $('results-body');
    if (tbody) {
      tbody.innerHTML = order.map(function (c, i) {
        var labelName = escapeHtml(c.driver.name || c.driver.code);
        var status = c.finished ? fmtTime(c.finishTime) : ('Lap ' + clamp(Math.max(1, c.lap), 1, state.totalLaps) + '/' + state.totalLaps);
        return '<tr class="' + (c.driver.player ? 'you' : '') + '"><td>P' + (i + 1) + '</td>' +
          '<td><span class="dot" style="background:' + cssColor(c.driver.color) + '"></span>' +
          '<span class="drv-num">#' + (c.driver.num || 1) + '</span> ' + labelName + '</td>' +
          '<td>' + status + '</td></tr>';
      }).join('');
    }
    ov.classList.add('show');
  }

  function setPaused(paused) {
    state.paused = !!paused;
    var po = $('pause-overlay');
    if (po) po.classList.toggle('show', state.paused);
    if (state.paused && window.RaceAudio) {
      window.RaceAudio.update(0, false, false, false, false, 0);
    }
  }

  function setInRaceView(active) {
    state.inRaceView = !!active;
    if (state.inRaceView) {
      setPaused(false);
      onResize();
      drawMinimap();
    } else {
      clearCountdown();
      hideResultsOverlay();
      setPaused(false);
      var speedLines = $('speed-lines'); if (speedLines) speedLines.style.opacity = '0';
      state.started = false;
      state.finished = false;
      resetCarsToGrid();
      if (window.RaceAudio) window.RaceAudio.update(0, false, false, false, false);
    }
    syncCockpitVisibility();
  }

  function getTrackPreviewPoints(trackId) {
    var spec = TRACKS[trackId] || TRACKS.classic;
    var curve = new THREE.CatmullRomCurve3(buildTrackPoints(trackId), true, 'catmullrom', spec.tension);
    var out = [];
    for (var i = 0; i <= 100; i++) {
      var p = curve.getPointAt(i / 100);
      out.push({ x: p.x, z: p.z });
    }
    return out;
  }

  // ---------- Live-Switchable Graphics Quality Presets (Low / Medium / High) ----------
  function applyQuality(mode) {
    var qAlias = { 'fhd': 'low', 'qhd': 'medium', '4k': 'high' };
    var normMode = qAlias[mode] || mode || 'high';
    if (normMode !== 'low' && normMode !== 'medium' && normMode !== 'high') normMode = 'high';
    state.quality = normMode;
    if (!renderer) return;

    var dpr = window.devicePixelRatio || 1;
    // Smart DPR cap prevents expensive 4K fullscreen fillrate stalls while keeping crisp visuals
    baseQualityDpr = Math.min(dpr, normMode === 'high' ? 1.55 : (normMode === 'medium' ? 1.25 : 1.0));
    adaptiveScale = 1.0;
    highFpsStreak = 0;
    renderer.setPixelRatio(baseQualityDpr);

    // Shadows, reflection intensity & extra vegetation update live without restarting
    var shadowsOn = normMode !== 'low';
    renderer.shadowMap.enabled = shadowsOn;
    if (sunLight) {
      sunLight.castShadow = shadowsOn;
      var sSize = normMode === 'high' ? 2048 : 1024;
      if (sunLight.shadow.mapSize.x !== sSize) {
        sunLight.shadow.mapSize.set(sSize, sSize);
        if (sunLight.shadow.map) {
          sunLight.shadow.map.dispose();
          sunLight.shadow.map = null;
        }
      }
    }
    if (extraVegGroup) extraVegGroup.visible = normMode !== 'low';
    if (window.NaturalEnv && window.NaturalEnv.applyQuality) {
      window.NaturalEnv.applyQuality(normMode);
    }
    applySpectatorQualityLOD(normMode);
    var envInt = normMode === 'low' ? 0.45 : (normMode === 'medium' ? 1.05 : 1.4);
    var roadBump = normMode === 'low' ? 0.0 : (normMode === 'medium' ? 0.06 : 0.09);
    if (scene) {
      scene.traverse(function (obj) {
        if (obj.material) {
          if (obj.material.envMapIntensity !== undefined) obj.material.envMapIntensity = envInt;
          if (obj.material.userData && obj.material.userData.isRoadMat) obj.material.bumpScale = roadBump;
        }
      });
    }
    renderer.shadowMap.needsUpdate = true;

    onResize();
    var sel = $('set-quality') || $('quality'); if (sel) sel.value = normMode;
  }

  function initPostProcessing() {
    if (postTarget || !renderer) return;
    postTarget = new THREE.WebGLRenderTarget(800, 500, {
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter
    });
    postScene = new THREE.Scene();
    postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    postMaterial = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: postTarget.texture },
        uBlur: { value: 0.0 }
      },
      vertexShader: [
        'varying vec2 vUv;',
        'void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }'
      ].join('\n'),
      fragmentShader: [
        'uniform sampler2D tDiffuse;',
        'uniform float uBlur;',
        'varying vec2 vUv;',
        'void main() {',
        '  vec2 dir = vUv - vec2(0.5);',
        '  float dist = length(dir);',
        '  vec2 stepUv = dir * uBlur * dist;',
        '  vec4 col = texture2D(tDiffuse, vUv) * 0.42;',
        '  col += texture2D(tDiffuse, vUv - stepUv * 0.65) * 0.27;',
        '  col += texture2D(tDiffuse, vUv - stepUv * 1.35) * 0.19;',
        '  col += texture2D(tDiffuse, vUv - stepUv * 2.05) * 0.12;',
        '  float vig = smoothstep(0.95, 0.35, dist);',
        '  col.rgb *= mix(1.0 - uBlur * 5.2, 1.0, vig);',
        '  gl_FragColor = col;',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '}'
      ].join('\n'),
      depthTest: false,
      depthWrite: false
    });
    var quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMaterial);
    postScene.add(quad);
  }

  function applyRenderResolution() {
    if (!renderer || !camera) return;
    var canvas = renderer.domElement;
    var w = canvas.clientWidth || 800, h = canvas.clientHeight || 500;
    var pr = Math.max(0.72, baseQualityDpr * adaptiveScale);
    if (w * pr > 2560) pr = 2560 / w;
    if (h * pr > 1440) pr = Math.min(pr, 1440 / h);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    if (postTarget) {
      // Slight post-buffer scale preserves soft radial blur while cutting fullscreen fillrate cost
      var postScale = (w * pr > 1600) ? 0.85 : 1.0;
      postTarget.setSize(
        Math.max(1, Math.floor(w * pr * postScale)),
        Math.max(1, Math.floor(h * pr * postScale))
      );
    }
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }

  function onResize() {
    applyRenderResolution();
  }

  // ---------- Cached HUD & Pre-Baked Minimap (Zero Unnecessary DOM/Spline Work) ----------
  function cacheHudElements() {
    hudEls = {
      lap: $('hud-lap'),
      pos: $('hud-pos'),
      speed: $('hud-speed'),
      time: $('hud-time'),
      driver: $('hud-driver'),
      gear: $('hud-gear'),
      rpm: $('hud-rpm'),
      rpmBar: $('hud-rpm-bar'),
      arc: $('speedo-arc'),
      speedLines: $('speed-lines'),
      joySteer: $('joy-steer'),
      joyThrottle: $('joy-throttle'),
      joyBrake: $('joy-brake'),
      meterSteer: $('meter-steer'),
      meterThrottle: $('meter-throttle'),
      meterBrake: $('meter-brake'),
      statFps: $('stat-fps'),
      statRes: $('stat-res'),
      statDpr: $('stat-dpr'),
      statTris: $('stat-tris')
    };
    lastHud = {};
  }

  function raceOrder() {
    var list = activeCars();
    raceOrderBuf.length = list.length;
    for (var i = 0; i < list.length; i++) raceOrderBuf[i] = list[i];
    raceOrderBuf.sort(function (a, b) {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1; if (b.finished) return 1;
      var pa = a.lap + (a.lap === 0 ? a.u - 1 : a.u);
      var pb = b.lap + (b.lap === 0 ? b.u - 1 : b.u);
      return pb - pa;
    });
    return raceOrderBuf;
  }

  function buildBoard() {
    var tbody = $('board-body'); if (!tbody) return;
    var order = raceOrder();
    tbody.innerHTML = order.map(function (c, i) {
      var displayLap = clamp(Math.max(1, c.lap), 1, state.totalLaps);
      var labelName = escapeHtml(c.driver.name || c.driver.code);
      return '<tr class="' + (c.driver.player ? 'you' : '') + '"><td>' + (i + 1) + '</td>' +
        '<td><span class="dot" style="background:' + cssColor(c.driver.color) + '"></span>' +
        '<span class="drv-num">#' + (c.driver.num || 1) + '</span> ' + labelName + '</td><td>' +
        (c.finished ? fmtTime(c.finishTime) : 'L' + displayLap + '/' + state.totalLaps) + '</td></tr>';
    }).join('');
  }

  function updateHUD(precomputedOrder) {
    if (!player) return;
    if (!hudEls) cacheHudElements();
    var order = precomputedOrder || raceOrder();
    var pos = order.indexOf(player) + 1;
    var displayLap = clamp(Math.max(1, player.lap), 1, state.totalLaps);
    var speedRatio = clamp(player.speed / TOP_SPEED, 0, 1);
    var kmh = Math.min(MAX_KMH, Math.round(player.speed * KMH_PER_SPEED));

    var lapStr = displayLap + '/' + state.totalLaps;
    if (hudEls.lap && lastHud.lap !== lapStr) { hudEls.lap.textContent = lapStr; lastHud.lap = lapStr; }
    var posStr = 'P' + pos + '/' + order.length;
    if (hudEls.pos && lastHud.pos !== posStr) { hudEls.pos.textContent = posStr; lastHud.pos = posStr; }
    if (hudEls.speed && lastHud.kmh !== kmh) { hudEls.speed.textContent = kmh; lastHud.kmh = kmh; }

    // Update timer at crisp 15Hz granularity during race to avoid 60fps text layout thrashing
    var timeTick = Math.floor(state.raceTime * 15);
    if (hudEls.time && (lastHud.timeTick !== timeTick || !state.started || state.finished)) {
      hudEls.time.textContent = fmtTime(state.raceTime);
      lastHud.timeTick = timeTick;
    }
    var drvStr = '#' + (player.driver.num || 7) + ' ' + (player.driver.name || 'You');
    if (hudEls.driver && lastHud.drv !== drvStr) { hudEls.driver.textContent = drvStr; lastHud.drv = drvStr; }

    // Speedometer arc, live synchronized 10-speed gear & RPM telemetry readout
    var gearNum = player.gear !== undefined ? player.gear : (kmh < 5 ? 0 : Math.min(GEAR_COUNT, Math.max(1, Math.ceil(speedRatio * GEAR_COUNT))));
    lastGear = gearNum;
    var gearStr = gearNum === 0 ? 'N' : 'G' + gearNum;
    if (hudEls.gear && lastHud.gear !== gearStr) { hudEls.gear.textContent = gearStr; lastHud.gear = gearStr; }

    var rpmVal = Math.round((player.rpm || ENGINE_IDLE_RPM) / 50) * 50;
    if (hudEls.rpm && lastHud.rpm !== rpmVal) {
      hudEls.rpm.textContent = rpmVal.toLocaleString ? rpmVal.toLocaleString('en-US') : String(rpmVal);
      lastHud.rpm = rpmVal;
    }
    if (hudEls.rpmBar) {
      var rpmPct = Math.round(clamp((rpmVal - 3600) / (ENGINE_MAX_RPM - 3600), 0.04, 1) * 100);
      if (lastHud.rpmPct !== rpmPct) {
        hudEls.rpmBar.style.width = rpmPct + '%';
        lastHud.rpmPct = rpmPct;
      }
      var rpmCol = rpmVal >= 13400 ? '#ff3b30' : (rpmVal >= 11200 ? '#f59e0b' : '#22c55e');
      if (lastHud.rpmCol !== rpmCol) {
        hudEls.rpmBar.style.backgroundColor = rpmCol;
        lastHud.rpmCol = rpmCol;
      }
    }

    if (hudEls.arc) {
      var dashVal = (157 * (1 - speedRatio)).toFixed(1);
      if (lastHud.dash !== dashVal) { hudEls.arc.style.strokeDashoffset = dashVal; lastHud.dash = dashVal; }
      var arcCol = speedRatio > 0.85 ? '#ff3b30' : (speedRatio > 0.6 ? '#f59e0b' : '#22c55e');
      if (lastHud.arcCol !== arcCol) { hudEls.arc.style.stroke = arcCol; lastHud.arcCol = arcCol; }
    }

    if (hudEls.joySteer) hudEls.joySteer.textContent = (joy.x >= 0 ? '+' : '') + joy.x.toFixed(2);
    if (hudEls.joyThrottle) hudEls.joyThrottle.textContent = Math.max(0, joy.y).toFixed(2);
    if (hudEls.joyBrake) hudEls.joyBrake.textContent = Math.max(0, -joy.y).toFixed(2);
    if (hudEls.meterSteer) hudEls.meterSteer.style.width = (Math.abs(joy.x) * 100) + '%';
    if (hudEls.meterThrottle) hudEls.meterThrottle.style.width = (Math.max(0, joy.y) * 100) + '%';
    if (hudEls.meterBrake) hudEls.meterBrake.style.width = (Math.max(0, -joy.y) * 100) + '%';
  }

  function bakeMinimapTrack() {
    var cv = $('minimap');
    if (!cv || !trackCurve) return;
    var w = cv.width, h = cv.height;
    if (!minimapBgCanvas) {
      minimapBgCanvas = document.createElement('canvas');
    }
    minimapBgCanvas.width = w;
    minimapBgCanvas.height = h;
    var bgCtx = minimapBgCanvas.getContext('2d');
    if (!bgCtx) return;

    var spanX = Math.max(1, trackBounds.maxX - trackBounds.minX);
    var spanZ = Math.max(1, trackBounds.maxZ - trackBounds.minZ);
    var scale = Math.min((w - 20) / spanX, (h - 20) / spanZ);
    var ox = (w - spanX * scale) / 2;
    var oz = (h - spanZ * scale) / 2;
    minimapTransform.scale = scale;
    minimapTransform.ox = ox;
    minimapTransform.oz = oz;

    bgCtx.clearRect(0, 0, w, h);
    bgCtx.strokeStyle = '#5b6472';
    bgCtx.lineWidth = 6;
    bgCtx.beginPath();
    for (var i = 0; i <= 140; i++) {
      trackCurve.getPointAt(i / 140, _minimapPt);
      var mx = ox + (_minimapPt.x - trackBounds.minX) * scale;
      var my = oz + (_minimapPt.z - trackBounds.minZ) * scale;
      if (i === 0) bgCtx.moveTo(mx, my); else bgCtx.lineTo(mx, my);
    }
    bgCtx.closePath();
    bgCtx.stroke();

    // Start line marker baked into static track layer
    trackCurve.getPointAt(0, _minimapPt);
    var smx = ox + (_minimapPt.x - trackBounds.minX) * scale;
    var smy = oz + (_minimapPt.z - trackBounds.minZ) * scale;
    bgCtx.fillStyle = '#ffffff';
    bgCtx.fillRect(smx - 2, smy - 4, 4, 8);
  }

  function drawMinimap() {
    if (!minimapCtx || !trackCurve) return;
    if (!minimapBgCanvas) bakeMinimapTrack();
    var w = minimapBgCanvas.width, h = minimapBgCanvas.height;
    var scale = minimapTransform.scale, ox = minimapTransform.ox, oz = minimapTransform.oz;

    minimapCtx.clearRect(0, 0, w, h);
    minimapCtx.drawImage(minimapBgCanvas, 0, 0);

    var list = activeCars();
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      trackCurve.getPointAt(((c.u % 1) + 1) % 1, _minimapPt);
      var mx = ox + (_minimapPt.x - trackBounds.minX) * scale;
      var my = oz + (_minimapPt.z - trackBounds.minZ) * scale;
      minimapCtx.fillStyle = cssColor(c.driver.color);
      minimapCtx.beginPath();
      minimapCtx.arc(mx, my, c.driver.player ? 5 : 3.4, 0, Math.PI * 2);
      minimapCtx.fill();
      if (c.driver.player) {
        minimapCtx.strokeStyle = '#ffffff';
        minimapCtx.lineWidth = 1.5;
        minimapCtx.stroke();
      }
    }
  }

  // ---------- 5 Red Starting Lights & Race Control ----------
  function setStartLights(litCount) {
    for (var i = 0; i < 5; i++) {
      var lit = i < litCount;
      if (startLightMeshes[i]) {
        startLightMeshes[i].emissiveIntensity = lit ? 2.4 : 0.08;
        startLightMeshes[i].color.setHex(lit ? 0xff1e1e : 0x330505);
      }
      var hudBulb = $('light-' + (i + 1));
      if (hudBulb) {
        if (lit) hudBulb.classList.add('on');
        else hudBulb.classList.remove('on');
      }
    }
  }

  function clearCountdown() {
    countdownTimers.forEach(function (t) { clearTimeout(t); });
    countdownTimers = [];
    state.countingDown = false;
    setStartLights(0);
    var cd = $('countdown'); if (cd) cd.classList.remove('show');
    var sl = $('start-lights'); if (sl) sl.classList.remove('show');
  }

  function startRace() {
    if (!scene) return;
    if (window.RaceAudio) window.RaceAudio.unlock();
    clearCountdown();
    hideResultsOverlay();
    setPaused(false);
    state.inRaceView = true;

    var lapsEl = $('set-laps') || $('laps');
    if (lapsEl) state.totalLaps = parseInt(lapsEl.value, 10) || 3;
    var speedLines = $('speed-lines'); if (speedLines) speedLines.style.opacity = '0';
    state.started = false;
    state.finished = false;
    state.countingDown = true;
    state.raceTime = 0;
    countdownElapsed = 0;
    lastGear = 0;
    lastPlayerPos = -1;
    crowdSurge = 0.25;
    confettiActive = false;
    confettiPool.forEach(function (c) { c.life = 0; c.mesh.visible = false; });

    resetCarsToGrid();
    if (window.RaceAudio && window.RaceAudio.playEngineStartup) {
      window.RaceAudio.playEngineStartup();
    }
    buildBoard(); updateHUD(); drawMinimap();

    var cd = $('countdown'), label = $('countdown-num'), msg = $('race-message'), sl = $('start-lights');
    if (msg) msg.classList.remove('show');
    if (sl) sl.classList.add('show');
    if (cd) cd.classList.add('show');

    // 5 red starting lights sequence: 1..5 -> Lights out & GO!
    for (var step = 1; step <= 5; step++) {
      (function (n) {
        var timer = setTimeout(function () {
          setStartLights(n);
          if (label) {
            label.textContent = n <= 2 ? 'READY' : String(6 - n);
            label.style.color = '#ff3b30';
          }
          if (window.RaceAudio) window.RaceAudio.playCountdownBeep(false);
        }, (n - 1) * 650);
        countdownTimers.push(timer);
      })(step);
    }

    var goTimer = setTimeout(function () {
      setStartLights(0);
      state.countingDown = false;
      state.started = true;
      if (label) {
        label.textContent = 'GO!';
        label.style.color = '#22c55e';
      }
      if (window.RaceAudio) {
        window.RaceAudio.playCountdownBeep(true);
        if (window.RaceAudio.triggerCrowdCheer) window.RaceAudio.triggerCrowdCheer(0.72);
      }
      crowdSurge = Math.max(crowdSurge, 0.72);
      var hideTimer = setTimeout(function () {
        if (cd) cd.classList.remove('show');
        if (sl) sl.classList.remove('show');
      }, 700);
      countdownTimers.push(hideTimer);
    }, 5 * 650 + 250);
    countdownTimers.push(goTimer);
  }

  function finishRace(car, text) {
    if (car.driver.player) {
      state.finished = true;
      var msg = $('race-message');
      if (msg) { msg.textContent = text; msg.classList.add('show'); }
      triggerConfetti(car.group.position);
      if (window.RaceStorage && window.RaceStorage.recordRaceResult) {
        var finPos = raceOrder().indexOf(car) + 1;
        window.RaceStorage.recordRaceResult({
          trackId: state.trackId,
          laps: state.totalLaps,
          position: finPos,
          finishTime: car.finishTime,
          difficulty: state.difficulty
        });
      }
      if (window.RaceAudio) {
        if (window.RaceAudio.setMusicContext) window.RaceAudio.setMusicContext('results');
        window.RaceAudio.playCelebration();
      }
      resultsTimer = setTimeout(function () {
        if (state.inRaceView && state.finished) showResultsOverlay(car);
      }, 1250);
    }
  }

  // ---------- Input: Virtual Joystick (only on-screen driving control) + Keyboard ----------
  function bindJoystick() {
    var base = $('joystick'), stick = $('joy-stick');
    if (!base || !stick) return;
    function setFromEvent(e) {
      var r = base.getBoundingClientRect();
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2);
      var len = Math.hypot(dx, dy); if (len > 1) { dx /= len; dy /= len; }
      joy.tx = dx; joy.ty = -dy;
      var travel = Math.max(28, r.width * 0.28);
      stick.style.transform = 'translate(' + (dx * travel) + 'px,' + (-joy.ty * travel) + 'px)';
    }
    function release(e) {
      if (e && joy.pointerId !== undefined && e.pointerId !== joy.pointerId) return;
      joy.active = false; joy.pointerId = undefined; joy.tx = 0; joy.ty = 0;
      stick.style.transform = 'translate(0px,0px)';
    }
    base.addEventListener('pointerdown', function (e) {
      if (window.RaceAudio) window.RaceAudio.unlock();
      joy.active = true; joy.pointerId = e.pointerId; e.preventDefault();
      try { base.setPointerCapture(e.pointerId); } catch (err) { }
      setFromEvent(e);
    });
    base.addEventListener('pointermove', function (e) {
      if (joy.active && (joy.pointerId === undefined || e.pointerId === joy.pointerId)) setFromEvent(e);
    });
    ['pointerup', 'pointercancel'].forEach(function (ev) {
      base.addEventListener(ev, release);
    });
  }

  function bindKeyboard() {
    window.addEventListener('keydown', function (e) {
      if (window.RaceAudio) window.RaceAudio.unlock();
      keys[e.key.toLowerCase()] = true;
    });
    window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
  }

  function inputVector(dt) {
    var d = dt || 0.016;
    var jSteerRate = 1 - Math.exp(-16 * d);
    var jThrottleRate = 1 - Math.exp(-34 * d); // immediate throttle response with zero launch lag
    joy.x = lerp(joy.x, shape(joy.tx), jSteerRate);
    joy.y = lerp(joy.y, shape(joy.ty), jThrottleRate);
    var x = joy.x, y = joy.y;
    if (keys['arrowleft'] || keys['a']) x -= 1.0;
    if (keys['arrowright'] || keys['d']) x += 1.0;
    if (keys['arrowup'] || keys['w']) y += 1.0;
    if (keys['arrowdown'] || keys['s']) y -= 1.0;
    _inputOut.x = clamp(x, -1, 1);
    _inputOut.y = clamp(y, -1, 1);
    return _inputOut;
  }

  // ---------- Stable Car-to-Car Collision Resolution (Zero Flicker) ----------
  var MIN_CAR_LONG = 5.1;
  var MIN_CAR_LAT = 2.25;

  function shiftCarU(car, deltaU) {
    var nextU = car.u + deltaU;
    if (nextU >= 1) { nextU -= 1; car.lap++; }
    else if (nextU < 0) { nextU += 1; car.lap--; }
    car.u = nextU;
  }

  function handleCollisions(dt) {
    if (!state.started) return;
    var list = activeCars();
    var touched = {};

    for (var k = 0; k < list.length; k++) {
      if (list[k].hitCooldown > 0) list[k].hitCooldown = Math.max(0, list[k].hitCooldown - dt);
    }

    // Two gentle solver passes handle multi-car pileups smoothly without teleporting
    for (var pass = 0; pass < 2; pass++) {
      for (var i = 0; i < list.length; i++) {
        var a = list[i];
        if (a.finished) continue;
        for (var j = i + 1; j < list.length; j++) {
          var b = list[j];
          if (b.finished) continue;

          var du = a.u - b.u;
          if (du > 0.5) du -= 1;
          if (du < -0.5) du += 1;
          var dLong = du * trackLength;
          var dLat = a.offset - b.offset;

          var penLong = MIN_CAR_LONG - Math.abs(dLong);
          var penLat = MIN_CAR_LAT - Math.abs(dLat);
          if (penLong > 0 && penLat > 0) {
            var normLong = penLong / MIN_CAR_LONG;
            var normLat = penLat / MIN_CAR_LAT;

            if (normLong < normLat) {
              // Longitudinal bump (nose-to-tail): separate smoothly along spline & match speed
              var longSign = dLong === 0 ? (i < j ? 1 : -1) : Math.sign(dLong);
              var maxLongStep = 3.5 * dt;
              var sepLong = Math.min(penLong * 0.5, maxLongStep);
              var sepU = (sepLong * longSign) / trackLength;
              shiftCarU(a, sepU);
              shiftCarU(b, -sepU);

              // Trailing car slows down smoothly to prevent repeated rear-ending
              if (longSign < 0) {
                a.speed = Math.min(a.speed, b.speed * 0.94);
                a.braking = true;
              } else {
                b.speed = Math.min(b.speed, a.speed * 0.94);
                b.braking = true;
              }
            } else {
              // Side-by-side rub: smooth lateral separation without sign flipping
              var latSign = dLat === 0 ? (i < j ? 1 : -1) : Math.sign(dLat);
              var maxLatStep = 4.2 * dt;
              var sepLat = Math.min(penLat * 0.48, maxLatStep);
              a.offset = clamp(a.offset + latSign * sepLat, -BARRIER_LIMIT, BARRIER_LIMIT);
              b.offset = clamp(b.offset - latSign * sepLat, -BARRIER_LIMIT, BARRIER_LIMIT);
              if (a.driver.player) {
                a.latVel = a.latVel * 0.55 + latSign * 1.4;
                a.headingOffset *= 0.78;
              }
              if (b.driver.player) {
                b.latVel = b.latVel * 0.55 - latSign * 1.4;
                b.headingOffset *= 0.78;
              }
              a.speed *= 0.985;
              b.speed *= 0.985;
            }

            touched[i] = true;
            touched[j] = true;

            if ((a.driver.player || b.driver.player) && a.hitCooldown <= 0 && b.hitCooldown <= 0) {
              a.hitCooldown = 0.45;
              b.hitCooldown = 0.45;
              camShake = Math.min(0.16, camShake + 0.10);
              var pa = carPoseAt(a.u, a.offset);
              var pb = carPoseAt(b.u, b.offset, _poseOutB);
              spawnSparks((pa.x + pb.x) * 0.5, 0.45, (pa.z + pb.z) * 0.5, 10);
              if (window.RaceAudio) window.RaceAudio.playCollision(0.6);
            }
          }
        }
      }
    }

    // Re-sync meshes for any cars adjusted by collision separation in this same frame
    for (var m = 0; m < list.length; m++) {
      if (!touched[m]) continue;
      var car = list[m];
      var pose = carPoseAt(car.u, car.offset);
      car.group.position.set(pose.x, 0, pose.z);
    }
  }

  // ---------- Cinematic Launch Intro Choreography (Reuses Primary 3D Scene) ----------
  var INTRO_DURATION = 7.0;
  var introElapsed = 0;
  var introLastStage = -1;
  var introCallbacks = null;
  var introSmokeTimer = 0;
  var introGearFired = false;
  var introSparkFired = false;
  var introFinishedFired = false;

  function smoothstep01(x) {
    var t = clamp(x, 0, 1);
    return t * t * (3 - 2 * t);
  }

  function startIntro(callbacks) {
    if (!scene || !renderer || !camera) {
      if (callbacks && callbacks.onComplete) callbacks.onComplete();
      return;
    }
    clearCountdown();
    hideResultsOverlay();
    setPaused(false);
    state.started = false;
    state.finished = false;
    state.countingDown = false;
    state.inRaceView = false;
    state.introActive = true;

    introElapsed = 0;
    introLastStage = -1;
    introCallbacks = callbacks || null;
    introSmokeTimer = 0;
    introGearFired = false;
    introSparkFired = false;
    introFinishedFired = false;

    // Place hero car at the front of the grid & pack behind in cinematic formation
    var list = activeCars();
    var heroIdx = list.indexOf(player);
    var gridSlot = 0;
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      c.group.visible = true;
      c.finished = false;
      c.speed = 0;
      c.braking = false;
      c.steerVisual = 0;
      c.drsVisual = 0;
      if (i === heroIdx) {
        c.u = 0.990;
        c.offset = 0.0;
        c.introLead = 0.0;
        c.introLane = 0.0;
      } else {
        gridSlot++;
        var row = Math.ceil(gridSlot / 2);
        var side = (gridSlot % 2 === 1) ? -3.1 : 3.1;
        c.u = (0.990 - row * 0.0055 + 1) % 1;
        c.offset = side;
        c.introLead = (gridSlot <= 2) ? (gridSlot === 1 ? 0.0032 : -0.0022) : (-row * 0.0052);
        c.introLane = side;
      }
      var gp = carPoseAt(c.u, c.offset);
      c.group.position.set(gp.x, 0, gp.z);
      c.group.rotation.set(0, gp.heading, 0);
    }

    onResize();
    clock.getDelta(); // flush stale delta before first intro frame
  }

  function stopIntro() {
    if (!state.introActive) return;
    state.introActive = false;
    introCallbacks = null;
    resetCarsToGrid();
    if (hudEls && hudEls.speedLines) {
      hudEls.speedLines.style.opacity = '0';
      lastHud.lineAlpha = '0';
    }
    if (camera) {
      camera.fov = 60;
      camera.updateProjectionMatrix();
    }
  }

  function renderCinematicIntro(dt) {
    renderFrameTick++;
    introElapsed += dt;
    var t = introElapsed;
    var stage = t < 1.85 ? 0 : (t < 3.70 ? 1 : (t < 5.35 ? 2 : 3));

    if (stage !== introLastStage) {
      introLastStage = stage;
      if (introCallbacks && introCallbacks.onStage) {
        introCallbacks.onStage(stage, t, INTRO_DURATION);
      }
      if (window.RaceAudio) {
        if (stage === 0 && window.RaceAudio.playIntroIgnition) window.RaceAudio.playIntroIgnition();
        else if (stage === 1 && window.RaceAudio.playIntroFlyby) window.RaceAudio.playIntroFlyby();
        else if (stage === 3 && window.RaceAudio.playIntroLogoHit) window.RaceAudio.playIntroLogoHit();
      }
    }
    if (introCallbacks && introCallbacks.onProgress) {
      introCallbacks.onProgress(clamp(t / INTRO_DURATION, 0, 1), stage);
    }

    // Hero speed curve across acts: idle revs (0) -> explosive launch (1) -> 320 km/h battle (2) -> sustained flight (3)
    var heroSpeed = 0;
    if (stage === 0) {
      heroSpeed = 0;
    } else if (stage === 1) {
      heroSpeed = TOP_SPEED * smoothstep01((t - 1.85) / 1.45) * 0.92;
    } else if (stage === 2) {
      heroSpeed = TOP_SPEED * (0.94 + 0.10 * smoothstep01((t - 3.70) / 1.2));
      if (!introGearFired && t > 4.25) {
        introGearFired = true;
        if (window.RaceAudio) window.RaceAudio.playGearShift(true);
      }
    } else {
      heroSpeed = TOP_SPEED * 0.96;
    }

    var list = activeCars();
    var hero = player || list[0];
    var revPulse = (stage === 0)
      ? Math.max(0, Math.sin(t * 9.5) * 0.5 + 0.5) * (t > 0.25 && t < 1.65 ? 1 : 0.25)
      : 0;

    // Advance hero & formation cars smoothly along the real Catmull-Rom track spline
    if (hero) {
      hero.speed = heroSpeed;
      hero.u = (hero.u + (hero.speed * dt * 60) / trackLength * 60 * 0.016) % 1;
      if (stage === 2) {
        // Dramatic late-apex overtaking weave past rival cars
        var weave = smoothstep01((t - 3.70) / 1.45);
        hero.offset = lerp(-2.2, 1.8, weave);
        hero.steerVisual = Math.sin(weave * Math.PI) * 0.16;
      } else if (stage === 3) {
        hero.offset = lerp(hero.offset, 0.0, 1 - Math.exp(-3.0 * dt));
        hero.steerVisual = lerp(hero.steerVisual, 0, 1 - Math.exp(-4.0 * dt));
      } else if (stage === 1) {
        hero.offset = lerp(0.0, -2.2, smoothstep01((t - 2.3) / 1.3));
        hero.steerVisual = -0.06;
      } else {
        hero.steerVisual = 0;
      }
    }

    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (c !== hero) {
        if (stage === 0) {
          c.speed = 0;
        } else {
          // Keep rivals visibly battling alongside and right behind the hero car
          var rivalSpeed = heroSpeed * (i === 1 ? 0.945 : (i === 2 ? 0.97 : 0.955));
          c.speed = rivalSpeed;
          c.u = (c.u + (c.speed * dt * 60) / trackLength * 60 * 0.016) % 1;
          c.offset = clamp((c.introLane || 0) + Math.sin(t * 1.4 + i) * 0.35, -TRACK_HALF_WIDTH + 1.8, TRACK_HALF_WIDTH - 1.8);
          c.steerVisual = Math.cos(t * 1.4 + i) * 0.05;
        }
      }

      var pose = carPoseAt(c.u, c.offset);
      c.group.position.set(pose.x, 0, pose.z);
      c.group.rotation.y = pose.heading - (c.steerVisual || 0);
      c.group.rotation.z = (c.steerVisual || 0) * 0.18 + (stage === 0 && c === hero ? Math.sin(t * 58) * 0.004 * revPulse : 0);
      c.group.rotation.x = stage === 1 && t < 2.4 ? -0.025 : 0;

      // Radius-accurate spinning wheels & steering
      var distStep = c.speed * dt * 57.6;
      for (var w = 0; w < c.wheelSpins.length; w++) {
        var wr = c.wheelSpins[w].userData.radius || 0.36;
        c.wheelSpins[w].rotation.x += distStep / wr;
      }
      for (var s = 0; s < c.steeringPivots.length; s++) {
        c.steeringPivots[s].rotation.y = -(c.steerVisual || 0) * 1.1;
      }

      // Active DRS flap opens at full racing speed (Acts 2 & 3)
      var wantDrs = (stage >= 2) ? 1.0 : 0.0;
      c.drsVisual = lerp(c.drsVisual || 0, wantDrs, 1 - Math.exp(-8 * dt));
      if (c.drsFlapPivot) c.drsFlapPivot.rotation.x = -c.drsVisual * 0.36;

      // Engine startup exhaust heat flare & rain-light pulse
      if (c.brakeMat) c.brakeMat.emissiveIntensity = (stage === 0) ? (1.2 + revPulse * 1.6) : 0.35;
      if (c.exhaustGlowMat) {
        c.exhaustGlowMat.emissiveIntensity = (stage === 0)
          ? (0.35 + revPulse * 1.9)
          : (0.45 + clamp(c.speed / TOP_SPEED, 0, 1) * 1.15);
      }
    }

    // Subtle launch tyre smoke in Act 1 & sparks in Act 2
    if (hero) {
      var hp = carPoseAt(hero.u, hero.offset);
      var hx = Math.sin(hp.heading), hz = Math.cos(hp.heading);
      var rx = -Math.cos(hp.heading), rz = Math.sin(hp.heading);

      if (stage === 1 && t < 2.55) {
        introSmokeTimer += dt;
        if (introSmokeTimer > 0.055) {
          introSmokeTimer = 0;
          spawnPuff(hp.x - hx * 1.3 + rx * 0.72, 0.24, hp.z - hz * 1.3 + rz * 0.72, 0xe2e8f0, 0.85, -hx * 1.6, 1.1, -hz * 1.6, 0.55);
          spawnPuff(hp.x - hx * 1.3 - rx * 0.72, 0.24, hp.z - hz * 1.3 - rz * 0.72, 0xe2e8f0, 0.85, -hx * 1.6, 1.1, -hz * 1.6, 0.55);
        }
      }
      if (stage === 2 && !introSparkFired && t > 4.35) {
        introSparkFired = true;
        spawnSparks(hp.x - hx * 0.8, 0.22, hp.z - hz * 0.8, 12);
      }

      // Dynamic 4-Act Camera Choreography
      var camBankIntro = 0;
      var targetFov = 54;
      if (stage === 0) {
        // Act 0: Low sweeping hero orbit around nose, front wing, halo & sidepod
        var a0 = smoothstep01(t / 1.85);
        var ang = lerp(0.92, -0.58, a0);
        var rad = lerp(4.7, 5.5, a0);
        var ox = Math.sin(hp.heading + ang), oz = Math.cos(hp.heading + ang);
        camera.position.set(
          hp.x + ox * rad + (Math.random() - 0.5) * 0.025 * revPulse,
          lerp(0.92, 1.62, a0) + (Math.random() - 0.5) * 0.015 * revPulse,
          hp.z + oz * rad
        );
        _desiredLook.set(hp.x + hx * 0.55, 0.72, hp.z + hz * 0.55);
        targetFov = lerp(46, 52, a0);
      } else if (stage === 1) {
        // Act 1: Dramatic low trackside pan & upward tracking crane revealing full pack & circuit
        var a1 = smoothstep01((t - 1.85) / 1.85);
        var leadDist = lerp(14.5, -5.8, a1);
        var sideDist = lerp(7.4, 5.2, a1);
        camera.position.set(
          hp.x + hx * leadDist + rx * sideDist,
          lerp(1.35, 5.6, a1),
          hp.z + hz * leadDist + rz * sideDist
        );
        _desiredLook.set(hp.x + hx * lerp(2.0, 9.5, a1), lerp(0.85, 1.2, a1), hp.z + hz * lerp(2.0, 9.5, a1));
        targetFov = lerp(52, 62, a1);
        camBankIntro = lerp(-0.04, 0.06, a1);
      } else if (stage === 2) {
        // Act 2: Ultra-close high-speed action chase sweeping behind rear diffuser & wing
        var a2 = smoothstep01((t - 3.70) / 1.65);
        var backD = lerp(4.35, 3.85, a2);
        var sideSweep = lerp(-2.0, 1.7, a2);
        camera.position.set(
          hp.x - hx * backD + rx * sideSweep,
          lerp(1.18, 1.68, a2),
          hp.z - hz * backD + rz * sideSweep
        );
        _desiredLook.set(hp.x + hx * 13.5, 0.95, hp.z + hz * 13.5);
        targetFov = lerp(63, 72, a2);
        camBankIntro = lerp(-0.09, 0.11, a2);
      } else {
        // Act 3: Sweeping helicopter aerial crane pullback for "F1 GRAND PRIX" logo reveal
        var a3 = smoothstep01((t - 5.35) / 1.65);
        var craneAng = lerp(0.24, 0.88, a3);
        var craneR = lerp(5.2, 23.0, a3);
        var cx = Math.sin(hp.heading + craneAng), cz = Math.cos(hp.heading + craneAng);
        camera.position.set(
          hp.x - cx * craneR,
          lerp(2.1, 15.5, a3),
          hp.z - cz * craneR
        );
        _desiredLook.set(hp.x + hx * lerp(8.0, 4.0, a3), lerp(1.0, 1.8, a3), hp.z + hz * lerp(8.0, 4.0, a3));
        targetFov = lerp(68, 54, a3);
        camBankIntro = lerp(0.06, 0, a3);
      }

      if (Math.abs(targetFov - camera.fov) > 0.02) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
      }
      camera.lookAt(_desiredLook);
      if (Math.abs(camBankIntro) > 0.0005) camera.rotateZ(-camBankIntro);

      // Keep sunlight shadows centered on hero car during intro
      if (sunLight) {
        var sOff = (window.NaturalEnv && window.NaturalEnv.SUN_OFFSET) || { x: 155, y: 112, z: 105 };
        sunLight.position.set(hp.x + sOff.x, sOff.y, hp.z + sOff.z);
        sunLight.target.position.set(hp.x, 0, hp.z);
      }
    }

    // Keep environment clouds, wind sway, particles & cheering spectators alive
    if (window.NaturalEnv && window.NaturalEnv.update) {
      window.NaturalEnv.update(dt, t);
    }
    for (var cl = 0; cl < cloudGroups.length; cl++) {
      var cg = cloudGroups[cl];
      cg.group.position.x += cg.speed * dt;
      if (cg.group.position.x > 720) cg.group.position.x = -720;
    }
    updateSpectators(t, stage >= 1 ? 0.85 : 0.35, false);
    updateParticles(dt);

    // Real GPU 4-tap radial motion blur peak during Act 2 high-speed battle
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var blurAmt = 0;
    if (!reduceMotion && state.quality !== 'low' && postTarget && postMaterial) {
      if (stage === 1) blurAmt = smoothstep01((t - 2.6) / 1.1) * 0.0045;
      else if (stage === 2) blurAmt = 0.0065 + Math.sin(smoothstep01((t - 3.70) / 1.65) * Math.PI) * 0.006;
      else if (stage === 3) blurAmt = (1 - smoothstep01((t - 5.35) / 0.7)) * 0.0055;
    }

    if (blurAmt > 0.0005) {
      renderer.setRenderTarget(postTarget);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      postMaterial.uniforms.uBlur.value = blurAmt;
      renderer.render(postScene, postCamera);
    } else {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    }

    if (t >= INTRO_DURATION && !introFinishedFired) {
      introFinishedFired = true;
      var doneCb = introCallbacks && introCallbacks.onComplete;
      if (doneCb) doneCb();
    }
  }

  // ---------- Main Loop & Clean Shutdown ----------
  var mainRafId = 0;

  function shutdownEngine() {
    state.shutdown = true;
    state.introActive = false;
    state.inRaceView = false;
    state.started = false;
    state.paused = false;
    state.countingDown = false;
    clearCountdown();
    if (resultsTimer) {
      clearTimeout(resultsTimer);
      resultsTimer = 0;
    }
    if (mainRafId) {
      cancelAnimationFrame(mainRafId);
      mainRafId = 0;
    }
    if (hudEls && hudEls.speedLines) {
      hudEls.speedLines.style.opacity = '0';
      lastHud.lineAlpha = '0';
    }
  }

  function animate() {
    if (state.shutdown) {
      mainRafId = 0;
      return;
    }
    mainRafId = requestAnimationFrame(animate);
    var dt = Math.min(clock.getDelta(), 0.05);
    if (state.introActive) {
      renderCinematicIntro(dt);
      return;
    }
    if (!state.inRaceView) return;
    if (state.paused) {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
      return;
    }
    renderFrameTick++;
    state.frames++; state.fpsTime += dt;
    perfSampleFrames++; perfSampleTime += dt;
    if (state.fpsTime >= 0.5) {
      state.fps = Math.round(state.frames / state.fpsTime);
      state.frames = 0; state.fpsTime = 0;
      if (hudEls) {
        if (hudEls.statFps) hudEls.statFps.textContent = state.fps + ' FPS';
        if (hudEls.statRes && renderer) hudEls.statRes.textContent = renderer.domElement.width + ' x ' + renderer.domElement.height;
        if (hudEls.statDpr && renderer) hudEls.statDpr.textContent = renderer.getPixelRatio().toFixed(2) + 'x';
        if (hudEls.statTris && renderer) hudEls.statTris.textContent = renderer.info.render.triangles.toLocaleString();
      }
    }
    // Smooth adaptive resolution scaling to sustain ~60 FPS without dropping visual features
    if (perfSampleTime >= 0.85) {
      var sampleFps = perfSampleFrames / perfSampleTime;
      perfSampleFrames = 0; perfSampleTime = 0;
      if (sampleFps < 50 && adaptiveScale > 0.72) {
        highFpsStreak = 0;
        adaptiveScale = Math.max(0.72, adaptiveScale - 0.06);
        applyRenderResolution();
      } else if (sampleFps >= 57 && adaptiveScale < 1.0) {
        highFpsStreak++;
        if (highFpsStreak >= 3) {
          adaptiveScale = Math.min(1.0, adaptiveScale + 0.05);
          applyRenderResolution();
          highFpsStreak = 0;
        }
      } else {
        highFpsStreak = 0;
      }
    }

    if (state.started && !state.finished) state.raceTime += dt;

    var input = inputVector(dt);
    var diff = DIFFICULTIES[state.difficulty] || DIFFICULTIES.medium;
    var playerBraking = false;
    var playerOffTrack = false;
    var playerSlipping = false;

    cars.forEach(function (c) {
      if (!c.active) return;
      var prevOffset = c.offset;
      var prevSpeed = c.speed;
      if (!c.finished) {
        if (c.driver.player) {
          c.braking = false;
          var speedRatioP = clamp(c.speed / TOP_SPEED, 0, 1);

          // 1. Speed-Dependent Smooth Steering (sharp low-speed lock, razor-steady 360 km/h stability)
          var maxSteer = lerp(STEER_MAX_LOW, STEER_MAX_HIGH, Math.pow(speedRatioP, 0.74));
          c.maxSteer = maxSteer;
          var steerCmd = clamp(input.x, -1, 1);
          var isReturning = Math.abs(steerCmd) < 0.04;
          var isCountering = !isReturning && (steerCmd * c.steerAngle < -0.001);
          var steerRate = isReturning
            ? lerp(6.5, 11.4, speedRatioP)
            : lerp(6.8, 3.65, speedRatioP) * (isCountering ? 1.45 : 1.0);
          c.steerAngle = lerp(c.steerAngle, steerCmd * maxSteer, 1 - Math.exp(-steerRate * dt));
          if (isReturning && Math.abs(c.steerAngle) < 0.0004) c.steerAngle = 0;

          if (state.started) {
            var pStep = dt * 60;
            var activeGear = c.gear >= 1 ? c.gear : 1;
            var gearTorque = GEAR_TORQUE[activeGear] || 0.86;
            var curKmh = c.speed * KMH_PER_SPEED;

            // Instant MGU-K hybrid launch torque (0-55 km/h) + full powerband with zero low-RPM dead-zone
            var rpmNormP = clamp(((c.rpm || ENGINE_IDLE_RPM) - ENGINE_IDLE_RPM) / (ENGINE_REDLINE_RPM - ENGINE_IDLE_RPM), 0, 1);
            var launchBoost = curKmh < 55 ? (1.0 + 0.14 * (1.0 - curKmh / 55)) : 1.0;
            var powerBand = (0.98 + 0.08 * Math.sin(rpmNormP * Math.PI * 0.85)) * launchBoost;

            var shiftTorqueMult = 1.0;
            if (c.shiftCutTimer > 0) {
              shiftTorqueMult = 0.0; // crisp 85 ms clutch/ignition power interruption during shift
            } else if (c.shiftRecoverTimer > 0) {
              var recT = 1.0 - clamp(c.shiftRecoverTimer / SHIFT_RECOVER_TIME, 0, 1);
              shiftTorqueMult = 0.42 + 0.58 * (recT * recT * (3.0 - 2.0 * recT)); // brisk smooth restore
            }

            var accel = input.y > 0 ? input.y * 0.00156 * gearTorque * powerBand * shiftTorqueMult : 0;
            // Aero-assisted progressive braking: high bite at 250-360 km/h, smooth modulation at low speed
            var brake = input.y < 0 ? -input.y * (0.0175 + 0.0140 * speedRatioP) * diff.playerBrakeMult : 0;
            playerBraking = input.y < -0.2;
            c.braking = input.y < -0.15;

            // Trigger realistic standing-start launch sound (exhaust surge + subtle traction chirp)
            if (curKmh < 5) c.launchSoundArmed = true;
            if (c.launchSoundArmed && input.y > 0.55 && curKmh < 24) {
              c.launchSoundArmed = false;
              if (window.RaceAudio && window.RaceAudio.playLaunchSurge) {
                window.RaceAudio.playLaunchSurge();
              }
            }

            // Surface grip transition (smooth drop across kerb onto grass/gravel)
            var edgeExcess = Math.max(0, Math.abs(c.offset) - OFF_TRACK_EDGE);
            var offBlend = clamp(edgeExcess / 0.9, 0, 1);
            playerOffTrack = edgeExcess > 0;
            c.offTrack = playerOffTrack;
            c.offTrackBlend = offBlend;
            var offGrip = diff.playerOffTrackGrip !== undefined ? diff.playerOffTrackGrip : 0.46;
            var surfaceGrip = lerp(1.0, offGrip, offBlend);

            // Longitudinal acceleration, braking, minimal low-speed rolling resistance & quadratic aero drag
            var aeroDrag = 0.00006 + c.speed * 0.00022 + c.speed * c.speed * 0.00048;
            var scrubDrag = (Math.abs(c.slipAngle) * 0.0018 + Math.abs(c.headingOffset) * 0.0007) * speedRatioP;
            c.speed += (accel - brake - aeroDrag - scrubDrag) * pStep;
            if (playerOffTrack) {
              c.speed -= diff.playerGrassDrag * offBlend * pStep;
            }
            c.speed = clamp(c.speed, 0, TOP_SPEED);
            speedRatioP = clamp(c.speed / TOP_SPEED, 0, 1);

            // 2. Track Curvature Sampling (signed rad / scene meter; >0 = right bend)
            var pu0 = ((c.u % 1) + 1) % 1;
            var dsCurv = 14.0;
            var duCurv = Math.min(0.02, dsCurv / trackLength);
            trackCurve.getTangentAt(pu0, aiTanNow);
            trackCurve.getTangentAt((pu0 + duCurv) % 1, aiTanNear);
            var sinTurn = aiTanNow.x * aiTanNear.z - aiTanNow.z * aiTanNear.x;
            var rawKappa = sinTurn / dsCurv;
            var effKappa = Math.tanh(rawKappa * 18.0) / 18.0;

            // 3. Lightweight Bicycle-Model Steering, Lateral Grip, Understeer & Oversteer
            var v = c.speed * CAR_SPEED_SCALE;
            var prevLatVel = c.latVel;
            var pGrip = diff.playerGrip || 1.08;
            var pStab = diff.playerStability || 3.4;
            var pUnder = diff.playerUndersteer !== undefined ? diff.playerUndersteer : 0.58;
            var pOver = diff.playerOversteer !== undefined ? diff.playerOversteer : 0.48;

            // High-speed aero downforce grip matched to true CAR_SPEED_SCALE for balanced 360 km/h cornering
            var baseGripAccel = 32.8 * pGrip * surfaceGrip * (1.0 + 0.62 * speedRatioP * speedRatioP);

            // Ideal bicycle-model yaw rate: omega = (v / L) * tan(steerAngle)
            var idealYawRate = v > 0.25 ? (v / CAR_WHEELBASE) * Math.tan(c.steerAngle) : 0;
            var steerLatDemand = Math.abs(v * idealYawRate);
            var curvLatDemand = Math.abs(v * v * effKappa) * 0.28 * diff.playerCentrifugal;
            var frontGripLimit = baseGripAccel * (c.braking ? 1.07 : 1.0);
            var frontLoad = (steerLatDemand + curvLatDemand * 0.5) / Math.max(1.0, frontGripLimit);

            // Controlled front-tire understeer when exceeding grip limit at high speed or off-track
            var understeerFactor = 1.0;
            if (frontLoad > 0.85) {
              var uExcess = frontLoad - 0.85;
              var sat = 0.85 + uExcess / (1.0 + uExcess * (0.55 + pUnder * 0.95));
              understeerFactor = sat / frontLoad;
            }
            c.understeer = clamp(1.0 - understeerFactor, 0, 1);
            var effectiveYawRate = idealYawRate * understeerFactor;

            // Controlled rear-tire oversteer under heavy braking while cornering, aggressive throttle, or off-track
            var brakeLoad = input.y < -0.15 ? clamp(-input.y, 0, 1) : 0;
            var throttleLoad = input.y > 0.55 ? clamp((input.y - 0.55) / 0.45, 0, 1) : 0;
            var steerNorm = clamp(Math.abs(c.steerAngle) / Math.max(0.08, maxSteer), 0, 1);
            var rearGripFactor = 1.0 - brakeLoad * (0.30 * steerNorm) - throttleLoad * (0.16 * steerNorm);
            if (playerOffTrack) rearGripFactor *= 0.82;
            var rearGripLimit = baseGripAccel * Math.max(0.45, rearGripFactor);
            var rearDemand = Math.abs(v * effectiveYawRate) + curvLatDemand * 1.15;
            var rearExcess = Math.max(0, rearDemand / Math.max(1.0, rearGripLimit) - 0.86);

            // Extra trail-braking rotation kick when braking hard while actively turning at speed
            var trailBrakeKick = (brakeLoad > 0.15 && steerNorm > 0.25 && speedRatioP > 0.28)
              ? brakeLoad * steerNorm * speedRatioP * 0.48
              : 0;
            var turnDir = Math.abs(c.steerAngle) > 0.012 ? Math.sign(c.steerAngle) : Math.sign(c.yawRate || effKappa || 0);
            var targetSlip = 0;
            if (v > 7.5 && (rearExcess > 0 || trailBrakeKick > 0) && turnDir !== 0) {
              targetSlip = turnDir * clamp((rearExcess * 0.24 + trailBrakeKick * 0.22) * pOver, 0, 0.26);
            }
            // Counter-steering smoothly catches and settles rear oversteer
            var slipRecovery = (Math.abs(targetSlip) > Math.abs(c.slipAngle))
              ? 5.2
              : (4.8 + pStab * 0.95 + (isCountering ? 4.0 : 0));
            c.slipAngle = lerp(c.slipAngle, targetSlip, 1 - Math.exp(-slipRecovery * dt));
            if (Math.abs(c.slipAngle) < 0.0005 && targetSlip === 0) c.slipAngle = 0;
            playerSlipping = (Math.abs(c.slipAngle) > 0.06 || c.understeer > 0.42) && c.speed > 0.26;

            // Rotational inertia on yaw rate
            var targetYaw = clamp(effectiveYawRate + c.slipAngle * 1.05 * speedRatioP, -2.2, 2.2);
            c.yawRate = lerp(c.yawRate, targetYaw, 1 - Math.exp(-11.0 * dt));

            // Integrate track-relative car heading angle (radians, >0 = angled right)
            if (v > 0.25) {
              var headingDamp = isReturning
                ? (3.4 + pStab * 1.15) * (0.55 + 0.45 * speedRatioP)
                : lerp(3.2, 4.7, speedRatioP) * (0.76 + 0.12 * pStab);
              if (playerOffTrack) headingDamp *= 0.68;

              c.headingOffset += (c.yawRate - headingDamp * c.headingOffset) * dt;

              // Subtle Easy-mode edge-recovery steering assistance when player is not steering
              if (diff.playerSteerAssist > 0 && isReturning && Math.abs(c.offset) > 4.2) {
                var assistHeading = -Math.sign(c.offset) * clamp((Math.abs(c.offset) - 4.2) * 0.045, 0, 0.16);
                c.headingOffset = lerp(c.headingOffset, assistHeading, 1 - Math.exp(-diff.playerSteerAssist * 6.0 * dt));
              }
              c.headingOffset = clamp(c.headingOffset, -0.45, 0.45);
            } else {
              c.yawRate = lerp(c.yawRate, 0, 1 - Math.exp(-10.0 * dt));
              c.headingOffset = lerp(c.headingOffset, 0, 1 - Math.exp(-6.5 * dt));
              c.slipAngle = lerp(c.slipAngle, 0, 1 - Math.exp(-8.0 * dt));
            }

            // Centrifugal outward push when cornering speed exceeds tire lateral hold threshold
            var centrifugalAccel = effKappa * v * v * 0.22 * diff.playerCentrifugal;
            var gripHold = baseGripAccel * 0.36;
            var excessCentrifugal = Math.max(0, Math.abs(centrifugalAccel) - gripHold);
            var centrifugalLatPush = -Math.sign(centrifugalAccel) * excessCentrifugal * 0.65;

            // 4. Heading-Driven Motion + Lateral Tire Grip & Inertia
            var targetLatVel = v * Math.sin(c.headingOffset) + centrifugalLatPush;
            var slipGripLoss = 1.0 / (1.0 + Math.abs(c.slipAngle) * 2.8);
            var latGripRate = lerp(10.5, 7.8, speedRatioP) * pGrip * surfaceGrip * slipGripLoss;
            c.latVel = lerp(c.latVel, targetLatVel, 1 - Math.exp(-latGripRate * dt));
            c.offset += c.latVel * dt;

            // Smoothed lateral G-force telemetry for body roll & camera banking
            var rawLatAccel = (c.latVel - prevLatVel) / Math.max(0.008, dt) + v * c.yawRate * 0.35;
            c.latG = lerp(c.latG, clamp(rawLatAccel, -42, 42), 1 - Math.exp(-9.5 * dt));

            // Advance along spline using longitudinal component of heading vector
            var vLong = v * Math.cos(c.headingOffset) * (1.0 - Math.abs(c.slipAngle) * 0.28);
            c.u += (vLong * dt) / trackLength;

            // Barrier contact: clamp, absorb lateral momentum, align nose along wall
            if (Math.abs(c.offset) >= BARRIER_LIMIT) {
              var wallSign = Math.sign(c.offset);
              c.offset = wallSign * BARRIER_LIMIT;
              var impactLat = Math.abs(c.latVel);
              if (c.latVel * wallSign > 0) c.latVel = -wallSign * Math.min(2.2, impactLat * 0.22);
              if (c.headingOffset * wallSign > 0) c.headingOffset *= 0.35;
              c.slipAngle *= 0.4;
              if (c.speed > 0.14 && impactLat > 1.2) {
                c.speed *= 0.92;
                camShake = Math.min(0.16, camShake + 0.08 + Math.min(0.06, impactLat * 0.008));
                spawnSparks(c.group.position.x, 0.42, c.group.position.z, 10);
                if (window.RaceAudio) window.RaceAudio.playCollision(0.45);
              }
            }
          } else {
            c.speed = 0;
            c.yawRate = 0;
            c.latVel = 0;
            c.headingOffset = 0;
            c.slipAngle = 0;
            c.latG = 0;
            c.understeer = 0;
            c.offTrack = false;
            c.offTrackBlend = 0;
            c.tyreSlip = 0;
          }

          // 5. Realistic Automatic 10-Speed Gearbox & Close-Ratio RPM Simulation
          // Gear speed bands: G1 0-40, G2 40-75, G3 75-110, G4 110-145, G5 145-180,
          //                   G6 180-215, G7 215-250, G8 250-285, G9 285-325, G10 325-360 km/h
          // Enforces >=1.65s interval between upshifts, 200ms power interruption, 360ms progressive torque recovery
          var thrP = Math.max(0, input.y);
          var brkP = Math.max(0, -input.y);
          if (c.upshiftTimer > 0) c.upshiftTimer = Math.max(0, c.upshiftTimer - dt);
          if (c.downshiftCooldown > 0) c.downshiftCooldown = Math.max(0, c.downshiftCooldown - dt);
          if (c.shiftCutTimer > 0) {
            c.shiftCutTimer = Math.max(0, c.shiftCutTimer - dt);
            if (c.shiftCutTimer === 0) c.shiftRecoverTimer = SHIFT_RECOVER_TIME;
          } else if (c.shiftRecoverTimer > 0) {
            c.shiftRecoverTimer = Math.max(0, c.shiftRecoverTimer - dt);
          }
          if (c.revBlipTimer > 0) c.revBlipTimer = Math.max(0, c.revBlipTimer - dt);
          if (c.paddleUpAnim > 0) c.paddleUpAnim = Math.max(0, c.paddleUpAnim - dt * 5.2);
          if (c.paddleDownAnim > 0) c.paddleDownAnim = Math.max(0, c.paddleDownAnim - dt * 5.2);

          if (state.started && !c.finished) {
            if (c.gear === 0) {
              c.gear = 1;
              c.upshiftTimer = 0.50; // allow crisp natural Gear 1 launch without restricting G1->G2
            }
            var speedKmhNow = c.speed * KMH_PER_SPEED;
            var wheelRpm = computeGearRpm(c.gear, speedKmhNow);

            // RPM-based upshift & anti-hunting hysteresis downshift thresholds
            var upRpmThreshold = 14050 + thrP * 320;
            var entryRpmCur = c.gear >= 2 ? lerp(9200, 11350, (c.gear - 2) / (GEAR_COUNT - 2)) : ENGINE_IDLE_RPM;
            var downHysteresis = brkP > 0.22 ? 380 : 840;
            var downRpmThreshold = Math.max(ENGINE_IDLE_RPM + 1100, entryRpmCur - downHysteresis);

            // Upshift: requires natural RPM build, active throttle, and >=1.65s since previous upshift
            if (c.gear < GEAR_COUNT && wheelRpm >= upRpmThreshold && thrP > 0.12 && c.upshiftTimer <= 0 && speedKmhNow > 32) {
              c.gear++;
              c.upshiftTimer = UPSHIFT_MIN_INTERVAL;
              c.downshiftCooldown = 0.36; // prevent immediate shift-back after upshifting
              c.shiftCutTimer = SHIFT_CUT_DURATION;
              c.shiftRecoverTimer = 0;
              c.revBlipTimer = 0;
              c.paddleUpAnim = 1.0;
              if (window.RaceAudio && window.RaceAudio.playGearShift) {
                window.RaceAudio.playGearShift(true, clamp((c.rpm - ENGINE_IDLE_RPM) / (ENGINE_MAX_RPM - ENGINE_IDLE_RPM), 0.2, 1));
              }
            } else if (c.gear > 1 && wheelRpm <= downRpmThreshold && c.downshiftCooldown <= 0 && c.shiftCutTimer <= 0) {
              // Responsive sequential downshift during braking, damped during coasting
              c.gear--;
              c.downshiftCooldown = brkP > 0.22 ? 0.12 : 0.28;
              c.upshiftTimer = Math.max(c.upshiftTimer, 0.55); // prevent immediate bounce back up
              c.revBlipTimer = 0.13;
              c.paddleDownAnim = 1.0;
              c.shiftCutTimer = 0;
              c.shiftRecoverTimer = 0;
              if (window.RaceAudio && window.RaceAudio.playGearShift) {
                window.RaceAudio.playGearShift(false, clamp((c.rpm - ENGINE_IDLE_RPM) / (ENGINE_MAX_RPM - ENGINE_IDLE_RPM), 0.2, 1));
              }
            }

            // Recompute target RPM for active gear + crisp upshift RPM drop + downshift rev-match blip
            var targetRpm = computeGearRpm(c.gear, speedKmhNow);
            if (c.gear === 1 && speedKmhNow < 20 && thrP > 0.1) {
              targetRpm += thrP * (1.0 - speedKmhNow / 20) * 2600; // launch clutch slip flare
            }
            if (c.offTrack && thrP > 0.35) targetRpm += 650 * thrP;
            if (c.shiftCutTimer > 0) {
              // Noticeable RPM drop during the 100 ms shift cut as engine speed drops to the next gear ratio
              var cutFrac = c.shiftCutTimer / SHIFT_CUT_DURATION;
              targetRpm -= 850 * Math.sin(cutFrac * Math.PI);
            }
            if (c.revBlipTimer > 0) {
              targetRpm += 1750 * Math.sin((c.revBlipTimer / 0.13) * Math.PI);
            }
            targetRpm = clamp(targetRpm, ENGINE_IDLE_RPM, ENGINE_MAX_RPM);

            var rpmRate = c.revBlipTimer > 0 ? 28.0 : (c.shiftCutTimer > 0 ? 22.0 : (c.gear <= 2 && thrP > 0.1 ? 22.0 : (thrP > 0.1 ? 15.0 : 9.0)));
            c.rpm = lerp(c.rpm || ENGINE_IDLE_RPM, targetRpm, 1 - Math.exp(-rpmRate * dt));

            // Combined tyre slip intensity for realistic cornering & heavy-braking tyre squeal
            var brakeSlip = (brkP > 0.18 && speedRatioP > 0.18) ? brkP * clamp((speedRatioP - 0.14) * 1.15, 0, 1) * 0.85 : 0;
            var cornerSlip = (speedRatioP > 0.22)
              ? clamp(Math.abs(c.slipAngle) * 3.8 + c.understeer * 0.65 + Math.max(0, Math.abs(c.latG) - 16) * 0.025, 0, 1)
              : 0;
            c.tyreSlip = clamp(Math.max(brakeSlip, cornerSlip) * (1.0 - c.offTrackBlend * 0.55), 0, 1);
          } else {
            // Grid Neutral idle with interactive countdown revving
            c.gear = 0;
            c.upshiftTimer = 0;
            c.downshiftCooldown = 0;
            c.shiftCutTimer = 0;
            c.shiftRecoverTimer = 0;
            var gridTargetRpm = state.countingDown ? (ENGINE_IDLE_RPM + thrP * 7600) : ENGINE_IDLE_RPM;
            c.rpm = lerp(c.rpm || ENGINE_IDLE_RPM, gridTargetRpm, 1 - Math.exp(-10.0 * dt));
            c.tyreSlip = 0;
          }
        } else {
          updateAICar(c, diff, dt);
          c.u += (c.speed * CAR_SPEED_SCALE * dt) / trackLength;
        }

        if (c.u >= 1) {
          c.u -= 1;
          c.lap++;
          c.lapStartTime = state.raceTime;
          if (c.lap > state.totalLaps) {
            c.finished = true;
            c.finishTime = state.raceTime;
            c.lap = state.totalLaps;
            if (c.driver.player) {
              finishRace(c, '🏁 Finished! ' + fmtTime(c.finishTime) + ' — P' + (raceOrder().indexOf(c) + 1));
            }
          }
        }
      } else {
        // Gentle coast-down after crossing the finish line
        c.speed = lerp(c.speed, 0, 1 - Math.exp(-2.2 * dt));
        if (c.driver.player) {
          c.steerAngle = lerp(c.steerAngle, 0, 1 - Math.exp(-6.0 * dt));
          c.headingOffset = lerp(c.headingOffset, 0, 1 - Math.exp(-4.5 * dt));
          c.slipAngle = lerp(c.slipAngle, 0, 1 - Math.exp(-5.0 * dt));
          c.latVel = lerp(c.latVel, 0, 1 - Math.exp(-5.0 * dt));
          c.latG = lerp(c.latG, 0, 1 - Math.exp(-5.0 * dt));
          c.rpm = lerp(c.rpm || ENGINE_IDLE_RPM, ENGINE_IDLE_RPM, 1 - Math.exp(-3.5 * dt));
          c.tyreSlip = 0;
          if (c.speed < 0.04) c.gear = 0;
        }
        c.u = (c.u + (c.speed * CAR_SPEED_SCALE * dt) / trackLength) % 1;
      }

      var pose = carPoseAt(c.u, c.offset);
      c.group.position.set(pose.x, 0, pose.z);

      var wheelSteer;
      if (c.driver.player) {
        c.steerVisual = c.steerAngle;
        wheelSteer = c.steerAngle;
        // Chassis rotates cleanly with bicycle-model heading + visible oversteer tail slip
        c.group.rotation.y = pose.heading - c.headingOffset - c.slipAngle * 0.72;
        // Subtle stiff-suspension F1 body roll driven by smoothed lateral G-force
        var targetRoll = clamp(c.latG * 0.0018, -0.052, 0.052);
        c.group.rotation.z = lerp(c.group.rotation.z, targetRoll, 1 - Math.exp(-10.0 * dt));
      } else {
        var targetSteer = clamp((c.targetOffset - c.offset) * 0.08, -0.22, 0.22);
        c.steerVisual = lerp(c.steerVisual, targetSteer, 1 - Math.exp(-11.0 * dt));
        wheelSteer = c.steerVisual;
        // Nose (+Z) points along track tangent (pose.heading); turning right decreases rotation.y
        c.group.rotation.y = pose.heading - c.steerVisual;
        c.group.rotation.z = c.steerVisual * 0.16;
      }

      var accelPitch = clamp((c.speed - prevSpeed) * -4.0, -0.048, 0.055);
      c.group.rotation.x = lerp(c.group.rotation.x, accelPitch, 1 - Math.exp(-12.0 * dt)); // accel squat / brake dive

      // Radius-accurate wheel rotation, Ackermann front steering & rotating cockpit steering wheel
      var distStep = c.speed * dt * CAR_SPEED_SCALE;
      for (var w = 0; w < c.wheelSpins.length; w++) {
        var wr = c.wheelSpins[w].userData.radius || 0.36;
        c.wheelSpins[w].rotation.x += distStep / wr;
      }
      for (var s = 0; s < c.steeringPivots.length; s++) {
        var isRight = (s === 0); // x = -0.76 is right front wheel in +Z forward local frame
        var ackermann = (isRight && wheelSteer > 0) || (!isRight && wheelSteer < 0) ? 1.16 : 0.96;
        c.steeringPivots[s].rotation.y = -clamp(wheelSteer * ackermann, -0.54, 0.54);
      }
      if (c.steerWheelPivot) {
        c.steerWheelPivot.rotation.z = clamp(wheelSteer * 2.6, -1.15, 1.15);
      }

      // Active rear-wing DRS flap opens on high-speed straights and snaps shut on braking or cornering
      var drsSteerAbs = c.driver.player ? Math.abs(c.steerAngle) : Math.abs(c.steerVisual);
      var targetDrs = (!c.braking && c.speed > TOP_SPEED * 0.78 && drsSteerAbs < 0.095) ? 1.0 : 0.0;
      c.drsVisual = lerp(c.drsVisual || 0, targetDrs, 1 - Math.exp(-10 * dt));
      if (c.drsFlapPivot) {
        c.drsFlapPivot.rotation.x = -c.drsVisual * 0.36;
      }

      // Brake LEDs flare bright red + subtle glowing carbon brake discs under heavy braking + exhaust heat
      c.brakeMat.emissiveIntensity = c.braking ? 3.2 : 0.24;
      var heatTarget = (c.braking && c.speed > 0.25) ? 1.0 : 0.0;
      c.brakeHeat = lerp(c.brakeHeat || 0, heatTarget, 1 - Math.exp(-(heatTarget > 0 ? 7.0 : 2.5) * dt));
      if (c.brakeDiscMat) {
        c.brakeDiscMat.emissiveIntensity = c.brakeHeat * 2.1;
      }
      if (c.exhaustGlowMat) {
        var thr = clamp(c.speed / TOP_SPEED, 0, 1);
        c.exhaustGlowMat.emissiveIntensity = c.braking ? 0.12 : (0.18 + thr * 0.85);
      }
    });

    handleCollisions(dt);

    // Quality-scaled tyre smoke & off-track dust particles for player car
    if (player && state.started && !player.finished) {
      var pPose = carPoseAt(player.u, player.offset);
      var hx = Math.sin(pPose.heading), hz = Math.cos(pPose.heading);
      var rx = -Math.cos(pPose.heading), rz = Math.sin(pPose.heading);
      var smokeInterval = state.quality === 'low' ? 0.085 : (state.quality === 'medium' ? 0.045 : 0.032);
      var dustInterval = state.quality === 'low' ? 0.095 : (state.quality === 'medium' ? 0.055 : 0.042);

      smokeTimer += dt;
      if ((playerBraking || playerSlipping) && player.speed > 0.14 && smokeTimer > smokeInterval) {
        smokeTimer = 0;
        [-0.72, 0.72].forEach(function (side) {
          spawnPuff(
            pPose.x - hx * 1.15 + rx * side, 0.25, pPose.z - hz * 1.15 + rz * side,
            0xe2e8f0, 0.75,
            -hx * 1.4 + (Math.random() - 0.5) * 0.8, 1.3 + Math.random() * 0.7, -hz * 1.4 + (Math.random() - 0.5) * 0.8,
            0.55
          );
        });
      }

      dustTimer += dt;
      if (playerOffTrack && player.speed > 0.06 && dustTimer > dustInterval) {
        dustTimer = 0;
        [-0.72, 0.72].forEach(function (side) {
          spawnPuff(
            pPose.x - hx * 1.2 + rx * side, 0.22, pPose.z - hz * 1.2 + rz * side,
            0xc49a6c, 0.85,
            -hx * 1.8 + (Math.random() - 0.5) * 1.2, 1.6 + Math.random() * 0.9, -hz * 1.8 + (Math.random() - 0.5) * 1.2,
            0.65
          );
        });
      }
    }

    // Animated waving checkered flag + nearby trackside flags (30Hz, distance-culled)
    var flagClock = state.raceTime || performance.now() * 0.001;
    if (renderFrameTick % 2 === 0 && player) {
      var plX = player.group.position.x, plZ = player.group.position.z;
      if (finishFlag) {
        var fdx = finishFlag.parent ? (plX - finishFlag.parent.position.x) : 0;
        var fdz = finishFlag.parent ? (plZ - finishFlag.parent.position.z) : 0;
        if (state.finished || (fdx * fdx + fdz * fdz) < 22500) {
          var posAttr = finishFlag.geometry.attributes.position;
          var baseArr = finishFlag.userData.basePos;
          var waveAmp = state.finished ? 0.22 : 0.08;
          var waveFreq = state.finished ? 9 : 4;
          for (var k = 0; k < posAttr.count; k++) {
            var bx = baseArr[k * 3];
            var bz = baseArr[k * 3 + 2];
            var edgeWeight = (bx + 1.15) / 2.3;
            posAttr.setZ(k, bz + Math.sin(flagClock * waveFreq + bx * 2.4) * waveAmp * edgeWeight);
          }
          posAttr.needsUpdate = true;
        }
      }

      for (var tf = 0; tf < trackFlags.length; tf++) {
        var fl = trackFlags[tf];
        var tdx = plX - fl.position.x, tdz = plZ - fl.position.z;
        if ((tdx * tdx + tdz * tdz) > 19600) continue;
        var fAttr = fl.geometry.attributes.position;
        var fBase = fl.userData.basePos;
        var fPhase = fl.userData.phase || 0;
        for (var fk = 0; fk < fAttr.count; fk++) {
          var fbx = fBase[fk * 3];
          var fbz = fBase[fk * 3 + 2];
          var fw = (fbx + 0.875) / 1.75;
          fAttr.setZ(fk, fbz + Math.sin(flagClock * 4.8 + fPhase + fbx * 2.5) * 0.12 * fw);
        }
        fAttr.needsUpdate = true;
      }
    }

    // Wind sway on vegetation & gentle cloud drift across sky
    if (window.NaturalEnv && window.NaturalEnv.update) {
      window.NaturalEnv.update(dt, flagClock);
    }
    for (var cl = 0; cl < cloudGroups.length; cl++) {
      var cg = cloudGroups[cl];
      cg.group.position.x += cg.speed * dt;
      if (cg.group.position.x > 720) cg.group.position.x = -720;
    }

    // Keep directional sun shadow window centered near player across extended circuits
    if (sunLight && player) {
      var sOff = (window.NaturalEnv && window.NaturalEnv.SUN_OFFSET) || { x: 155, y: 112, z: 105 };
      sunLight.position.set(player.group.position.x + sOff.x, sOff.y, player.group.position.z + sOff.z);
      sunLight.target.position.set(player.group.position.x, 0, player.group.position.z);
    }

    // Compute live race order ONCE per frame (shared by overtake cheer detection & HUD)
    var liveOrder = raceOrder();

    // Distance-based spectator excitement + overtake/start/finish synchronized cheering
    var crowdLevel = 0;
    crowdSurge = Math.max(0, crowdSurge - dt * 0.34);
    if (player && state.started && !state.finished && state.raceTime > 2.0) {
      var curPos = liveOrder.indexOf(player) + 1;
      if (lastPlayerPos > 0 && curPos < lastPlayerPos && (state.raceTime - lastOvertakeAt) > 2.2) {
        lastOvertakeAt = state.raceTime;
        crowdSurge = Math.max(crowdSurge, 0.85);
        if (window.RaceAudio && window.RaceAudio.triggerCrowdCheer) {
          window.RaceAudio.triggerCrowdCheer(0.82);
        }
      }
      lastPlayerPos = curPos;
    }
    if (player && crowdZones.length) {
      var minDist = Infinity;
      for (var cz = 0; cz < crowdZones.length; cz++) {
        var dx = player.group.position.x - crowdZones[cz].x;
        var dz = player.group.position.z - crowdZones[cz].z;
        var d = Math.hypot(dx, dz);
        if (d < minDist) minDist = d;
      }
      var proximity = clamp(1 - minDist / 145, 0, 1);
      var speedBoost = clamp((player.speed / TOP_SPEED) * 0.25, 0, 0.25);
      var activeExcite = clamp(proximity * (0.78 + speedBoost) + crowdSurge * 0.65, 0, 1);
      crowdLevel = state.finished ? 1.0 : (state.started ? activeExcite : (state.countingDown ? 0.38 : 0.12));
    }
    updateSpectators(flagClock, crowdLevel, false);

    updateParticles(dt);

    // Web Audio continuous update (synchronized with physics, gearbox RPM, tyre slip & spatialized AI cars)
    if (window.RaceAudio && player) {
      window.RaceAudio.setCrowdLevel(crowdLevel);
      _audioPayload.speedRatio    = clamp(player.speed / TOP_SPEED, 0, 1.1);
      _audioPayload.rpm           = player.rpm || ENGINE_IDLE_RPM;
      _audioPayload.maxRpm        = ENGINE_MAX_RPM;
      _audioPayload.gear          = player.gear || 0;
      _audioPayload.throttle      = Math.max(0, input.y);
      _audioPayload.braking       = playerBraking;
      _audioPayload.offTrackBlend = player.offTrackBlend || 0;
      _audioPayload.tyreSlip      = player.tyreSlip || 0;
      _audioPayload.raceActive    = state.started && !state.finished;
      _audioPayload.inRaceView    = state.inRaceView;
      _audioPayload.countingDown  = state.countingDown;
      _audioPayload.revBlip       = player.revBlipTimer > 0 ? (player.revBlipTimer / 0.13) : 0;
      window.RaceAudio.update(_audioPayload);

      // Spatialized AI opponent audio: top-3 closest active AI cars within 120 m (Stereo Pan + Doppler)
      if (window.RaceAudio.updateAIOpponents) {
        _aiAudioOut.length = 0;
        if (state.inRaceView && state.started && !state.finished) {
          var pX = player.group.position.x, pZ = player.group.position.z;
          var pPoseA = carPoseAt(player.u, player.offset);
          var vPx = Math.sin(pPoseA.heading) * player.speed * CAR_SPEED_SCALE;
          var vPz = Math.cos(pPoseA.heading) * player.speed * CAR_SPEED_SCALE;
          // Camera/listener right vector: F x Up = (-cos(camHeading), 0, sin(camHeading))
          var rX = -Math.cos(camHeading), rZ = Math.sin(camHeading);
          var listA = activeCars();
          var slotCount = 0;

          for (var ai = 0; ai < listA.length; ai++) {
            var ac = listA[ai];
            if (ac.driver.player || ac.finished) continue;
            var adx = ac.group.position.x - pX;
            var adz = ac.group.position.z - pZ;
            var distSq = adx * adx + adz * adz;
            if (distSq > 14400) continue; // > 120 m cutoff
            var adist = Math.sqrt(distSq) || 0.1;

            // Maintain sorted top-3 nearest slots with zero allocations
            var insertAt = -1;
            if (slotCount < 3) {
              insertAt = slotCount++;
            } else if (adist < _aiAudioSlots[2].dist) {
              insertAt = 2;
            }
            if (insertAt >= 0) {
              var aPose = carPoseAt(ac.u, ac.offset, _poseOutB);
              var vAx = Math.sin(aPose.heading) * ac.speed * CAR_SPEED_SCALE;
              var vAz = Math.cos(aPose.heading) * ac.speed * CAR_SPEED_SCALE;
              var ux = adx / adist, uz = adz / adist;
              // Closing speed > 0 when approaching listener -> Doppler > 1 (pitch UP)
              var closing = (vPx - vAx) * ux + (vPz - vAz) * uz;
              var doppler = clamp(343.0 / Math.max(120.0, 343.0 - closing * 1.45), 0.72, 1.38);
              var pan = clamp((adx * rX + adz * rZ) / (adist + 6.5), -0.92, 0.92);

              var slot = _aiAudioSlots[insertAt];
              slot.dist = adist;
              slot.pan = pan;
              slot.doppler = doppler;
              slot.speedRatio = clamp(ac.speed / TOP_SPEED, 0, 1.05);

              // Bubble into distance order (at most 2 swaps)
              while (insertAt > 0 && _aiAudioSlots[insertAt].dist < _aiAudioSlots[insertAt - 1].dist) {
                var tmp = _aiAudioSlots[insertAt - 1];
                _aiAudioSlots[insertAt - 1] = _aiAudioSlots[insertAt];
                _aiAudioSlots[insertAt] = tmp;
                insertAt--;
              }
            }
          }
          for (var si = 0; si < slotCount; si++) _aiAudioOut.push(_aiAudioSlots[si]);
        }
        window.RaceAudio.updateAIOpponents(_aiAudioOut);
      }
    }

    // Closer, smoother racing camera with upgraded First-Person F1 Cockpit View
    syncCockpitVisibility();
    var speedRatio = player ? clamp(player.speed / TOP_SPEED, 0, 1) : 0;
    if (player) {
      var pose = carPoseAt(player.u, player.offset);
      var fhx = Math.sin(pose.heading), fhz = Math.cos(pose.heading);
      var desiredFov = 64;
      var targetBank = 0;
      var isCockpitActive = (!state.countingDown && state.cameraMode === 'cockpit');

      if (state.countingDown) {
        countdownElapsed += dt;
        var sweepT = clamp(countdownElapsed / 3.4, 0, 1);
        var ang = lerp(Math.PI * 0.65, 0, sweepT * sweepT * (3 - 2 * sweepT));
        var dist = lerp(13.5, 5.5, sweepT);
        var rx = Math.sin(pose.heading + ang), rz = Math.cos(pose.heading + ang);
        camHeading = lerpAngle(camHeading, pose.heading, 1 - Math.exp(-8.0 * dt));
        _desiredPos.set(pose.x - rx * dist, lerp(4.8, 2.48, sweepT), pose.z - rz * dist);
        _desiredLook.set(pose.x + fhx * lerp(4, 11.5, sweepT), lerp(1.75, 1.02, sweepT), pose.z + fhz * lerp(4, 11.5, sweepT));
        desiredFov = lerp(54, 58, sweepT);
      } else if (isCockpitActive) {
        // Animate sculpted 3D steering wheel, racing gloves, articulated forearms, paddles & OLED dashboard
        if (cockpitRig) {
          cockpitRig.wheelPivot.rotation.z = clamp(player.steerAngle * 2.55, -1.18, 1.18);
          var upPull = Math.sin(clamp(player.paddleUpAnim || 0, 0, 1) * Math.PI);
          var dnPull = Math.sin(clamp(player.paddleDownAnim || 0, 0, 1) * Math.PI);
          cockpitRig.paddleUpPivot.rotation.y = -upPull * 0.34;
          cockpitRig.paddleDownPivot.rotation.y = dnPull * 0.34;
          if (cockpitRig.fingerShiftPivots && cockpitRig.fingerShiftPivots.length >= 2) {
            cockpitRig.fingerShiftPivots[0].rotation.y = dnPull * 0.30;  // Left hand downshift finger
            cockpitRig.fingerShiftPivots[1].rotation.y = -upPull * 0.30; // Right hand upshift finger
          }

          // Subtle realistic cockpit vibration driven by acceleration, high speed, slip & off-track rumble
          var accelVib = (state.started && input.y > 0.25 && speedRatio < 0.45) ? 0.0018 * input.y : 0;
          var speedVib = state.started ? (speedRatio * speedRatio * 0.0024) : 0.0004;
          var roughVib = (player.offTrackBlend || 0) * 0.0065 * speedRatio + (player.tyreSlip || 0) * 0.0028;
          var vibAmp = accelVib + speedVib + roughVib;
          cockpitVibPhase += dt * (28.0 + speedRatio * 34.0);
          var wVibX = Math.sin(cockpitVibPhase * 1.3) * vibAmp * 0.45;
          var wVibY = Math.cos(cockpitVibPhase * 1.9) * vibAmp * 0.65;
          cockpitRig.wheelMount.position.set(wVibX, 0.748 + wVibY, 0.680);

          // Articulate forearms dynamically from rotating gloved wrists back to seated driver shoulders
          cockpitRig.wheelMount.updateMatrixWorld(true);
          if (cockpitRig.forearmMeshes && cockpitRig.wristAnchors) {
            for (var ai2 = 0; ai2 < cockpitRig.forearmMeshes.length; ai2++) {
              var fa = cockpitRig.forearmMeshes[ai2];
              var wa = cockpitRig.wristAnchors[ai2];
              wa.obj.getWorldPosition(_armWristLocal);
              cockpitRig.group.worldToLocal(_armWristLocal);
              _armShoulderLocal.copy(fa.shoulder);
              _armDir.subVectors(_armWristLocal, _armShoulderLocal);
              var armLen = Math.max(0.12, _armDir.length());
              _armMid.addVectors(_armShoulderLocal, _armWristLocal).multiplyScalar(0.5);
              fa.mesh.position.copy(_armMid);
              fa.mesh.scale.set(1, armLen, 1);
              _armDir.normalize();
              fa.mesh.quaternion.setFromUnitVectors(_armUp, _armDir);
            }
          }

          updateCockpitDashboard(liveOrder, flagClock);
        }

        // Seated driver eye-level local transform (natural horizon, clear track & apexes, nose, front tyres, halo & wheel)
        player.group.updateMatrixWorld();
        var eyeVibX = Math.sin(cockpitVibPhase * 1.1) * (speedRatio * speedRatio * 0.0022 + (player.offTrackBlend || 0) * 0.007);
        var eyeVibY = Math.cos(cockpitVibPhase * 1.7) * (speedRatio * speedRatio * 0.0028 + (player.offTrackBlend || 0) * 0.008 + (input.y > 0.3 && speedRatio < 0.35 ? 0.0014 : 0));
        _cockpitEye.set(eyeVibX, 0.955 + eyeVibY, 0.14);
        _cockpitEye.applyMatrix4(player.group.matrixWorld);

        // Subtle apex look-into-turn anticipation while keeping steering wheel centered and readable
        var apexLookX = clamp(-player.steerAngle * 0.95, -0.45, 0.45);
        _cockpitLook.set(apexLookX, 0.76 + eyeVibY * 0.4, 18.0);
        _cockpitLook.applyMatrix4(player.group.matrixWorld);

        camPos.copy(_cockpitEye);
        camLook.copy(_cockpitLook);
        camHeading = pose.heading - player.headingOffset;
        desiredFov = 58 + speedRatio * 6;
        targetBank = clamp(player.latG * 0.0014, -0.040, 0.040);
      } else if (state.cameraMode === 'orbit') {
        var ot = state.raceTime * 0.22;
        camHeading = pose.heading;
        _desiredPos.set(pose.x + Math.cos(ot) * 20, 11.5, pose.z + Math.sin(ot) * 20);
        _desiredLook.set(pose.x, 0.9, pose.z);
        desiredFov = 60;
      } else {
        // Closer (~25%), lower & smooth corner-tracking chase camera
        var targetCamHeading = pose.heading - player.headingOffset * 0.36;
        camHeading = lerpAngle(camHeading, targetCamHeading, 1 - Math.exp(-7.6 * dt));
        var chx = Math.sin(camHeading), chz = Math.cos(camHeading);
        var lookHeading = lerpAngle(camHeading, pose.heading - player.headingOffset * 0.52, 0.55);
        var lhx = Math.sin(lookHeading), lhz = Math.cos(lookHeading);
        var chaseDist = 5.5 - speedRatio * 0.45;
        var chaseH = 2.48 - speedRatio * 0.14;
        _desiredPos.set(pose.x - chx * chaseDist, chaseH, pose.z - chz * chaseDist);
        _desiredLook.set(pose.x + lhx * 11.5, 1.02, pose.z + lhz * 11.5);
        desiredFov = 58 + speedRatio * 8;
        targetBank = clamp(player.latG * 0.0022, -0.068, 0.068);
      }

      if (!isCockpitActive) {
        var posRate = state.countingDown ? 8.5 : 11.8;
        var lookRate = state.countingDown ? 9.5 : 13.5;
        camPos.lerp(_desiredPos, 1 - Math.exp(-posRate * dt));
        camLook.lerp(_desiredLook, 1 - Math.exp(-lookRate * dt));
      }
      camBank = lerp(camBank, targetBank, 1 - Math.exp(-7.2 * dt));

      if (Math.abs(desiredFov - camera.fov) > 0.01) {
        camera.fov = lerp(camera.fov, desiredFov, 1 - Math.exp(-6.0 * dt));
        camera.updateProjectionMatrix();
      }

      camera.position.copy(camPos);
      if (camShake > 0.003) {
        camShakePhase += dt * 44.0;
        var sx = Math.sin(camShakePhase) * camShake * 0.55;
        var sy = Math.cos(camShakePhase * 1.37) * camShake * 0.32;
        var sz = Math.sin(camShakePhase * 0.83 + 1.1) * camShake * 0.55;
        camera.position.x += sx;
        camera.position.y += sy;
        camera.position.z += sz;
        camShake = lerp(camShake, 0, 1 - Math.exp(-14.0 * dt));
      } else {
        camShake = 0;
      }
      camera.lookAt(camLook);
      if (Math.abs(camBank) > 0.0005) {
        camera.rotateZ(-camBank);
      }
    }

    // Sync high-speed radial speed-lines overlay (dirty-checked cached node)
    if (hudEls && hudEls.speedLines) {
      var lineAlpha = (state.started && speedRatio > 0.68) ? ((speedRatio - 0.68) / 0.32) * 0.52 : 0;
      var lineStr = lineAlpha.toFixed(2);
      if (lastHud.lineAlpha !== lineStr) {
        hudEls.speedLines.style.opacity = lineStr;
        lastHud.lineAlpha = lineStr;
      }
    }

    if (Math.floor(state.raceTime * 2) !== Math.floor((state.raceTime - dt) * 2)) {
      buildBoard();
    }
    updateHUD(liveOrder);
    if (renderFrameTick % 2 === 0) drawMinimap();

    // Optimized 4-tap radial motion blur at genuine high speeds (Medium / High quality)
    var blurAmt = (state.quality !== 'low' && state.started && speedRatio > 0.62 && postTarget && postMaterial)
      ? ((speedRatio - 0.62) / 0.38) * 0.0095
      : 0;
    if (blurAmt > 0.0005) {
      renderer.setRenderTarget(postTarget);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      postMaterial.uniforms.uBlur.value = blurAmt;
      renderer.render(postScene, postCamera);
    } else {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    }
  }

  // ---------- Wire Up Page Controls ----------
  document.addEventListener('DOMContentLoaded', function () {
    if (typeof THREE === 'undefined') {
      var el = $('race-error'); if (el) el.style.display = 'block';
      return;
    }
    init(); bindJoystick(); bindKeyboard();

    var start = $('btn-start'); if (start) start.addEventListener('click', startRace);
    var trk = $('track-select');
    if (trk) trk.addEventListener('change', function () { selectTrack(trk.value); });

    var q = $('quality'); if (q) q.addEventListener('change', function () { applyQuality(q.value); });
    var cam = $('camera-mode'); if (cam) cam.addEventListener('change', function () { state.cameraMode = cam.value; });

    var fullscreenListeners = [];
    function getFullscreenEl() {
      return document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement || null;
    }
    function isFullscreen() {
      return !!getFullscreenEl();
    }
    function isFullscreenSupported() {
      var rootEl = document.documentElement;
      if (!rootEl) return false;
      var hasMethod = !!(rootEl.requestFullscreen || rootEl.webkitRequestFullscreen || rootEl.mozRequestFullScreen || rootEl.msRequestFullscreen);
      var enabledFlag = (document.fullscreenEnabled !== false) &&
        (document.webkitFullscreenEnabled !== false) &&
        (document.mozFullScreenEnabled !== false) &&
        (document.msFullscreenEnabled !== false);
      return hasMethod && enabledFlag;
    }
    function syncFullscreenUI() {
      var active = isFullscreen();
      var supported = isFullscreenSupported();
      var btn = $('btn-fullscreen');
      if (btn) {
        btn.textContent = active ? '⛶ Exit Fullscreen' : '⛶ Fullscreen';
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        btn.disabled = !supported && !active;
      }
      var toggle = $('set-fullscreen');
      if (toggle) {
        toggle.checked = active;
        toggle.setAttribute('aria-checked', active ? 'true' : 'false');
        toggle.disabled = !supported && !active;
      }
    }
    function setFullscreen(enable, onResult) {
      var active = isFullscreen();
      var want = !!enable;
      if (want === active) {
        syncFullscreenUI();
        if (typeof onResult === 'function') onResult(active);
        return active;
      }
      if (want && !isFullscreenSupported()) {
        syncFullscreenUI();
        if (typeof onResult === 'function') onResult(false);
        return false;
      }
      try {
        var req = null;
        if (want) {
          // Target documentElement (root) so intro, menus, settings, garages & race views stay fullscreen together
          var rootEl = document.documentElement;
          if (rootEl.requestFullscreen) req = rootEl.requestFullscreen();
          else if (rootEl.webkitRequestFullscreen) req = rootEl.webkitRequestFullscreen();
          else if (rootEl.mozRequestFullScreen) req = rootEl.mozRequestFullScreen();
          else if (rootEl.msRequestFullscreen) req = rootEl.msRequestFullscreen();
        } else {
          if (document.exitFullscreen) req = document.exitFullscreen();
          else if (document.webkitExitFullscreen) req = document.webkitExitFullscreen();
          else if (document.mozCancelFullScreen) req = document.mozCancelFullScreen();
          else if (document.msExitFullscreen) req = document.msExitFullscreen();
        }
        if (req && typeof req.then === 'function') {
          req.then(function () {
            syncFullscreenUI();
            if (typeof onResult === 'function') onResult(isFullscreen());
          }).catch(function () {
            syncFullscreenUI();
            if (typeof onResult === 'function') onResult(isFullscreen());
          });
        } else {
          syncFullscreenUI();
          if (typeof onResult === 'function') onResult(isFullscreen());
        }
        return true;
      } catch (err) {
        syncFullscreenUI();
        if (typeof onResult === 'function') onResult(false);
        return false;
      }
    }
    function toggleFullscreen() {
      setFullscreen(!isFullscreen());
    }
    function onFullscreenChange(cb) {
      if (typeof cb === 'function' && fullscreenListeners.indexOf(cb) === -1) {
        fullscreenListeners.push(cb);
      }
    }

    var fs = $('btn-fullscreen');
    if (fs) fs.addEventListener('click', function () {
      if (window.RaceAudio) window.RaceAudio.playClick();
      toggleFullscreen();
    });

    // Single authoritative fullscreenchange listener (syncs Pause button, Settings toggle, canvas, intro & menus)
    ['fullscreenchange', 'webkitfullscreenchange', 'mozfullscreenchange', 'MSFullscreenChange'].forEach(function (ev) {
      document.addEventListener(ev, function () {
        var active = isFullscreen();
        syncFullscreenUI();
        var notifyResize = function () {
          onResize();
          for (var i = 0; i < fullscreenListeners.length; i++) fullscreenListeners[i](active);
        };
        requestAnimationFrame(notifyResize);
        setTimeout(notifyResize, 80);
        setTimeout(notifyResize, 220);
      });
    });
    syncFullscreenUI();

    window.F1Race = {
      start: startRace,
      startIntro: startIntro,
      stopIntro: stopIntro,
      shutdown: shutdownEngine,
      selectTrack: selectTrack,
      setDifficulty: setDifficulty,
      setPlayerColor: setPlayerColor,
      setPlayerConfig: setPlayerConfig,
      setPlayerProfile: setPlayerProfile,
      setInRaceView: setInRaceView,
      setPaused: setPaused,
      setTotalLaps: function (n) { state.totalLaps = parseInt(n, 10) || 3; buildBoard(); updateHUD(); },
      setCameraMode: function (m) {
        state.cameraMode = m;
        var c = $('camera-mode'); if (c) c.value = m;
        syncCockpitVisibility();
      },
      getCockpitState: function () {
        if (!cockpitRig || !player) return null;
        return {
          visible: !!cockpitRig.group.visible,
          wheelRotZ: +cockpitRig.wheelPivot.rotation.z.toFixed(4),
          paddleUpRotY: +cockpitRig.paddleUpPivot.rotation.y.toFixed(4),
          paddleDownRotY: +cockpitRig.paddleDownPivot.rotation.y.toFixed(4),
          hudHidden: cockpitHudActive,
          dashKey: cockpitLastDashKey,
          helmetHidden: player.helmet ? !player.helmet.visible : false
        };
      },
      setQuality: applyQuality,
      buildCar: buildCar,
      buildDriverAvatar: buildDriverAvatar,
      disposeGroupResources: disposeGroupResources,
      applyEnvironmentMap: applyEnvironmentMap,
      getTracks: function () { return TRACKS; },
      getTrackPreviewPoints: getTrackPreviewPoints,
      isFullscreen: isFullscreen,
      isFullscreenSupported: isFullscreenSupported,
      setFullscreen: setFullscreen,
      toggleFullscreen: toggleFullscreen,
      syncFullscreenUI: syncFullscreenUI,
      onFullscreenChange: onFullscreenChange,
      onResize: onResize,
      getVehicleTelemetry: function () {
        if (!player) return null;
        return {
          speed: +player.speed.toFixed(4),
          speedKmh: Math.min(MAX_KMH, Math.round(player.speed * KMH_PER_SPEED)),
          gear: player.gear || 0,
          rpm: Math.round(player.rpm || ENGINE_IDLE_RPM),
          tyreSlip: +(player.tyreSlip || 0).toFixed(3),
          offTrackBlend: +(player.offTrackBlend || 0).toFixed(3),
          steerAngle: +player.steerAngle.toFixed(4),
          maxSteer: +player.maxSteer.toFixed(4),
          headingOffset: +player.headingOffset.toFixed(4),
          yawRate: +player.yawRate.toFixed(4),
          latVel: +player.latVel.toFixed(3),
          slipAngle: +player.slipAngle.toFixed(4),
          latG: +player.latG.toFixed(2),
          understeer: +player.understeer.toFixed(3),
          offset: +player.offset.toFixed(3),
          offTrack: !!player.offTrack,
          braking: !!player.braking,
          wheelRotY: player.steeringPivots && player.steeringPivots[0] ? +player.steeringPivots[0].rotation.y.toFixed(4) : 0,
          camHeading: +camHeading.toFixed(4),
          camBank: +camBank.toFixed(4),
          difficulty: state.difficulty
        };
      },
      getPerfStats: function () {
        return {
          fps: state.fps,
          quality: state.quality,
          trackId: state.trackId,
          drawCalls: renderer ? renderer.info.render.calls : 0,
          triangles: renderer ? renderer.info.render.triangles : 0,
          pixelRatio: renderer ? renderer.getPixelRatio() : 1,
          adaptiveScale: +adaptiveScale.toFixed(2),
          resolution: renderer ? (renderer.domElement.width + 'x' + renderer.domElement.height) : '0x0'
        };
      },
      state: state
    };
  });
})();
