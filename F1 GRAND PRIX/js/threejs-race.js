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

  var TOP_SPEED = 0.96;
  var TRACK_HALF_WIDTH = 10.0;
  var OFF_TRACK_EDGE = 9.0;
  var BARRIER_LIMIT = 11.4;

  var DIFFICULTIES = {
    easy: {
      label: 'Easy',
      aiTopFactor: 0.72,
      aiCornerGrip: 0.84,
      aiCornerFloor: 0.54,
      aiAccel: 0.011,
      aiBrake: 0.024,
      aiReaction: 0.055,
      aiAggression: 0.35,
      aiLineSkill: 0.38,
      aiDefense: 0.25,
      playerBrakeMult: 1.18,
      playerGrassDrag: 0.0022,
      playerSteerAssist: 0.18,
      playerCentrifugal: 0.22
    },
    medium: {
      label: 'Medium',
      aiTopFactor: 0.925,
      aiCornerGrip: 1.18,
      aiCornerFloor: 0.75,
      aiAccel: 0.0175,
      aiBrake: 0.040,
      aiReaction: 0.105,
      aiAggression: 0.70,
      aiLineSkill: 0.78,
      aiDefense: 0.62,
      playerBrakeMult: 1.05,
      playerGrassDrag: 0.0038,
      playerSteerAssist: 0.04,
      playerCentrifugal: 0.75
    },
    hard: {
      label: 'Hard',
      aiTopFactor: 0.998,
      aiCornerGrip: 1.54,
      aiCornerFloor: 0.85,
      aiAccel: 0.024,
      aiBrake: 0.056,
      aiReaction: 0.155,
      aiAggression: 0.96,
      aiLineSkill: 1.0,
      aiDefense: 0.94,
      playerBrakeMult: 1.00,
      playerGrassDrag: 0.0052,
      playerSteerAssist: 0.0,
      playerCentrifugal: 1.70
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
  var specTorsoInst = null;
  var specHeadInst = null;
  var specCapInst = null;
  var specArmLInst = null;
  var specArmRInst = null;
  var specFlagInst = null;
  var MAX_SPECTATORS = 220;
  var MAX_SPEC_FLAGS = 48;
  var countdownTimers = [];
  var cars = [];
  var player = null;
  var keys = {};
  var joy = { x: 0, y: 0, active: false, sx: 0, sy: 0, tx: 0, ty: 0 };
  var clock = null;
  var minimapCtx = null;

  // Camera smoothing + collision shake
  var camPos = new THREE.Vector3(0, 10, -110);
  var camLook = new THREE.Vector3(0, 1, -90);
  var camShake = 0;
  var camBank = 0;

  // Reusable scratch vectors (zero per-frame GC allocations)
  var _posePt = new THREE.Vector3();
  var _poseTan = new THREE.Vector3();
  var _desiredPos = new THREE.Vector3();
  var _desiredLook = new THREE.Vector3();
  var _minimapPt = new THREE.Vector3();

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

  function carPoseAt(u, lateral) {
    var uu = ((u % 1) + 1) % 1;
    trackCurve.getPointAt(uu, _posePt);
    trackCurve.getTangentAt(uu, _poseTan);
    var nx = -_poseTan.z, nz = _poseTan.x, len = Math.hypot(nx, nz) || 1; nx /= len; nz /= len;
    return {
      x: _posePt.x + nx * lateral, z: _posePt.z + nz * lateral,
      heading: Math.atan2(_poseTan.x, _poseTan.z)
    };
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

  // ---------- Procedural Number & Decal Textures ----------
  var numberTexCache = {};
  function getNumberTexture(num, bgHex) {
    var label = String(num || 1);
    var key = label + '_' + bgHex;
    if (numberTexCache[key]) return numberTexCache[key];
    var cv = document.createElement('canvas');
    cv.width = 128; cv.height = 128;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = cssColor(bgHex);
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(64, 64, 52, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#111318';
    ctx.stroke();
    ctx.fillStyle = '#0b0e14';
    ctx.font = '900 58px system-ui, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 64, 68);
    var tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    numberTexCache[key] = tex;
    return tex;
  }

  // ---------- Low-Poly 3D Driver Avatar Builder ----------
  function buildDriverAvatar(avatarId, helmetHex, suitHex, num) {
    var g = new THREE.Group();
    var suitColor = suitHex !== undefined ? Number(suitHex) : 0x1e2432;
    var helmColor = helmetHex !== undefined ? Number(helmetHex) : 0xffffff;
    var accentColor = 0xe10600;
    var visorColor = 0x0b1220;
    if (avatarId === 'carbon') { suitColor = 0x11151f; accentColor = 0x22d3ee; visorColor = 0x1e3a8a; }
    else if (avatarId === 'neon') { suitColor = 0x1a1033; accentColor = 0x22c55e; visorColor = 0x0f766e; }
    else if (avatarId === 'champion') { suitColor = 0x271d08; accentColor = 0xffd700; visorColor = 0x713f12; }

    var GlossMat = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
    var suitMat = new THREE.MeshStandardMaterial({ color: suitColor, roughness: 0.65 });
    var trimMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.4, metalness: 0.35 });
    var helmMat = new GlossMat({ color: helmColor, roughness: 0.16, metalness: 0.25, clearcoat: 0.95, envMapIntensity: 1.3 });
    var visorMat = new GlossMat({ color: visorColor, roughness: 0.08, metalness: 0.92, clearcoat: 1.0 });

    // Race suit shoulders & torso
    var torso = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 0.56), suitMat);
    torso.position.set(0, 0.36, 0); torso.castShadow = true; g.add(torso);
    var shoulderStripe = new THREE.Mesh(new THREE.BoxGeometry(1.19, 0.12, 0.28), trimMat);
    shoulderStripe.position.set(0, 0.66, 0); g.add(shoulderStripe);
    var collar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.18, 12), trimMat);
    collar.position.set(0, 0.78, 0); g.add(collar);

    // Chest number plate
    var numPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.42),
      new THREE.MeshStandardMaterial({ map: getNumberTexture(num || 7, accentColor), roughness: 0.4 })
    );
    numPlate.position.set(0, 0.36, 0.285);
    g.add(numPlate);

    // Helmet, visor & aero crest
    var helmet = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 14), helmMat);
    helmet.position.set(0, 1.15, 0); helmet.castShadow = true; g.add(helmet);
    var chin = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.18, 0.34), helmMat);
    chin.position.set(0, 0.98, 0.16); g.add(chin);
    var visor = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.26), visorMat);
    visor.position.set(0, 1.16, 0.25); g.add(visor);
    var crest = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.52), trimMat);
    crest.position.set(0, 1.50, -0.05); g.add(crest);
    if (avatarId === 'neon' || avatarId === 'champion') {
      var wing = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.05, 0.16), trimMat);
      wing.position.set(0, 1.44, -0.26); wing.rotation.x = 0.25; g.add(wing);
    }
    return g;
  }
  function getContactShadowTexture() {
    if (shadowTex) return shadowTex;
    var cv = document.createElement('canvas');
    cv.width = 128; cv.height = 256;
    var ctx = cv.getContext('2d');
    var grad = ctx.createRadialGradient(64, 128, 12, 64, 128, 62);
    grad.addColorStop(0.0, 'rgba(4, 6, 10, 0.72)');
    grad.addColorStop(0.55, 'rgba(4, 6, 10, 0.36)');
    grad.addColorStop(1.0, 'rgba(4, 6, 10, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 256);
    shadowTex = new THREE.CanvasTexture(cv);
    return shadowTex;
  }

  function getSharedCarGeos() {
    if (sharedCarGeos) return sharedCarGeos;
    var mark = function (geo) { geo.userData.sharedGeo = true; return geo; };

    // Swept aerodynamic sidepod profile (length along Z when extruded + rotated)
    var podShape = new THREE.Shape();
    podShape.moveTo(0, 0);
    podShape.lineTo(0.42, 0.02);
    podShape.quadraticCurveTo(0.46, 0.24, 0.34, 0.28);
    podShape.lineTo(0.04, 0.30);
    podShape.lineTo(0, 0.06);
    podShape.closePath();
    var sidepodGeo = mark(new THREE.ExtrudeGeometry(podShape, {
      depth: 1.48, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 2, curveSegments: 6
    }));

    // Sculpted monocoque upper cowling profile
    var bodyShape = new THREE.Shape();
    bodyShape.moveTo(-0.41, 0);
    bodyShape.lineTo(0.41, 0);
    bodyShape.lineTo(0.35, 0.24);
    bodyShape.quadraticCurveTo(0, 0.34, -0.35, 0.24);
    bodyShape.closePath();
    var bodyGeo = mark(new THREE.ExtrudeGeometry(bodyShape, {
      depth: 2.52, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 6
    }));

    // Tapered airfoil wing profile for swept spoilers
    var wingShape = new THREE.Shape();
    wingShape.moveTo(-0.24, 0);
    wingShape.quadraticCurveTo(0, 0.055, 0.24, 0.015);
    wingShape.lineTo(0.24, -0.025);
    wingShape.lineTo(-0.24, -0.025);
    wingShape.closePath();

    var floorGeo = mark(new THREE.BoxGeometry(1.66, 0.055, 3.28));
    var noseGeo = mark(new THREE.CylinderGeometry(0.11, 0.33, 1.54, 12));
    var airboxGeo = mark(new THREE.CylinderGeometry(0.15, 0.23, 1.18, 8));
    var tyreRingGeo = mark(new THREE.TorusGeometry(0.24, 0.018, 6, 18));
    var shadowPlaneGeo = mark(new THREE.PlaneGeometry(2.35, 5.15));

    sharedCarGeos = {
      sidepodGeo: sidepodGeo,
      bodyGeo: bodyGeo,
      floorGeo: floorGeo,
      noseGeo: noseGeo,
      airboxGeo: airboxGeo,
      tyreRingGeo: tyreRingGeo,
      shadowPlaneGeo: shadowPlaneGeo
    };
    return sharedCarGeos;
  }

  // ---------- Improved Aerodynamic Stylized F1 Car ----------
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
    var GlossMat = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
    var envInt = state.quality === 'low' ? 0.45 : (state.quality === 'medium' ? 1.05 : 1.5);
    var paint = new GlossMat({
      color: primary, metalness: 0.42, roughness: 0.18,
      clearcoat: 0.96, clearcoatRoughness: 0.09, envMapIntensity: envInt
    });
    var secMat = new GlossMat({
      color: secondary, metalness: 0.42, roughness: 0.22,
      clearcoat: 0.88, clearcoatRoughness: 0.13, envMapIntensity: envInt * 0.92
    });
    var frontAccent = new GlossMat({
      color: frontWingCol, metalness: 0.38, roughness: 0.21,
      clearcoat: 0.88, clearcoatRoughness: 0.12, envMapIntensity: envInt * 0.92
    });
    var rearAccent = new GlossMat({
      color: rearWingCol, metalness: 0.38, roughness: 0.21,
      clearcoat: 0.88, clearcoatRoughness: 0.12, envMapIntensity: envInt * 0.92
    });
    var dark = new THREE.MeshStandardMaterial({ color: 0x12161f, metalness: 0.58, roughness: 0.34 });
    var carbon = new THREE.MeshStandardMaterial({ color: 0x1f2533, metalness: 0.48, roughness: 0.42 });
    var chrome = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.16, envMapIntensity: envInt });
    var tyreMat = new THREE.MeshStandardMaterial({ color: 0x12141a, roughness: 0.84, metalness: 0.08 });
    var sidewallMat = new THREE.MeshStandardMaterial({ color: 0xe10600, roughness: 0.45 });
    var rimMat = new THREE.MeshStandardMaterial({ color: rimCol, metalness: 0.78, roughness: 0.20, envMapIntensity: envInt });
    var caliperMat = new THREE.MeshStandardMaterial({ color: 0xe10600, metalness: 0.45, roughness: 0.28 });
    var brakeMat = new THREE.MeshStandardMaterial({
      color: 0x660000, emissive: 0xff1e00, emissiveIntensity: 0.22, roughness: 0.24
    });

    // Soft ground contact shadow disc directly beneath the car (always grounds car smoothly)
    var contactShadow = new THREE.Mesh(
      geos.shadowPlaneGeo,
      new THREE.MeshBasicMaterial({ map: getContactShadowTexture(), transparent: true, opacity: 0.72, depthWrite: false })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.set(0, 0.082, 0.35);
    g.add(contactShadow);

    // Sculpted ground-effect floor plank + side aero skirts + 4-strake diffuser
    var floor = new THREE.Mesh(geos.floorGeo, carbon);
    floor.position.set(0, 0.19, -0.02); floor.castShadow = true; g.add(floor);
    [-0.81, 0.81].forEach(function (fx) {
      var edge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 2.38), secMat);
      edge.position.set(fx, 0.23, -0.14); g.add(edge);
    });
    [-0.42, -0.14, 0.14, 0.42].forEach(function (dx) {
      var finD = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.17, 0.44), dark);
      finD.position.set(dx, 0.24, -1.64); g.add(finD);
    });

    // Aerodynamic beveled monocoque chassis + sculpted shoulder ridge
    var body = new THREE.Mesh(geos.bodyGeo, paint);
    body.position.set(0, 0.25, -1.25); body.castShadow = true; g.add(body);
    var spine = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.10, 1.66), secMat);
    spine.position.set(0, 0.56, -0.34); g.add(spine);

    // Tapered undercut sidepods + slanted cooling scoops & louver vents
    [-1, 1].forEach(function (sign) {
      var sx = sign * 0.40;
      var pod = new THREE.Mesh(geos.sidepodGeo, paint);
      pod.scale.set(sign, 1, 1);
      pod.position.set(sx * 0.92, 0.23, -1.04);
      pod.rotation.y = sign * -0.05;
      pod.castShadow = true; g.add(pod);

      var podTop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.045, 1.24), secMat);
      podTop.position.set(sign * 0.56, 0.54, -0.32);
      podTop.rotation.y = sign * -0.05;
      podTop.rotation.z = sign * -0.08;
      g.add(podTop);

      var intake = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.19, 0.11), dark);
      intake.position.set(sign * 0.57, 0.39, 0.49);
      intake.rotation.x = 0.24;
      intake.rotation.y = sign * -0.12;
      g.add(intake);

      var barge = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.24, 0.54), dark);
      barge.position.set(sign * 0.71, 0.30, 0.72);
      barge.rotation.y = sign * 0.14;
      g.add(barge);
    });

    // Coke-bottle engine cover, rounded airbox intake, dorsal shark fin, T-cam & twin exhausts
    var airbox = new THREE.Mesh(geos.airboxGeo, paint);
    airbox.rotation.x = Math.PI / 2;
    airbox.position.set(0, 0.67, -0.64); airbox.castShadow = true; g.add(airbox);
    var airIntake = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.14, 10), dark);
    airIntake.rotation.x = Math.PI / 2;
    airIntake.position.set(0, 0.72, -0.02); g.add(airIntake);
    var fin = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.28, 1.04), secMat);
    fin.position.set(0, 0.89, -0.92); fin.castShadow = true; g.add(fin);
    var tcam = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.045, 0.12), dark);
    tcam.position.set(0, 0.94, -0.14); g.add(tcam);
    [-0.08, 0.08].forEach(function (ex) {
      var exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.06, 0.28, 10), chrome);
      exhaust.rotation.x = Math.PI / 2; exhaust.position.set(ex, 0.47, -1.64); g.add(exhaust);
    });

    // Sleek drooping nose cone + wing pylons (+Z forward)
    var nose = new THREE.Mesh(geos.noseGeo, paint);
    nose.rotation.x = Math.PI / 2 + 0.075;
    nose.scale.set(1.06, 1.0, 0.56);
    nose.position.set(0, 0.34, 1.98); nose.castShadow = true; g.add(nose);
    var noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), secMat);
    noseTip.scale.set(1.12, 0.54, 1.35);
    noseTip.position.set(0, 0.26, 2.74); g.add(noseTip);
    [-0.14, 0.14].forEach(function (px) {
      var pylon = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.26), dark);
      pylon.position.set(px, 0.25, 2.48); g.add(pylon);
    });

    // Swept multi-element Front Wing + angled endplates
    [-1, 1].forEach(function (side) {
      var mainHalf = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.055, 0.48), dark);
      mainHalf.position.set(side * 0.52, 0.20, 2.52);
      mainHalf.rotation.y = side * -0.08;
      mainHalf.castShadow = true; g.add(mainHalf);

      var flapHalf = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.045, 0.24), frontAccent);
      flapHalf.position.set(side * 0.51, 0.26, 2.38);
      flapHalf.rotation.x = -0.22;
      flapHalf.rotation.y = side * -0.09;
      g.add(flapHalf);

      var ep = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.28, 0.58), frontAccent);
      ep.position.set(side * 1.07, 0.29, 2.46);
      ep.rotation.z = side * -0.10;
      ep.castShadow = true; g.add(ep);
    });

    // Multi-element Rear Wing (swan-neck uprights, DRS actuator pod, beam wing, DRS flap, louvered endplates)
    [-0.26, 0.26].forEach(function (px) {
      var pillar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 0.18), dark);
      pillar.position.set(px, 0.65, -1.60); pillar.castShadow = true; g.add(pillar);
    });
    var drsPod = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.34, 8), dark);
    drsPod.rotation.x = Math.PI / 2;
    drsPod.position.set(0, 0.94, -1.72); g.add(drsPod);
    var beamWing = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.045, 0.24), dark);
    beamWing.position.set(0, 0.52, -1.66); beamWing.rotation.x = 0.12; g.add(beamWing);
    var wingRMain = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.065, 0.42), dark);
    wingRMain.position.set(0, 0.87, -1.66); wingRMain.castShadow = true; g.add(wingRMain);
    var wingRFlap = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.06, 0.26), rearAccent);
    wingRFlap.position.set(0, 0.98, -1.78); wingRFlap.rotation.x = 0.28; wingRFlap.castShadow = true; g.add(wingRFlap);
    [-0.89, 0.89].forEach(function (rx) {
      var rep = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.58, 0.60), rearAccent);
      rep.position.set(rx, 0.78, -1.68); rep.castShadow = true; g.add(rep);
    });

    // Glowing Rear Brake Lights (2 sculpted endplate LEDs + FIA central rain light)
    var centerLight = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.13, 0.09), brakeMat);
    centerLight.position.set(0, 0.34, -1.70); g.add(centerLight);
    [-0.89, 0.89].forEach(function (bx) {
      var bl = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.30, 0.08), brakeMat);
      bl.position.set(bx, 0.76, -1.99); g.add(bl);
    });

    // Sculpted Cockpit Tub, Headrests, Wing Mirrors, F1 Steering Wheel, Halo & Driver Helmet
    var cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.86), dark);
    cockpit.position.set(0, 0.57, 0.24); g.add(cockpit);
    [-0.27, 0.27].forEach(function (hx) {
      var bolster = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.52), secMat);
      bolster.position.set(hx, 0.63, 0.16); g.add(bolster);
      var mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.05), carbon);
      mirrorArm.position.set(hx * 1.55, 0.59, 0.60); g.add(mirrorArm);
      var mirrorPod = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.065, 0.08), paint);
      mirrorPod.position.set(hx * 1.92, 0.61, 0.60); g.add(mirrorPod);
    });
    var steerWheel = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.14, 0.04), carbon);
    steerWheel.position.set(0, 0.65, 0.52); steerWheel.rotation.x = -0.3; g.add(steerWheel);
    var steerLed = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.022, 0.045), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
    steerLed.position.set(0, 0.69, 0.52); steerLed.rotation.x = -0.3; g.add(steerLed);
    var halo = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 10, 24), dark);
    halo.position.set(0, 0.72, 0.28); halo.rotation.x = Math.PI / 2; g.add(halo);
    var haloPost = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.08), dark);
    haloPost.position.set(0, 0.65, 0.59); haloPost.rotation.x = -0.35; g.add(haloPost);

    var helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 18, 14),
      new GlossMat({ color: helmetCol, metalness: 0.25, roughness: 0.15, clearcoat: 0.98, envMapIntensity: envInt })
    );
    helmet.position.set(0, 0.70, 0.21); helmet.castShadow = true; g.add(helmet);
    var visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.185, 0.185, 0.095, 14, 1, false, -0.75, 1.5),
      new GlossMat({ color: 0x09111f, metalness: 0.92, roughness: 0.08, clearcoat: 1.0, envMapIntensity: envInt })
    );
    visor.position.set(0, 0.71, 0.23); g.add(visor);
    var helmetFin = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.06, 0.28), secMat);
    helmetFin.position.set(0, 0.87, 0.19); g.add(helmetFin);

    // Racing Number Decal (Nose Cone + Shark Fin Sides)
    var numTex = getNumberTexture(raceNum, primary);
    var numMat = new THREE.MeshStandardMaterial({ map: numTex, roughness: 0.35 });
    var noseNum = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.32), numMat);
    noseNum.rotation.x = -Math.PI / 2 + 0.14;
    noseNum.rotation.z = Math.PI;
    noseNum.position.set(0, 0.50, 1.72);
    g.add(noseNum);

    var finNumL = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.26), numMat);
    finNumL.rotation.y = -Math.PI / 2;
    finNumL.position.set(-0.032, 0.88, -0.88);
    g.add(finNumL);
    var finNumR = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.26), numMat);
    finNumR.rotation.y = Math.PI / 2;
    finNumR.position.set(0.032, 0.88, -0.88);
    g.add(finNumR);

    // Racing Stripes & Simple Aero Decals
    if (stripeStyle === 'center') {
      var cStripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 2.5), secMat);
      cStripe.position.set(0, 0.58, 0.08); g.add(cStripe);
      var nStripe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, 0.9), secMat);
      nStripe.position.set(0, 0.45, 2.15); nStripe.rotation.x = 0.14; g.add(nStripe);
    } else if (stripeStyle === 'twin') {
      [-0.14, 0.14].forEach(function (ox) {
        var tStripe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 2.35), secMat);
        tStripe.position.set(ox, 0.58, 0.05); g.add(tStripe);
      });
      [-0.54, 0.54].forEach(function (sx) {
        var sFlash = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, 1.25), secMat);
        sFlash.position.set(sx < 0 ? sx - 0.18 : sx + 0.18, 0.36, -0.18); g.add(sFlash);
      });
    } else if (stripeStyle === 'chevron') {
      [-0.12, 0.12].forEach(function (cx) {
        var chev = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.65), secMat);
        chev.position.set(cx, 0.48, 1.35);
        chev.rotation.y = cx < 0 ? 0.35 : -0.35;
        g.add(chev);
      });
      [-0.54, 0.54].forEach(function (sx) {
        var slash = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.22, 0.52), secMat);
        slash.position.set(sx < 0 ? sx - 0.18 : sx + 0.18, 0.37, 0.05);
        slash.rotation.x = 0.4;
        g.add(slash);
      });
    } else if (stripeStyle === 'checkered') {
      var chkMat = new THREE.MeshStandardMaterial({ map: getCheckerTexture(), roughness: 0.4 });
      var chkNose = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.72), chkMat);
      chkNose.position.set(0, 0.49, 1.28); g.add(chkNose);
      [-0.54, 0.54].forEach(function (sx) {
        var chkSide = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 1.15), chkMat);
        chkSide.position.set(sx < 0 ? sx - 0.18 : sx + 0.18, 0.36, -0.2); g.add(chkSide);
      });
    }

    // Suspension wishbones + 4 Wheels with brake discs, calipers & 5-spoke rims
    var steeringPivots = [];
    var wheelSpins = [];
    var wheelCoords = [
      { x: -0.74, z: 1.34, front: true, r: 0.35, w: 0.35 },
      { x: 0.74, z: 1.34, front: true, r: 0.35, w: 0.35 },
      { x: -0.76, z: -1.14, front: false, r: 0.38, w: 0.44 },
      { x: 0.76, z: -1.14, front: false, r: 0.38, w: 0.44 }
    ];
    wheelCoords.forEach(function (wc) {
      // Double-wishbone upper & lower carbon suspension A-arms linking chassis to hub
      [-0.07, 0.07].forEach(function (armY) {
        var armFwd = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.54, 6), carbon);
        armFwd.rotation.z = Math.PI / 2;
        armFwd.rotation.y = (wc.x < 0 ? 0.16 : -0.16);
        armFwd.position.set(wc.x * 0.61, wc.r + armY, wc.z + 0.09);
        g.add(armFwd);
        var armRear = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.54, 6), carbon);
        armRear.rotation.z = Math.PI / 2;
        armRear.rotation.y = (wc.x < 0 ? -0.16 : 0.16);
        armRear.position.set(wc.x * 0.61, wc.r + armY, wc.z - 0.09);
        g.add(armRear);
      });

      var pivot = new THREE.Group();
      pivot.position.set(wc.x, wc.r, wc.z);
      g.add(pivot);
      if (wc.front) steeringPivots.push(pivot);

      // Non-spinning brake rotor & caliper inside hub
      var disc = new THREE.Mesh(new THREE.CylinderGeometry(wc.r * 0.56, wc.r * 0.56, 0.05, 14), chrome);
      disc.rotation.z = Math.PI / 2;
      disc.position.x = wc.x < 0 ? 0.08 : -0.08;
      pivot.add(disc);
      var caliper = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.12), caliperMat);
      caliper.position.set(wc.x < 0 ? 0.09 : -0.09, 0.08, -0.1);
      pivot.add(caliper);

      var spin = new THREE.Group();
      pivot.add(spin);
      wheelSpins.push(spin);

      // Beveled F1 tyre with shoulder ring & compound sidewall stripe
      var tyre = new THREE.Mesh(new THREE.CylinderGeometry(wc.r, wc.r, wc.w * 0.84, 22), tyreMat);
      tyre.rotation.z = Math.PI / 2; tyre.castShadow = true;
      spin.add(tyre);
      var shoulder = new THREE.Mesh(new THREE.CylinderGeometry(wc.r * 0.94, wc.r * 0.94, wc.w, 20), tyreMat);
      shoulder.rotation.z = Math.PI / 2;
      spin.add(shoulder);

      var sideStripe = new THREE.Mesh(geos.tyreRingGeo, sidewallMat);
      sideStripe.rotation.y = Math.PI / 2;
      sideStripe.position.x = wc.x < 0 ? -wc.w * 0.49 : wc.w * 0.49;
      spin.add(sideStripe);

      var rim = new THREE.Mesh(new THREE.CylinderGeometry(wc.r * 0.55, wc.r * 0.55, wc.w + 0.02, 16), rimMat);
      rim.rotation.z = Math.PI / 2;
      spin.add(rim);

      var hubNut = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, wc.w + 0.05, 8), chrome);
      hubNut.rotation.z = Math.PI / 2;
      spin.add(hubNut);

      // 5-spoke metallic star for crisp rotation visibility
      for (var sp = 0; sp < 5; sp++) {
        var spoke = new THREE.Mesh(new THREE.BoxGeometry(wc.w + 0.03, wc.r * 0.96, 0.045), chrome);
        spoke.rotation.x = (sp * Math.PI) / 5;
        spin.add(spoke);
      }
    });

    return {
      group: g,
      steeringPivots: steeringPivots,
      wheelSpins: wheelSpins,
      brakeMat: brakeMat
    };
  }

  // ---------- Build / Rebuild Selected Track ----------
  function disposeGroupResources(grp) {
    if (!grp) return;
    grp.traverse(function (obj) {
      if (obj.geometry && (!obj.userData || !obj.userData.sharedGeo)) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) {
          obj.material.forEach(function (m) { if (m && m.dispose) m.dispose(); });
        } else if (obj.material.dispose) {
          obj.material.dispose();
        }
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

    // Asphalt road with procedural markings scaled to track length
    var roadMat = new THREE.MeshStandardMaterial({
      map: getAsphaltTexture(), roughness: 0.88, metalness: 0.06
    });
    var road = new THREE.Mesh(buildRoad(trackCurve, 1600, TRACK_HALF_WIDTH * 2, trackLength), roadMat);
    road.receiveShadow = true;
    trackGroup.add(road);

    // Checkered Start / Finish Line + pre-line markings
    var start = carPoseAt(0, 0);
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

    // Continuous Red-and-White Kerbs along both edges (InstancedMesh)
    var kerbSteps = Math.round(trackLength / 3.2);
    if (kerbSteps % 2 === 1) kerbSteps++;
    var kerbLen = (trackLength / kerbSteps) * 0.97;
    var kerbGeo = new THREE.BoxGeometry(1.36, 0.16, kerbLen);
    var kerbRed = new THREE.InstancedMesh(kerbGeo, new THREE.MeshStandardMaterial({ color: 0xd91c1c, roughness: 0.58 }), kerbSteps);
    var kerbWhite = new THREE.InstancedMesh(kerbGeo, new THREE.MeshStandardMaterial({ color: 0xf4f6f9, roughness: 0.58 }), kerbSteps);
    kerbRed.receiveShadow = true; kerbWhite.receiveShadow = true;

    var dummy = new THREE.Object3D();
    var rIdx = 0, wIdx = 0;
    for (var i = 0; i < kerbSteps; i++) {
      var u = i / kerbSteps;
      var pL = carPoseAt(u, -(TRACK_HALF_WIDTH + 0.56));
      var pR = carPoseAt(u, TRACK_HALF_WIDTH + 0.56);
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

    // Enhanced Safety Barriers along both sides (InstancedMesh)
    var railSteps = Math.round(trackLength / 7.5);
    if (railSteps % 2 === 1) railSteps++;
    var segLen = (trackLength / railSteps) * 0.96;
    var railGeo = new THREE.BoxGeometry(0.36, 0.70, segLen);
    var railCapGeo = new THREE.BoxGeometry(0.42, 0.12, segLen);
    var postGeo = new THREE.BoxGeometry(0.18, 0.90, 0.18);
    var railMatR = new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: 0.5 });
    var railMatW = new THREE.MeshStandardMaterial({ color: 0xe6eaf2, roughness: 0.5 });
    var capMat = new THREE.MeshStandardMaterial({ color: 0x3b4454, metalness: 0.65, roughness: 0.35 });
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
      var bR = carPoseAt(uu, TRACK_HALF_WIDTH + 3.35);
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

    // Small Trackside Grandstands & Barrier Spectator Clusters
    crowdZones = sharedCrowdZones.slice();
    trackSpectators = [];
    var standMat = new THREE.MeshStandardMaterial({ color: 0xccd4e0, roughness: 0.78 });
    var seatPalette = [0xe10600, 0x2563eb, 0xfacc15];
    var shirtPalette = [0xe10600, 0xffd700, 0x22d3ee, 0xffffff, 0xff8000, 0x22c55e, 0x3b82f6];
    var styles = ['wave', 'clap', 'jump'];

    // 2 compact trackside spectator stands outside outer barriers
    [0.44, 0.85].forEach(function (standU) {
      var sp = carPoseAt(standU, -(TRACK_HALF_WIDTH + 9.2));
      var standRot = sp.heading + Math.PI / 2; // local -Z faces road
      var miniStand = new THREE.Group();
      miniStand.position.set(sp.x, 0, sp.z);
      miniStand.rotation.y = standRot;
      var sBase = new THREE.Mesh(new THREE.BoxGeometry(22, 1.0, 6.2), standMat);
      sBase.position.set(0, 0.5, 0); sBase.castShadow = true; sBase.receiveShadow = true; miniStand.add(sBase);
      for (var st = 0; st < 3; st++) {
        var tierM = new THREE.Mesh(
          new THREE.BoxGeometry(21, 0.95, 1.8),
          new THREE.MeshStandardMaterial({ color: seatPalette[st], roughness: 0.7 })
        );
        tierM.position.set(0, 1.45 + st * 0.92, -1.9 + st * 1.8);
        tierM.castShadow = true; tierM.receiveShadow = true;
        miniStand.add(tierM);

        // 4 spectators per tier = 12 per mini-stand
        for (var col = 0; col < 4; col++) {
          var lx = -7.5 + col * 5.0 + (st % 2) * 1.1;
          var lz = -1.9 + st * 1.8;
          var wx = sp.x + lx * Math.cos(standRot) + lz * Math.sin(standRot);
          var wz = sp.z - lx * Math.sin(standRot) + lz * Math.cos(standRot);
          trackSpectators.push({
            x: wx, y: 1.92 + st * 0.92, z: wz,
            rotY: standRot + Math.PI,
            color: shirtPalette[(col + st) % shirtPalette.length],
            phase: (col * 1.3 + st * 0.9),
            hasFlag: (st === 2 && col % 2 === 0),
            style: styles[(col + st) % styles.length]
          });
        }
      }
      var roofM = new THREE.Mesh(new THREE.BoxGeometry(23, 0.45, 7.2), new THREE.MeshStandardMaterial({ color: 0xe10600, roughness: 0.45 }));
      roofM.position.set(0, 5.1, 0.2); roofM.castShadow = true; miniStand.add(roofM);
      trackGroup.add(miniStand);
      crowdZones.push({ x: sp.x, z: sp.z });
    });

    // 5 Trackside standing spectator groups directly behind safety barriers
    [0.06, 0.24, 0.56, 0.72, 0.94].forEach(function (cu, idx) {
      var sideSign = (idx % 2 === 0) ? 1 : -1;
      var cp = carPoseAt(cu, sideSign * (TRACK_HALF_WIDTH + 4.9));
      crowdZones.push({ x: cp.x, z: cp.z });
      var faceRot = cp.heading + (sideSign < 0 ? Math.PI / 2 : -Math.PI / 2);
      for (var k = 0; k < 8; k++) {
        var along = (k - 3.5) * 1.65;
        var sx = cp.x + Math.sin(cp.heading) * along;
        var sz = cp.z + Math.cos(cp.heading) * along;
        trackSpectators.push({
          x: sx, y: 0.1, z: sz,
          rotY: faceRot,
          color: shirtPalette[(k + idx) % shirtPalette.length],
          phase: k * 0.8 + idx,
          hasFlag: (k % 3 === 1),
          style: styles[(k + idx) % styles.length]
        });
      }
    });

    rebuildSpectatorInstances();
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

  // ---------- Shared Environment Scenery (Sky, Mountains, Stadium, Trees, Clouds) ----------
  function buildGrandstand(x, z, rotY) {
    var grp = new THREE.Group();
    grp.position.set(x, 0, z);
    grp.rotation.y = rotY;

    var concrete = new THREE.MeshStandardMaterial({ color: 0xd0d7e2, roughness: 0.78 });
    var darkSteel = new THREE.MeshStandardMaterial({ color: 0x1e2432, metalness: 0.55, roughness: 0.38 });
    var roofMat = new THREE.MeshStandardMaterial({ color: 0xe10600, roughness: 0.42 });
    var tierColors = [0xdc2626, 0xf8fafc, 0x2563eb, 0xfacc15];

    var base = new THREE.Mesh(new THREE.BoxGeometry(46, 2.2, 10), concrete);
    base.position.set(0, 1.1, 0); base.castShadow = true; base.receiveShadow = true; grp.add(base);

    // 4 stepped seating tiers
    for (var t = 0; t < 4; t++) {
      var tier = new THREE.Mesh(
        new THREE.BoxGeometry(44, 1.4, 2.2),
        new THREE.MeshStandardMaterial({ color: tierColors[t], roughness: 0.7 })
      );
      tier.position.set(0, 2.6 + t * 1.35, -3.2 + t * 2.0);
      tier.castShadow = true; tier.receiveShadow = true;
      grp.add(tier);
    }

    var backWall = new THREE.Mesh(new THREE.BoxGeometry(46, 9.4, 1.1), concrete);
    backWall.position.set(0, 4.7, 4.6); backWall.castShadow = true; grp.add(backWall);

    var canopy = new THREE.Mesh(new THREE.BoxGeometry(48, 0.7, 11.5), roofMat);
    canopy.position.set(0, 9.8, 0.2); canopy.rotation.x = 0.08; canopy.castShadow = true; grp.add(canopy);

    // Stadium floodlight towers flanking the grandstand
    var lampMat = new THREE.MeshBasicMaterial({ color: 0xfff7dc });
    [-24, 24].forEach(function (tx) {
      var mast = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 22, 8), darkSteel);
      mast.position.set(tx, 11, 2.5); mast.castShadow = true; grp.add(mast);
      var head = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.6, 0.8), darkSteel);
      head.position.set(tx, 21.8, 2.2); grp.add(head);
      var panel = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.2), lampMat);
      panel.position.set(tx, 21.8, 1.78); panel.rotation.y = Math.PI; grp.add(panel);
    });
    scene.add(grp);

    // Populate grandstand seating tiers with spectators
    var shirtPalette = [0xe10600, 0xffd700, 0x22d3ee, 0xffffff, 0xff8000, 0x22c55e, 0x3b82f6];
    var styles = ['wave', 'clap', 'jump'];
    sharedCrowdZones.push({ x: x, z: z });
    for (var st = 0; st < 4; st++) {
      for (var col = 0; col < 10; col++) {
        var lx = -19 + col * 4.2 + (st % 2) * 1.0;
        var lz = -3.2 + st * 2.0;
        var wx = x + lx * Math.cos(rotY) + lz * Math.sin(rotY);
        var wz = z - lx * Math.sin(rotY) + lz * Math.cos(rotY);
        sharedSpectators.push({
          x: wx, y: 3.3 + st * 1.35, z: wz,
          rotY: rotY + Math.PI,
          color: shirtPalette[(col + st * 2) % shirtPalette.length],
          phase: col * 0.7 + st * 1.1,
          hasFlag: (st >= 2 && col % 4 === 0),
          style: styles[(col + st) % styles.length]
        });
      }
    }
  }

  function initSpectatorRenderer() {
    if (specTorsoInst) return;
    var torsoMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 });
    var headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
    var capMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
    var armMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.78 });
    var flagMat = new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.5 });

    specTorsoInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.56, 0.24), torsoMat, MAX_SPECTATORS);
    specHeadInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), headMat, MAX_SPECTATORS);
    specCapInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.18, 0.09, 8), capMat, MAX_SPECTATORS);
    specArmLInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.44, 0.12), armMat, MAX_SPECTATORS);
    specArmRInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.44, 0.12), armMat, MAX_SPECTATORS);
    specFlagInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.75, 0.46), flagMat, MAX_SPEC_FLAGS);

    specTorsoInst.frustumCulled = false;
    specHeadInst.frustumCulled = false;
    specCapInst.frustumCulled = false;
    specArmLInst.frustumCulled = false;
    specArmRInst.frustumCulled = false;
    specFlagInst.frustumCulled = false;

    scene.add(specTorsoInst);
    scene.add(specHeadInst);
    scene.add(specCapInst);
    scene.add(specArmLInst);
    scene.add(specArmRInst);
    scene.add(specFlagInst);
  }

  function rebuildSpectatorInstances() {
    if (!specTorsoInst) return;
    allSpectators = sharedSpectators.concat(trackSpectators).slice(0, MAX_SPECTATORS);
    var colObj = new THREE.Color();
    var flagColors = [0xe10600, 0xffd700, 0x22d3ee, 0xffffff, 0x22c55e];
    var skinPalette = [0xf5d0a9, 0xe8b88a, 0xd49664, 0xa86c43, 0x6f4328];
    var fIdx = 0, cIdx = 0;

    for (var i = 0; i < allSpectators.length; i++) {
      var sp = allSpectators[i];
      sp.wScale = 0.86 + ((i * 37) % 10) * 0.032;
      sp.hScale = 0.90 + ((i * 53) % 10) * 0.025;
      colObj.setHex(sp.color);
      specTorsoInst.setColorAt(i, colObj);
      colObj.setHex(skinPalette[i % skinPalette.length]);
      specHeadInst.setColorAt(i, colObj);
      if (i % 3 !== 0) {
        sp.capIdx = cIdx;
        colObj.setHex(flagColors[i % flagColors.length]);
        specCapInst.setColorAt(cIdx, colObj);
        cIdx++;
      } else {
        sp.capIdx = -1;
      }
      if (sp.hasFlag && fIdx < MAX_SPEC_FLAGS) {
        sp.flagIdx = fIdx;
        colObj.setHex(flagColors[fIdx % flagColors.length]);
        specFlagInst.setColorAt(fIdx, colObj);
        fIdx++;
      } else {
        sp.flagIdx = -1;
      }
    }
    specTorsoInst.count = allSpectators.length;
    specHeadInst.count = allSpectators.length;
    specCapInst.count = cIdx;
    specArmLInst.count = allSpectators.length;
    specArmRInst.count = allSpectators.length;
    specFlagInst.count = fIdx;
    if (specTorsoInst.instanceColor) specTorsoInst.instanceColor.needsUpdate = true;
    if (specHeadInst.instanceColor) specHeadInst.instanceColor.needsUpdate = true;
    if (specCapInst.instanceColor) specCapInst.instanceColor.needsUpdate = true;
    if (specFlagInst.instanceColor) specFlagInst.instanceColor.needsUpdate = true;
    updateSpectators(0, 0.25);
  }

  var specDummy = new THREE.Object3D();
  specDummy.rotation.order = 'YXZ';
  function updateSpectators(timeSec, excitement) {
    if (!specTorsoInst || !allSpectators.length) return;
    var boost = state.finished ? 1.0 : excitement;
    for (var i = 0; i < allSpectators.length; i++) {
      var sp = allSpectators[i];
      var ph = sp.phase;
      var ws = sp.wScale || 1;
      var hs = sp.hScale || 1;
      var jump = (sp.style === 'jump' || state.finished)
        ? Math.abs(Math.sin(timeSec * (5.5 + boost * 3.5) + ph)) * (0.12 + boost * 0.26)
        : Math.abs(Math.sin(timeSec * 3.2 + ph)) * 0.04;
      var baseY = sp.y + jump;

      // Torso (individual height & shoulder build variation)
      specDummy.position.set(sp.x, baseY + 0.56 * hs, sp.z);
      specDummy.rotation.set(0, sp.rotY, 0);
      specDummy.scale.set(ws, hs, ws);
      specDummy.updateMatrix();
      specTorsoInst.setMatrixAt(i, specDummy.matrix);

      // Head
      specDummy.position.set(sp.x, baseY + 1.02 * hs, sp.z);
      specDummy.scale.set(1, 1, 1);
      specDummy.updateMatrix();
      specHeadInst.setMatrixAt(i, specDummy.matrix);

      // Team Cap
      if (sp.capIdx >= 0) {
        specDummy.position.set(sp.x, baseY + 1.15 * hs, sp.z);
        specDummy.rotation.set(0, sp.rotY, 0);
        specDummy.updateMatrix();
        specCapInst.setMatrixAt(sp.capIdx, specDummy.matrix);
      }

      // Left & Right Arms (wave / clap / jump)
      var sinY = Math.sin(sp.rotY), cosY = Math.cos(sp.rotY);
      var armAmp = 0.45 + boost * 0.65;
      var armLRotZ = 0, armRRotZ = 0, armLRotX = 0, armRRotX = 0;

      if (sp.style === 'clap') {
        var clap = Math.sin(timeSec * 10 + ph) * 0.35;
        armLRotX = -1.1; armRRotX = -1.1;
        armLRotZ = -0.35 + clap; armRRotZ = 0.35 - clap;
      } else {
        armLRotZ = 2.4 + Math.sin(timeSec * 7 + ph) * armAmp;
        armRRotZ = -2.4 - Math.cos(timeSec * 7 + ph) * armAmp;
      }

      // Left arm
      specDummy.position.set(sp.x - cosY * (0.28 * ws), baseY + 0.78 * hs, sp.z + sinY * (0.28 * ws));
      specDummy.rotation.set(armLRotX, sp.rotY, armLRotZ);
      specDummy.scale.set(1, hs, 1);
      specDummy.updateMatrix();
      specArmLInst.setMatrixAt(i, specDummy.matrix);

      // Right arm
      specDummy.position.set(sp.x + cosY * (0.28 * ws), baseY + 0.78 * hs, sp.z - sinY * (0.28 * ws));
      specDummy.rotation.set(armRRotX, sp.rotY, armRRotZ);
      specDummy.updateMatrix();
      specArmRInst.setMatrixAt(i, specDummy.matrix);

      // Handheld waving flag
      if (sp.flagIdx >= 0) {
        var wave = Math.sin(timeSec * 8 + ph) * 0.45;
        specDummy.position.set(sp.x + cosY * (0.36 * ws), baseY + 1.28 * hs, sp.z - sinY * (0.36 * ws));
        specDummy.rotation.set(0, sp.rotY + wave, -0.25 + wave * 0.5);
        specDummy.scale.set(1, 1, 1);
        specDummy.updateMatrix();
        specFlagInst.setMatrixAt(sp.flagIdx, specDummy.matrix);
      }
    }
    specTorsoInst.instanceMatrix.needsUpdate = true;
    specHeadInst.instanceMatrix.needsUpdate = true;
    if (specCapInst.count > 0) specCapInst.instanceMatrix.needsUpdate = true;
    specArmLInst.instanceMatrix.needsUpdate = true;
    specArmRInst.instanceMatrix.needsUpdate = true;
    if (specFlagInst.count > 0) specFlagInst.instanceMatrix.needsUpdate = true;
  }

  var extraVegGroup = null;

  function buildSharedEnvironment() {
    // Procedural Sky Dome with natural daylight atmospheric gradient
    var skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(1450, 28, 18),
      new THREE.MeshBasicMaterial({ map: getSkyTexture(), side: THREE.BackSide, fog: false })
    );
    scene.add(skyDome);

    // Expanded Organic Meadow Plane (reused across all extended tracks)
    var grassTexRef = getGrassTexture();
    grassTexRef.repeat.set(96, 96);
    var grass = new THREE.Mesh(
      new THREE.PlaneGeometry(2600, 2600),
      new THREE.MeshStandardMaterial({ map: grassTexRef, roughness: 0.96 })
    );
    grass.rotation.x = -Math.PI / 2;
    grass.receiveShadow = true;
    scene.add(grass);

    // Subtle Outer Rolling Grassy Berms safely outside tracks & grandstands
    var bermMat = new THREE.MeshStandardMaterial({ color: 0x2c7d38, roughness: 0.95, flatShading: true });
    var bermGeo = new THREE.SphereGeometry(48, 12, 8);
    for (var hb = 0; hb < 18; hb++) {
      var hang = (hb / 18) * Math.PI * 2 + 0.12;
      var hDist = 615 + (hb % 3) * 65;
      var hx = Math.cos(hang) * hDist, hz = Math.sin(hang) * hDist * 0.92;
      if ((hz < -380 && Math.abs(hx) < 95) || (hx > 490 && Math.abs(hz) < 85)) continue;
      var hill = new THREE.Mesh(bermGeo, bermMat);
      hill.position.set(hx, -4.5, hz);
      hill.scale.set(1.4 + (hb % 3) * 0.3, 0.24 + (hb % 2) * 0.1, 1.15);
      hill.rotation.y = hb * 0.6;
      hill.receiveShadow = true;
      scene.add(hill);
    }

    // Natural Faceted Low-Poly Mountain Ridge Cluster outside extended stadium perimeter
    var mtnMatA = new THREE.MeshStandardMaterial({ color: 0x485f7b, roughness: 0.94, flatShading: true });
    var mtnMatB = new THREE.MeshStandardMaterial({ color: 0x5b7492, roughness: 0.94, flatShading: true });
    var mtnMatC = new THREE.MeshStandardMaterial({ color: 0x3b5069, roughness: 0.96, flatShading: true });
    var snowMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.82, flatShading: true });
    // Sculpted asymmetric mountain rock geometry (flattened multi-face ridge, not uniform pyramid)
    var ridgeBaseGeo = new THREE.DodecahedronGeometry(1, 1);
    var posAttr = ridgeBaseGeo.attributes.position;
    for (var vi = 0; vi < posAttr.count; vi++) {
      var vx = posAttr.getX(vi), vy = posAttr.getY(vi), vz = posAttr.getZ(vi);
      var ridgeY = vy > 0 ? vy * (1.25 + 0.28 * Math.sin(vx * 3.1 + vz * 2.4)) : vy * 0.35;
      posAttr.setXYZ(vi, vx * (1 + 0.18 * Math.cos(vy * 3)), ridgeY, vz * (1 + 0.18 * Math.sin(vy * 2.5)));
    }
    ridgeBaseGeo.computeVertexNormals();

    for (var m = 0; m < 36; m++) {
      var ang = (m / 36) * Math.PI * 2;
      var dist = 785 + (m % 3) * 62;
      var h = 68 + (m * 29 % 72);
      var rad = 82 + (m * 19 % 46);
      var mx = Math.cos(ang) * dist, mz = Math.sin(ang) * dist;

      var ridge = new THREE.Mesh(ridgeBaseGeo, m % 3 === 0 ? mtnMatA : (m % 3 === 1 ? mtnMatB : mtnMatC));
      ridge.position.set(mx, h * 0.34, mz);
      ridge.scale.set(rad, h * 0.72, rad * 0.86);
      ridge.rotation.y = m * 0.75;
      scene.add(ridge);

      // Shoulder sub-ridge for natural silhouette variation
      var flank = new THREE.Mesh(ridgeBaseGeo, mtnMatC);
      flank.position.set(mx + Math.cos(ang + 0.3) * rad * 0.65, h * 0.22, mz + Math.sin(ang + 0.3) * rad * 0.65);
      flank.scale.set(rad * 0.74, h * 0.48, rad * 0.68);
      flank.rotation.y = m * 1.3;
      scene.add(flank);

      if (h > 106) {
        var cap = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.34, h * 0.28, 7), snowMat);
        cap.position.set(mx, h * 0.96, mz);
        cap.rotation.y = m * 0.75;
        scene.add(cap);
      }
    }

    // Instanced Multi-Species Trees outside extended tracks (Pines + Broadleaf Trees)
    var pineCount = 90;
    var oakCount = 64;
    var trunkGeo = new THREE.CylinderGeometry(0.36, 0.56, 4.4, 7);
    var leafLowGeo = new THREE.ConeGeometry(3.3, 6.0, 7);
    var leafTopGeo = new THREE.ConeGeometry(2.35, 5.0, 7);
    var oakCanopyGeo = new THREE.IcosahedronGeometry(3.2, 1);

    var barkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.98 });
    var pineLowMat = new THREE.MeshStandardMaterial({ color: 0x1e762d, roughness: 0.92, flatShading: true });
    var pineTopMat = new THREE.MeshStandardMaterial({ color: 0x28963c, roughness: 0.90, flatShading: true });
    var oakMat = new THREE.MeshStandardMaterial({ color: 0x3ba144, roughness: 0.90, flatShading: true });

    var trunkInst = new THREE.InstancedMesh(trunkGeo, barkMat, pineCount + oakCount);
    var leafLowInst = new THREE.InstancedMesh(leafLowGeo, pineLowMat, pineCount);
    var leafTopInst = new THREE.InstancedMesh(leafTopGeo, pineTopMat, pineCount);
    var oakInst = new THREE.InstancedMesh(oakCanopyGeo, oakMat, oakCount);
    trunkInst.castShadow = true; leafLowInst.castShadow = true; leafTopInst.castShadow = true; oakInst.castShadow = true;

    var td = new THREE.Object3D();
    var tIdx = 0, pIdx = 0, oIdx = 0;
    for (var tr = 0; tr < 185 && tIdx < pineCount + oakCount; tr++) {
      var tang = tr * 2.399, rr = 570 + (tr * 53 % 150);
      var tx = Math.cos(tang) * rr, tz = Math.sin(tang) * rr * 0.92;
      if ((tz < -395 && Math.abs(tx) < 75) || (tx > 495 && Math.abs(tz) < 60)) continue;
      var sc = 0.95 + (tr % 5) * 0.18;
      var isOak = (tr % 5 === 1 || tr % 5 === 3) && oIdx < oakCount;

      td.position.set(tx, 2.2 * sc, tz);
      td.rotation.set(0, tr * 0.9, 0);
      td.scale.setScalar(sc);
      td.updateMatrix();
      trunkInst.setMatrixAt(tIdx, td.matrix);

      if (isOak) {
        td.position.set(tx, 5.4 * sc, tz);
        td.scale.set(1.15 * sc, 0.92 * sc, 1.05 * sc);
        td.updateMatrix();
        oakInst.setMatrixAt(oIdx++, td.matrix);
      } else if (pIdx < pineCount) {
        td.position.set(tx, 5.8 * sc, tz);
        td.scale.setScalar(sc);
        td.updateMatrix();
        leafLowInst.setMatrixAt(pIdx, td.matrix);
        td.position.set(tx, 9.0 * sc, tz);
        td.updateMatrix();
        leafTopInst.setMatrixAt(pIdx++, td.matrix);
      }
      tIdx++;
    }
    trunkInst.count = tIdx;
    leafLowInst.count = pIdx;
    leafTopInst.count = pIdx;
    oakInst.count = oIdx;
    trunkInst.instanceMatrix.needsUpdate = true;
    leafLowInst.instanceMatrix.needsUpdate = true;
    leafTopInst.instanceMatrix.needsUpdate = true;
    oakInst.instanceMatrix.needsUpdate = true;
    scene.add(trunkInst); scene.add(leafLowInst); scene.add(leafTopInst); scene.add(oakInst);

    // Extra Low-Poly Bushes & Shrub Clusters outside racing perimeter (scaled with Quality setting)
    extraVegGroup = new THREE.Group();
    var bushCount = 150;
    var bushGeo = new THREE.IcosahedronGeometry(1.45, 1);
    var bushMat = new THREE.MeshStandardMaterial({ color: 0x2d8b38, roughness: 0.92, flatShading: true });
    var bushInst = new THREE.InstancedMesh(bushGeo, bushMat, bushCount);
    var bushCol = new THREE.Color();
    var bushPalette = [0x2a8835, 0x359b40, 0x23732c, 0x43a84a];
    var bIdx = 0;
    for (var b = 0; b < 175 && bIdx < bushCount; b++) {
      var bang = b * 2.137 + 0.4, br = 558 + (b * 41 % 165);
      var bx = Math.cos(bang) * br, bz = Math.sin(bang) * br * 0.92;
      if ((bz < -395 && Math.abs(bx) < 82) || (bx > 495 && Math.abs(bz) < 68)) continue;
      var bsc = 0.75 + (b % 4) * 0.28;
      td.position.set(bx, 0.68 * bsc, bz);
      td.rotation.set(0, b * 0.7, 0);
      td.scale.set(1.25 * bsc, 0.75 * bsc, 1.05 * bsc);
      td.updateMatrix();
      bushInst.setMatrixAt(bIdx, td.matrix);
      bushCol.setHex(bushPalette[b % bushPalette.length]);
      bushInst.setColorAt(bIdx, bushCol);
      bIdx++;
    }
    bushInst.count = bIdx;
    bushInst.instanceMatrix.needsUpdate = true;
    if (bushInst.instanceColor) bushInst.instanceColor.needsUpdate = true;
    extraVegGroup.add(bushInst);
    scene.add(extraVegGroup);

    // Stadium Grandstands & Floodlights safely outside all extended circuits
    buildGrandstand(-15, -432, Math.PI);
    buildGrandstand(525, 0, Math.PI / 2);

    // Varied Multi-Puff Drifting Clouds across wider sky
    var cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.94, transparent: true, opacity: 0.90 });
    var puffGeo = new THREE.SphereGeometry(9.2, 10, 8);
    for (var c = 0; c < 20; c++) {
      var cg = new THREE.Group();
      for (var p = 0; p < 4; p++) {
        var puff = new THREE.Mesh(puffGeo, cloudMat);
        puff.position.set((p - 1.5) * 7.8, (p === 1 || p === 2 ? 2.4 : 0), (p % 2) * 3.4);
        puff.scale.set(1.38 - Math.abs(p - 1.5) * 0.16, 0.54 + (p % 2) * 0.08, 0.92);
        cg.add(puff);
      }
      cg.position.set(-660 + c * 74, 104 + (c % 4) * 16, -580 + (c % 5) * 245);
      scene.add(cg);
      cloudGroups.push({ group: cg, speed: 1.6 + (c % 4) * 0.55 });
    }
  }

  // ---------- Scene Initialization ----------
  function init() {
    var canvas = $('race-canvas');
    if (!canvas || typeof THREE === 'undefined') {
      var el = $('race-error'); if (el) el.style.display = 'block';
      return;
    }
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xaad2ef);
    scene.fog = new THREE.Fog(0xc6e2f6, 480, 1280);

    camera = new THREE.PerspectiveCamera(68, canvas.clientWidth / Math.max(1, canvas.clientHeight), 0.1, 2400);
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    applyEnvironmentMap(scene, renderer);

    // Shared Lighting (Hemisphere + Optimized Tracking Sun Shadow + Soft Cool Bounce)
    scene.add(new THREE.HemisphereLight(0xe1f0ff, 0x3b7a42, 0.92));
    sunLight = new THREE.DirectionalLight(0xfff4e0, 1.9);
    sunLight.position.set(95, 150, 50);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.left = -105; sunLight.shadow.camera.right = 105;
    sunLight.shadow.camera.top = 105; sunLight.shadow.camera.bottom = -105;
    sunLight.shadow.camera.far = 420;
    sunLight.shadow.bias = -0.00035;
    sunLight.shadow.normalBias = 0.025;
    scene.add(sunLight);
    scene.add(sunLight.target);

    var fillLight = new THREE.DirectionalLight(0xa3c9ff, 0.38);
    fillLight.position.set(-85, 65, -75);
    scene.add(fillLight);

    buildSharedEnvironment();
    initSpectatorRenderer();

    // Build initial track & particles
    buildActiveTrack(state.trackId);
    initParticles();
    initPostProcessing();

    // Build all 10 F1 Cars
    DRIVERS.forEach(function (d, idx) {
      var carSpec = d.player && d.carConfig ? d.carConfig : { primary: d.color, number: d.num, stripe: idx % 2 ? 'twin' : 'center' };
      var model = buildCar(carSpec);
      scene.add(model.group);
      var car = {
        driver: d,
        group: model.group,
        steeringPivots: model.steeringPivots,
        wheelSpins: model.wheelSpins,
        brakeMat: model.brakeMat,
        u: 0.985 - idx * 0.006,
        lap: 0,
        speed: 0,
        offset: (idx % 2 ? 3.2 : -3.2),
        finished: false,
        finishTime: 0,
        steerVisual: 0,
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
      if (d.player) player = car;
    });

    resetCarsToGrid();
    applyQuality(state.quality);
    clock = new THREE.Clock();
    minimapCtx = $('minimap') ? $('minimap').getContext('2d') : null;
    buildBoard(); updateHUD(); drawMinimap();
    animate();
    window.addEventListener('resize', onResize);
  }

  function activeCars() {
    return cars.filter(function (c) { return c.active !== false; });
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
      c.speed = 0;
      c.finished = false;
      c.finishTime = 0;
      c.offset = (slot % 2 ? 4.2 : -4.2);
      c.targetOffset = c.offset;
      c.overtakeTimer = 0;
      c.defendTimer = 0;
      c.hitCooldown = 0;
      c.steerVisual = 0;
      var pose = carPoseAt(c.u, c.offset);
      c.group.position.set(pose.x, 0, pose.z);
      c.group.rotation.set(0, pose.heading, 0);
      slot++;
    });
    if (player) {
      var p = carPoseAt(player.u, player.offset);
      var hx = Math.sin(p.heading), hz = Math.cos(p.heading);
      camPos.set(p.x - hx * 7.6, 3.05, p.z - hz * 7.6);
      camLook.set(p.x + hx * 10.5, 1.05, p.z + hz * 10.5);
      camBank = 0;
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
        targetSpeed = Math.min(TOP_SPEED, targetSpeed + 0.024 * (diff.aiAggression || 0.6) * dAggr);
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

    // Responsive delta-time acceleration, late braking, and fast post-collision recovery
    var stepScale = dt * 60;
    var recoveryBoost = c.speed < targetSpeed * 0.74 ? 1.24 : 1.0;
    if (c.speed < targetSpeed) {
      c.speed = Math.min(targetSpeed, c.speed + diff.aiAccel * dAccel * recoveryBoost * stepScale);
    } else if (c.speed > targetSpeed + 0.012) {
      c.speed = Math.max(targetSpeed, c.speed - diff.aiBrake * dBrake * stepScale);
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
    var target = normMode === 'high' ? 2 : (normMode === 'medium' ? 1.35 : 1);
    renderer.setPixelRatio(Math.min(dpr, target));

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
    var envInt = normMode === 'low' ? 0.45 : (normMode === 'medium' ? 1.05 : 1.5);
    if (scene) {
      scene.traverse(function (obj) {
        if (obj.material && obj.material.envMapIntensity !== undefined) {
          obj.material.envMapIntensity = envInt;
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
        '  vec4 col = texture2D(tDiffuse, vUv) * 0.36;',
        '  col += texture2D(tDiffuse, vUv - stepUv * 0.5) * 0.24;',
        '  col += texture2D(tDiffuse, vUv - stepUv) * 0.18;',
        '  col += texture2D(tDiffuse, vUv - stepUv * 1.5) * 0.13;',
        '  col += texture2D(tDiffuse, vUv - stepUv * 2.0) * 0.09;',
        '  float vig = smoothstep(0.95, 0.35, dist);',
        '  col.rgb *= mix(1.0 - uBlur * 6.0, 1.0, vig);',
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

  function onResize() {
    if (!renderer || !camera) return;
    var canvas = renderer.domElement;
    var w = canvas.clientWidth || 800, h = canvas.clientHeight || 500;
    var pr = renderer.getPixelRatio();
    if (w * pr > 3840) pr = 3840 / w;
    if (h * pr > 2160) pr = Math.min(pr, 2160 / h);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    if (postTarget) {
      postTarget.setSize(Math.max(1, Math.floor(w * pr)), Math.max(1, Math.floor(h * pr)));
    }
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }

  // ---------- Leaderboard / HUD / Minimap ----------
  function raceOrder() {
    return activeCars().sort(function (a, b) {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1; if (b.finished) return 1;
      var pa = a.lap + (a.lap === 0 ? a.u - 1 : a.u);
      var pb = b.lap + (b.lap === 0 ? b.u - 1 : b.u);
      return pb - pa;
    });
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

  function updateHUD() {
    if (!player) return;
    var order = raceOrder();
    var pos = order.indexOf(player) + 1;
    var set = function (id, v) { var e = $(id); if (e) e.textContent = v; };
    var displayLap = clamp(Math.max(1, player.lap), 1, state.totalLaps);
    var speedRatio = clamp(player.speed / TOP_SPEED, 0, 1);
    var kmh = Math.round(player.speed * 3.6 * 102);

    set('hud-lap', displayLap + '/' + state.totalLaps);
    set('hud-pos', 'P' + pos + '/' + order.length);
    set('hud-speed', kmh);
    set('hud-time', fmtTime(state.raceTime));
    set('hud-driver', '#' + (player.driver.num || 7) + ' ' + (player.driver.name || 'You'));

    // Speedometer arc & gear readout + gear-shift SFX
    var gearNum = kmh < 5 ? 0 : Math.min(8, Math.max(1, Math.ceil(speedRatio * 8)));
    if (state.started && !state.finished && gearNum !== lastGear && gearNum > 0 && lastGear > 0) {
      if (window.RaceAudio) window.RaceAudio.playGearShift(gearNum > lastGear);
    }
    lastGear = gearNum;
    set('hud-gear', gearNum === 0 ? 'N' : 'G' + gearNum);
    var arc = $('speedo-arc');
    if (arc) {
      var totalLen = 157; // semicircle length for r=50
      arc.style.strokeDashoffset = (totalLen * (1 - speedRatio)).toFixed(1);
      arc.style.stroke = speedRatio > 0.85 ? '#ff3b30' : (speedRatio > 0.6 ? '#f59e0b' : '#22c55e');
    }

    var sr = $('joy-steer'), tr = $('joy-throttle'), br = $('joy-brake');
    if (sr) sr.textContent = (joy.x >= 0 ? '+' : '') + joy.x.toFixed(2);
    if (tr) tr.textContent = Math.max(0, joy.y).toFixed(2);
    if (br) br.textContent = Math.max(0, -joy.y).toFixed(2);
    var ms = $('meter-steer'), mt = $('meter-throttle'), mb = $('meter-brake');
    if (ms) ms.style.width = (Math.abs(joy.x) * 100) + '%';
    if (mt) mt.style.width = (Math.max(0, joy.y) * 100) + '%';
    if (mb) mb.style.width = (Math.max(0, -joy.y) * 100) + '%';
  }

  function drawMinimap() {
    if (!minimapCtx || !trackCurve) return;
    var cv = $('minimap'), w = cv.width, h = cv.height;
    var spanX = Math.max(1, trackBounds.maxX - trackBounds.minX);
    var spanZ = Math.max(1, trackBounds.maxZ - trackBounds.minZ);
    var scale = Math.min((w - 20) / spanX, (h - 20) / spanZ);
    var ox = (w - spanX * scale) / 2;
    var oz = (h - spanZ * scale) / 2;

    function toMap(p) {
      return {
        x: ox + (p.x - trackBounds.minX) * scale,
        y: oz + (p.z - trackBounds.minZ) * scale
      };
    }

    minimapCtx.clearRect(0, 0, w, h);
    minimapCtx.strokeStyle = '#5b6472'; minimapCtx.lineWidth = 6; minimapCtx.beginPath();
    for (var i = 0; i <= 140; i++) {
      trackCurve.getPointAt(i / 140, _minimapPt);
      var m = toMap(_minimapPt);
      if (i === 0) minimapCtx.moveTo(m.x, m.y); else minimapCtx.lineTo(m.x, m.y);
    }
    minimapCtx.closePath(); minimapCtx.stroke();

    // Start line marker on minimap
    trackCurve.getPointAt(0, _minimapPt);
    var sm = toMap(_minimapPt);
    minimapCtx.fillStyle = '#ffffff';
    minimapCtx.fillRect(sm.x - 2, sm.y - 4, 4, 8);

    activeCars().forEach(function (c) {
      trackCurve.getPointAt(((c.u % 1) + 1) % 1, _minimapPt);
      var mp = toMap(_minimapPt);
      minimapCtx.fillStyle = cssColor(c.driver.color);
      minimapCtx.beginPath();
      minimapCtx.arc(mp.x, mp.y, c.driver.player ? 5 : 3.4, 0, Math.PI * 2);
      minimapCtx.fill();
      if (c.driver.player) {
        minimapCtx.strokeStyle = '#ffffff';
        minimapCtx.lineWidth = 1.5;
        minimapCtx.stroke();
      }
    });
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
    confettiActive = false;
    confettiPool.forEach(function (c) { c.life = 0; c.mesh.visible = false; });

    resetCarsToGrid();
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
      if (window.RaceAudio) window.RaceAudio.playCountdownBeep(true);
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
      if (window.RaceAudio) window.RaceAudio.playCelebration();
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

  function inputVector() {
    joy.x = lerp(joy.x, shape(joy.tx), 0.22);
    joy.y = lerp(joy.y, shape(joy.ty), 0.22);
    var x = joy.x, y = joy.y;
    if (keys['arrowleft'] || keys['a']) x -= 0.9;
    if (keys['arrowright'] || keys['d']) x += 0.9;
    if (keys['arrowup'] || keys['w']) y += 0.9;
    if (keys['arrowdown'] || keys['s']) y -= 0.9;
    return { x: clamp(x, -1, 1), y: clamp(y, -1, 1) };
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
              a.speed *= 0.985;
              b.speed *= 0.985;
            }

            touched[i] = true;
            touched[j] = true;

            if ((a.driver.player || b.driver.player) && a.hitCooldown <= 0 && b.hitCooldown <= 0) {
              a.hitCooldown = 0.45;
              b.hitCooldown = 0.45;
              camShake = Math.min(0.18, camShake + 0.12);
              var pa = carPoseAt(a.u, a.offset);
              var pb = carPoseAt(b.u, b.offset);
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

  // ---------- Main Loop ----------
  function animate() {
    requestAnimationFrame(animate);
    var dt = Math.min(clock.getDelta(), 0.05);
    if (!state.inRaceView) return;
    if (state.paused) {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
      return;
    }
    state.frames++; state.fpsTime += dt;
    if (state.fpsTime >= 0.5) {
      state.fps = Math.round(state.frames / state.fpsTime);
      state.frames = 0; state.fpsTime = 0;
      var fpsEl = $('stat-fps'); if (fpsEl) fpsEl.textContent = state.fps + ' FPS';
      var resEl = $('stat-res');
      if (resEl && renderer) resEl.textContent = renderer.domElement.width + ' x ' + renderer.domElement.height;
      var dprEl = $('stat-dpr'); if (dprEl && renderer) dprEl.textContent = renderer.getPixelRatio().toFixed(2) + 'x';
      var triEl = $('stat-tris'); if (triEl && renderer) triEl.textContent = renderer.info.render.triangles.toLocaleString();
    }

    if (state.started && !state.finished) state.raceTime += dt;

    var input = inputVector();
    var diff = DIFFICULTIES[state.difficulty] || DIFFICULTIES.medium;
    var playerBraking = false;
    var playerOffTrack = false;

    cars.forEach(function (c) {
      if (!c.active) return;
      var prevOffset = c.offset;
      var prevSpeed = c.speed;
      if (!c.finished) {
        if (c.driver.player) {
          c.braking = false;
          if (state.started) {
            var pStep = dt * 60;
            var accel = input.y > 0 ? input.y * 0.0118 : 0;
            var brake = input.y < 0 ? -input.y * 0.028 * diff.playerBrakeMult : 0;
            playerBraking = input.y < -0.2;
            c.braking = input.y < -0.15;
            c.speed += (accel - brake - c.speed * 0.0022 - 0.0005) * pStep;
            if (Math.abs(c.offset) > OFF_TRACK_EDGE) {
              playerOffTrack = true;
              c.speed -= diff.playerGrassDrag * pStep;
            }
            c.speed = clamp(c.speed, 0, TOP_SPEED);
            c.offset += input.x * c.speed * 0.56 * pStep;

            // Fair centrifugal cornering load in sharp turns when entering at high speed
            if (diff.playerCentrifugal > 0 && c.speed > 0.25) {
              var pu0 = ((c.u % 1) + 1) % 1;
              var pLook = Math.min(0.03, 28 / trackLength);
              trackCurve.getTangentAt(pu0, aiTanNow);
              trackCurve.getTangentAt((pu0 + pLook) % 1, aiTanNear);
              var pTurn = aiTanNow.x * aiTanNear.z - aiTanNow.z * aiTanNear.x;
              var excessTurn = Math.max(0, Math.abs(pTurn) - 0.10);
              if (excessTurn > 0) {
                var sr = c.speed / TOP_SPEED;
                c.offset -= Math.sign(pTurn) * excessTurn * sr * sr * diff.playerCentrifugal * 1.15 * pStep;
              }
            }

            // Gentle centering assist on Easy when player is near track edge without steering
            if (diff.playerSteerAssist > 0 && Math.abs(input.x) < 0.1 && Math.abs(c.offset) > 3.5) {
              c.offset = lerp(c.offset, Math.sign(c.offset) * 3.2, diff.playerSteerAssist * dt * 2.5);
            }
            if (Math.abs(c.offset) >= BARRIER_LIMIT) {
              c.offset = clamp(c.offset, -BARRIER_LIMIT, BARRIER_LIMIT);
              if (c.speed > 0.14) {
                c.speed *= 0.9;
                camShake = Math.min(0.4, camShake + 0.18);
                spawnSparks(c.group.position.x, 0.42, c.group.position.z, 10);
                if (window.RaceAudio) window.RaceAudio.playCollision(0.45);
              }
            }
          } else {
            c.speed = 0;
          }
        } else {
          updateAICar(c, diff, dt);
        }

        c.u += (c.speed * dt * 60) / trackLength * 60 * 0.016;
        if (c.u >= 1) {
          c.u -= 1;
          c.lap++;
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
        c.speed = lerp(c.speed, 0, 0.03);
        c.u = (c.u + (c.speed * dt * 60) / trackLength * 60 * 0.016) % 1;
      }

      var pose = carPoseAt(c.u, c.offset);
      c.group.position.set(pose.x, 0, pose.z);

      var targetSteer = c.driver.player
        ? input.x * 0.32
        : clamp((c.targetOffset - c.offset) * 0.08, -0.22, 0.22);
      c.steerVisual = lerp(c.steerVisual, targetSteer, 0.18);

      // Nose (+Z) points along track tangent (pose.heading); turning right decreases rotation.y
      c.group.rotation.y = pose.heading - c.steerVisual;
      c.group.rotation.z = c.steerVisual * 0.14; // cornering roll
      var accelPitch = clamp((c.speed - prevSpeed) * -3.5, -0.045, 0.05);
      c.group.rotation.x = lerp(c.group.rotation.x, accelPitch, 0.2); // subtle accel lift / brake dive

      // Animated wheel rotation & front steering pivots
      var wheelSpinDelta = c.speed * dt * 42;
      for (var w = 0; w < c.wheelSpins.length; w++) {
        c.wheelSpins[w].rotation.x += wheelSpinDelta;
      }
      for (var s = 0; s < c.steeringPivots.length; s++) {
        c.steeringPivots[s].rotation.y = -c.steerVisual * 1.15;
      }

      // Brake lights glow bright red when player or AI brakes
      c.brakeMat.emissiveIntensity = c.braking ? 2.8 : 0.22;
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
      if (playerBraking && player.speed > 0.14 && smokeTimer > smokeInterval) {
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

    // Animated waving checkered flag + trackside flags
    var flagClock = state.raceTime || performance.now() * 0.001;
    if (finishFlag) {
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

    for (var tf = 0; tf < trackFlags.length; tf++) {
      var fl = trackFlags[tf];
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

    // Gentle cloud drift across wider sky
    for (var cl = 0; cl < cloudGroups.length; cl++) {
      var cg = cloudGroups[cl];
      cg.group.position.x += cg.speed * dt;
      if (cg.group.position.x > 720) cg.group.position.x = -720;
    }

    // Keep directional sun shadow window centered near player across extended circuits
    if (sunLight && player) {
      sunLight.position.set(player.group.position.x + 95, 150, player.group.position.z + 50);
      sunLight.target.position.set(player.group.position.x, 0, player.group.position.z);
    }

    // Distance-based spectator excitement & crowd cheering audio
    var crowdLevel = 0;
    if (player && crowdZones.length) {
      var minDist = Infinity;
      for (var cz = 0; cz < crowdZones.length; cz++) {
        var dx = player.group.position.x - crowdZones[cz].x;
        var dz = player.group.position.z - crowdZones[cz].z;
        var d = Math.hypot(dx, dz);
        if (d < minDist) minDist = d;
      }
      var proximity = clamp(1 - minDist / 135, 0, 1);
      crowdLevel = state.finished ? 1.0 : (state.started ? proximity : (state.countingDown ? 0.35 : 0.1));
    }
    updateSpectators(flagClock, crowdLevel);

    updateParticles(dt);

    // Web Audio continuous update
    if (window.RaceAudio && player) {
      window.RaceAudio.setCrowdLevel(crowdLevel);
      window.RaceAudio.update(
        player.speed / TOP_SPEED,
        playerBraking,
        playerOffTrack,
        state.started && !state.finished,
        state.inRaceView,
        input.y
      );
    }

    // Closer, smoother racing camera with speed FOV & subtle cornering tilt
    var speedRatio = player ? clamp(player.speed / TOP_SPEED, 0, 1) : 0;
    if (player) {
      var pose = carPoseAt(player.u, player.offset);
      var fhx = Math.sin(pose.heading), fhz = Math.cos(pose.heading);
      var desiredFov = 64;
      var targetBank = 0;

      if (state.countingDown) {
        countdownElapsed += dt;
        var sweepT = clamp(countdownElapsed / 3.4, 0, 1);
        var ang = lerp(Math.PI * 0.65, 0, sweepT * sweepT * (3 - 2 * sweepT));
        var dist = lerp(16, 7.6, sweepT);
        var rx = Math.sin(pose.heading + ang), rz = Math.cos(pose.heading + ang);
        _desiredPos.set(pose.x - rx * dist, lerp(5.4, 2.95, sweepT), pose.z - rz * dist);
        _desiredLook.set(pose.x + fhx * lerp(4, 10.5, sweepT), lerp(1.9, 1.05, sweepT), pose.z + fhz * lerp(4, 10.5, sweepT));
        desiredFov = lerp(56, 63, sweepT);
      } else if (state.cameraMode === 'cockpit') {
        _desiredPos.set(pose.x + fhx * 0.25, 1.22, pose.z + fhz * 0.25);
        _desiredLook.set(pose.x + fhx * 16, 1.05, pose.z + fhz * 16);
        desiredFov = 74 + speedRatio * 10;
        targetBank = player.steerVisual * 0.08;
      } else if (state.cameraMode === 'orbit') {
        var ot = state.raceTime * 0.22;
        _desiredPos.set(pose.x + Math.cos(ot) * 20, 11.5, pose.z + Math.sin(ot) * 20);
        _desiredLook.set(pose.x, 0.9, pose.z);
        desiredFov = 60;
      } else {
        // Closer chase camera so the player F1 car is prominent & sharp
        var chaseDist = 7.4 - speedRatio * 0.85;
        var chaseH = 2.95 - speedRatio * 0.25;
        _desiredPos.set(pose.x - fhx * chaseDist, chaseH, pose.z - fhz * chaseDist);
        _desiredLook.set(pose.x + fhx * 10.5, 1.05, pose.z + fhz * 10.5);
        desiredFov = 62 + speedRatio * 14;
        targetBank = player.steerVisual * 0.14;
      }

      var posRate = state.countingDown ? 7.5 : (state.cameraMode === 'cockpit' ? 18.0 : 9.5);
      var lookRate = state.countingDown ? 8.5 : (state.cameraMode === 'cockpit' ? 20.0 : 12.0);
      camPos.lerp(_desiredPos, 1 - Math.exp(-posRate * dt));
      camLook.lerp(_desiredLook, 1 - Math.exp(-lookRate * dt));
      camBank = lerp(camBank, targetBank, 1 - Math.exp(-8.0 * dt));

      if (Math.abs(desiredFov - camera.fov) > 0.01) {
        camera.fov = lerp(camera.fov, desiredFov, 1 - Math.exp(-5.5 * dt));
        camera.updateProjectionMatrix();
      }

      camera.position.copy(camPos);
      if (camShake > 0.004) {
        camera.position.x += (Math.random() - 0.5) * camShake;
        camera.position.y += (Math.random() - 0.5) * camShake * 0.65;
        camera.position.z += (Math.random() - 0.5) * camShake;
        camShake = lerp(camShake, 0, 1 - Math.exp(-10 * dt));
      } else {
        camShake = 0;
      }
      camera.lookAt(camLook);
      if (Math.abs(camBank) > 0.0005) {
        camera.rotateZ(-camBank);
      }
    }

    // Sync high-speed radial speed-lines overlay
    var speedLines = $('speed-lines');
    if (speedLines) {
      var lineAlpha = (state.started && speedRatio > 0.68) ? ((speedRatio - 0.68) / 0.32) * 0.55 : 0;
      speedLines.style.opacity = lineAlpha.toFixed(2);
    }

    if (Math.floor(state.raceTime * 2) !== Math.floor((state.raceTime - dt) * 2)) {
      buildBoard();
    }
    updateHUD();
    drawMinimap();

    // Subtle Three.js post-processing radial motion blur at high speeds (Medium / High quality)
    var blurAmt = (state.quality !== 'low' && state.started && speedRatio > 0.55 && postTarget && postMaterial)
      ? ((speedRatio - 0.55) / 0.45) * 0.011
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

    function getFullscreenEl() {
      return document.fullscreenElement || document.webkitFullscreenElement || null;
    }
    function syncFullscreenButton() {
      var btn = $('btn-fullscreen');
      if (btn) btn.textContent = getFullscreenEl() ? '⛶ Exit Fullscreen' : '⛶ Fullscreen';
    }
    var fs = $('btn-fullscreen');
    if (fs) fs.addEventListener('click', function () {
      var cur = getFullscreenEl();
      if (cur) {
        if (document.exitFullscreen) document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } else {
        // Target documentElement (root) so menus, overlays & race views stay visible and clickable
        var rootEl = document.documentElement;
        if (rootEl.requestFullscreen) rootEl.requestFullscreen();
        else if (rootEl.webkitRequestFullscreen) rootEl.webkitRequestFullscreen();
      }
    });
    ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) {
      document.addEventListener(ev, function () {
        syncFullscreenButton();
        setTimeout(onResize, 60);
      });
    });

    window.F1Race = {
      start: startRace,
      selectTrack: selectTrack,
      setDifficulty: setDifficulty,
      setPlayerColor: setPlayerColor,
      setPlayerConfig: setPlayerConfig,
      setPlayerProfile: setPlayerProfile,
      setInRaceView: setInRaceView,
      setPaused: setPaused,
      setTotalLaps: function (n) { state.totalLaps = parseInt(n, 10) || 3; buildBoard(); updateHUD(); },
      setCameraMode: function (m) { state.cameraMode = m; var c = $('camera-mode'); if (c) c.value = m; },
      setQuality: applyQuality,
      buildCar: buildCar,
      buildDriverAvatar: buildDriverAvatar,
      applyEnvironmentMap: applyEnvironmentMap,
      getTracks: function () { return TRACKS; },
      getTrackPreviewPoints: getTrackPreviewPoints,
      onResize: onResize,
      state: state
    };
  });
})();
