/* ============================================================================
   js/race-audio.js — Realistic Formula 1 Web Audio Engine for F1 Grand Prix
   Architecture:
   - Hybrid Sample-Loop + Real-Time Acoustic DSP Engine using royalty-free
     seamless PCM WAV loops (assets/audio/*.wav) with instant in-memory
     procedural PCM fallback for offline / file:// compatibility
   - 4-layer crossfaded F1 V6-Hybrid engine (idle, mid-load, high-RPM scream,
     off-throttle overrun/decel) + MGU-H turbo whine + dynamic exhaust formant
     filtering + soft waveshaper saturation
   - Synchronized 10-speed automatic gear shifting (upshift ignition cut + bark,
     downshift rev-match throttle blip + exhaust crackle)
   - Deceleration exhaust pops/crackles, slip-driven tyre squeal, speed/surface
     asphalt & off-track gravel road noise, quadratic high-speed wind rush,
     and realistic engine startup & shutdown sequences
   - 3-voice pooled spatialized AI opponent engine audio with inverse-distance
     attenuation, air-absorption filtering, StereoPannerNode panning & Doppler
   - Master DynamicsCompressorNode limiter to prevent clipping & distortion
   - Continuous 128-step (8-bar A/B) motorsport soundtrack with gameplay ducking,
     3-band stadium crowd cheering, racing UI SFX, and clean full shutdown
   ============================================================================ */
(function () {
  'use strict';

  var ctx = null;
  var masterLimiter = null;
  var masterGain = null;
  var musicBus = null;
  var engineBus = null;
  var envBus = null;

  var initialized = false;
  var muted = false;
  var musicEnabled = true;

  // User-configurable bus volumes (0..1)
  var volMusic = 0.70;
  var volEngine = 0.75;
  var volEnv = 0.75;

  // Royalty-free seamless WAV audio assets (generated cleanly in assets/audio/)
  var AUDIO_ASSETS = {
    idle:    'assets/audio/f1_idle.wav?v=1',
    mid:     'assets/audio/f1_mid_load.wav?v=1',
    high:    'assets/audio/f1_high_rpm.wav?v=1',
    decel:   'assets/audio/f1_decel.wav?v=1',
    tyre:    'assets/audio/tyre_squeal.wav?v=1',
    asphalt: 'assets/audio/road_asphalt.wav?v=1',
    gravel:  'assets/audio/road_gravel.wav?v=1',
    wind:    'assets/audio/wind_rush.wav?v=1'
  };
  var ASSET_KEYS = ['idle', 'mid', 'high', 'decel', 'tyre', 'asphalt', 'gravel', 'wind'];
  var decodedBuffers = {};
  var fallbackBuffers = {};
  var assetsLoading = false;
  var loadedAssetCount = 0;
  var preloadPromise = null;

  // Multi-layer player F1 engine nodes
  var engMasterGain = null;
  var engBodyFilter = null;
  var engFormantFilter = null;
  var engDrive = null;
  var engLayers = {}; // { idle, mid, high, decel }: { src, gain, baseRpm }
  var turboOsc = null;
  var turboGain = null;

  // Continuous surface, tyre, aero wind, and crowd ambience nodes
  var windSrc = null;
  var windGain = null;
  var windFilter = null;

  var screechSrc = null;
  var screechGain = null;
  var screechFilter = null;

  var asphaltSrc = null;
  var asphaltGain = null;
  var asphaltFilter = null;

  var gravelSrc = null;
  var gravelGain = null;
  var gravelFilter = null;

  var crowdGain = null;
  var crowdMidGain = null;
  var crowdHighGain = null;
  var crowdFilter = null;
  var crowdMidFilter = null;
  var crowdHighFilter = null;
  var crowdTarget = 0;
  var crowdBoost = 0;

  // 3-voice pooled spatialized AI opponent engine audio (Stereo + Doppler + Distance)
  var MAX_AI_VOICES = 3;
  var aiVoices = [];
  var activeAIVoiceCount = 0;

  // Live telemetry state for exhaust pops & diagnostics
  var lastRpm = 4200;
  var lastGear = 0;
  var lastThrottle = 0;
  var lastPopTime = 0;
  var shiftCutUntil = 0;

  // Continuous lookahead music sequencer state (single centralized controller)
  var musicGain = null;
  var musicTone = null;
  var musicTimer = null;
  var musicRunning = false;
  var musicStep = 0;
  var nextNoteTime = 0;
  var musicContext = 'menu'; // 'menu' | 'race' | 'pause' | 'results'
  var noiseBuffer = null;

  // Cooldowns so rapid hover/click never buzzes or stacks irritatingly
  var lastHoverMs = 0;
  var lastClickMs = 0;

  // 126 BPM, 16th-note grid (0.11905s per step), 128-step (8-bar A/B) seamless loop
  var BPM = 126;
  var STEP_SEC = 60 / BPM / 4;
  var SCHEDULE_AHEAD_SEC = 0.14;
  var LOOKAHEAD_MS = 35;

  // 4-bar cinematic motorsport progression in D minor: Dm -> Bb -> C -> Am/A
  var BAR_BASS_ROOTS = [
    73.42, 58.27, 65.41, 55.00,
    73.42, 58.27, 65.41, 61.74
  ];

  var BAR_CHORDS = [
    [146.83, 220.00, 349.23],
    [116.54, 174.61, 293.66],
    [130.81, 196.00, 329.63],
    [110.00, 164.81, 261.63],
    [146.83, 220.00, 349.23],
    [116.54, 174.61, 293.66],
    [130.81, 196.00, 329.63],
    [110.00, 164.81, 329.63]
  ];

  var BASS_PATTERN = [1, 0, 1, 1, 2, 0, 1, 0, 1, 1, 2, 0, 1, 0, 3, 1];
  var ARP_PATTERN  = [0, 2, 1, 2, 0, 2, 1, -1, 0, 2, 1, 2, 2, 1, 0, -1];
  var LEAD_BARS = [
    [587.33, 0, 0, 659.25, 0, 0, 698.46, 0, 659.25, 0, 587.33, 0, 523.25, 0, 0, 0],
    [587.33, 0, 0, 523.25, 0, 0, 466.16, 0, 0, 0, 523.25, 0, 587.33, 0, 0, 0],
    [659.25, 0, 0, 698.46, 0, 0, 783.99, 0, 698.46, 0, 659.25, 0, 587.33, 0, 0, 0],
    [659.25, 0, 0, 0, 587.33, 0, 523.25, 0, 440.00, 0, 0, 0, 523.25, 0, 587.33, 0]
  ];

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function createNoiseBuffer(audioCtx, seconds) {
    var len = Math.floor(audioCtx.sampleRate * seconds);
    var buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  // Soft asymmetric exhaust overdrive curve for warm analog saturation (zero harsh clipping)
  function makeExhaustCurve(amount) {
    var n = 256;
    var curve = new Float32Array(n);
    var k = amount || 1.6;
    for (var i = 0; i < n; i++) {
      var x = (i * 2) / (n - 1) - 1;
      curve[i] = Math.tanh((x + 0.06) * k) - Math.tanh(0.06 * k);
    }
    return curve;
  }

  // Fast, periodic in-memory PCM fallback loop generator (used immediately until WAV assets finish decoding, or offline on file://)
  function buildFallbackEngineBuffer(audioCtx, baseRpm, load) {
    var sr = Math.min(24000, audioCtx.sampleRate);
    var fCrank = baseRpm / 60;
    var cycles = Math.max(8, Math.round(fCrank * 0.6));
    if (cycles % 2 !== 0) cycles++;
    var len = Math.max(256, Math.round((cycles / fCrank) * sr));
    var buf = audioCtx.createBuffer(1, len, sr);
    var d = buf.getChannelData(0);
    var orders = [
      [1.5, 0.30], [3.0, 1.00], [4.5, 0.34], [6.0, 0.72 + 0.16 * load],
      [9.0, 0.48 + 0.22 * load], [12.0, 0.28 + 0.24 * load], [15.0, 0.14 + 0.16 * load]
    ];
    for (var i = 0; i < len; i++) {
      var u = i / len;
      var ph = 2 * Math.PI * cycles * u;
      var s = 0;
      for (var h = 0; h < orders.length; h++) {
        s += orders[h][1] * Math.sin(orders[h][0] * ph + h * 1.1);
      }
      d[i] = Math.tanh(s * (1.2 + load * 0.9)) * 0.72;
    }
    return buf;
  }

  function buildFallbackBuffers(audioCtx) {
    fallbackBuffers.idle    = buildFallbackEngineBuffer(audioCtx, 4200, 0.25);
    fallbackBuffers.mid     = buildFallbackEngineBuffer(audioCtx, 8800, 0.85);
    fallbackBuffers.high    = buildFallbackEngineBuffer(audioCtx, 13600, 1.00);
    fallbackBuffers.decel   = buildFallbackEngineBuffer(audioCtx, 9600, 0.10);
    fallbackBuffers.tyre    = noiseBuffer;
    fallbackBuffers.asphalt = noiseBuffer;
    fallbackBuffers.gravel  = noiseBuffer;
    fallbackBuffers.wind    = noiseBuffer;
  }

  function getLoopBuffer(key) {
    return decodedBuffers[key] || fallbackBuffers[key] || noiseBuffer;
  }

  function startLoopSource(buffer, destNode, initialRate) {
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    if (initialRate) src.playbackRate.value = initialRate;
    src.connect(destNode);
    src.start(0, Math.random() * Math.max(0.05, (buffer.duration || 0.5) * 0.6));
    return src;
  }

  // Hot-swap a running loop source cleanly once its decoded WAV Asset arrives
  function swapLoopSource(holder, key, destNode) {
    if (!ctx || !decodedBuffers[key] || !destNode) return;
    try {
      var rate = holder.src ? holder.src.playbackRate.value : 1.0;
      var oldSrc = holder.src;
      holder.src = startLoopSource(decodedBuffers[key], destNode, rate);
      if (oldSrc) {
        try { oldSrc.stop(); oldSrc.disconnect(); } catch (e) { /* ignore */ }
      }
    } catch (e) { /* keep existing loop */ }
  }

  function applyDecodedAsset(key) {
    if (!initialized || !ctx) return;
    if (engLayers[key]) {
      swapLoopSource(engLayers[key], key, engLayers[key].gain);
    }
    if (key === 'tyre' && screechFilter) {
      var hTyre = { src: screechSrc };
      swapLoopSource(hTyre, 'tyre', screechFilter);
      screechSrc = hTyre.src;
    } else if (key === 'asphalt' && asphaltFilter) {
      var hAsp = { src: asphaltSrc };
      swapLoopSource(hAsp, 'asphalt', asphaltFilter);
      asphaltSrc = hAsp.src;
    } else if (key === 'gravel' && gravelFilter) {
      var hGrv = { src: gravelSrc };
      swapLoopSource(hGrv, 'gravel', gravelFilter);
      gravelSrc = hGrv.src;
    } else if (key === 'wind' && windFilter) {
      var hWnd = { src: windSrc };
      swapLoopSource(hWnd, 'wind', windFilter);
      windSrc = hWnd.src;
    } else if (key === 'mid' && aiVoices.length) {
      for (var i = 0; i < aiVoices.length; i++) {
        swapLoopSource(aiVoices[i], 'mid', aiVoices[i].filter);
      }
    }
  }

  function loadAudioAssets() {
    if (!ctx || assetsLoading) return preloadPromise || Promise.resolve(loadedAssetCount);
    if (typeof fetch !== 'function') return Promise.resolve(0);
    assetsLoading = true;
    var tasks = ASSET_KEYS.map(function (key) {
      if (decodedBuffers[key]) return Promise.resolve(true);
      var url = AUDIO_ASSETS[key];
      return fetch(url).then(function (resp) {
        if (!resp.ok) throw new Error('HTTP ' + resp.status);
        return resp.arrayBuffer();
      }).then(function (arrBuf) {
        if (!ctx) return false;
        return ctx.decodeAudioData(arrBuf);
      }).then(function (audioBuf) {
        if (!audioBuf) return false;
        decodedBuffers[key] = audioBuf;
        loadedAssetCount++;
        applyDecodedAsset(key);
        return true;
      }).catch(function () {
        // Offline / file:// gracefully continues on seamless in-memory fallback buffers
        return false;
      });
    });
    preloadPromise = Promise.all(tasks).then(function () {
      return loadedAssetCount;
    });
    return preloadPromise;
  }

  function preloadAssets() {
    if (!ensureInit()) return Promise.resolve(0);
    return loadAudioAssets();
  }

  function applyBusVolumes(immediate) {
    if (!ctx) return;
    var now = ctx.currentTime;
    var tc = immediate ? 0.01 : 0.04;
    if (masterGain) masterGain.gain.setTargetAtTime(muted ? 0 : 0.82, now, tc);
    if (musicBus) musicBus.gain.setTargetAtTime(musicEnabled ? volMusic : 0, now, tc);
    if (engineBus) engineBus.gain.setTargetAtTime(volEngine, now, tc);
    if (envBus) envBus.gain.setTargetAtTime(volEnv, now, tc);
  }

  function targetMusicLevel() {
    if (!musicEnabled) return 0;
    return musicContext === 'race' ? 0.135 : 0.27;
  }

  function applyMusicDucking(immediate) {
    if (!ctx || !musicGain) return;
    var now = ctx.currentTime;
    var tc = immediate ? 0.04 : 0.26;
    musicGain.gain.setTargetAtTime(targetMusicLevel(), now, tc);
  }

  function ensureInit() {
    if (initialized) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;

    try {
      ctx = new AC();
    } catch (e) {
      return false;
    }

    // Master Limiter -> Master Gain -> Destination (prevents distortion & clipping across overlapping voices)
    masterLimiter = ctx.createDynamicsCompressor();
    masterLimiter.threshold.value = -8;
    masterLimiter.knee.value = 14;
    masterLimiter.ratio.value = 6;
    masterLimiter.attack.value = 0.004;
    masterLimiter.release.value = 0.14;

    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0 : 0.82;
    masterLimiter.connect(masterGain);
    masterGain.connect(ctx.destination);

    musicBus = ctx.createGain();
    musicBus.gain.value = musicEnabled ? volMusic : 0;
    musicBus.connect(masterLimiter);

    engineBus = ctx.createGain();
    engineBus.gain.value = volEngine;
    engineBus.connect(masterLimiter);

    envBus = ctx.createGain();
    envBus.gain.value = volEnv;
    envBus.connect(masterLimiter);

    // Shared white noise buffer + immediate seamless in-memory fallback buffers
    noiseBuffer = createNoiseBuffer(ctx, 2.0);
    buildFallbackBuffers(ctx);

    // ---- 1. Realistic 4-Layer Crossfaded F1 Engine + Exhaust Chain ----
    engBodyFilter = ctx.createBiquadFilter();
    engBodyFilter.type = 'lowpass';
    engBodyFilter.frequency.value = 1400;
    engBodyFilter.Q.value = 1.1;

    engFormantFilter = ctx.createBiquadFilter();
    engFormantFilter.type = 'peaking';
    engFormantFilter.frequency.value = 920;
    engFormantFilter.Q.value = 1.6;
    engFormantFilter.gain.value = 4.2;

    engDrive = ctx.createWaveShaper();
    engDrive.curve = makeExhaustCurve(1.45);
    engDrive.oversample = '2x';

    engMasterGain = ctx.createGain();
    engMasterGain.gain.value = 0.0001;

    engBodyFilter.connect(engFormantFilter);
    engFormantFilter.connect(engDrive);
    engDrive.connect(engMasterGain);
    engMasterGain.connect(engineBus);

    var layerSpecs = [
      { key: 'idle',  baseRpm: 4200 },
      { key: 'mid',   baseRpm: 8800 },
      { key: 'high',  baseRpm: 13600 },
      { key: 'decel', baseRpm: 9600 }
    ];
    for (var l = 0; l < layerSpecs.length; l++) {
      var spec = layerSpecs[l];
      var lg = ctx.createGain();
      lg.gain.value = 0.0001;
      lg.connect(engBodyFilter);
      var lsrc = startLoopSource(getLoopBuffer(spec.key), lg, 1.0);
      engLayers[spec.key] = { src: lsrc, gain: lg, baseRpm: spec.baseRpm };
    }

    // Subtle MGU-H / Turbocharger whine layer
    turboOsc = ctx.createOscillator();
    turboOsc.type = 'sine';
    turboOsc.frequency.value = 2100;
    turboGain = ctx.createGain();
    turboGain.gain.value = 0.0001;
    turboOsc.connect(turboGain);
    turboGain.connect(engMasterGain);
    turboOsc.start();

    // ---- 2. High-Speed Aerodynamic Wind Rush ----
    windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 580;
    windFilter.Q.value = 0.65;
    windGain = ctx.createGain();
    windGain.gain.value = 0.0001;
    windFilter.connect(windGain);
    windGain.connect(envBus);
    windSrc = startLoopSource(getLoopBuffer('wind'), windFilter, 1.0);

    // ---- 3. Slip-Driven Tyre Squeal (Sharp Turns & Heavy Braking) ----
    screechFilter = ctx.createBiquadFilter();
    screechFilter.type = 'bandpass';
    screechFilter.frequency.value = 1780;
    screechFilter.Q.value = 3.2;
    screechGain = ctx.createGain();
    screechGain.gain.value = 0.0001;
    screechFilter.connect(screechGain);
    screechGain.connect(envBus);
    screechSrc = startLoopSource(getLoopBuffer('tyre'), screechFilter, 1.0);

    // ---- 4. Speed & Surface Road Noise (Asphalt Tarmac + Off-Track Gravel) ----
    asphaltFilter = ctx.createBiquadFilter();
    asphaltFilter.type = 'lowpass';
    asphaltFilter.frequency.value = 540;
    asphaltFilter.Q.value = 0.7;
    asphaltGain = ctx.createGain();
    asphaltGain.gain.value = 0.0001;
    asphaltFilter.connect(asphaltGain);
    asphaltGain.connect(envBus);
    asphaltSrc = startLoopSource(getLoopBuffer('asphalt'), asphaltFilter, 1.0);

    gravelFilter = ctx.createBiquadFilter();
    gravelFilter.type = 'lowpass';
    gravelFilter.frequency.value = 1400;
    gravelFilter.Q.value = 0.8;
    gravelGain = ctx.createGain();
    gravelGain.gain.value = 0.0001;
    gravelFilter.connect(gravelGain);
    gravelGain.connect(envBus);
    gravelSrc = startLoopSource(getLoopBuffer('gravel'), gravelFilter, 1.0);

    // ---- 5. 3-Voice Pooled Spatialized AI Opponent Engines (Stereo + Doppler) ----
    var aiDetunes = [0.955, 1.015, 1.065];
    for (var a = 0; a < MAX_AI_VOICES; a++) {
      var aiFlt = ctx.createBiquadFilter();
      aiFlt.type = 'lowpass';
      aiFlt.frequency.value = 1600;
      aiFlt.Q.value = 1.0;

      var aiG = ctx.createGain();
      aiG.gain.value = 0.0001;

      var aiPan = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
      aiFlt.connect(aiG);
      if (aiPan) {
        aiPan.pan.value = 0;
        aiG.connect(aiPan);
        aiPan.connect(engineBus);
      } else {
        aiG.connect(engineBus);
      }

      var aiSrc = startLoopSource(getLoopBuffer('mid'), aiFlt, aiDetunes[a]);
      aiVoices.push({
        src: aiSrc,
        filter: aiFlt,
        gain: aiG,
        panner: aiPan,
        timbreOffset: aiDetunes[a]
      });
    }

    // ---- 6. Stadium Crowd Ambience & Layered Cheering Roar ----
    var crowdSrc = ctx.createBufferSource();
    crowdSrc.buffer = noiseBuffer;
    crowdSrc.loop = true;

    crowdFilter = ctx.createBiquadFilter();
    crowdFilter.type = 'bandpass'; crowdFilter.frequency.value = 540; crowdFilter.Q.value = 0.8;
    crowdGain = ctx.createGain(); crowdGain.gain.value = 0.0001;
    crowdSrc.connect(crowdFilter); crowdFilter.connect(crowdGain); crowdGain.connect(envBus);

    crowdMidFilter = ctx.createBiquadFilter();
    crowdMidFilter.type = 'bandpass'; crowdMidFilter.frequency.value = 1280; crowdMidFilter.Q.value = 1.6;
    crowdMidGain = ctx.createGain(); crowdMidGain.gain.value = 0.0001;
    crowdSrc.connect(crowdMidFilter); crowdMidFilter.connect(crowdMidGain); crowdMidGain.connect(envBus);

    crowdHighFilter = ctx.createBiquadFilter();
    crowdHighFilter.type = 'bandpass'; crowdHighFilter.frequency.value = 2450; crowdHighFilter.Q.value = 2.0;
    crowdHighGain = ctx.createGain(); crowdHighGain.gain.value = 0.0001;
    crowdSrc.connect(crowdHighFilter); crowdHighFilter.connect(crowdHighGain); crowdHighGain.connect(envBus);
    crowdSrc.start();

    // ---- 7. Continuous Background Music Bus & Warm Tone Shaper ----
    musicTone = ctx.createBiquadFilter();
    musicTone.type = 'lowpass';
    musicTone.frequency.value = 5400;
    musicTone.Q.value = 0.6;

    musicGain = ctx.createGain();
    musicGain.gain.value = targetMusicLevel();
    musicTone.connect(musicGain);
    musicGain.connect(musicBus);

    initialized = true;
    applyBusVolumes(true);
    loadAudioAssets();
    return true;
  }

  // ---------- Continuous Motorsport Lookahead Soundtrack ----------
  function scheduleKick(time, accent) {
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(accent ? 148 : 132, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.085);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(accent ? 0.56 : 0.44, time + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.17);
    osc.connect(g); g.connect(musicTone);
    osc.start(time); osc.stop(time + 0.18);
  }

  function scheduleSnare(time) {
    if (!noiseBuffer) return;
    var nSrc = ctx.createBufferSource();
    nSrc.buffer = noiseBuffer;
    var hp = ctx.createBiquadFilter();
    hp.type = 'bandpass'; hp.frequency.value = 1750; hp.Q.value = 0.9;
    var ng = ctx.createGain();
    ng.gain.setValueAtTime(0.001, time);
    ng.gain.linearRampToValueAtTime(0.24, time + 0.004);
    ng.gain.exponentialRampToValueAtTime(0.001, time + 0.125);
    nSrc.connect(hp); hp.connect(ng); ng.connect(musicTone);
    nSrc.start(time, Math.random() * 0.6, 0.14);

    var body = ctx.createOscillator();
    var bg = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(215, time);
    body.frequency.exponentialRampToValueAtTime(115, time + 0.06);
    bg.gain.setValueAtTime(0.16, time);
    bg.gain.exponentialRampToValueAtTime(0.001, time + 0.075);
    body.connect(bg); bg.connect(musicTone);
    body.start(time); body.stop(time + 0.085);
  }

  function scheduleHat(time, open) {
    if (!noiseBuffer) return;
    var nSrc = ctx.createBufferSource();
    nSrc.buffer = noiseBuffer;
    var hp = ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 7400;
    var g = ctx.createGain();
    var dur = open ? 0.095 : 0.036;
    g.gain.setValueAtTime(open ? 0.085 : 0.052, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    nSrc.connect(hp); hp.connect(g); g.connect(musicTone);
    nSrc.start(time, Math.random() * 0.8, dur + 0.01);
  }

  function scheduleBass(time, freq, strong) {
    var osc = ctx.createOscillator();
    var sub = ctx.createOscillator();
    var flt = ctx.createBiquadFilter();
    var g = ctx.createGain();
    var subG = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, time);
    subG.gain.value = 0.55;

    flt.type = 'lowpass';
    flt.Q.value = 2.4;
    flt.frequency.setValueAtTime(strong ? 1050 : 760, time);
    flt.frequency.exponentialRampToValueAtTime(240, time + STEP_SEC * 0.92);

    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(strong ? 0.30 : 0.22, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, time + STEP_SEC * 0.96);

    osc.connect(flt);
    sub.connect(subG); subG.connect(flt);
    flt.connect(g); g.connect(musicTone);

    osc.start(time); sub.start(time);
    osc.stop(time + STEP_SEC + 0.02);
    sub.stop(time + STEP_SEC + 0.02);
  }

  function schedulePadChord(time, notes) {
    var barDur = STEP_SEC * 16;
    var flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(520, time);
    flt.frequency.linearRampToValueAtTime(980, time + barDur * 0.55);
    flt.frequency.linearRampToValueAtTime(620, time + barDur);

    var g = ctx.createGain();
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(0.11, time + 0.28);
    g.gain.setValueAtTime(0.105, time + barDur - 0.22);
    g.gain.linearRampToValueAtTime(0.001, time + barDur + 0.14);

    flt.connect(g);
    g.connect(musicTone);

    for (var i = 0; i < notes.length; i++) {
      var o = ctx.createOscillator();
      o.type = i === 0 ? 'triangle' : 'sawtooth';
      o.frequency.setValueAtTime(notes[i], time);
      o.detune.setValueAtTime((i - 1) * 6, time);
      var og = ctx.createGain();
      og.gain.value = i === 0 ? 0.45 : 0.24;
      o.connect(og); og.connect(flt);
      o.start(time);
      o.stop(time + barDur + 0.18);
    }
  }

  function scheduleArp(time, freq, bright) {
    var osc = ctx.createOscillator();
    var flt = ctx.createBiquadFilter();
    var g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(bright ? 2200 : 1550, time);
    flt.frequency.exponentialRampToValueAtTime(650, time + STEP_SEC * 0.85);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(bright ? 0.10 : 0.075, time + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, time + STEP_SEC * 0.88);
    osc.connect(flt); flt.connect(g); g.connect(musicTone);
    osc.start(time); osc.stop(time + STEP_SEC);
  }

  function scheduleLead(time, freq) {
    var o1 = ctx.createOscillator();
    var o2 = ctx.createOscillator();
    var flt = ctx.createBiquadFilter();
    var g = ctx.createGain();
    o1.type = 'sawtooth'; o1.frequency.setValueAtTime(freq, time); o1.detune.value = -5;
    o2.type = 'triangle'; o2.frequency.setValueAtTime(freq, time); o2.detune.value = 5;
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(2400, time);
    flt.frequency.exponentialRampToValueAtTime(980, time + STEP_SEC * 2.2);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(0.095, time + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, time + STEP_SEC * 2.3);
    o1.connect(flt); o2.connect(flt); flt.connect(g); g.connect(musicTone);
    o1.start(time); o2.start(time);
    o1.stop(time + STEP_SEC * 2.4); o2.stop(time + STEP_SEC * 2.4);
  }

  function scheduleMusicStep(stepIdx, time) {
    var bar = Math.floor(stepIdx / 16) % 8;
    var s = stepIdx % 16;

    if (s === 0) schedulePadChord(time, BAR_CHORDS[bar]);
    if (s === 0 || s === 4 || s === 8 || s === 12 || (bar % 4 === 3 && s === 14)) {
      scheduleKick(time, s === 0 || s === 8);
    }
    if (s === 4 || s === 12) scheduleSnare(time);
    if (s % 2 === 0) scheduleHat(time, s === 2 || s === 10);
    else if (s === 7 || s === 15) scheduleHat(time, false);

    var bPat = BASS_PATTERN[s];
    if (bPat > 0) {
      var root = BAR_BASS_ROOTS[bar];
      if (bar === 7 && s >= 8) root = 55.00;
      var bFreq = root;
      if (bPat === 2) bFreq = root * 2.0;
      else if (bPat === 3) bFreq = root * 1.498;
      scheduleBass(time, bFreq, s === 0 || s === 8);
    }

    var arpIdx = ARP_PATTERN[s];
    if (arpIdx >= 0) {
      var chord = BAR_CHORDS[bar];
      scheduleArp(time, chord[arpIdx] * 2.0, bar >= 4);
    }

    if (bar >= 4) {
      var leadFreq = LEAD_BARS[bar - 4][s];
      if (leadFreq > 0) scheduleLead(time, leadFreq);
    }
  }

  function musicSchedulerTick() {
    if (!ctx || !musicRunning || !musicEnabled || ctx.state !== 'running') return;
    if (nextNoteTime < ctx.currentTime - 0.25) {
      nextNoteTime = ctx.currentTime + 0.04;
    }
    while (nextNoteTime < ctx.currentTime + SCHEDULE_AHEAD_SEC) {
      scheduleMusicStep(musicStep, nextNoteTime);
      musicStep = (musicStep + 1) % 128;
      nextNoteTime += STEP_SEC;
    }
  }

  function startMusic() {
    if (!musicEnabled || !ctx) return;
    if (musicRunning && musicTimer) return;
    musicRunning = true;
    nextNoteTime = ctx.currentTime + 0.05;
    musicTimer = setInterval(musicSchedulerTick, LOOKAHEAD_MS);
    musicSchedulerTick();
  }

  function stopMusic() {
    musicRunning = false;
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  function unlock(onReady) {
    if (!ensureInit()) return false;
    if (ctx.state === 'suspended') {
      try {
        var p = ctx.resume();
        if (p && typeof p.then === 'function') {
          p.then(function () {
            if (musicEnabled) startMusic();
            applyMusicDucking(false);
            if (typeof onReady === 'function') onReady();
          }).catch(function () { /* waiting for gesture */ });
        }
      } catch (e) { /* ignore */ }
    } else if (typeof onReady === 'function') {
      onReady();
    }
    if (musicEnabled) startMusic();
    applyMusicDucking(false);
    return ctx.state === 'running';
  }

  function tryAutoplay() {
    if (!ensureInit()) return false;
    if (ctx.state === 'running') {
      if (musicEnabled) startMusic();
      return true;
    }
    try {
      var p = ctx.resume();
      if (p && typeof p.then === 'function') {
        p.then(function () {
          if (ctx && ctx.state === 'running' && musicEnabled) {
            startMusic();
            applyMusicDucking(false);
          }
        }).catch(function () { /* browser requires user interaction */ });
      }
    } catch (e) { /* ignore */ }
    return ctx.state === 'running';
  }

  function setMusicContext(mode) {
    if (!mode) return;
    musicContext = mode;
    applyMusicDucking(false);
  }

  function setCrowdLevel(level) {
    crowdTarget = clamp(Number(level) || 0, 0, 1);
  }

  function triggerCrowdCheer(intensity) {
    if (!initialized || muted) return;
    var boost = clamp(Number(intensity) || 0.7, 0.25, 1.0);
    if (boost > crowdBoost) crowdBoost = boost;
  }

  // ---------- Exhaust Pops / Overrun Crackles ----------
  function playExhaustPop(intensity) {
    if (!initialized || !ctx || muted || ctx.state !== 'running') return;
    var now = ctx.currentTime;
    if (now - lastPopTime < 0.14) return;
    lastPopTime = now;

    var s = clamp(intensity || 0.7, 0.25, 1.0);
    var taps = s > 0.65 ? (Math.random() < 0.55 ? 2 : 3) : 1;

    for (var i = 0; i < taps; i++) {
      var t = now + i * (0.048 + Math.random() * 0.055);
      var amp = s * (i === 0 ? 1.0 : (0.72 - i * 0.15));

      // Low-mid exhaust pressure thump
      var thump = ctx.createOscillator();
      var tg = ctx.createGain();
      thump.type = 'triangle';
      thump.frequency.setValueAtTime(175 + Math.random() * 65, t);
      thump.frequency.exponentialRampToValueAtTime(52, t + 0.042);
      tg.gain.setValueAtTime(0.001, t);
      tg.gain.linearRampToValueAtTime(0.24 * amp, t + 0.003);
      tg.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      thump.connect(tg);
      tg.connect(engineBus);
      thump.start(t);
      thump.stop(t + 0.062);

      // Sharp exhaust crackle burst
      if (noiseBuffer) {
        var n = ctx.createBufferSource();
        n.buffer = noiseBuffer;
        var bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1150 + Math.random() * 950, t);
        bp.Q.value = 1.8;
        var ng = ctx.createGain();
        ng.gain.setValueAtTime(0.001, t);
        ng.gain.linearRampToValueAtTime(0.22 * amp, t + 0.002);
        ng.gain.exponentialRampToValueAtTime(0.001, t + 0.042);
        n.connect(bp); bp.connect(ng); ng.connect(engineBus);
        n.start(t, Math.random() * 1.2, 0.048);
      }
    }
  }

  // ---------- Spatialized AI Opponent Audio (Distance + Stereo Pan + Doppler) ----------
  function silenceAIVoices(now) {
    activeAIVoiceCount = 0;
    for (var i = 0; i < aiVoices.length; i++) {
      aiVoices[i].gain.gain.setTargetAtTime(0.0001, now, 0.06);
    }
  }

  function updateAIOpponents(opponents) {
    if (!initialized || !ctx || ctx.state !== 'running') return;
    var now = ctx.currentTime;
    if (!opponents || !opponents.length) {
      silenceAIVoices(now);
      return;
    }

    var count = Math.min(MAX_AI_VOICES, opponents.length);
    activeAIVoiceCount = count;

    for (var i = 0; i < MAX_AI_VOICES; i++) {
      var voice = aiVoices[i];
      if (i >= count) {
        voice.gain.gain.setTargetAtTime(0.0001, now, 0.06);
        continue;
      }
      var opp = opponents[i];
      var dist = Math.max(2.5, opp.dist || 120);
      var sr = clamp(opp.speedRatio || 0, 0, 1.1);
      var doppler = clamp(opp.doppler || 1.0, 0.72, 1.38);
      var pan = clamp(opp.pan || 0, -0.92, 0.92);

      // Estimate AI engine RPM curve (4,400..14,400 RPM across 10-speed gearbox)
      var aiGearFrac = (sr * 9.2) % 1;
      var aiRpm = 4400 + sr * 8200 + aiGearFrac * 1800;
      var rate = clamp((aiRpm / 8800) * doppler * voice.timbreOffset, 0.45, 2.25);

      // Inverse-distance rolloff + air absorption lowpass filter
      var distAtten = 1.0 / (1.0 + Math.pow(dist / 15.0, 1.65));
      var targetGain = clamp(distAtten * (0.16 + sr * 0.24), 0.0001, 0.34);
      var cutoff = clamp(4200 * distAtten + 480 + sr * 900, 480, 5200);

      voice.src.playbackRate.setTargetAtTime(rate, now, 0.045);
      voice.filter.frequency.setTargetAtTime(cutoff, now, 0.055);
      voice.gain.gain.setTargetAtTime(targetGain, now, 0.05);
      if (voice.panner) {
        voice.panner.pan.setTargetAtTime(pan, now, 0.045);
      }
    }
  }

  // ---------- Main Per-Frame Telemetry Update ----------
  // Supports both rich telemetry object { speedRatio, rpm, maxRpm, gear, throttle,
  // braking, offTrackBlend, tyreSlip, raceActive, inRaceView, countingDown, revBlip }
  // and legacy positional signature (speedRatio, isBraking, isOffTrack, raceActive, inRaceView, throttle)
  function update(arg0, isBraking, isOffTrack, raceActive, inRaceView, throttle) {
    if (!initialized || !ctx || ctx.state !== 'running') return;
    var now = ctx.currentTime;

    var sr, rpm, maxRpm, gear, thr, brk, offBlend, tyreSlip, active, inView, countingDown, revBlip;
    if (arg0 && typeof arg0 === 'object') {
      sr           = clamp(arg0.speedRatio || 0, 0, 1.25);
      maxRpm       = arg0.maxRpm || 15000;
      rpm          = clamp(arg0.rpm || (4200 + sr * 9600), 3200, maxRpm + 800);
      gear         = arg0.gear || 0;
      thr          = clamp(arg0.throttle || 0, 0, 1);
      brk          = !!arg0.braking;
      offBlend     = clamp(arg0.offTrackBlend !== undefined ? arg0.offTrackBlend : (arg0.offTrack ? 1 : 0), 0, 1);
      tyreSlip     = clamp(arg0.tyreSlip || 0, 0, 1);
      active       = !!arg0.raceActive;
      inView       = !!arg0.inRaceView;
      countingDown = !!arg0.countingDown;
      revBlip      = clamp(arg0.revBlip || 0, 0, 1);
    } else {
      sr           = clamp(arg0 || 0, 0, 1.25);
      maxRpm       = 15000;
      thr          = clamp(throttle || 0, 0, 1);
      brk          = !!isBraking;
      offBlend     = isOffTrack ? 1 : 0;
      tyreSlip     = (brk && sr > 0.25) ? clamp(sr * 0.85, 0, 1) : 0;
      active       = !!raceActive;
      inView       = !!inRaceView;
      countingDown = false;
      revBlip      = 0;
      gear         = sr < 0.02 ? 0 : clamp(Math.ceil(sr * 10), 1, 10);
      rpm          = active ? (4600 + sr * 8000 + ((sr * 9.2) % 1) * 2000 + thr * 600) : 4200;
    }

    // Smoothly duck background music during live racing; keep music continuous across every screen
    var nextCtx = active ? 'race' : (inView ? 'pause' : 'menu');
    if (musicContext !== nextCtx) musicContext = nextCtx;
    applyMusicDucking(false);

    if (!inView) {
      engMasterGain.gain.setTargetAtTime(0.0001, now, 0.08);
      windGain.gain.setTargetAtTime(0.0001, now, 0.08);
      screechGain.gain.setTargetAtTime(0.0001, now, 0.06);
      asphaltGain.gain.setTargetAtTime(0.0001, now, 0.06);
      gravelGain.gain.setTargetAtTime(0.0001, now, 0.06);
      crowdGain.gain.setTargetAtTime(0.0001, now, 0.12);
      if (crowdMidGain) crowdMidGain.gain.setTargetAtTime(0.0001, now, 0.12);
      if (crowdHighGain) crowdHighGain.gain.setTargetAtTime(0.0001, now, 0.12);
      silenceAIVoices(now);
      crowdBoost = 0;
      return;
    }

    // ---- A. Multi-Layer Realistic F1 Engine Crossfading & Pitch Tracking ----
    var effRpm = active
      ? rpm
      : (countingDown ? (4300 + thr * 5200 + Math.sin(now * 11) * 140) : (4150 + Math.sin(now * 8.5) * 95));
    var rpmNorm = clamp((effRpm - 3800) / (maxRpm - 3800), 0, 1.05);
    var load = active ? clamp(Math.max(thr, revBlip * 0.85), 0, 1) : (countingDown ? clamp(0.25 + thr * 0.75, 0, 1) : 0.12);

    // Trigger authentic exhaust overrun pops when snapping off throttle from high RPM
    if (active && lastThrottle > 0.35 && thr < 0.08 && effRpm > 8400 && sr > 0.25) {
      playExhaustPop(clamp(0.45 + rpmNorm * 0.55, 0.45, 1.0));
    } else if (active && brk && thr < 0.05 && effRpm > 9200 && Math.random() < 0.025) {
      playExhaustPop(0.58);
    }

    // Smooth crossfade weights across Idle, Mid-Load, High-RPM, and Overrun Decel
    var wIdle  = clamp(1.0 - (effRpm - 4800) / 3400, 0, 1);
    var wHigh  = clamp((effRpm - 9200) / 4200, 0, 1);
    var wMid   = clamp(1.0 - wIdle * 0.85 - wHigh * 0.55, 0.08, 1);
    var wDecel = (active && load < 0.30 && effRpm > 5600)
      ? clamp((1.0 - load / 0.30) * clamp((effRpm - 5400) / 3800, 0, 1), 0, 1)
      : 0;

    var onLoadScale = 0.48 + 0.52 * load;
    var idleGain  = Math.max(0.0001, wIdle * (0.72 + 0.28 * load));
    var midGain   = Math.max(0.0001, wMid * onLoadScale * (1.0 - wDecel * 0.62));
    var highGain  = Math.max(0.0001, wHigh * (0.58 + 0.42 * load) * (1.0 - wDecel * 0.48));
    var decelGain = Math.max(0.0001, wDecel * 0.88);

    // Pitch-track each seamless loop accurately to live RPM
    if (engLayers.idle) {
      engLayers.idle.src.playbackRate.setTargetAtTime(clamp(effRpm / engLayers.idle.baseRpm, 0.68, 2.2), now, 0.028);
      engLayers.idle.gain.gain.setTargetAtTime(idleGain, now, 0.035);
    }
    if (engLayers.mid) {
      engLayers.mid.src.playbackRate.setTargetAtTime(clamp(effRpm / engLayers.mid.baseRpm, 0.48, 1.85), now, 0.025);
      engLayers.mid.gain.gain.setTargetAtTime(midGain, now, 0.03);
    }
    if (engLayers.high) {
      engLayers.high.src.playbackRate.setTargetAtTime(clamp(effRpm / engLayers.high.baseRpm, 0.56, 1.28), now, 0.022);
      engLayers.high.gain.gain.setTargetAtTime(highGain, now, 0.03);
    }
    if (engLayers.decel) {
      engLayers.decel.src.playbackRate.setTargetAtTime(clamp(effRpm / engLayers.decel.baseRpm, 0.46, 1.68), now, 0.028);
      engLayers.decel.gain.gain.setTargetAtTime(decelGain, now, 0.035);
    }

    // Dynamic exhaust formant & lowpass open aggressively under throttle + high RPM
    var bodyCutoff = active
      ? (1150 + rpmNorm * 4200 + load * 1900)
      : (countingDown ? (950 + load * 2600) : 820);
    engBodyFilter.frequency.setTargetAtTime(clamp(bodyCutoff, 680, 7600), now, 0.035);
    engFormantFilter.frequency.setTargetAtTime(640 + rpmNorm * 1500 + load * 260, now, 0.04);
    engFormantFilter.gain.setTargetAtTime(2.6 + load * 3.4 + rpmNorm * 1.4, now, 0.04);

    // MGU-H / Turbocharger spool whine tracks high RPM & boost
    if (turboOsc && turboGain) {
      var turboFreq = 1850 + rpmNorm * 3800 + load * 650;
      var turboLvl = active ? clamp((rpmNorm * 0.65 + load * 0.35 - 0.25) * 0.065, 0.0001, 0.055) : 0.0001;
      turboOsc.frequency.setTargetAtTime(turboFreq, now, 0.04);
      turboGain.gain.setTargetAtTime(turboLvl, now, 0.05);
    }

    // Master engine level (with crisp 100 ms upshift ignition-cut dip + smooth torque recovery)
    var cutMult = now < shiftCutUntil ? 0.46 : 1.0;
    var baseEngLvl = active
      ? (0.20 + rpmNorm * 0.16 + load * 0.10) * cutMult
      : (countingDown ? (0.14 + load * 0.14) : 0.095);
    engMasterGain.gain.setTargetAtTime(baseEngLvl, now, now < shiftCutUntil ? 0.014 : 0.042);

    // ---- B. High-Speed Aerodynamic Wind Noise ----
    var windLvl = active ? Math.pow(sr, 2.1) * 0.22 : 0.0001;
    windGain.gain.setTargetAtTime(Math.max(0.0001, windLvl), now, 0.07);
    windFilter.frequency.setTargetAtTime(420 + sr * 2150, now, 0.07);
    if (windSrc) windSrc.playbackRate.setTargetAtTime(0.85 + sr * 0.45, now, 0.08);

    // ---- C. Slip-Driven Tyre Squeal (Sharp Turns & Heavy Braking) ----
    var slipIntensity = active ? clamp(tyreSlip, 0, 1) : 0;
    var screechLvl = slipIntensity > 0.06 ? (Math.pow(slipIntensity, 1.15) * 0.24 * clamp(0.45 + sr * 0.65, 0.45, 1.1)) : 0.0001;
    screechGain.gain.setTargetAtTime(Math.max(0.0001, screechLvl), now, 0.035);
    screechFilter.frequency.setTargetAtTime(1420 + slipIntensity * 720 + sr * 340, now, 0.04);
    if (screechSrc) screechSrc.playbackRate.setTargetAtTime(0.86 + slipIntensity * 0.28 + sr * 0.14, now, 0.045);

    // ---- D. Surface-Aware Road Noise (Asphalt Rolling + Off-Track Gravel) ----
    var aspLvl = (active && sr > 0.02) ? (Math.pow(sr, 0.85) * 0.18 * (1.0 - offBlend * 0.68)) : 0.0001;
    asphaltGain.gain.setTargetAtTime(Math.max(0.0001, aspLvl), now, 0.06);
    asphaltFilter.frequency.setTargetAtTime(320 + sr * 1180, now, 0.06);
    if (asphaltSrc) asphaltSrc.playbackRate.setTargetAtTime(0.76 + sr * 0.56, now, 0.06);

    var grvLvl = (active && offBlend > 0.02 && sr > 0.04) ? (offBlend * Math.min(1, sr * 1.45) * 0.30) : 0.0001;
    gravelGain.gain.setTargetAtTime(Math.max(0.0001, grvLvl), now, 0.045);
    gravelFilter.frequency.setTargetAtTime(950 + sr * 1500, now, 0.05);
    if (gravelSrc) gravelSrc.playbackRate.setTargetAtTime(0.82 + sr * 0.50, now, 0.05);

    // ---- E. Multi-Layered Stadium Crowd Cheering ----
    crowdBoost *= 0.962;
    if (crowdBoost < 0.005) crowdBoost = 0;
    var energy = Math.min(1, Math.max(crowdTarget, crowdBoost * 0.95));
    var wave = 0.88 + Math.sin(now * 2.9) * 0.08 + Math.sin(now * 6.4) * 0.04;
    var lowLv  = 0.009 + energy * 0.072 * wave;
    var midLv  = (0.003 + Math.pow(energy, 1.25) * 0.058) * (0.9 + Math.sin(now * 4.7) * 0.1);
    var highLv = Math.pow(energy, 1.5) * 0.036 * (0.85 + Math.sin(now * 8.1) * 0.15);

    crowdGain.gain.setTargetAtTime(lowLv, now, 0.14);
    crowdFilter.frequency.setTargetAtTime(480 + energy * 240, now, 0.14);
    if (crowdMidGain) {
      crowdMidGain.gain.setTargetAtTime(midLv, now, 0.14);
      crowdMidFilter.frequency.setTargetAtTime(1150 + energy * 450, now, 0.14);
    }
    if (crowdHighGain) {
      crowdHighGain.gain.setTargetAtTime(highLv, now, 0.14);
      crowdHighFilter.frequency.setTargetAtTime(2200 + energy * 650, now, 0.14);
    }

    lastRpm = effRpm;
    lastGear = gear;
    lastThrottle = thr;
  }

  // ---------- Distinct Upshift & Downshift Gear Sounds ----------
  function playGearShift(upshift, rpmNorm) {
    if (!initialized || !ctx || muted || ctx.state !== 'running') return;
    var now = ctx.currentTime;
    var r = clamp(rpmNorm !== undefined ? rpmNorm : 0.78, 0.25, 1.0);

    if (upshift) {
      // Crisp 85 ms (80-120 ms) F1 power interruption & ignition cut synchronized with physics
      shiftCutUntil = now + 0.088;

      // Crisp exhaust ignition-cut bark synchronized with RPM drop
      var bark = ctx.createOscillator();
      var flt = ctx.createBiquadFilter();
      var g = ctx.createGain();
      bark.type = 'sawtooth';
      bark.frequency.setValueAtTime(280 + r * 145, now);
      bark.frequency.exponentialRampToValueAtTime(102 + r * 38, now + 0.095);
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(860 + r * 640, now);
      flt.frequency.exponentialRampToValueAtTime(440, now + 0.10);
      flt.Q.value = 1.6;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.22, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      bark.connect(flt); flt.connect(g); g.connect(engineBus);
      bark.start(now); bark.stop(now + 0.12);

      // Pneumatic paddle-shift mechanical actuation + re-engagement latch at ~95 ms
      if (noiseBuffer) {
        var n = ctx.createBufferSource();
        n.buffer = noiseBuffer;
        var bp = ctx.createBiquadFilter();
        bp.type = 'bandpass'; bp.frequency.value = 1600; bp.Q.value = 2.2;
        var ng = ctx.createGain();
        ng.gain.setValueAtTime(0.15, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.036);
        n.connect(bp); bp.connect(ng); ng.connect(engineBus);
        n.start(now, Math.random() * 0.5, 0.042);

        var n2 = ctx.createBufferSource();
        n2.buffer = noiseBuffer;
        var bp2 = ctx.createBiquadFilter();
        bp2.type = 'bandpass'; bp2.frequency.value = 960; bp2.Q.value = 2.0;
        var ng2 = ctx.createGain();
        ng2.gain.setValueAtTime(0.001, now + 0.092);
        ng2.gain.linearRampToValueAtTime(0.11, now + 0.098);
        ng2.gain.exponentialRampToValueAtTime(0.001, now + 0.132);
        n2.connect(bp2); bp2.connect(ng2); ng2.connect(engineBus);
        n2.start(now + 0.092, Math.random() * 0.5, 0.048);
      }
    } else {
      // Downshift: realistic automatic rev-match throttle blip + exhaust pop!
      var blip1 = ctx.createOscillator();
      var blip2 = ctx.createOscillator();
      var bFlt = ctx.createBiquadFilter();
      var bg = ctx.createGain();

      blip1.type = 'sawtooth';
      blip2.type = 'triangle';
      var fStart = 210 + r * 110;
      var fPeak  = 345 + r * 165;
      blip1.frequency.setValueAtTime(fStart, now);
      blip1.frequency.exponentialRampToValueAtTime(fPeak, now + 0.038);
      blip1.frequency.exponentialRampToValueAtTime(fStart * 1.12, now + 0.115);

      blip2.frequency.setValueAtTime(fStart * 2.0, now);
      blip2.frequency.exponentialRampToValueAtTime(fPeak * 2.0, now + 0.038);
      blip2.frequency.exponentialRampToValueAtTime(fStart * 2.24, now + 0.115);

      bFlt.type = 'lowpass';
      bFlt.Q.value = 2.2;
      bFlt.frequency.setValueAtTime(950, now);
      bFlt.frequency.exponentialRampToValueAtTime(2800, now + 0.038);
      bFlt.frequency.exponentialRampToValueAtTime(1050, now + 0.115);

      bg.gain.setValueAtTime(0.001, now);
      bg.gain.linearRampToValueAtTime(0.22, now + 0.012);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.125);

      var b2g = ctx.createGain(); b2g.gain.value = 0.52;
      blip1.connect(bFlt);
      blip2.connect(b2g); b2g.connect(bFlt);
      bFlt.connect(bg); bg.connect(engineBus);
      blip1.start(now); blip2.start(now);
      blip1.stop(now + 0.135); blip2.stop(now + 0.135);

      // Subtle pneumatic downshift clack + overrun exhaust crackle
      if (r > 0.45) {
        playExhaustPop(0.55 + r * 0.35);
      }
    }
  }

  // Realistic standing-start F1 launch surge (exhaust bite + brief rear-tyre traction chirp)
  function playLaunchSurge() {
    if (!initialized || !ctx || muted || ctx.state !== 'running') return;
    var now = ctx.currentTime;

    var src = ctx.createBufferSource();
    src.buffer = getLoopBuffer('mid');
    src.loop = true;
    src.playbackRate.setValueAtTime(0.58, now);
    src.playbackRate.exponentialRampToValueAtTime(1.18, now + 0.36);

    var flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.Q.value = 1.6;
    flt.frequency.setValueAtTime(980, now);
    flt.frequency.exponentialRampToValueAtTime(3600, now + 0.34);

    var g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.44);

    src.connect(flt); flt.connect(g); g.connect(engineBus);
    src.start(now); src.stop(now + 0.46);

    // Subtle standing-start rear tyre traction chirp
    var chirp = ctx.createBufferSource();
    chirp.buffer = getLoopBuffer('tyre');
    chirp.loop = true;
    chirp.playbackRate.setValueAtTime(0.95, now);
    chirp.playbackRate.linearRampToValueAtTime(1.15, now + 0.24);
    var cFlt = ctx.createBiquadFilter();
    cFlt.type = 'bandpass'; cFlt.frequency.value = 1620; cFlt.Q.value = 3.0;
    var cg = ctx.createGain();
    cg.gain.setValueAtTime(0.001, now);
    cg.gain.linearRampToValueAtTime(0.11, now + 0.035);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    chirp.connect(cFlt); cFlt.connect(cg); cg.connect(envBus);
    chirp.start(now); chirp.stop(now + 0.30);
  }

  // ---------- Realistic Engine Startup & Shutdown Sequences ----------
  function playEngineStartup() {
    unlock();
    if (!ctx || muted || ctx.state !== 'running') return;
    var now = ctx.currentTime;

    // Stage 1: High-torque starter motor cranking whine (0.00s -> 0.28s)
    var starter = ctx.createOscillator();
    var starterG = ctx.createGain();
    starter.type = 'triangle';
    starter.frequency.setValueAtTime(340, now);
    starter.frequency.linearRampToValueAtTime(510, now + 0.26);
    starterG.gain.setValueAtTime(0.001, now);
    starterG.gain.linearRampToValueAtTime(0.11, now + 0.04);
    starterG.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
    starter.connect(starterG); starterG.connect(engineBus);
    starter.start(now); starter.stop(now + 0.32);

    // Stage 2 & 3: Combustion fire-up -> fierce flare -> settle into warm idle (0.24s -> 1.35s)
    var src = ctx.createBufferSource();
    src.buffer = getLoopBuffer('mid');
    src.loop = true;
    src.playbackRate.setValueAtTime(0.42, now + 0.22);
    src.playbackRate.exponentialRampToValueAtTime(1.18, now + 0.50);
    src.playbackRate.exponentialRampToValueAtTime(0.52, now + 1.25);

    var flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.Q.value = 2.0;
    flt.frequency.setValueAtTime(620, now + 0.22);
    flt.frequency.exponentialRampToValueAtTime(3600, now + 0.50);
    flt.frequency.exponentialRampToValueAtTime(980, now + 1.25);

    var g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now + 0.22);
    g.gain.linearRampToValueAtTime(0.30, now + 0.34);
    g.gain.setValueAtTime(0.24, now + 0.62);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.32);

    src.connect(flt); flt.connect(g); g.connect(engineBus);
    src.start(now + 0.22);
    src.stop(now + 1.36);

    // Exhaust ignition fire bark
    if (noiseBuffer) {
      var n = ctx.createBufferSource();
      n.buffer = noiseBuffer;
      var bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 540; bp.Q.value = 1.4;
      var ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, now + 0.24);
      ng.gain.linearRampToValueAtTime(0.22, now + 0.27);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
      n.connect(bp); bp.connect(ng); ng.connect(engineBus);
      n.start(now + 0.24, 0.1, 0.22);
    }
  }

  function playEngineShutdown() {
    if (!initialized || !ctx || muted || ctx.state !== 'running') return;
    var now = ctx.currentTime;

    // Decelerating engine kill-switch spin-down using realistic idle/decel buffer
    var src = ctx.createBufferSource();
    src.buffer = getLoopBuffer('idle');
    src.loop = true;
    src.playbackRate.setValueAtTime(1.15, now);
    src.playbackRate.exponentialRampToValueAtTime(0.24, now + 0.56);

    var flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(1450, now);
    flt.frequency.exponentialRampToValueAtTime(220, now + 0.56);

    var g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.60);

    src.connect(flt); flt.connect(g); g.connect(engineBus);
    src.start(now); src.stop(now + 0.64);

    // Subtle MGU-H / turbo turbine coast-down whistle
    var whine = ctx.createOscillator();
    var wg = ctx.createGain();
    whine.type = 'sine';
    whine.frequency.setValueAtTime(2200, now);
    whine.frequency.exponentialRampToValueAtTime(340, now + 0.55);
    wg.gain.setValueAtTime(0.045, now);
    wg.gain.exponentialRampToValueAtTime(0.0008, now + 0.58);
    whine.connect(wg); wg.connect(engineBus);
    whine.start(now); whine.stop(now + 0.60);
  }

  // ---------- Racing-Themed UI Sound Effects ----------
  function playHover() {
    var nowMs = Date.now();
    if (nowMs - lastHoverMs < 48) return;
    lastHoverMs = nowMs;
    if (!initialized || !ctx || muted || ctx.state !== 'running') return;
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1240, now);
    osc.frequency.exponentialRampToValueAtTime(1520, now + 0.028);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.028, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.032);
    osc.connect(g); g.connect(envBus);
    osc.start(now); osc.stop(now + 0.036);
  }

  function playClick() {
    var nowMs = Date.now();
    if (nowMs - lastClickMs < 35) return;
    lastClickMs = nowMs;
    unlock();
    if (!ctx || muted || ctx.state !== 'running') return;
    var now = ctx.currentTime;

    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(1060, now + 0.042);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.095, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(g); g.connect(envBus);
    osc.start(now); osc.stop(now + 0.062);

    if (noiseBuffer) {
      var n = ctx.createBufferSource();
      n.buffer = noiseBuffer;
      var bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 3200; bp.Q.value = 2.0;
      var ng = ctx.createGain();
      ng.gain.setValueAtTime(0.05, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.018);
      n.connect(bp); bp.connect(ng); ng.connect(envBus);
      n.start(now, 0.1, 0.022);
    }
  }

  // Start Race — realistic F1 engine startup rev + cinematic launch sub-drop
  function playStartRace() {
    unlock();
    if (!ctx || muted || ctx.state !== 'running') return;
    var now = ctx.currentTime;

    var src = ctx.createBufferSource();
    src.buffer = getLoopBuffer('mid');
    src.loop = true;
    src.playbackRate.setValueAtTime(0.58, now);
    src.playbackRate.exponentialRampToValueAtTime(1.52, now + 0.28);
    src.playbackRate.exponentialRampToValueAtTime(0.82, now + 0.58);

    var flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.Q.value = 2.0;
    flt.frequency.setValueAtTime(800, now);
    flt.frequency.exponentialRampToValueAtTime(4200, now + 0.28);
    flt.frequency.exponentialRampToValueAtTime(1250, now + 0.58);

    var revGain = ctx.createGain();
    revGain.gain.setValueAtTime(0.001, now);
    revGain.gain.linearRampToValueAtTime(0.32, now + 0.04);
    revGain.gain.setValueAtTime(0.28, now + 0.30);
    revGain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);

    src.connect(flt); flt.connect(revGain); revGain.connect(engineBus);
    src.start(now); src.stop(now + 0.65);

    var sub = ctx.createOscillator();
    var subG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(110, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.36);
    subG.gain.setValueAtTime(0.001, now);
    subG.gain.linearRampToValueAtTime(0.26, now + 0.015);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.40);
    sub.connect(subG); subG.connect(envBus);
    sub.start(now); sub.stop(now + 0.42);
  }

  function playTrackSelect() {
    unlock();
    if (!ctx || muted || ctx.state !== 'running') return;
    var now = ctx.currentTime;
    var freqs = [587.33, 880.0];
    freqs.forEach(function (f, i) {
      var t = now + i * 0.048;
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.085 : 0.105, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(g); g.connect(envBus);
      osc.start(t); osc.stop(t + 0.12);
    });
  }

  function playCarSelect() {
    unlock();
    if (!ctx || muted || ctx.state !== 'running') return;
    var now = ctx.currentTime;

    var src = ctx.createBufferSource();
    src.buffer = getLoopBuffer('mid');
    src.loop = true;
    src.playbackRate.setValueAtTime(0.68, now);
    src.playbackRate.exponentialRampToValueAtTime(1.24, now + 0.075);
    src.playbackRate.exponentialRampToValueAtTime(0.74, now + 0.18);

    var flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(2200, now);
    flt.frequency.exponentialRampToValueAtTime(760, now + 0.18);

    var g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.20, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

    src.connect(flt); flt.connect(g); g.connect(engineBus);
    src.start(now); src.stop(now + 0.21);

    var click = ctx.createOscillator();
    var cg = ctx.createGain();
    click.type = 'triangle';
    click.frequency.setValueAtTime(920, now);
    click.frequency.exponentialRampToValueAtTime(520, now + 0.025);
    cg.gain.setValueAtTime(0.075, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    click.connect(cg); cg.connect(envBus);
    click.start(now); click.stop(now + 0.035);
  }

  function playBack() {
    unlock();
    if (!ctx || muted || ctx.state !== 'running') return;
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.085);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.08, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(g); g.connect(envBus);
    osc.start(now); osc.stop(now + 0.105);
  }

  function playCountdownBeep(isGo) {
    unlock();
    if (!ctx || muted || ctx.state !== 'running') return;
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = isGo ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(isGo ? 980 : 520, now);
    if (isGo) osc.frequency.exponentialRampToValueAtTime(1180, now + 0.25);
    g.gain.setValueAtTime(isGo ? 0.22 : 0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isGo ? 0.36 : 0.18));
    osc.connect(g); g.connect(envBus);
    osc.start(now); osc.stop(now + (isGo ? 0.38 : 0.2));
  }

  function playCollision(strength) {
    if (!initialized || !ctx || muted || ctx.state !== 'running') return;
    var now = ctx.currentTime;
    var s = clamp(strength || 0.6, 0.2, 1.0);

    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.18);
    g.gain.setValueAtTime(0.30 * s, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(g); g.connect(envBus);
    osc.start(now); osc.stop(now + 0.24);

    if (noiseBuffer) {
      var nSrc = ctx.createBufferSource();
      nSrc.buffer = noiseBuffer;
      var hp = ctx.createBiquadFilter();
      hp.type = 'bandpass'; hp.frequency.value = 1250;
      var ng = ctx.createGain();
      ng.gain.setValueAtTime(0.20 * s, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      nSrc.connect(hp); hp.connect(ng); ng.connect(envBus);
      nSrc.start(now, Math.random() * 0.6, 0.17);
    }
  }

  function playCelebration() {
    unlock();
    if (!ctx || muted || ctx.state !== 'running') return;
    var now = ctx.currentTime;
    crowdBoost = 1.0;

    var notes = [587.33, 739.99, 880.00, 1174.66];
    notes.forEach(function (f, i) {
      var t = now + i * 0.095;
      var o1 = ctx.createOscillator();
      var o2 = ctx.createOscillator();
      var flt = ctx.createBiquadFilter();
      var g = ctx.createGain();
      o1.type = 'triangle'; o1.frequency.setValueAtTime(f, t);
      o2.type = 'sawtooth'; o2.frequency.setValueAtTime(f * 0.5, t);
      flt.type = 'lowpass'; flt.frequency.setValueAtTime(2400, t);
      var dur = i === notes.length - 1 ? 0.65 : 0.28;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(i === notes.length - 1 ? 0.18 : 0.13, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o1.connect(flt); o2.connect(flt); flt.connect(g); g.connect(envBus);
      o1.start(t); o2.start(t);
      o1.stop(t + dur + 0.04); o2.stop(t + dur + 0.04);
    });
  }

  // ---------- Cinematic Intro Sound Effects ----------
  function playIntroIgnition() {
    if (!initialized || !ctx || muted || ctx.state !== 'running') return;
    var now = ctx.currentTime;

    playEngineStartup();

    // Second dramatic high-RPM throttle blip before launch
    var src = ctx.createBufferSource();
    src.buffer = getLoopBuffer('high');
    src.loop = true;
    src.playbackRate.setValueAtTime(0.62, now + 0.80);
    src.playbackRate.exponentialRampToValueAtTime(1.12, now + 1.18);
    src.playbackRate.exponentialRampToValueAtTime(0.72, now + 1.56);

    var flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(1200, now + 0.80);
    flt.frequency.exponentialRampToValueAtTime(4800, now + 1.18);
    flt.frequency.exponentialRampToValueAtTime(1400, now + 1.56);

    var g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now + 0.80);
    g.gain.linearRampToValueAtTime(0.28, now + 0.92);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.58);

    src.connect(flt); flt.connect(g); g.connect(engineBus);
    src.start(now + 0.80); src.stop(now + 1.62);
  }

  function playIntroFlyby() {
    if (!initialized || !ctx || muted || ctx.state !== 'running') return;
    var now = ctx.currentTime;

    var src = ctx.createBufferSource();
    src.buffer = getLoopBuffer('high');
    src.loop = true;
    // Authentic F1 pack Doppler shift as cars scream past the trackside camera
    src.playbackRate.setValueAtTime(1.08, now);
    src.playbackRate.exponentialRampToValueAtTime(1.26, now + 0.36);
    src.playbackRate.exponentialRampToValueAtTime(0.64, now + 1.24);

    var flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.Q.value = 1.6;
    flt.frequency.setValueAtTime(1400, now);
    flt.frequency.exponentialRampToValueAtTime(5200, now + 0.38);
    flt.frequency.exponentialRampToValueAtTime(720, now + 1.24);

    var g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.36);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.28);

    var pan = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    src.connect(flt); flt.connect(g);
    if (pan) {
      pan.pan.setValueAtTime(-0.85, now);
      pan.pan.linearRampToValueAtTime(0.85, now + 1.15);
      g.connect(pan); pan.connect(engineBus);
    } else {
      g.connect(engineBus);
    }
    src.start(now); src.stop(now + 1.32);

    if (noiseBuffer) {
      var n = ctx.createBufferSource();
      n.buffer = noiseBuffer;
      var bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.Q.value = 1.1;
      bp.frequency.setValueAtTime(420, now);
      bp.frequency.exponentialRampToValueAtTime(2200, now + 0.38);
      bp.frequency.exponentialRampToValueAtTime(380, now + 1.15);
      var ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.18, now + 0.38);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 1.18);
      n.connect(bp); bp.connect(ng); ng.connect(envBus);
      n.start(now, 0.2, 1.22);
    }
  }

  function playIntroLogoHit() {
    if (!initialized || !ctx || muted || ctx.state !== 'running') return;
    var now = ctx.currentTime;

    var sub = ctx.createOscillator();
    var subG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(102, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.55);
    subG.gain.setValueAtTime(0.001, now);
    subG.gain.linearRampToValueAtTime(0.32, now + 0.018);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
    sub.connect(subG); subG.connect(envBus);
    sub.start(now); sub.stop(now + 0.72);

    var chord = [293.66, 440.00, 587.33];
    chord.forEach(function (f, idx) {
      var o = ctx.createOscillator();
      var flt = ctx.createBiquadFilter();
      var g = ctx.createGain();
      o.type = idx === 1 ? 'sawtooth' : 'triangle';
      o.frequency.setValueAtTime(f, now);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(2200, now);
      flt.frequency.exponentialRampToValueAtTime(620, now + 0.9);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(idx === 1 ? 0.07 : 0.095, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
      o.connect(flt); flt.connect(g); g.connect(envBus);
      o.start(now); o.stop(now + 0.98);
    });
  }

  // Smooth engine kill-switch spin-down + cockpit power-down cue on Quit Game confirmation
  function playShutdown() {
    if (!initialized || !ctx || muted || ctx.state !== 'running') return;
    playEngineShutdown();

    var now = ctx.currentTime;
    var sub = ctx.createOscillator();
    var g = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(120, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.34);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.36);
    sub.connect(g); g.connect(envBus);
    sub.start(now); sub.stop(now + 0.38);
  }

  // Stop all music, sound effects, continuous engine/surface loops, AI voices & suspend AudioContext
  function shutdown() {
    stopMusic();
    crowdTarget = 0;
    crowdBoost = 0;
    activeAIVoiceCount = 0;
    if (!initialized || !ctx) return;
    var now = ctx.currentTime;
    try {
      if (masterGain) masterGain.gain.setTargetAtTime(0, now, 0.015);
      if (musicGain) musicGain.gain.setTargetAtTime(0, now, 0.015);
      if (engMasterGain) engMasterGain.gain.setTargetAtTime(0.0001, now, 0.015);
      if (turboGain) turboGain.gain.setTargetAtTime(0.0001, now, 0.015);
      if (windGain) windGain.gain.setTargetAtTime(0.0001, now, 0.015);
      if (screechGain) screechGain.gain.setTargetAtTime(0.0001, now, 0.015);
      if (asphaltGain) asphaltGain.gain.setTargetAtTime(0.0001, now, 0.015);
      if (gravelGain) gravelGain.gain.setTargetAtTime(0.0001, now, 0.015);
      if (crowdGain) crowdGain.gain.setTargetAtTime(0.0001, now, 0.015);
      if (crowdMidGain) crowdMidGain.gain.setTargetAtTime(0.0001, now, 0.015);
      if (crowdHighGain) crowdHighGain.gain.setTargetAtTime(0.0001, now, 0.015);
      for (var k in engLayers) {
        if (engLayers[k] && engLayers[k].gain) {
          engLayers[k].gain.gain.setTargetAtTime(0.0001, now, 0.015);
        }
      }
      silenceAIVoices(now);
      if (ctx.state === 'running' && typeof ctx.suspend === 'function') {
        var sp = ctx.suspend();
        if (sp && typeof sp.catch === 'function') sp.catch(function () {});
      }
    } catch (e) { /* ignore shutdown audio errors */ }
  }

  function setMuted(m) {
    muted = !!m;
    applyBusVolumes(false);
    return muted;
  }

  function toggleMute() {
    unlock();
    return setMuted(!muted);
  }

  function setMusicVolume(v) {
    volMusic = clamp(Number(v), 0, 1);
    applyBusVolumes(false);
  }

  function setEngineVolume(v) {
    volEngine = clamp(Number(v), 0, 1);
    applyBusVolumes(false);
  }

  function setEnvVolume(v) {
    volEnv = clamp(Number(v), 0, 1);
    applyBusVolumes(false);
  }

  function setMusicEnabled(en) {
    musicEnabled = !!en;
    applyBusVolumes(false);
    applyMusicDucking(false);
    if (initialized) {
      if (musicEnabled) startMusic();
      else stopMusic();
    }
  }

  function getAudioTelemetry() {
    return {
      initialized: initialized,
      running: !!(initialized && ctx && ctx.state === 'running'),
      muted: muted,
      musicRunning: musicRunning,
      loadedAssets: loadedAssetCount,
      totalAssets: ASSET_KEYS.length,
      rpm: Math.round(lastRpm),
      gear: lastGear,
      activeAIVoices: activeAIVoiceCount,
      volumes: { music: volMusic, engine: volEngine, env: volEnv }
    };
  }

  window.RaceAudio = {
    unlock: unlock,
    tryAutoplay: tryAutoplay,
    preloadAssets: preloadAssets,
    setMusicContext: setMusicContext,
    update: update,
    updateAIOpponents: updateAIOpponents,
    playGearShift: playGearShift,
    playExhaustPop: playExhaustPop,
    playLaunchSurge: playLaunchSurge,
    playEngineStartup: playEngineStartup,
    playEngineShutdown: playEngineShutdown,
    playClick: playClick,
    playHover: playHover,
    playStartRace: playStartRace,
    playTrackSelect: playTrackSelect,
    playCarSelect: playCarSelect,
    playBack: playBack,
    playCountdownBeep: playCountdownBeep,
    playCollision: playCollision,
    playCelebration: playCelebration,
    playIntroIgnition: playIntroIgnition,
    playIntroFlyby: playIntroFlyby,
    playIntroLogoHit: playIntroLogoHit,
    playShutdown: playShutdown,
    shutdown: shutdown,
    setCrowdLevel: setCrowdLevel,
    triggerCrowdCheer: triggerCrowdCheer,
    setMuted: setMuted,
    toggleMute: toggleMute,
    isMuted: function () { return muted; },
    isAudioRunning: function () { return !!(initialized && ctx && ctx.state === 'running'); },
    isMusicRunning: function () { return musicRunning; },
    setMusicVolume: setMusicVolume,
    setEngineVolume: setEngineVolume,
    setEnvVolume: setEnvVolume,
    setMusicEnabled: setMusicEnabled,
    isMusicEnabled: function () { return musicEnabled; },
    getAudioTelemetry: getAudioTelemetry
  };
})();
