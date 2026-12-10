/* ============================================================================
   js/race-audio.js — Procedural Web Audio API sound & music engine
   Zero external audio files: separate Music, Engine, and Environmental SFX
   volume buses, gear shifts, high-speed wind, tyre screech, collision thuds,
   countdown beeps, crowd cheering, and victory fanfare.
   ============================================================================ */
(function () {
  'use strict';

  var ctx = null;
  var masterGain = null;
  var musicBus = null;
  var engineBus = null;
  var envBus = null;

  var musicGain = null;
  var engineOsc1 = null;
  var engineOsc2 = null;
  var engineFilter = null;
  var engineGain = null;
  var screechGain = null;
  var screechFilter = null;
  var windGain = null;
  var windFilter = null;
  var crowdGain = null;
  var crowdFilter1 = null;
  var crowdFilter2 = null;
  var crowdLevel = 0;
  var crowdBoost = 0;

  var volMusic = 0.70;
  var volEngine = 0.75;
  var volEnv = 0.75;
  var muted = false;
  var musicEnabled = true;
  var initialized = false;
  var lastCrashAt = 0;
  var lastShiftAt = 0;

  var musicTimer = null;
  var musicStep = 0;
  var BASS_NOTES = [55, 55, 65.41, 73.42, 55, 55, 82.41, 73.42];
  var LEAD_NOTES = [220, 261.63, 329.63, 293.66, 220, 329.63, 392.0, 329.63];

  function ensureContext() {
    if (initialized) {
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(function () {});
      }
      return !!ctx;
    }
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.72;
      masterGain.connect(ctx.destination);

      // Separate volume buses
      musicBus = ctx.createGain();
      musicBus.gain.value = volMusic;
      musicBus.connect(masterGain);

      engineBus = ctx.createGain();
      engineBus.gain.value = volEngine;
      engineBus.connect(masterGain);

      envBus = ctx.createGain();
      envBus.gain.value = volEnv;
      envBus.connect(masterGain);

      musicGain = ctx.createGain();
      musicGain.gain.value = musicEnabled ? 0.24 : 0;
      musicGain.connect(musicBus);

      // Engine: two detuned oscillators through a dynamic low-pass filter
      engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 240;
      engineFilter.Q.value = 3.5;

      engineGain = ctx.createGain();
      engineGain.gain.value = 0.0;

      engineOsc1 = ctx.createOscillator();
      engineOsc1.type = 'sawtooth';
      engineOsc1.frequency.value = 65;

      engineOsc2 = ctx.createOscillator();
      engineOsc2.type = 'triangle';
      engineOsc2.frequency.value = 130;

      engineOsc1.connect(engineFilter);
      engineOsc2.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(engineBus);

      engineOsc1.start();
      engineOsc2.start();

      // Shared white-noise buffer for tyre screech, wind & crowd cheering
      var sampleRate = ctx.sampleRate;
      var len = sampleRate * 1.5;
      var buf = ctx.createBuffer(1, len, sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      var noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;

      screechFilter = ctx.createBiquadFilter();
      screechFilter.type = 'bandpass';
      screechFilter.frequency.value = 1500;
      screechFilter.Q.value = 4.0;

      screechGain = ctx.createGain();
      screechGain.gain.value = 0.0;

      noise.connect(screechFilter);
      screechFilter.connect(screechGain);
      screechGain.connect(envBus);

      // High-speed aerodynamic wind rush
      windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 420;
      windFilter.Q.value = 0.85;

      windGain = ctx.createGain();
      windGain.gain.value = 0.0;

      noise.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(envBus);

      // Stadium crowd cheering
      crowdFilter1 = ctx.createBiquadFilter();
      crowdFilter1.type = 'bandpass';
      crowdFilter1.frequency.value = 680;
      crowdFilter1.Q.value = 1.6;

      crowdFilter2 = ctx.createBiquadFilter();
      crowdFilter2.type = 'bandpass';
      crowdFilter2.frequency.value = 1380;
      crowdFilter2.Q.value = 2.2;

      crowdGain = ctx.createGain();
      crowdGain.gain.value = 0.0;

      noise.connect(crowdFilter1);
      noise.connect(crowdFilter2);
      crowdFilter1.connect(crowdGain);
      crowdFilter2.connect(crowdGain);
      crowdGain.connect(envBus);

      noise.start();

      initialized = true;
      if (musicEnabled) startMusic();
      return true;
    } catch (e) {
      return false;
    }
  }

  function scheduleMusicNote() {
    if (!initialized || !ctx || !musicEnabled || muted || ctx.state !== 'running') return;
    var now = ctx.currentTime;
    var step = musicStep % BASS_NOTES.length;
    musicStep++;

    var bass = ctx.createOscillator();
    var bGain = ctx.createGain();
    var bFilter = ctx.createBiquadFilter();
    bFilter.type = 'lowpass';
    bFilter.frequency.value = 420;
    bass.type = 'sawtooth';
    bass.frequency.setValueAtTime(BASS_NOTES[step], now);
    bGain.gain.setValueAtTime(0.001, now);
    bGain.gain.exponentialRampToValueAtTime(0.32, now + 0.02);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    bass.connect(bFilter);
    bFilter.connect(bGain);
    bGain.connect(musicGain);
    bass.start(now);
    bass.stop(now + 0.25);

    if (step % 2 === 0) {
      var lead = ctx.createOscillator();
      var lGain = ctx.createGain();
      lead.type = 'triangle';
      lead.frequency.setValueAtTime(LEAD_NOTES[step], now);
      lGain.gain.setValueAtTime(0.001, now);
      lGain.gain.exponentialRampToValueAtTime(0.14, now + 0.03);
      lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      lead.connect(lGain);
      lGain.connect(musicGain);
      lead.start(now);
      lead.stop(now + 0.38);
    }
  }

  function startMusic() {
    if (musicTimer) return;
    musicTimer = setInterval(scheduleMusicNote, 260);
  }

  function stopMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  function setMusicEnabled(enabled) {
    musicEnabled = !!enabled;
    if (musicGain && ctx) {
      musicGain.gain.setTargetAtTime(musicEnabled ? 0.24 : 0, ctx.currentTime, 0.05);
    }
    if (musicEnabled && initialized) startMusic();
    else if (!musicEnabled) stopMusic();
    return musicEnabled;
  }

  function isMusicEnabled() { return musicEnabled; }

  function setMusicVolume(v) {
    volMusic = Math.max(0, Math.min(1, Number(v)));
    if (musicBus && ctx) musicBus.gain.setTargetAtTime(volMusic, ctx.currentTime, 0.03);
    return volMusic;
  }

  function setEngineVolume(v) {
    volEngine = Math.max(0, Math.min(1, Number(v)));
    if (engineBus && ctx) engineBus.gain.setTargetAtTime(volEngine, ctx.currentTime, 0.03);
    return volEngine;
  }

  function setEnvVolume(v) {
    volEnv = Math.max(0, Math.min(1, Number(v)));
    if (envBus && ctx) envBus.gain.setTargetAtTime(volEnv, ctx.currentTime, 0.03);
    return volEnv;
  }

  function update(speedRatio, isBraking, offTrack, raceActive, inRaceView, accelInput) {
    if (!initialized || !ctx) return;
    var now = ctx.currentTime;
    var spd = Math.max(0, Math.min(1, speedRatio || 0));

    if (musicGain) {
      var targetMusic = musicEnabled ? (raceActive ? 0.14 : 0.24) : 0;
      musicGain.gain.setTargetAtTime(targetMusic, now, 0.12);
    }

    if (!inRaceView) {
      engineGain.gain.setTargetAtTime(0, now, 0.06);
      screechGain.gain.setTargetAtTime(0, now, 0.04);
      if (windGain) windGain.gain.setTargetAtTime(0, now, 0.06);
      if (crowdGain) crowdGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }

    // Dynamic F1 engine RPM pitch & harmonic bite based on speed + throttle
    var throttleBoost = (accelInput && accelInput > 0) ? accelInput * 28 : 0;
    var gearWrap = (spd * 4.5) % 1;
    var baseFreq = 60 + spd * 165 + gearWrap * 22 + throttleBoost;
    var targetEngineVol = raceActive ? (0.09 + spd * 0.16 + (throttleBoost > 0 ? 0.04 : 0)) : 0.045;
    engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.045);
    engineOsc2.frequency.setTargetAtTime(baseFreq * 1.98, now, 0.045);
    engineFilter.frequency.setTargetAtTime(220 + spd * 1450 + throttleBoost * 12, now, 0.05);
    engineGain.gain.setTargetAtTime(muted ? 0 : targetEngineVol, now, 0.06);

    // Braking screech or off-track gravel
    var screechLevel = 0;
    var screechFreq = 1650;
    if (raceActive && isBraking && spd > 0.16) {
      screechLevel = Math.min(0.24, spd * 0.28);
      screechFreq = 1550 + spd * 700;
      screechFilter.Q.setTargetAtTime(5.5, now, 0.04);
    } else if (raceActive && offTrack && spd > 0.08) {
      screechLevel = Math.min(0.15, spd * 0.20);
      screechFreq = 420;
      screechFilter.Q.setTargetAtTime(1.2, now, 0.04);
    }
    screechFilter.frequency.setTargetAtTime(screechFreq, now, 0.05);
    screechGain.gain.setTargetAtTime(muted ? 0 : screechLevel, now, 0.04);

    // High-speed aerodynamic wind rush
    if (windGain && windFilter) {
      var windAmount = (raceActive && spd > 0.45) ? Math.pow((spd - 0.45) / 0.55, 1.3) * 0.14 : 0;
      windFilter.frequency.setTargetAtTime(340 + spd * 720, now, 0.08);
      windGain.gain.setTargetAtTime(muted ? 0 : windAmount, now, 0.08);
    }

    // Distance-based stadium crowd cheering
    if (crowdGain) {
      crowdBoost = Math.max(0, crowdBoost - 0.008);
      var effCrowd = Math.max(crowdLevel, crowdBoost);
      var wave = 0.88 + 0.12 * Math.sin(now * 3.4);
      crowdGain.gain.setTargetAtTime(muted ? 0 : effCrowd * 0.24 * wave, now, 0.14);
      crowdFilter1.frequency.setTargetAtTime(620 + effCrowd * 260, now, 0.15);
    }
  }

  function playGearShift(upshift) {
    if (!initialized || !ctx || muted || ctx.state !== 'running') return;
    var nowMs = performance.now();
    if (nowMs - lastShiftAt < 180) return;
    lastShiftAt = nowMs;

    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(upshift ? 290 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(upshift ? 160 : 320, now + 0.055);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(engineBus);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  function playClick() {
    if (!ensureContext() || muted) return;
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.045);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(envBus);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  function playHover() {
    if (!initialized || !ctx || muted || ctx.state !== 'running') return;
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(gain);
    gain.connect(envBus);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  function playCountdownBeep(isGo) {
    if (!ensureContext() || muted) return;
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = isGo ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isGo ? 880 : 440, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(isGo ? 0.34 : 0.24, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isGo ? 0.42 : 0.18));
    osc.connect(gain);
    gain.connect(envBus);
    osc.start(now);
    osc.stop(now + (isGo ? 0.45 : 0.2));
  }

  function playCollision(intensity) {
    if (!ensureContext() || muted) return;
    var nowMs = performance.now();
    if (nowMs - lastCrashAt < 180) return;
    lastCrashAt = nowMs;

    var now = ctx.currentTime;
    var level = Math.max(0.15, Math.min(1, intensity || 0.6));
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.18);
    gain.gain.setValueAtTime(0.36 * level, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(envBus);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  function playCelebration() {
    if (!ensureContext() || muted) return;
    crowdBoost = 1.0;
    var notes = [523.25, 659.25, 783.99, 1046.50, 1318.51];
    var now = ctx.currentTime;
    notes.forEach(function (freq, idx) {
      var t = now + idx * 0.105;
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.26, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
      osc.connect(gain);
      gain.connect(musicBus);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  }

  function setCrowdLevel(level) {
    crowdLevel = Math.max(0, Math.min(1, Number(level) || 0));
  }

  function setMuted(nextMuted) {
    muted = !!nextMuted;
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, ctx.currentTime, 0.03);
    }
    return muted;
  }

  function toggleMute() {
    ensureContext();
    return setMuted(!muted);
  }

  function isMuted() { return muted; }

  window.RaceAudio = {
    unlock: ensureContext,
    update: update,
    playGearShift: playGearShift,
    playClick: playClick,
    playHover: playHover,
    playCountdownBeep: playCountdownBeep,
    playCollision: playCollision,
    playCelebration: playCelebration,
    setCrowdLevel: setCrowdLevel,
    setMuted: setMuted,
    toggleMute: toggleMute,
    isMuted: isMuted,
    setMusicVolume: setMusicVolume,
    setEngineVolume: setEngineVolume,
    setEnvVolume: setEnvVolume,
    setMusicEnabled: setMusicEnabled,
    isMusicEnabled: isMusicEnabled
  };
})();
