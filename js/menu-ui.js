/* ============================================================================
   js/menu-ui.js — Racing Menu, Track Previews, 3D Car Customizer & Settings
   Connects the full-screen menu UI to F1Race, RaceAudio, and RaceStorage.
   ============================================================================ */
(function () {
  'use strict';

  var CAR_PRESETS = [
    { id: 'gold',   name: 'Championship Gold', primary: 0xffd700, secondary: 0x151820, frontWing: 0xffd700, rearWing: 0xe10600, rim: 0xffd700, helmet: 0xffffff, stripe: 'twin' },
    { id: 'red',    name: 'Scuderia Red',      primary: 0xe10600, secondary: 0x111318, frontWing: 0xe10600, rearWing: 0x111318, rim: 0xffd700, helmet: 0xfef08a, stripe: 'center' },
    { id: 'blue',   name: 'Racing Cobalt',     primary: 0x1e41ff, secondary: 0xfacc15, frontWing: 0xe10600, rearWing: 0x1e41ff, rim: 0xfacc15, helmet: 0x38bdf8, stripe: 'chevron' },
    { id: 'papaya', name: 'Papaya Orange',     primary: 0xff8000, secondary: 0x0f172a, frontWing: 0x0f172a, rearWing: 0xff8000, rim: 0x22d3ee, helmet: 0xffffff, stripe: 'twin' },
    { id: 'cyan',   name: 'Petronas Cyan',     primary: 0x00f5d0, secondary: 0x111827, frontWing: 0x00f5d0, rearWing: 0x111827, rim: 0x00f5d0, helmet: 0xe2e8f0, stripe: 'chevron' },
    { id: 'green',  name: 'British Green',     primary: 0x006f62, secondary: 0xd9f99d, frontWing: 0x006f62, rearWing: 0xd9f99d, rim: 0xd9f99d, helmet: 0xfef08a, stripe: 'center' },
    { id: 'violet', name: 'Midnight Violet',   primary: 0x8b5cf6, secondary: 0xf43f5e, frontWing: 0x8b5cf6, rearWing: 0xf43f5e, rim: 0x22d3ee, helmet: 0xffffff, stripe: 'checkered' },
    { id: 'white',  name: 'Arctic White',      primary: 0xf1f5f9, secondary: 0xe10600, frontWing: 0xe10600, rearWing: 0x111318, rim: 0xe10600, helmet: 0xe10600, stripe: 'checkered' }
  ];

  var TRACK_INFO = {
    classic:   { tag: 'Balanced · Chicanes & Sweepers', desc: 'Extended championship circuit with a long pit straight, fast Esses, and technical hairpins.' },
    monza:     { tag: 'High Speed · Long Straights', desc: 'Extended temple of speed featuring twin flat-out straights, chicanes, and sweeping Parabolica.' },
    technical: { tag: 'Technical · Hairpins & S-Bends', desc: 'Long street-style challenge packed with double-apex corners, S-curves, and tight hairpins.' }
  };

  var AVATARS = [
    { id: 'classic',  name: 'Classic Aero',   desc: 'Red & carbon racing suit' },
    { id: 'carbon',   name: 'Stealth Carbon', desc: 'Cyan aero & dark visor' },
    { id: 'neon',     name: 'Neon Striker',   desc: 'Emerald wing & trim' },
    { id: 'champion', name: 'Gold Champion',  desc: 'Championship gold crest' }
  ];

  var DIFFICULTY_INFO = [
    {
      id: 'easy', name: 'Easy', tag: 'Rookie Assist',
      desc: 'Slower AI opponents, conservative cornering, easier overtaking, and gentle steering/braking assist.'
    },
    {
      id: 'medium', name: 'Medium', tag: 'Balanced Grid',
      desc: 'Competitive opponent pace, smarter corner braking & exits, and clean balanced handling.'
    },
    {
      id: 'hard', name: 'Hard', tag: 'Pro Championship',
      desc: 'Fast, decisive AI with late braking, strong corner exits, active overtaking, and zero steering assist.'
    }
  ];

  var prefs = window.RaceStorage ? window.RaceStorage.load() : {
    trackId: 'classic',
    car: { primary: 0xffd700, secondary: 0x151820, frontWing: 0xffd700, rearWing: 0xe10600, rim: 0xffd700, helmet: 0xffffff, number: 7, stripe: 'twin' },
    driver: { name: 'You', avatar: 'classic', number: 7, aiCount: 9 }
  };
  if (!prefs.driver) prefs.driver = { name: 'You', avatar: 'classic', number: 7, aiCount: 9 };
  var activeScreen = 'screen-menu';
  var settingsReturnScreen = 'screen-menu';

  // Rotating 3D Car Preview (Three.js)
  var previewScene = null;
  var previewCamera = null;
  var previewRenderer = null;
  var previewTurntable = null;
  var previewCarGroup = null;
  var previewAngle = 0.65;
  var previewPitch = 1.95;
  var previewDragging = false;
  var previewLastX = 0;
  var previewLastY = 0;
  var previewRafId = 0;

  // Rotating 3D Driver Avatar Preview (Three.js)
  var drvScene = null;
  var drvCamera = null;
  var drvRenderer = null;
  var drvTurntable = null;
  var drvGroup = null;
  var drvAngle = 0.35;
  var drvDragging = false;
  var drvLastX = 0;
  var drvRafId = 0;

  function $(id) { return document.getElementById(id); }
  function toCssHex(num) { return '#' + ('000000' + (Number(num) || 0).toString(16)).slice(-6); }
  function fromCssHex(str) { return parseInt(String(str || '#ffffff').replace('#', ''), 16); }

  function playClick() {
    if (window.RaceAudio) window.RaceAudio.playClick();
  }

  function persist() {
    if (window.RaceStorage) window.RaceStorage.save(prefs);
  }

  function showScreen(id) {
    var prev = activeScreen;
    activeScreen = id;
    document.querySelectorAll('.screen').forEach(function (el) {
      if (el.id === id) el.classList.add('active');
      else el.classList.remove('active');
    });

    var inRace = (id === 'screen-race');
    var curFs = document.fullscreenElement || document.webkitFullscreenElement;
    if (!inRace && curFs && curFs !== document.documentElement) {
      if (document.exitFullscreen) document.exitFullscreen();
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    }
    if (window.F1Race && window.F1Race.setInRaceView) {
      if (id === 'screen-settings' && settingsReturnScreen === 'screen-race') {
        if (window.F1Race.setPaused) window.F1Race.setPaused(true);
      } else {
        window.F1Race.setInRaceView(inRace);
        if (inRace && prev === 'screen-settings' && window.F1Race.setPaused) {
          window.F1Race.setPaused(true);
        }
      }
    }
    // Stop hidden showroom loops completely when leaving showroom screens (zero background RAF during racing!)
    if (id !== 'screen-cars' && previewRafId) {
      cancelAnimationFrame(previewRafId);
      previewRafId = 0;
    }
    if (id !== 'screen-player' && drvRafId) {
      cancelAnimationFrame(drvRafId);
      drvRafId = 0;
    }
    if (id === 'screen-cars') {
      initCarPreview();
      resizeCarPreview();
      startCarPreviewLoop();
    }
    if (id === 'screen-player') {
      initDriverPreview();
      resizeDriverPreview();
      startDriverPreviewLoop();
    }
  }

  function findPresetName(carCfg) {
    var match = CAR_PRESETS.find(function (p) { return p.primary === carCfg.primary && p.stripe === carCfg.stripe; });
    return match ? match.name : ('Custom #' + carCfg.number);
  }

  function updateSummaryBadges() {
    var tracks = window.F1Race ? window.F1Race.getTracks() : {};
    var tName = (tracks[prefs.trackId] && tracks[prefs.trackId].name) || 'Grand Prix Circuit';
    var tEl = $('menu-track-name'); if (tEl) tEl.textContent = tName;
    var cEl = $('menu-car-name'); if (cEl) cEl.textContent = findPresetName(prefs.car) + ' (#' + prefs.car.number + ')';
    var dot = $('menu-car-dot'); if (dot) dot.style.background = toCssHex(prefs.car.primary);

    var drvName = (prefs.driver && prefs.driver.name) || 'You';
    var drvNum = (prefs.driver && prefs.driver.number) || prefs.car.number || 7;
    var aiCnt = (prefs.driver && prefs.driver.aiCount) || 9;
    var avObj = AVATARS.find(function (a) { return a.id === prefs.driver.avatar; }) || AVATARS[0];

    var mdEl = $('menu-driver-name'); if (mdEl) mdEl.textContent = '#' + drvNum + ' ' + drvName;
    var maEl = $('menu-ai-count'); if (maEl) maEl.textContent = aiCnt + ' AI';
    var topDrv = $('top-driver-label'); if (topDrv) topDrv.textContent = '#' + drvNum + ' ' + drvName;
    var topDot = $('top-car-dot'); if (topDot) topDot.style.background = toCssHex(prefs.car.primary);
    var dfObj = DIFFICULTY_INFO.find(function (d) { return d.id === prefs.difficulty; }) || DIFFICULTY_INFO[1];
    var mDiff = $('menu-diff-name'); if (mDiff) mDiff.textContent = dfObj.name;
    var pbName = $('player-badge-name'); if (pbName) pbName.textContent = '#' + drvNum + ' ' + drvName;
    var pbMeta = $('player-badge-meta'); if (pbMeta) pbMeta.textContent = avObj.name + ' · ' + (aiCnt + 1) + ' Total Drivers';
  }

  // ---------- Track Preview Cards ----------
  function drawTrackPreviewCanvas(canvas, trackId) {
    if (!canvas || !window.F1Race || !window.F1Race.getTrackPreviewPoints) return;
    var ctx = canvas.getContext('2d');
    var pts = window.F1Race.getTrackPreviewPoints(trackId);
    if (!pts.length) return;

    var minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    pts.forEach(function (p) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    });

    var w = canvas.width, h = canvas.height, pad = 22;
    var scale = Math.min((w - pad * 2) / Math.max(1, maxX - minX), (h - pad * 2) / Math.max(1, maxZ - minZ));
    var ox = (w - (maxX - minX) * scale) / 2;
    var oz = (h - (maxZ - minZ) * scale) / 2;

    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    for (var gx = 20; gx < w; gx += 28) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
    for (var gy = 20; gy < h; gy += 28) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(225, 6, 0, 0.35)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    pts.forEach(function (p, i) {
      var x = ox + (p.x - minX) * scale, y = oz + (p.z - minZ) * scale;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.closePath(); ctx.stroke();

    ctx.strokeStyle = '#e5e9f0';
    ctx.lineWidth = 5;
    ctx.stroke();

    var s = pts[0];
    var sx = ox + (s.x - minX) * scale, sy = oz + (s.z - minZ) * scale;
    ctx.fillStyle = '#22c55e';
    ctx.beginPath(); ctx.arc(sx, sy, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#0b0e14'; ctx.lineWidth = 2; ctx.stroke();
  }

  function renderTrackCards() {
    var grid = $('track-grid');
    if (!grid || !window.F1Race) return;
    var tracks = window.F1Race.getTracks();
    grid.innerHTML = '';

    Object.keys(tracks).forEach(function (id) {
      var spec = tracks[id];
      var info = TRACK_INFO[id] || { tag: 'Circuit', desc: '' };
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'choice-card' + (id === prefs.trackId ? ' selected' : '');
      card.dataset.trackId = id;
      card.innerHTML =
        '<canvas class="track-thumb" width="320" height="170"></canvas>' +
        '<div class="choice-meta">' +
          '<span class="pill">' + info.tag + '</span>' +
          '<h3>' + spec.name + '</h3>' +
          '<p>' + info.desc + '</p>' +
        '</div>';

      card.addEventListener('click', function () {
        playClick();
        prefs.trackId = id;
        persist();
        if (window.F1Race) window.F1Race.selectTrack(id);
        grid.querySelectorAll('.choice-card').forEach(function (c) {
          c.classList.toggle('selected', c.dataset.trackId === prefs.trackId);
        });
        updateSummaryBadges();
      });

      grid.appendChild(card);
      drawTrackPreviewCanvas(card.querySelector('canvas'), id);
    });
  }

  // ---------- Studio-Lit 3D Car Showroom ----------
  function makeTurntableTexture() {
    var S = 512, C = S / 2;
    var cv = document.createElement('canvas');
    cv.width = S; cv.height = S;
    var ctx = cv.getContext('2d');

    var grad = ctx.createRadialGradient(C, C, 24, C, C, C);
    grad.addColorStop(0.0, '#1e2432');
    grad.addColorStop(0.68, '#141924');
    grad.addColorStop(0.92, '#1b2230');
    grad.addColorStop(1.0, '#0f131c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, S, S);

    // Subtle radial brushed metallic rings
    ctx.strokeStyle = 'rgba(255,255,255,0.045)';
    ctx.lineWidth = 1.5;
    for (var r = 44; r < 244; r += 20) {
      ctx.beginPath(); ctx.arc(C, C, r, 0, Math.PI * 2); ctx.stroke();
    }

    // Precision motorsport degree ticks around outer perimeter
    for (var i = 0; i < 72; i++) {
      var a = (i / 72) * Math.PI * 2;
      var major = (i % 6 === 0);
      var r0 = major ? 218 : 228;
      var r1 = 240;
      ctx.strokeStyle = major ? 'rgba(225, 6, 0, 0.72)' : 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = major ? 2.5 : 1.2;
      ctx.beginPath();
      ctx.moveTo(C + Math.cos(a) * r0, C + Math.sin(a) * r0);
      ctx.lineTo(C + Math.cos(a) * r1, C + Math.sin(a) * r1);
      ctx.stroke();
    }

    // Subtle centerline alignment stripes
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.10)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(C, 36); ctx.lineTo(C, S - 36);
    ctx.moveTo(36, C); ctx.lineTo(S - 36, C);
    ctx.stroke();

    var tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  function applyShowroomStudioEnv(targetScene, targetRenderer) {
    if (!targetScene || !targetRenderer || typeof THREE.PMREMGenerator === 'undefined') return;
    var pmrem = new THREE.PMREMGenerator(targetRenderer);
    var envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0b101b);

    // Overhead automotive softbox light-bars (produce sleek linear reflections on clearcoat paint & visor)
    var softboxMat = new THREE.MeshBasicMaterial({ color: 0xfffaf0 });
    var warmStripMat = new THREE.MeshBasicMaterial({ color: 0xffe4c4 });
    var coolStripMat = new THREE.MeshBasicMaterial({ color: 0x93c5fd });

    var overhead = new THREE.Mesh(new THREE.PlaneGeometry(14, 5), softboxMat);
    overhead.position.set(0, 9, 0);
    overhead.rotation.x = Math.PI / 2;
    envScene.add(overhead);

    var sideL = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.2), warmStripMat);
    sideL.position.set(-10, 4.2, 2);
    sideL.rotation.y = Math.PI / 2;
    envScene.add(sideL);

    var sideR = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.2), coolStripMat);
    sideR.position.set(10, 4.2, -2);
    sideR.rotation.y = -Math.PI / 2;
    envScene.add(sideR);

    var rearRing = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.4), new THREE.MeshBasicMaterial({ color: 0xfca5a5 }));
    rearRing.position.set(0, 2.8, -11);
    envScene.add(rearRing);

    targetScene.environment = pmrem.fromScene(envScene, 0.035).texture;
    envScene.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
    pmrem.dispose();
  }

  function initCarPreview() {
    var canvas = $('car-preview-canvas');
    if (!canvas || typeof THREE === 'undefined') return;
    if (previewRenderer) return;

    previewScene = new THREE.Scene();
    previewScene.background = new THREE.Color(0x0b0f18);
    previewScene.fog = new THREE.FogExp2(0x0b0f18, 0.048);

    previewCamera = new THREE.PerspectiveCamera(38, canvas.clientWidth / Math.max(1, canvas.clientHeight), 0.1, 100);
    previewCamera.position.set(0, previewPitch, 6.1);
    previewCamera.lookAt(0, 0.48, 0);

    previewRenderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    previewRenderer.shadowMap.enabled = true;
    previewRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
    previewRenderer.outputColorSpace = THREE.SRGBColorSpace;
    previewRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    previewRenderer.toneMappingExposure = 1.14;

    applyShowroomStudioEnv(previewScene, previewRenderer);

    // 4-point automotive photography studio lighting
    previewScene.add(new THREE.HemisphereLight(0xdbeafe, 0x161c28, 0.78));

    var key = new THREE.DirectionalLight(0xfff6e8, 2.25);
    key.position.set(4.5, 8.5, 5.0);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -4.2; key.shadow.camera.right = 4.2;
    key.shadow.camera.top = 4.2; key.shadow.camera.bottom = -4.2;
    key.shadow.camera.near = 1; key.shadow.camera.far = 22;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    previewScene.add(key);

    var fill = new THREE.DirectionalLight(0xfef0dc, 0.78);
    fill.position.set(-5.5, 4.0, 4.5);
    previewScene.add(fill);

    var rimCool = new THREE.DirectionalLight(0x7cc4fa, 1.15);
    rimCool.position.set(5.2, 3.2, -5.5);
    previewScene.add(rimCool);

    var rimCrimson = new THREE.DirectionalLight(0xe10600, 0.60);
    rimCrimson.position.set(-5.2, 2.4, -4.8);
    previewScene.add(rimCrimson);

    // Subtle overhead studio light-bar prop above the display platform
    var studioBar = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.08, 1.2),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc })
    );
    studioBar.position.set(0, 4.8, 0);
    previewScene.add(studioBar);

    // Matte dark studio cyclorama floor
    var studioFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 36),
      new THREE.MeshStandardMaterial({ color: 0x0c1018, roughness: 0.78, metalness: 0.22 })
    );
    studioFloor.rotation.x = -Math.PI / 2;
    studioFloor.position.y = -0.22;
    studioFloor.receiveShadow = true;
    previewScene.add(studioFloor);

    // Static outer beveled pedestal base & glowing motorsport ring
    var pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(3.32, 3.60, 0.14, 56),
      new THREE.MeshStandardMaterial({ color: 0x101520, metalness: 0.65, roughness: 0.32 })
    );
    pedestal.position.y = -0.15;
    pedestal.receiveShadow = true;
    previewScene.add(pedestal);

    var outerGlowRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.34, 0.028, 10, 64),
      new THREE.MeshBasicMaterial({ color: 0xe10600 })
    );
    outerGlowRing.rotation.x = Math.PI / 2;
    outerGlowRing.position.y = -0.075;
    previewScene.add(outerGlowRing);

    // Rotating display platform group (turntable deck + car rotate smoothly together)
    previewTurntable = new THREE.Group();
    previewScene.add(previewTurntable);

    var turntableTex = makeTurntableTexture();
    var deckSideMat = new THREE.MeshStandardMaterial({ color: 0x2a3344, metalness: 0.78, roughness: 0.26 });
    var deckTopMat = new THREE.MeshStandardMaterial({
      map: turntableTex, metalness: 0.42, roughness: 0.34, envMapIntensity: 0.9
    });
    var deck = new THREE.Mesh(
      new THREE.CylinderGeometry(3.16, 3.22, 0.12, 56),
      [deckSideMat, deckTopMat, deckSideMat]
    );
    deck.position.y = -0.06;
    deck.receiveShadow = true;
    previewTurntable.add(deck);

    var innerAccent = new THREE.Mesh(
      new THREE.RingGeometry(2.12, 2.16, 56),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
    );
    innerAccent.rotation.x = -Math.PI / 2;
    innerAccent.position.y = 0.003;
    previewTurntable.add(innerAccent);

    refreshPreviewCar();

    canvas.addEventListener('pointerdown', function (e) {
      previewDragging = true;
      previewLastX = e.clientX;
      previewLastY = e.clientY;
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!previewDragging) return;
      previewAngle += (e.clientX - previewLastX) * 0.012;
      previewPitch = Math.max(0.95, Math.min(3.7, previewPitch + (e.clientY - previewLastY) * 0.012));
      previewLastX = e.clientX;
      previewLastY = e.clientY;
    });
    ['pointerup', 'pointercancel'].forEach(function (ev) {
      canvas.addEventListener(ev, function () { previewDragging = false; });
    });

    startCarPreviewLoop();
  }

  function startCarPreviewLoop() {
    if (previewRafId || !previewRenderer) return;
    function loop() {
      if (activeScreen !== 'screen-cars') {
        previewRafId = 0;
        return;
      }
      previewRafId = requestAnimationFrame(loop);
      if (!previewDragging) previewAngle += 0.0075;
      if (previewTurntable) previewTurntable.rotation.y = previewAngle;
      previewCamera.position.y = previewPitch;
      previewCamera.lookAt(0, 0.48, 0);
      previewRenderer.render(previewScene, previewCamera);
    }
    previewRafId = requestAnimationFrame(loop);
  }

  function resizeCarPreview() {
    if (!previewRenderer || !previewCamera) return;
    var cv = previewRenderer.domElement;
    var w = cv.clientWidth || 560, h = cv.clientHeight || 390;
    previewRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    previewRenderer.setSize(w, h, false);
    previewCamera.aspect = w / h;
    previewCamera.updateProjectionMatrix();
  }

  function refreshPreviewCar() {
    if (!previewScene || !window.F1Race || !window.F1Race.buildCar) return;
    var host = previewTurntable || previewScene;
    if (previewCarGroup) {
      if (window.F1Race.disposeGroupResources) window.F1Race.disposeGroupResources(previewCarGroup);
      host.remove(previewCarGroup);
    }
    var showCfg = Object.assign({}, prefs.car, { inShowroom: true });
    var built = window.F1Race.buildCar(showCfg);
    previewCarGroup = built.group;
    host.add(previewCarGroup);
  }

  function applyCarCustomization() {
    persist();
    refreshPreviewCar();
    if (window.F1Race && window.F1Race.setPlayerConfig) {
      window.F1Race.setPlayerConfig(prefs.car);
    }
    updateSummaryBadges();
  }

  function syncCustomizerInputs() {
    var c = prefs.car;
    var setVal = function (id, v) { var el = $(id); if (el) el.value = v; };
    setVal('cust-primary', toCssHex(c.primary));
    setVal('cust-secondary', toCssHex(c.secondary));
    setVal('cust-front-wing', toCssHex(c.frontWing));
    setVal('cust-rear-wing', toCssHex(c.rearWing));
    setVal('cust-rim', toCssHex(c.rim));
    setVal('cust-helmet', toCssHex(c.helmet));
    setVal('cust-number', c.number);
    setVal('cust-stripe', c.stripe || 'twin');
  }

  function renderCarSwatches() {
    var box = $('car-swatches');
    if (!box) return;
    box.innerHTML = '';
    CAR_PRESETS.forEach(function (p) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch' + (p.primary === prefs.car.primary && p.stripe === prefs.car.stripe ? ' selected' : '');
      btn.innerHTML = '<span class="swatch-dot" style="background:' + toCssHex(p.primary) + '"></span>' + p.name;
      btn.addEventListener('click', function () {
        playClick();
        prefs.car.primary = p.primary;
        prefs.car.secondary = p.secondary;
        prefs.car.frontWing = p.frontWing;
        prefs.car.rearWing = p.rearWing;
        prefs.car.rim = p.rim;
        prefs.car.helmet = p.helmet;
        prefs.car.stripe = p.stripe;
        syncCustomizerInputs();
        applyCarCustomization();
        box.querySelectorAll('.swatch').forEach(function (b) { b.classList.remove('selected'); });
        btn.classList.add('selected');
      });
      box.appendChild(btn);
    });
  }

  function bindCustomizerInputs() {
    var colorMap = {
      'cust-primary': 'primary',
      'cust-secondary': 'secondary',
      'cust-front-wing': 'frontWing',
      'cust-rear-wing': 'rearWing',
      'cust-rim': 'rim',
      'cust-helmet': 'helmet'
    };
    Object.keys(colorMap).forEach(function (id) {
      var el = $(id);
      if (!el) return;
      el.addEventListener('input', function () {
        prefs.car[colorMap[id]] = fromCssHex(el.value);
        applyCarCustomization();
      });
    });

    var numEl = $('cust-number');
    if (numEl) numEl.addEventListener('change', function () {
      var n = Math.max(1, Math.min(99, parseInt(numEl.value, 10) || 7));
      numEl.value = n;
      prefs.car.number = n;
      prefs.driver.number = n;
      var pn = $('player-number'); if (pn) pn.value = n;
      playClick();
      applyCarCustomization();
      refreshDriverPreview();
      if (window.F1Race && window.F1Race.setPlayerProfile) window.F1Race.setPlayerProfile(prefs.driver);
    });

    var stripeEl = $('cust-stripe');
    if (stripeEl) stripeEl.addEventListener('change', function () {
      prefs.car.stripe = stripeEl.value;
      playClick();
      applyCarCustomization();
    });

    var resetBtn = $('btn-car-reset');
    if (resetBtn) resetBtn.addEventListener('click', function () {
      playClick();
      if (window.RaceStorage) {
        prefs.car = window.RaceStorage.defaults().car;
      }
      syncCustomizerInputs();
      renderCarSwatches();
      applyCarCustomization();
    });
  }

  // ---------- Rotating 3D Driver Avatar Showroom ----------
  function initDriverPreview() {
    var canvas = $('player-preview-canvas');
    if (!canvas || typeof THREE === 'undefined') return;
    if (drvRenderer) return;

    drvScene = new THREE.Scene();
    drvScene.background = new THREE.Color(0x0b0f18);
    drvScene.fog = new THREE.FogExp2(0x0b0f18, 0.065);

    drvCamera = new THREE.PerspectiveCamera(35, canvas.clientWidth / Math.max(1, canvas.clientHeight), 0.1, 100);
    drvCamera.position.set(0, 1.32, 3.35);
    drvCamera.lookAt(0, 0.96, 0);

    drvRenderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    drvRenderer.shadowMap.enabled = true;
    drvRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
    drvRenderer.outputColorSpace = THREE.SRGBColorSpace;
    drvRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    drvRenderer.toneMappingExposure = 1.14;

    applyShowroomStudioEnv(drvScene, drvRenderer);

    // 4-point portrait studio lighting for helmet clearcoat, visor & matte Nomex suit
    drvScene.add(new THREE.HemisphereLight(0xdbeafe, 0x161c28, 0.80));

    var key = new THREE.DirectionalLight(0xfff6e8, 2.15);
    key.position.set(2.8, 5.5, 4.2);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -2.2; key.shadow.camera.right = 2.2;
    key.shadow.camera.top = 2.5; key.shadow.camera.bottom = -1.5;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    drvScene.add(key);

    var fill = new THREE.DirectionalLight(0xfef0dc, 0.72);
    fill.position.set(-3.4, 2.6, 3.2);
    drvScene.add(fill);

    var rimCool = new THREE.DirectionalLight(0x7cc4fa, 1.10);
    rimCool.position.set(3.6, 2.4, -3.5);
    drvScene.add(rimCool);

    var rimCrimson = new THREE.DirectionalLight(0xe10600, 0.72);
    rimCrimson.position.set(-3.8, 1.8, -3.0);
    drvScene.add(rimCrimson);

    // Studio floor & static beveled pedestal base
    var studioFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({ color: 0x0c1018, roughness: 0.78, metalness: 0.22 })
    );
    studioFloor.rotation.x = -Math.PI / 2;
    studioFloor.position.y = -0.18;
    studioFloor.receiveShadow = true;
    drvScene.add(studioFloor);

    var pedBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.30, 1.46, 0.12, 48),
      new THREE.MeshStandardMaterial({ color: 0x101520, metalness: 0.65, roughness: 0.34 })
    );
    pedBase.position.y = -0.12;
    pedBase.receiveShadow = true;
    drvScene.add(pedBase);

    var pedRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.31, 0.018, 8, 48),
      new THREE.MeshBasicMaterial({ color: 0xe10600 })
    );
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.y = -0.06;
    drvScene.add(pedRing);

    // Rotating turntable deck + stylized driver avatar
    drvTurntable = new THREE.Group();
    drvScene.add(drvTurntable);

    var deckSide = new THREE.MeshStandardMaterial({ color: 0x2a3344, metalness: 0.78, roughness: 0.26 });
    var deckTop = new THREE.MeshStandardMaterial({
      map: makeTurntableTexture(), metalness: 0.40, roughness: 0.36, envMapIntensity: 0.85
    });
    var podium = new THREE.Mesh(
      new THREE.CylinderGeometry(1.22, 1.26, 0.09, 48),
      [deckSide, deckTop, deckSide]
    );
    podium.position.y = -0.045;
    podium.receiveShadow = true;
    drvTurntable.add(podium);

    refreshDriverPreview();

    canvas.addEventListener('pointerdown', function (e) {
      drvDragging = true;
      drvLastX = e.clientX;
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!drvDragging) return;
      drvAngle += (e.clientX - drvLastX) * 0.014;
      drvLastX = e.clientX;
    });
    ['pointerup', 'pointercancel'].forEach(function (ev) {
      canvas.addEventListener(ev, function () { drvDragging = false; });
    });

    startDriverPreviewLoop();
  }

  function startDriverPreviewLoop() {
    if (drvRafId || !drvRenderer) return;
    function loop() {
      if (activeScreen !== 'screen-player') {
        drvRafId = 0;
        return;
      }
      drvRafId = requestAnimationFrame(loop);
      var t = performance.now() * 0.001;
      if (!drvDragging) drvAngle += 0.0065;
      if (drvTurntable) drvTurntable.rotation.y = drvAngle;

      // Subtle lightweight idle animation: breathing, natural head scan & relaxed arm sway
      if (drvGroup && drvGroup.userData && drvGroup.userData.anim) {
        var an = drvGroup.userData.anim;
        var breath = Math.sin(t * 2.1);
        if (an.upperBody) {
          an.upperBody.position.y = 0.28 + breath * 0.012;
          an.upperBody.scale.y = 1.0 + breath * 0.010;
        }
        if (an.headPivot) {
          an.headPivot.rotation.y = Math.sin(t * 0.85) * 0.16;
          an.headPivot.rotation.x = Math.sin(t * 1.4 + 0.5) * 0.045;
          an.headPivot.rotation.z = Math.cos(t * 0.7) * 0.035;
        }
        if (an.armL) an.armL.rotation.z = -0.16 - breath * 0.022;
        if (an.armR) an.armR.rotation.z = 0.16 + breath * 0.022;
      }

      drvRenderer.render(drvScene, drvCamera);
    }
    drvRafId = requestAnimationFrame(loop);
  }

  function resizeDriverPreview() {
    if (!drvRenderer || !drvCamera) return;
    var cv = drvRenderer.domElement;
    var w = cv.clientWidth || 520, h = cv.clientHeight || 390;
    drvRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    drvRenderer.setSize(w, h, false);
    drvCamera.aspect = w / h;
    drvCamera.updateProjectionMatrix();
  }

  function refreshDriverPreview() {
    if (!drvScene || !window.F1Race || !window.F1Race.buildDriverAvatar) return;
    var host = drvTurntable || drvScene;
    if (drvGroup) {
      if (window.F1Race.disposeGroupResources) window.F1Race.disposeGroupResources(drvGroup);
      host.remove(drvGroup);
    }
    drvGroup = window.F1Race.buildDriverAvatar(
      prefs.driver.avatar,
      prefs.car.helmet,
      prefs.car.primary,
      prefs.driver.number
    );
    host.add(drvGroup);
  }

  function applyDriverProfile() {
    persist();
    refreshDriverPreview();
    refreshPreviewCar();
    if (window.F1Race && window.F1Race.setPlayerProfile) {
      window.F1Race.setPlayerProfile(prefs.driver);
    }
    updateSummaryBadges();
  }

  function renderAvatarCards() {
    var grid = $('avatar-grid');
    if (!grid) return;
    grid.innerHTML = '';
    AVATARS.forEach(function (av) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'avatar-card' + (av.id === prefs.driver.avatar ? ' selected' : '');
      btn.innerHTML = '<strong>' + av.name + '</strong><span>' + av.desc + '</span>';
      btn.addEventListener('click', function () {
        playClick();
        prefs.driver.avatar = av.id;
        grid.querySelectorAll('.avatar-card').forEach(function (b) { b.classList.remove('selected'); });
        btn.classList.add('selected');
        applyDriverProfile();
      });
      grid.appendChild(btn);
    });
  }

  function bindPlayerInputs() {
    var nameEl = $('player-name');
    if (nameEl) {
      nameEl.value = prefs.driver.name || 'You';
      nameEl.addEventListener('input', function () {
        prefs.driver.name = nameEl.value.trim().slice(0, 16) || 'You';
        applyDriverProfile();
      });
    }

    var numEl = $('player-number');
    if (numEl) {
      numEl.value = prefs.driver.number || prefs.car.number || 7;
      numEl.addEventListener('change', function () {
        var n = Math.max(1, Math.min(99, parseInt(numEl.value, 10) || 7));
        numEl.value = n;
        prefs.driver.number = n;
        prefs.car.number = n;
        var cn = $('cust-number'); if (cn) cn.value = n;
        playClick();
        applyDriverProfile();
      });
    }

    var aiEl = $('player-ai-count');
    var aiVal = $('player-ai-val');
    var totVal = $('player-total-val');
    if (aiEl) {
      var cnt = Math.max(1, Math.min(9, parseInt(prefs.driver.aiCount, 10) || 9));
      aiEl.value = cnt;
      if (aiVal) aiVal.textContent = cnt;
      if (totVal) totVal.textContent = cnt + 1;
      aiEl.addEventListener('input', function () {
        var c = Math.max(1, Math.min(9, parseInt(aiEl.value, 10) || 9));
        prefs.driver.aiCount = c;
        if (aiVal) aiVal.textContent = c;
        if (totVal) totVal.textContent = c + 1;
        applyDriverProfile();
      });
    }
  }

  function renderDifficultyCards() {
    var grid = $('difficulty-grid');
    if (!grid) return;
    grid.innerHTML = '';
    DIFFICULTY_INFO.forEach(function (d) {
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'choice-card' + (d.id === (prefs.difficulty || 'medium') ? ' selected' : '');
      card.dataset.diffId = d.id;
      card.innerHTML =
        '<div class="choice-meta">' +
          '<span class="pill">' + d.tag + '</span>' +
          '<h3>' + d.name + '</h3>' +
          '<p>' + d.desc + '</p>' +
        '</div>';
      card.addEventListener('click', function () {
        playClick();
        prefs.difficulty = d.id;
        persist();
        if (window.F1Race && window.F1Race.setDifficulty) window.F1Race.setDifficulty(d.id);
        grid.querySelectorAll('.choice-card').forEach(function (c) {
          c.classList.toggle('selected', c.dataset.diffId === d.id);
        });
        updateSummaryBadges();
      });
      grid.appendChild(card);
    });
  }

  // ---------- Audio & Settings Sync ----------
  function syncMuteButtons() {
    var muted = window.RaceAudio ? window.RaceAudio.isMuted() : false;
    var label = muted ? '🔇 Sound: Off' : '🔊 Sound: On';
    ['btn-menu-mute', 'btn-race-mute', 'set-mute'].forEach(function (id) {
      var el = $(id);
      if (!el) return;
      if (el.type === 'checkbox') el.checked = muted;
      else {
        el.textContent = label;
        el.setAttribute('aria-pressed', muted ? 'true' : 'false');
      }
    });
  }

  function bindEvents() {
    var unlockOnce = function () {
      if (window.RaceAudio) window.RaceAudio.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce);
    window.addEventListener('keydown', unlockOnce);

    var btnStart = $('btn-menu-start');
    if (btnStart) btnStart.addEventListener('click', function () {
      playClick();
      showScreen('screen-race');
      if (window.F1Race) window.F1Race.start();
    });

    var navMap = {
      'btn-menu-tracks': 'screen-tracks',
      'btn-menu-cars': 'screen-cars',
      'btn-menu-player': 'screen-player',
      'btn-menu-difficulty': 'screen-difficulty',
      'btn-menu-settings': 'screen-settings',
      'btn-top-profile': 'screen-player',
      'btn-top-settings': 'screen-settings'
    };
    Object.keys(navMap).forEach(function (btnId) {
      var el = $(btnId);
      if (el) el.addEventListener('click', function () {
        playClick();
        if (btnId === 'btn-menu-settings' || btnId === 'btn-top-settings') settingsReturnScreen = 'screen-menu';
        showScreen(navMap[btnId]);
      });
    });

    document.querySelectorAll('[data-goto]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        playClick();
        var target = btn.id === 'btn-settings-done' ? settingsReturnScreen : btn.dataset.goto;
        showScreen(target);
      });
    });

    var pauseBtn = $('btn-pause');
    if (pauseBtn) pauseBtn.addEventListener('click', function () {
      playClick();
      if (window.F1Race && window.F1Race.setPaused) window.F1Race.setPaused(true);
    });

    var pauseResume = $('btn-pause-resume');
    if (pauseResume) pauseResume.addEventListener('click', function () {
      playClick();
      if (window.F1Race && window.F1Race.setPaused) window.F1Race.setPaused(false);
    });

    var pauseSettings = $('btn-pause-settings');
    if (pauseSettings) pauseSettings.addEventListener('click', function () {
      playClick();
      settingsReturnScreen = 'screen-race';
      showScreen('screen-settings');
    });

    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && activeScreen === 'screen-race' && window.F1Race && window.F1Race.setPaused) {
        if (!window.F1Race.state.finished) {
          playClick();
          window.F1Race.setPaused(!window.F1Race.state.paused);
        }
      }
    });

    var backMenu = $('btn-back-menu');
    if (backMenu) backMenu.addEventListener('click', function () {
      playClick();
      settingsReturnScreen = 'screen-menu';
      showScreen('screen-menu');
    });

    var raceStart = $('btn-start');
    if (raceStart) raceStart.addEventListener('click', function () { playClick(); });

    var resRestart = $('btn-results-restart');
    if (resRestart) resRestart.addEventListener('click', function () {
      playClick();
      if (window.F1Race) window.F1Race.start();
    });

    var resMenu = $('btn-results-menu');
    if (resMenu) resMenu.addEventListener('click', function () {
      playClick();
      settingsReturnScreen = 'screen-menu';
      showScreen('screen-menu');
    });

    ['btn-menu-mute', 'btn-race-mute'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('click', function () {
        if (!window.RaceAudio) return;
        window.RaceAudio.toggleMute();
        if (!window.RaceAudio.isMuted()) playClick();
        syncMuteButtons();
      });
    });

    var setLaps = $('set-laps');
    if (setLaps) {
      if (prefs.settings && prefs.settings.laps) setLaps.value = String(prefs.settings.laps);
      setLaps.addEventListener('change', function () {
        playClick();
        if (!prefs.settings) prefs.settings = {};
        prefs.settings.laps = parseInt(setLaps.value, 10) || 3;
        persist();
        if (window.F1Race) window.F1Race.setTotalLaps(setLaps.value);
      });
    }

    var setQuality = $('set-quality');
    if (setQuality) {
      var qAlias = { 'fhd': 'low', 'qhd': 'medium', '4k': 'high' };
      if (prefs.settings && prefs.settings.quality) {
        var normQ = qAlias[prefs.settings.quality] || prefs.settings.quality;
        prefs.settings.quality = normQ;
        setQuality.value = normQ;
      }
      setQuality.addEventListener('change', function () {
        playClick();
        if (!prefs.settings) prefs.settings = {};
        prefs.settings.quality = setQuality.value;
        persist();
        if (window.F1Race) window.F1Race.setQuality(setQuality.value);
      });
    }

    var fsToggle = $('set-fullscreen');
    if (fsToggle) {
      if (window.F1Race && window.F1Race.syncFullscreenUI) {
        window.F1Race.syncFullscreenUI();
      }
      fsToggle.addEventListener('change', function () {
        playClick();
        if (window.F1Race && window.F1Race.setFullscreen) {
          window.F1Race.setFullscreen(fsToggle.checked);
        }
      });
    }

    var setCam = $('set-camera');
    var raceCam = $('camera-mode');
    if (setCam) {
      if (prefs.settings && prefs.settings.camera) {
        setCam.value = prefs.settings.camera;
        if (raceCam) raceCam.value = prefs.settings.camera;
      }
      setCam.addEventListener('change', function () {
        playClick();
        if (!prefs.settings) prefs.settings = {};
        prefs.settings.camera = setCam.value;
        persist();
        if (window.F1Race) window.F1Race.setCameraMode(setCam.value);
        if (raceCam) raceCam.value = setCam.value;
      });
    }
    if (raceCam) raceCam.addEventListener('change', function () {
      playClick();
      if (setCam) setCam.value = raceCam.value;
    });

    function bindVolumeSlider(sliderId, valId, prefKey, setterName) {
      var sl = $(sliderId), lbl = $(valId);
      if (!sl) return;
      var saved = prefs.settings && prefs.settings[prefKey] !== undefined ? prefs.settings[prefKey] : parseInt(sl.value, 10);
      sl.value = saved;
      if (lbl) lbl.textContent = saved + '%';
      if (window.RaceAudio && window.RaceAudio[setterName]) window.RaceAudio[setterName](saved / 100);
      sl.addEventListener('input', function () {
        var val = parseInt(sl.value, 10);
        if (lbl) lbl.textContent = val + '%';
        if (!prefs.settings) prefs.settings = {};
        prefs.settings[prefKey] = val;
        persist();
        if (window.RaceAudio && window.RaceAudio[setterName]) {
          window.RaceAudio.unlock();
          window.RaceAudio[setterName](val / 100);
        }
      });
    }
    bindVolumeSlider('set-vol-music', 'set-vol-music-val', 'volMusic', 'setMusicVolume');
    bindVolumeSlider('set-vol-engine', 'set-vol-engine-val', 'volEngine', 'setEngineVolume');
    bindVolumeSlider('set-vol-env', 'set-vol-env-val', 'volEnv', 'setEnvVolume');

    var musicToggle = $('set-music');
    if (musicToggle) {
      if (prefs.settings && prefs.settings.musicEnabled !== undefined) musicToggle.checked = !!prefs.settings.musicEnabled;
      if (window.RaceAudio) window.RaceAudio.setMusicEnabled(musicToggle.checked);
      musicToggle.addEventListener('change', function () {
        if (!prefs.settings) prefs.settings = {};
        prefs.settings.musicEnabled = musicToggle.checked;
        persist();
        if (window.RaceAudio) {
          window.RaceAudio.unlock();
          window.RaceAudio.setMusicEnabled(musicToggle.checked);
        }
        playClick();
      });
    }

    var muteToggle = $('set-mute');
    if (muteToggle) {
      if (prefs.settings && prefs.settings.muted !== undefined) {
        muteToggle.checked = !!prefs.settings.muted;
        if (window.RaceAudio) window.RaceAudio.setMuted(muteToggle.checked);
      }
      muteToggle.addEventListener('change', function () {
        if (!prefs.settings) prefs.settings = {};
        prefs.settings.muted = muteToggle.checked;
        persist();
        if (window.RaceAudio) window.RaceAudio.setMuted(muteToggle.checked);
        if (!muteToggle.checked) playClick();
        syncMuteButtons();
      });
    }

    document.querySelectorAll('.menu-start-btn, .menu-btn, .top-utility-btn, .choice-card, .swatch, .avatar-card').forEach(function (el) {
      el.addEventListener('pointerenter', function () {
        if (window.RaceAudio) window.RaceAudio.playHover();
      });
    });

    window.addEventListener('resize', function () {
      resizeCarPreview();
      resizeDriverPreview();
    });
    // Register showroom resize hook with the single unified fullscreenchange handler in threejs-race.js
    if (window.F1Race && window.F1Race.onFullscreenChange) {
      window.F1Race.onFullscreenChange(function () {
        resizeCarPreview();
        resizeDriverPreview();
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    // Apply saved track, car customization & driver profile on startup
    if (window.F1Race) {
      if (prefs.trackId && prefs.trackId !== 'classic') {
        window.F1Race.selectTrack(prefs.trackId);
      }
      prefs.car.number = prefs.driver.number || prefs.car.number || 7;
      window.F1Race.setPlayerConfig(prefs.car);
      window.F1Race.setPlayerProfile(prefs.driver);
      if (window.F1Race.setDifficulty) window.F1Race.setDifficulty(prefs.difficulty || 'medium');
      if (prefs.settings) {
        if (prefs.settings.laps) window.F1Race.setTotalLaps(prefs.settings.laps);
        if (prefs.settings.quality) window.F1Race.setQuality(prefs.settings.quality);
        if (prefs.settings.camera) window.F1Race.setCameraMode(prefs.settings.camera);
      }
    }

    renderTrackCards();
    syncCustomizerInputs();
    renderCarSwatches();
    bindCustomizerInputs();
    renderAvatarCards();
    bindPlayerInputs();
    renderDifficultyCards();
    updateSummaryBadges();
    bindEvents();
    syncMuteButtons();
    showScreen('screen-menu');
  });
})();
