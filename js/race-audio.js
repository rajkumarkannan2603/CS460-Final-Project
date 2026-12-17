/* ============================================================================
   js/race-audio.js — Procedural Web Audio Engine for F1 Grand Prix
   Zero external audio files. Generates:
   - Continuous 128-step (8-bar A/B) lookahead procedural motorsport soundtrack
     (electronic percussion, driving racing bass, cinematic pads, pulse arp)
     playing seamlessly across every screen with automatic gameplay ducking
   - Automatic browser autoplay attempt + single-gesture unlock fallback
   - Realistic speed-dependent F1 V6 engine (multi-harmonic + turbo whine)
   - Gear-shift bark / ignition cut sound
   - Tyre screech on heavy cornering / braking
   - Gravel / grass rumble when off-track
   - Wind rush at high speed
   - Car-to-car / barrier collision thud
   - Spectator crowd cheering (3-band stadium roar synced to race excitement)
   - Racing-themed UI SFX: hover, click, start-race rev, track select,
     car select, back transition, starting lights, and checkered-flag fanfare
   - Independent Music, Engine, Environment/SFX volume buses + Master Mute
   ============================================================================ */
(function () {
  'use strict';

  var ctx = null;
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

  // Continuous engine & environment nodes
  var engOsc1 = null;
  var engOsc2 = null;
  var engOsc3 = null;
  var engFilter = null;
  var engGain = null;

  var windGain = null;
  var windFilter = null;
  var screechGain = null;
  var screechFilter = null;
  var gravelGain = null;
  var crowdGain = null;
  var crowdMidGain = null;
  var crowdHighGain = null;
  var crowdFilter = null;
  var crowdMidFilter = null;
  var crowdHighFilter = null;
  var crowdTarget = 0;
  var crowdBoost = 0;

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
  // Repeated over 8 bars (128 steps) with B-section melody lift on bars 5-8
  var BAR_BASS_ROOTS = [
    73.42,  // Bar 0: D2
    58.27,  // Bar 1: Bb1
    65.41,  // Bar 2: C2
    55.00,  // Bar 3: A1
    73.42,  // Bar 4: D2
    58.27,  // Bar 5: Bb1
    65.41,  // Bar 6: C2
    61.74   // Bar 7: B1/A1 turnaround tension (uses A1 on steps 8-15)
  ];

  // Warm triad frequencies (Hz) for cinematic pad swells on each bar
  var BAR_CHORDS = [
    [146.83, 220.00, 349.23], // Dm  (D3, A3, F4)
    [116.54, 174.61, 293.66], // Bb  (Bb2, F3, D4)
    [130.81, 196.00, 329.63], // C   (C3, G3, E4)
    [110.00, 164.81, 261.63], // Am  (A2, E3, C4)
    [146.83, 220.00, 349.23], // Dm
    [116.54, 174.61, 293.66], // Bb
    [130.81, 196.00, 329.63], // C
    [110.00, 164.81, 329.63]  // Asus/A5 cinematic lift
  ];

  // 16th-note driving bass octave/accent pattern per bar (0=rest, 1=root, 2=octave, 3=fifth)
  var BASS_PATTERN = [1, 0, 1, 1, 2, 0, 1, 0, 1, 1, 2, 0, 1, 0, 3, 1];

  // 16th-note pulse arp chord-tone indices (0..2 into BAR_CHORDS, -1=rest)
  var ARP_PATTERN = [0, 2, 1, 2, 0, 2, 1, -1, 0, 2, 1, 2, 2, 1, 0, -1];

  // Cinematic B-section lead motif (bars 4-7, 16 steps each, 0 = rest, Hz)
  var LEAD_BARS = [
    [587.33, 0, 0, 659.25, 0, 0, 698.46, 0, 659.25, 0, 587.33, 0, 523.25, 0, 0, 0],
    [587.33, 0, 0, 523.25, 0, 0, 466.16, 0, 0, 0, 523.25, 0, 587.33, 0, 0, 0],
    [659.25, 0, 0, 698.46, 0, 0, 783.99, 0, 698.46, 0, 659.25, 0, 587.33, 0, 0, 0],
    [659.25, 0, 0, 0, 587.33, 0, 523.25, 0, 440.00, 0, 0, 0, 523.25, 0, 587.33, 0]
  ];

  function createNoiseBuffer(audioCtx, seconds) {
    var len = Math.floor(audioCtx.sampleRate * seconds);
    var buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  function applyBusVolumes(immediate) {
    if (!ctx) return;
    var now = ctx.currentTime;
    var tc = immediate ? 0.01 : 0.04;
    if (masterGain) masterGain.gain.setTargetAtTime(muted ? 0 : 0.74, now, tc);
    if (musicBus) musicBus.gain.setTargetAtTime(musicEnabled ? volMusic : 0, now, tc);
    if (engineBus) engineBus.gain.setTargetAtTime(volEngine, now, tc);
    if (envBus) envBus.gain.setTargetAtTime(volEnv, now, tc);
  }

  function targetMusicLevel() {
    if (!musicEnabled) return 0;
    return musicContext === 'race' ? 0.145 : 0.28;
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

    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0 : 0.74;
    masterGain.connect(ctx.destination);

    musicBus = ctx.createGain();
    musicBus.gain.value = musicEnabled ? volMusic : 0;
    musicBus.connect(masterGain);

    engineBus = ctx.createGain();
    engineBus.gain.value = volEngine;
    engineBus.connect(masterGain);

    envBus = ctx.createGain();
    envBus.gain.value = volEnv;
    envBus.connect(masterGain);

    // ---- F1 Multi-Harmonic Engine ----
    engFilter = ctx.createBiquadFilter();
    engFilter.type = 'lowpass';
    engFilter.frequency.value = 380;
    engFilter.Q.value = 3.2;

    engGain = ctx.createGain();
    engGain.gain.value = 0.0001;

    engOsc1 = ctx.createOscillator();
    engOsc1.type = 'sawtooth';
    engOsc1.frequency.value = 82;

    engOsc2 = ctx.createOscillator();
    engOsc2.type = 'triangle';
    engOsc2.frequency.value = 164;

    engOsc3 = ctx.createOscillator();
    engOsc3.type = 'sine';
    engOsc3.frequency.value = 328;

    var osc2Gain = ctx.createGain(); osc2Gain.gain.value = 0.45;
    var osc3Gain = ctx.createGain(); osc3Gain.gain.value = 0.16;

    engOsc1.connect(engFilter);
    engOsc2.connect(osc2Gain); osc2Gain.connect(engFilter);
    engOsc3.connect(osc3Gain); osc3Gain.connect(engFilter);
    engFilter.connect(engGain);
    engGain.connect(engineBus);

    engOsc1.start();
    engOsc2.start();
    engOsc3.start();

    // Shared white noise buffer for wind, screech, gravel, crowd, and percussion
    noiseBuffer = createNoiseBuffer(ctx, 2.0);

    // ---- Wind Rush ----
    var windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuffer; windSrc.loop = true;
    windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass'; windFilter.frequency.value = 520; windFilter.Q.value = 0.7;
    windGain = ctx.createGain(); windGain.gain.value = 0.0001;
    windSrc.connect(windFilter); windFilter.connect(windGain); windGain.connect(envBus);
    windSrc.start();

    // ---- Tyre Screech ----
    var screechSrc = ctx.createBufferSource();
    screechSrc.buffer = noiseBuffer; screechSrc.loop = true;
    screechFilter = ctx.createBiquadFilter();
    screechFilter.type = 'bandpass'; screechFilter.frequency.value = 1850; screechFilter.Q.value = 7.0;
    screechGain = ctx.createGain(); screechGain.gain.value = 0.0001;
    screechSrc.connect(screechFilter); screechFilter.connect(screechGain); screechGain.connect(envBus);
    screechSrc.start();

    // ---- Gravel / Grass Off-track Rumble ----
    var gravelSrc = ctx.createBufferSource();
    gravelSrc.buffer = noiseBuffer; gravelSrc.loop = true;
    var gravelFilter = ctx.createBiquadFilter();
    gravelFilter.type = 'lowpass'; gravelFilter.frequency.value = 260;
    gravelGain = ctx.createGain(); gravelGain.gain.value = 0.0001;
    gravelSrc.connect(gravelFilter); gravelFilter.connect(gravelGain); gravelGain.connect(envBus);
    gravelSrc.start();

    // ---- Stadium Crowd Ambience & Layered Cheering Roar ----
    var crowdSrc = ctx.createBufferSource();
    crowdSrc.buffer = noiseBuffer; crowdSrc.loop = true;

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

    // ---- Continuous Background Music Bus & Warm Tone Shaper ----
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

    // 1. Cinematic pad chord on beat 1 of each bar (seamless sustain across bars)
    if (s === 0) {
      schedulePadChord(time, BAR_CHORDS[bar]);
    }

    // 2. Electronic motorsport percussion
    if (s === 0 || s === 4 || s === 8 || s === 12 || (bar % 4 === 3 && s === 14)) {
      scheduleKick(time, s === 0 || s === 8);
    }
    if (s === 4 || s === 12) {
      scheduleSnare(time);
    }
    if (s % 2 === 0) {
      scheduleHat(time, s === 2 || s === 10);
    } else if (s === 7 || s === 15) {
      scheduleHat(time, false);
    }

    // 3. Driving racing synth bass
    var bPat = BASS_PATTERN[s];
    if (bPat > 0) {
      var root = BAR_BASS_ROOTS[bar];
      if (bar === 7 && s >= 8) root = 55.00; // resolve back through A1 -> D2
      var bFreq = root;
      if (bPat === 2) bFreq = root * 2.0;
      else if (bPat === 3) bFreq = root * 1.498; // fifth
      scheduleBass(time, bFreq, s === 0 || s === 8);
    }

    // 4. Shimmering 16th-note pulse arp
    var arpIdx = ARP_PATTERN[s];
    if (arpIdx >= 0) {
      var chord = BAR_CHORDS[bar];
      scheduleArp(time, chord[arpIdx] * 2.0, bar >= 4);
    }

    // 5. Uplifting cinematic lead motif on bars 4-7 (B-section)
    if (bar >= 4) {
      var leadFreq = LEAD_BARS[bar - 4][s];
      if (leadFreq > 0) scheduleLead(time, leadFreq);
    }
  }

  function musicSchedulerTick() {
    if (!ctx || !musicRunning || !musicEnabled || ctx.state !== 'running') return;
    // Recover cleanly if tab was hidden/throttled without stacking missed notes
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
    // Strictly idempotent: never restart or reset phase when switching screens!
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

  // Attempts immediate playback on load; returns true if running or false if blocked by browser autoplay policy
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
    crowdTarget = Math.max(0, Math.min(1, Number(level) || 0));
  }

  function triggerCrowdCheer(intensity) {
    if (!initialized || muted) return;
    var boost = Math.max(0.25, Math.min(1.0, Number(intensity) || 0.7));
    if (boost > crowdBoost) crowdBoost = boost;
  }

  function update(speedRatio, isBraking, isOffTrack, raceActive, inRaceView, throttle) {
    if (!initialized || !ctx || ctx.state !== 'running') return;
    var now = ctx.currentTime;
    var sr = Math.max(0, Math.min(1.25, speedRatio || 0));
    var thr = Math.max(0, Math.min(1, throttle || 0));

    // Smoothly duck background music during live racing; keep music continuous across every screen
    var nextCtx = raceActive ? 'race' : (inRaceView ? 'pause' : 'menu');
    if (musicContext !== nextCtx) {
      musicContext = nextCtx;
    }
    applyMusicDucking(false);

    if (!inRaceView) {
      engGain.gain.setTargetAtTime(0.0001, now, 0.08);
      windGain.gain.setTargetAtTime(0.0001, now, 0.08);
      screechGain.gain.setTargetAtTime(0.0001, now, 0.06);
      gravelGain.gain.setTargetAtTime(0.0001, now, 0.06);
      crowdGain.gain.setTargetAtTime(0.0001, now, 0.12);
      if (crowdMidGain) crowdMidGain.gain.setTargetAtTime(0.0001, now, 0.12);
      if (crowdHighGain) crowdHighGain.gain.setTargetAtTime(0.0001, now, 0.12);
      crowdBoost = 0;
      return;
    }

    // F1 gear-stepped pitch curve (8 gears feel)
    var gearFrac = (sr * 7.5) % 1;
    var baseFreq = raceActive
      ? (88 + sr * 255 + gearFrac * 34 + thr * 18)
      : (74 + Math.sin(now * 9) * 2.5);

    engOsc1.frequency.setTargetAtTime(baseFreq, now, 0.04);
    engOsc2.frequency.setTargetAtTime(baseFreq * 2.01, now, 0.04);
    engOsc3.frequency.setTargetAtTime(baseFreq * 3.98, now, 0.04);
    engFilter.frequency.setTargetAtTime(340 + sr * 1750 + thr * 350, now, 0.05);

    var engLevel = raceActive ? (0.11 + sr * 0.18 + thr * 0.05) : 0.055;
    engGain.gain.setTargetAtTime(engLevel, now, 0.06);

    var windLevel = raceActive ? Math.pow(sr, 2) * 0.12 : 0.0001;
    windGain.gain.setTargetAtTime(windLevel, now, 0.08);
    windFilter.frequency.setTargetAtTime(360 + sr * 1400, now, 0.08);

    var screechLevel = (raceActive && isBraking && sr > 0.25) ? 0.085 * sr : 0.0001;
    screechGain.gain.setTargetAtTime(screechLevel, now, 0.04);

    var gravelLevel = (raceActive && isOffTrack && sr > 0.08) ? 0.16 * Math.min(1, sr * 1.4) : 0.0001;
    gravelGain.gain.setTargetAtTime(gravelLevel, now, 0.05);

    // Multi-layered stadium crowd cheering (proximity + overtake/start/finish boosts)
    crowdBoost *= 0.962;
    if (crowdBoost < 0.005) crowdBoost = 0;
    var energy = Math.min(1, Math.max(crowdTarget, crowdBoost * 0.95));
    var wave = 0.88 + Math.sin(now * 2.9) * 0.08 + Math.sin(now * 6.4) * 0.04;
    var lowLv = 0.009 + energy * 0.072 * wave;
    var midLv = (0.003 + Math.pow(energy, 1.25) * 0.058) * (0.9 + Math.sin(now * 4.7) * 0.1);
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
  }

  function playGearShift(upshift) {
    if (!initialized || !ctx || muted || ctx.state !== 'running') return;
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(upshift ? 240 : 340, now);
    osc.frequency.exponentialRampToValueAtTime(upshift ? 110 : 190, now + 0.065);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(g); g.connect(engineBus);
    osc.start(now); osc.stop(now + 0.085);
  }

  // ---------- Racing-Themed UI Sound Effects ----------

  // 1. Subtle electronic racing telemetry tick on hover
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

  // 2. Crisp mechanical / electronic confirmation click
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

    // Subtle mechanical micro-latch transient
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

  // 3. Start Race — powerful F1 engine rev + cinematic launch drop
  function playStartRace() {
    unlock();
    if (!ctx || muted || ctx.state !== 'running') return;
    var now = ctx.currentTime;

    // Multi-harmonic F1 rev sweep (idle -> high RPM -> settle into launch)
    var flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.Q.value = 3.4;
    flt.frequency.setValueAtTime(420, now);
    flt.frequency.exponentialRampToValueAtTime(2600, now + 0.27);
    flt.frequency.exponentialRampToValueAtTime(780, now + 0.54);

    var revGain = ctx.createGain();
    revGain.gain.setValueAtTime(0.001, now);
    revGain.gain.linearRampToValueAtTime(0.24, now + 0.04);
    revGain.gain.setValueAtTime(0.22, now + 0.28);
    revGain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
    flt.connect(revGain);
    revGain.connect(engineBus);

    var r1 = ctx.createOscillator();
    var r2 = ctx.createOscillator();
    r1.type = 'sawtooth';
    r2.type = 'sawtooth';
    r1.frequency.setValueAtTime(105, now);
    r1.frequency.exponentialRampToValueAtTime(340, now + 0.26);
    r1.frequency.exponentialRampToValueAtTime(215, now + 0.54);

    r2.frequency.setValueAtTime(211, now);
    r2.frequency.exponentialRampToValueAtTime(684, now + 0.26);
    r2.frequency.exponentialRampToValueAtTime(432, now + 0.54);

    var r2g = ctx.createGain();
    r2g.gain.value = 0.45;
    r1.connect(flt);
    r2.connect(r2g); r2g.connect(flt);
    r1.start(now); r2.start(now);
    r1.stop(now + 0.58); r2.stop(now + 0.58);

    // Cinematic sub-bass impact thump
    var sub = ctx.createOscillator();
    var subG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(110, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.36);
    subG.gain.setValueAtTime(0.001, now);
    subG.gain.linearRampToValueAtTime(0.28, now + 0.015);
    subG.gain.exponentialRampToValueAtTime(0.001, now + 0.40);
    sub.connect(subG); subG.connect(envBus);
    sub.start(now); sub.stop(now + 0.42);
  }

  // 4. Track selection — crisp motorsport telemetry lock-in chime
  function playTrackSelect() {
    unlock();
    if (!ctx || muted || ctx.state !== 'running') return;
    var now = ctx.currentTime;
    var freqs = [587.33, 880.0]; // D5 -> A5 clean fifth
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

  // 5. Car selection — short mechanical latch + brief throttle blip
  function playCarSelect() {
    unlock();
    if (!ctx || muted || ctx.state !== 'running') return;
    var now = ctx.currentTime;

    var osc = ctx.createOscillator();
    var flt = ctx.createBiquadFilter();
    var g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(295, now + 0.065);
    osc.frequency.exponentialRampToValueAtTime(175, now + 0.15);

    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(1350, now);
    flt.frequency.exponentialRampToValueAtTime(480, now + 0.15);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.13, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.165);

    osc.connect(flt); flt.connect(g); g.connect(engineBus);
    osc.start(now); osc.stop(now + 0.18);

    // Crisp mechanical switch click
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

  // 6. Back / Done / Exit — smooth descending UI transition tone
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
    var s = Math.max(0.2, Math.min(1, strength || 0.6));

    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(130, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.18);
    g.gain.setValueAtTime(0.28 * s, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(g); g.connect(envBus);
    osc.start(now); osc.stop(now + 0.24);

    if (noiseBuffer) {
      var nSrc = ctx.createBufferSource();
      nSrc.buffer = noiseBuffer;
      var hp = ctx.createBiquadFilter();
      hp.type = 'bandpass'; hp.frequency.value = 1100;
      var ng = ctx.createGain();
      ng.gain.setValueAtTime(0.18 * s, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      nSrc.connect(hp); hp.connect(ng); ng.connect(envBus);
      nSrc.start(now, 0, 0.16);
    }
  }

  // 7. Race completion — celebratory championship motorsport fanfare + stadium crowd surge
  function playCelebration() {
    unlock();
    if (!ctx || muted || ctx.state !== 'running') return;
    var now = ctx.currentTime;
    crowdBoost = 1.0;

    // Uplifting D-major victory arpeggio resolving to rich triad chord
    var notes = [587.33, 739.99, 880.00, 1174.66]; // D5, F#5, A5, D6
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

  // Intro Act 1: F1 V6 engine startup ignition & twin throttle-blip rev
  function playIntroIgnition() {
    if (!initialized || !ctx || muted || ctx.state !== 'running') return;
    var now = ctx.currentTime;

    var flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.Q.value = 3.2;
    flt.frequency.setValueAtTime(240, now);
    flt.frequency.exponentialRampToValueAtTime(1650, now + 0.45);
    flt.frequency.exponentialRampToValueAtTime(720, now + 0.72);
    flt.frequency.exponentialRampToValueAtTime(2750, now + 1.18);
    flt.frequency.exponentialRampToValueAtTime(980, now + 1.55);

    var g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.20, now + 0.09);
    g.gain.setValueAtTime(0.16, now + 0.68);
    g.gain.linearRampToValueAtTime(0.25, now + 1.12);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.58);
    flt.connect(g);
    g.connect(engineBus);

    var o1 = ctx.createOscillator();
    var o2 = ctx.createOscillator();
    o1.type = 'sawtooth';
    o2.type = 'triangle';
    o1.frequency.setValueAtTime(64, now);
    o1.frequency.exponentialRampToValueAtTime(245, now + 0.44);
    o1.frequency.exponentialRampToValueAtTime(145, now + 0.72);
    o1.frequency.exponentialRampToValueAtTime(365, now + 1.16);
    o1.frequency.exponentialRampToValueAtTime(220, now + 1.55);

    o2.frequency.setValueAtTime(129, now);
    o2.frequency.exponentialRampToValueAtTime(492, now + 0.44);
    o2.frequency.exponentialRampToValueAtTime(292, now + 0.72);
    o2.frequency.exponentialRampToValueAtTime(734, now + 1.16);
    o2.frequency.exponentialRampToValueAtTime(442, now + 1.55);

    var o2g = ctx.createGain();
    o2g.gain.value = 0.45;
    o1.connect(flt);
    o2.connect(o2g); o2g.connect(flt);
    o1.start(now); o2.start(now);
    o1.stop(now + 1.62); o2.stop(now + 1.62);
  }

  // Intro Act 2/3: High-speed F1 pack Doppler fly-by + aero wind rush
  function playIntroFlyby() {
    if (!initialized || !ctx || muted || ctx.state !== 'running') return;
    var now = ctx.currentTime;

    var flt = ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.Q.value = 2.6;
    flt.frequency.setValueAtTime(900, now);
    flt.frequency.exponentialRampToValueAtTime(3100, now + 0.42);
    flt.frequency.exponentialRampToValueAtTime(460, now + 1.25);

    var g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.36);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.28);
    flt.connect(g);
    g.connect(engineBus);

    var o1 = ctx.createOscillator();
    var o2 = ctx.createOscillator();
    o1.type = 'sawtooth';
    o2.type = 'sawtooth';
    // Classic high-to-low Doppler pitch drop as F1 pack blasts past the lens
    o1.frequency.setValueAtTime(330, now);
    o1.frequency.exponentialRampToValueAtTime(415, now + 0.38);
    o1.frequency.exponentialRampToValueAtTime(162, now + 1.25);

    o2.frequency.setValueAtTime(664, now);
    o2.frequency.exponentialRampToValueAtTime(836, now + 0.38);
    o2.frequency.exponentialRampToValueAtTime(326, now + 1.25);

    var o2g = ctx.createGain();
    o2g.gain.value = 0.38;
    o1.connect(flt);
    o2.connect(o2g); o2g.connect(flt);
    o1.start(now); o2.start(now);
    o1.stop(now + 1.32); o2.stop(now + 1.32);

    if (noiseBuffer) {
      var n = ctx.createBufferSource();
      n.buffer = noiseBuffer;
      var bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.Q.value = 1.1;
      bp.frequency.setValueAtTime(420, now);
      bp.frequency.exponentialRampToValueAtTime(1950, now + 0.40);
      bp.frequency.exponentialRampToValueAtTime(380, now + 1.15);
      var ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.16, now + 0.38);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 1.18);
      n.connect(bp); bp.connect(ng); ng.connect(envBus);
      n.start(now, 0.2, 1.22);
    }
  }

  // Intro Act 4: Cinematic "F1 GRAND PRIX" logo reveal sub-boom & metallic chord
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

    var chord = [293.66, 440.00, 587.33]; // D4, A4, D5 heroic fifth power chord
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

  // Smooth descending cockpit power-down cue on Quit Game confirmation
  function playShutdown() {
    if (!initialized || !ctx || muted || ctx.state !== 'running') return;
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var sub = ctx.createOscillator();
    var flt = ctx.createBiquadFilter();
    var g = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.30);

    sub.type = 'sine';
    sub.frequency.setValueAtTime(120, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.32);

    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(1400, now);
    flt.frequency.exponentialRampToValueAtTime(260, now + 0.32);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.34);

    osc.connect(flt);
    sub.connect(flt);
    flt.connect(g);
    g.connect(envBus);
    osc.start(now); sub.start(now);
    osc.stop(now + 0.36); sub.stop(now + 0.36);
  }

  // Stop all music, sound effects, continuous oscillators, and suspend AudioContext
  function shutdown() {
    stopMusic();
    crowdTarget = 0;
    crowdBoost = 0;
    if (!initialized || !ctx) return;
    var now = ctx.currentTime;
    try {
      if (masterGain) masterGain.gain.setTargetAtTime(0, now, 0.015);
      if (musicGain) musicGain.gain.setTargetAtTime(0, now, 0.015);
      if (engGain) engGain.gain.setTargetAtTime(0.0001, now, 0.015);
      if (windGain) windGain.gain.setTargetAtTime(0.0001, now, 0.015);
      if (screechGain) screechGain.gain.setTargetAtTime(0.0001, now, 0.015);
      if (gravelGain) gravelGain.gain.setTargetAtTime(0.0001, now, 0.015);
      if (crowdGain) crowdGain.gain.setTargetAtTime(0.0001, now, 0.015);
      if (crowdMidGain) crowdMidGain.gain.setTargetAtTime(0.0001, now, 0.015);
      if (crowdHighGain) crowdHighGain.gain.setTargetAtTime(0.0001, now, 0.015);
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
    volMusic = Math.max(0, Math.min(1, Number(v)));
    applyBusVolumes(false);
  }

  function setEngineVolume(v) {
    volEngine = Math.max(0, Math.min(1, Number(v)));
    applyBusVolumes(false);
  }

  function setEnvVolume(v) {
    volEnv = Math.max(0, Math.min(1, Number(v)));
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

  window.RaceAudio = {
    unlock: unlock,
    tryAutoplay: tryAutoplay,
    setMusicContext: setMusicContext,
    update: update,
    playGearShift: playGearShift,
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
    isMusicEnabled: function () { return musicEnabled; }
  };
})();
