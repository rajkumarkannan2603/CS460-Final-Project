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
  function playStartRace() {
    if (window.RaceAudio && window.RaceAudio.playStartRace) window.RaceAudio.playStartRace();
    else playClick();
  }
  function playTrackSelect() {
    if (window.RaceAudio && window.RaceAudio.playTrackSelect) window.RaceAudio.playTrackSelect();
    else playClick();
  }
  function playCarSelect() {
    if (window.RaceAudio && window.RaceAudio.playCarSelect) window.RaceAudio.playCarSelect();
    else playClick();
  }
  function playBack() {
    if (window.RaceAudio && window.RaceAudio.playBack) window.RaceAudio.playBack();
    else playClick();
  }

  var loaderTimerMid = 0;
  var loaderTimerOut = 0;
  var loaderTimerEnd = 0;
  var loaderRafId = 0;
  var isLoadingTransition = false;
  var assetsPreloaded = false;
  var quitModalOpen = false;
  var gameShutDown = false;
  var shutdownAudioTimer = 0;

  // Cinematic Launch Intro state (plays strictly once per game launch)
  var launchGateActive = false;
  var launchGateTimer = 0;
  var introHasPlayed = false;
  var introPlaying = false;
  var introCurrentStage = 0;
  var introAudioCheckTimer = 0;
  var introLeaveTimer = 0;
  var autoFullscreenPending = !(prefs.settings && prefs.settings.fullscreen === false);

  function dismissLaunchGate(immediate) {
    launchGateActive = false;
    clearTimeout(launchGateTimer);
    var gate = $('launch-gate');
    if (!gate) return;
    if (immediate) {
      gate.classList.remove('active', 'leaving');
      gate.setAttribute('aria-hidden', 'true');
      return;
    }
    gate.classList.remove('active');
    gate.classList.add('leaving');
    launchGateTimer = setTimeout(function () {
      gate.classList.remove('leaving');
      gate.setAttribute('aria-hidden', 'true');
    }, 360);
  }

  function activateFromLaunchGate() {
    if (!launchGateActive) return;
    autoFullscreenPending = false;

    // Single synchronous user-gesture activation: Fullscreen + Audio + 3D Cinematic Intro
    var wantFs = !(prefs.settings && prefs.settings.fullscreen === false);
    if (wantFs && window.F1Race && window.F1Race.setFullscreen && !window.F1Race.isFullscreen()) {
      window.F1Race.setFullscreen(true, function () {
        syncIntroPrompt();
      });
    }
    if (window.RaceAudio && window.RaceAudio.unlock) {
      window.RaceAudio.unlock(function () {
        syncIntroPrompt();
      });
    }

    dismissLaunchGate(false);
    startLaunchIntro();
  }

  var INTRO_CAPTIONS = [
    { tag: '01 · GRID IGNITION',    title: 'V6 HYBRID STARTUP' },
    { tag: '02 · FULL GRID LAUNCH', title: 'TEN CARS · THREE CIRCUITS' },
    { tag: '03 · 320 KM/H BATTLE',  title: 'ACTIVE DRS · HIGH-SPEED APEX' }
  ];

  function hideIntroAudioHint() {
    var hint = $('intro-audio-hint');
    if (hint) hint.classList.remove('show');
  }

  function syncIntroPrompt() {
    var hint = $('intro-audio-hint');
    if (!hint) return;
    if (!introPlaying) {
      hint.classList.remove('show');
      return;
    }
    var audioRunning = window.RaceAudio && window.RaceAudio.isAudioRunning ? window.RaceAudio.isAudioRunning() : true;
    var audioMuted = window.RaceAudio ? window.RaceAudio.isMuted() : false;
    var needSound = !audioRunning && !audioMuted;
    var fsSupported = window.F1Race && window.F1Race.isFullscreenSupported ? window.F1Race.isFullscreenSupported() : false;
    var fsActive = window.F1Race && window.F1Race.isFullscreen ? window.F1Race.isFullscreen() : false;
    var needFs = autoFullscreenPending && fsSupported && !fsActive;

    if (needFs && needSound) {
      hint.textContent = '⛶ Tap anywhere for Fullscreen & Sound';
      hint.classList.add('show');
    } else if (needFs) {
      hint.textContent = '⛶ Tap anywhere for Fullscreen';
      hint.classList.add('show');
    } else if (needSound) {
      hint.textContent = '🔇 Tap anywhere for sound';
      hint.classList.add('show');
    } else {
      hint.classList.remove('show');
    }
  }

  function triggerIntroCutFlash() {
    var flash = $('intro-cut-flash');
    if (!flash) return;
    flash.classList.remove('flash');
    void flash.offsetWidth;
    flash.classList.add('flash');
  }

  function preloadGameAssets() {
    if (assetsPreloaded) return Promise.resolve();
    var tasks = [];

    // 1. Preload main menu SVG motorsport backdrop so the menu appears instantaneously
    if (typeof Image !== 'undefined') {
      tasks.push(new Promise(function (resolve) {
        var settled = false;
        var done = function () { if (!settled) { settled = true; resolve(); } };
        var img = new Image();
        img.onload = done;
        img.onerror = done;
        img.src = 'assets/menu-bg.svg';
        setTimeout(done, 1500);
      }));
    }

    // 2. Wait briefly for browser font readiness if supported
    if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
      tasks.push(new Promise(function (resolve) {
        var settled = false;
        var done = function () { if (!settled) { settled = true; resolve(); } };
        document.fonts.ready.then(done).catch(done);
        setTimeout(done, 800);
      }));
    }

    // 3. Pre-warm all 3 circuit preview splines & engine resize in staggered micro-slices
    tasks.push(new Promise(function (resolve) {
      var trackIds = ['classic', 'monza', 'technical'];
      var idx = 0;
      function warmNext() {
        if (idx < trackIds.length) {
          if (window.F1Race && window.F1Race.getTrackPreviewPoints) {
            window.F1Race.getTrackPreviewPoints(trackIds[idx]);
          }
          idx++;
          setTimeout(warmNext, 45);
        } else {
          if (window.F1Race && window.F1Race.onResize) window.F1Race.onResize();
          updateSummaryBadges();
          resolve();
        }
      }
      setTimeout(warmNext, 60);
    }));

    // 4. Preload royalty-free F1 engine, tyre, road & wind seamless WAV audio loops
    if (window.RaceAudio && window.RaceAudio.preloadAssets) {
      tasks.push(new Promise(function (resolve) {
        var settled = false;
        var done = function () { if (!settled) { settled = true; resolve(); } };
        var p = window.RaceAudio.preloadAssets();
        if (p && typeof p.then === 'function') p.then(done, done);
        else done();
        setTimeout(done, 1500);
      }));
    }

    return Promise.all(tasks).then(function () {
      assetsPreloaded = true;
    }).catch(function () {
      assetsPreloaded = true;
    });
  }

  function finishLaunchIntro(skipped) {
    if (!introPlaying) return;
    introPlaying = false;
    clearTimeout(introAudioCheckTimer);
    clearTimeout(introLeaveTimer);
    hideIntroAudioHint();

    if (skipped) playClick();

    var introEl = $('screen-intro');
    var raceEl = $('screen-race');
    var speedGlow = $('intro-speed-glow');
    if (speedGlow) speedGlow.classList.remove('high-speed');

    var introCleanedUp = false;
    var cleanupIntroLayer = function () {
      if (introCleanedUp) return;
      introCleanedUp = true;
      if (window.F1Race && window.F1Race.stopIntro) {
        window.F1Race.stopIntro();
      }
      if (raceEl) raceEl.classList.remove('intro-mode');
      if (introEl) {
        introEl.classList.remove('active', 'leaving');
        introEl.setAttribute('aria-hidden', 'true');
        var logoStage = $('intro-logo-stage');
        if (logoStage) logoStage.classList.remove('show');
      }
    };

    // Always show the ~2.4s cinematic post-intro loading animation (even if the user skipped the intro),
    // preloading required game assets while preserving Fullscreen Mode and continuous background music.
    showLoadingTransition({
      message: 'LOADING F1 GRAND PRIX...',
      subMeta: 'PRELOADING MENU & TRACK ASSETS',
      stageLabels: [
        { at: 0.00, text: 'PRELOADING MENU & TRACK ASSETS' },
        { at: 0.34, text: 'CALIBRATING 3 CIRCUITS & AI GRID' },
        { at: 0.68, text: 'PREPARING 3D SHOWROOMS & LIVERIES' },
        { at: 0.90, text: 'READY FOR CHAMPIONSHIP SEASON' }
      ],
      durationMs: 2350,
      bootMode: true,
      preloadPromise: preloadGameAssets(),
      onCover: function () {
        cleanupIntroLayer();
      },
      onMidpoint: function () {
        cleanupIntroLayer();
        showScreen('screen-menu');
      }
    });
  }

  function startLaunchIntro() {
    if (introHasPlayed) return;
    introHasPlayed = true;

    var introEl = $('screen-intro');
    var raceEl = $('screen-race');
    if (!introEl || !raceEl || !window.F1Race || !window.F1Race.startIntro) {
      showScreen('screen-menu');
      return;
    }

    introPlaying = true;
    introCurrentStage = 0;

    // Show the primary 3D canvas full-viewport with all gameplay HUD hidden
    document.querySelectorAll('.screen').forEach(function (el) {
      el.classList.remove('active');
    });
    raceEl.classList.add('active', 'intro-mode');
    activeScreen = 'screen-intro';

    var logoStage = $('intro-logo-stage');
    var captionEl = $('intro-shot-caption');
    var capTag = $('intro-cap-tag');
    var capTitle = $('intro-cap-title');
    var speedGlow = $('intro-speed-glow');
    var progBar = $('intro-progress-bar');

    if (logoStage) logoStage.classList.remove('show');
    if (captionEl) captionEl.classList.remove('hidden');
    if (speedGlow) speedGlow.classList.remove('high-speed');
    if (progBar) progBar.style.transform = 'scaleX(0)';
    if (capTag) capTag.textContent = INTRO_CAPTIONS[0].tag;
    if (capTitle) capTitle.textContent = INTRO_CAPTIONS[0].title;

    introEl.classList.remove('leaving');
    introEl.setAttribute('aria-hidden', 'false');
    void introEl.offsetWidth;
    introEl.classList.add('active');

    // Graceful browser autoplay & default fullscreen prompt check
    clearTimeout(introAudioCheckTimer);
    introAudioCheckTimer = setTimeout(function () {
      syncIntroPrompt();
    }, 240);

    window.F1Race.startIntro({
      onStage: function (stage) {
        if (!introPlaying) return;
        introCurrentStage = stage;
        if (stage > 0) triggerIntroCutFlash();
        if (stage < 3) {
          var cap = INTRO_CAPTIONS[stage];
          if (cap && capTag && capTitle) {
            capTag.textContent = cap.tag;
            capTitle.textContent = cap.title;
          }
          if (captionEl) captionEl.classList.remove('hidden');
          if (speedGlow) speedGlow.classList.toggle('high-speed', stage === 2);
        } else {
          if (captionEl) captionEl.classList.add('hidden');
          if (speedGlow) speedGlow.classList.remove('high-speed');
          if (logoStage) logoStage.classList.add('show');
        }
      },
      onProgress: function (ratio) {
        if (progBar) progBar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
      },
      onComplete: function () {
        finishLaunchIntro(false);
      }
    });
  }

  function showLoadingTransition(opts) {
    if (isLoadingTransition) return;
    var overlay = $('race-loader');
    if (!overlay) {
      if (opts && opts.onCover) opts.onCover();
      if (opts && opts.onMidpoint) opts.onMidpoint();
      if (opts && opts.onReveal) opts.onReveal();
      return;
    }

    isLoadingTransition = true;
    clearTimeout(loaderTimerMid);
    clearTimeout(loaderTimerOut);
    clearTimeout(loaderTimerEnd);
    if (loaderRafId) {
      cancelAnimationFrame(loaderRafId);
      loaderRafId = 0;
    }

    var msgEl = $('loader-message');
    var subEl = $('loader-sub-meta');
    var fillEl = $('loader-progress-fill');
    var pctEl = $('loader-pct');
    if (msgEl) msgEl.textContent = (opts && opts.message) || 'PREPARING YOUR RACE...';
    if (subEl) subEl.textContent = (opts && opts.subMeta) || 'F1 GRAND PRIX';
    if (fillEl) fillEl.style.transform = 'scaleX(0)';
    if (pctEl) pctEl.textContent = '0%';

    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var baseDur = (opts && opts.durationMs) ? opts.durationMs : 1180;
    var totalDur = reduceMotion ? Math.min(520, Math.round(baseDur * 0.28)) : baseDur;
    var coverMs = reduceMotion ? 120 : 280;
    var midMs = Math.round(totalDur * 0.56);
    var fadeOutMs = 280;

    overlay.classList.remove('active', 'leaving', 'boot-loading');
    overlay.classList.add('js-progress');
    if (opts && opts.bootMode) overlay.classList.add('boot-loading');
    overlay.setAttribute('aria-hidden', 'false');
    void overlay.offsetWidth; // reset CSS keyframe animations cleanly
    overlay.classList.add('active');

    var assetsReady = !(opts && opts.preloadPromise);
    if (opts && opts.preloadPromise && typeof opts.preloadPromise.then === 'function') {
      opts.preloadPromise.then(function () { assetsReady = true; }, function () { assetsReady = true; });
    }

    var coverFired = false;
    var midFired = false;
    var finished = false;
    var startTime = Date.now();
    var lastPct = -1;
    var lastSubText = subEl ? subEl.textContent : '';
    var stages = (opts && opts.stageLabels) || null;

    function applyProgress(p) {
      var clamped = Math.max(0, Math.min(1, p));
      if (fillEl) fillEl.style.transform = 'scaleX(' + clamped.toFixed(4) + ')';
      var pct = Math.round(clamped * 100);
      if (pctEl && pct !== lastPct) {
        pctEl.textContent = pct + '%';
        lastPct = pct;
      }
      if (stages && subEl) {
        var label = stages[0].text;
        for (var i = 0; i < stages.length; i++) {
          if (clamped >= stages[i].at) label = stages[i].text;
        }
        if (label !== lastSubText) {
          subEl.textContent = label;
          lastSubText = label;
        }
      }
    }

    function completeLoader() {
      if (finished) return;
      finished = true;
      if (loaderRafId) {
        cancelAnimationFrame(loaderRafId);
        loaderRafId = 0;
      }
      if (!coverFired && opts && opts.onCover) { coverFired = true; opts.onCover(); }
      if (!midFired && opts && opts.onMidpoint) { midFired = true; opts.onMidpoint(); }
      applyProgress(1);

      overlay.classList.remove('active');
      overlay.classList.add('leaving');
      if (opts && opts.onReveal) opts.onReveal();

      loaderTimerEnd = setTimeout(function () {
        overlay.classList.remove('leaving', 'boot-loading');
        overlay.setAttribute('aria-hidden', 'true');
        isLoadingTransition = false;
      }, fadeOutMs);
    }

    // Drive progress bar + live percentage readout smoothly in lockstep while visible
    function stepLoader() {
      if (finished) return;
      var elapsed = Date.now() - startTime;
      if (!coverFired && elapsed >= coverMs) {
        coverFired = true;
        if (opts && opts.onCover) opts.onCover();
      }
      if (!midFired && elapsed >= midMs) {
        midFired = true;
        if (opts && opts.onMidpoint) opts.onMidpoint();
      }

      var raw = Math.min(1, elapsed / totalDur);
      // Smooth ease-out curve; cap gently at 92% until preloaded assets resolve
      var eased = 1 - Math.pow(1 - raw, 2.2);
      var displayP = assetsReady ? eased : Math.min(0.92, eased * 0.94);
      applyProgress(displayP);

      if (elapsed >= totalDur && assetsReady) {
        completeLoader();
        return;
      }
      loaderRafId = requestAnimationFrame(stepLoader);
    }

    loaderRafId = requestAnimationFrame(stepLoader);
    // Safety fallback timer in case background tab throttles requestAnimationFrame
    loaderTimerMid = setTimeout(function () {
      if (!coverFired && opts && opts.onCover) { coverFired = true; opts.onCover(); }
      if (!midFired && opts && opts.onMidpoint) { midFired = true; opts.onMidpoint(); }
    }, midMs + 40);
    loaderTimerOut = setTimeout(function () {
      if (assetsReady) completeLoader();
      else {
        // Wait at most 1.5s beyond base duration for slow assets, then finish cleanly
        loaderTimerOut = setTimeout(completeLoader, 1500);
      }
    }, totalDur + 80);
  }

  function getActiveRaceMetaLabel() {
    var tracks = window.F1Race ? window.F1Race.getTracks() : {};
    var tName = (tracks[prefs.trackId] && tracks[prefs.trackId].name) || 'Grand Prix Circuit';
    var dfObj = DIFFICULTY_INFO.find(function (d) { return d.id === prefs.difficulty; }) || DIFFICULTY_INFO[1];
    return tName + ' · ' + dfObj.name + ' AI';
  }

  function openQuitModal() {
    if (gameShutDown || isLoadingTransition) return;
    var modal = $('quit-modal');
    if (!modal) return;
    playClick();
    quitModalOpen = true;
    modal.classList.add('show');
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeQuitModal(silent) {
    if (!quitModalOpen) return;
    quitModalOpen = false;
    if (!silent) playBack();
    var modal = $('quit-modal');
    if (modal) {
      modal.classList.remove('show');
      modal.setAttribute('aria-hidden', 'true');
    }
  }

  function executeGameShutdown() {
    if (gameShutDown) return;
    gameShutDown = true;
    closeQuitModal(true);

    // 1. Save player preferences & preserve race records safely before exit
    persist();

    // 2. Play smooth cockpit power-down cue, then halt all audio completely
    if (window.RaceAudio) {
      if (window.RaceAudio.playShutdown) window.RaceAudio.playShutdown();
      clearTimeout(shutdownAudioTimer);
      shutdownAudioTimer = setTimeout(function () {
        if (window.RaceAudio && window.RaceAudio.shutdown) window.RaceAudio.shutdown();
      }, 340);
    }

    // 3. Stop all showroom RAF loops, loader loops, timers & Three.js engine rendering
    if (previewRafId) { cancelAnimationFrame(previewRafId); previewRafId = 0; }
    if (drvRafId) { cancelAnimationFrame(drvRafId); drvRafId = 0; }
    if (loaderRafId) { cancelAnimationFrame(loaderRafId); loaderRafId = 0; }
    clearTimeout(loaderTimerMid);
    clearTimeout(loaderTimerOut);
    clearTimeout(loaderTimerEnd);
    clearTimeout(launchGateTimer);
    clearTimeout(introAudioCheckTimer);
    clearTimeout(introLeaveTimer);
    isLoadingTransition = false;
    introPlaying = false;
    launchGateActive = false;
    autoFullscreenPending = false;

    if (window.F1Race && window.F1Race.shutdown) {
      window.F1Race.shutdown();
    }

    // 4. Exit Fullscreen Mode cleanly if currently active
    if (window.F1Race && window.F1Race.isFullscreen && window.F1Race.isFullscreen()) {
      if (window.F1Race.setFullscreen) window.F1Race.setFullscreen(false);
    }

    // 5. Hide all active game screens & reveal smooth shutdown screen
    document.querySelectorAll('.screen').forEach(function (el) {
      el.classList.remove('active', 'intro-mode');
    });
    ['launch-gate', 'screen-intro', 'race-loader'].forEach(function (id) {
      var el = $(id);
      if (el) {
        el.classList.remove('active', 'leaving');
        el.setAttribute('aria-hidden', 'true');
      }
    });
    activeScreen = 'shutdown-screen';

    var shutdownEl = $('shutdown-screen');
    if (shutdownEl) {
      shutdownEl.setAttribute('aria-hidden', 'false');
      void shutdownEl.offsetWidth;
      shutdownEl.classList.add('active');
    }

    // 6. Attempt to close the browser tab; if blocked by browser security, shutdown screen remains visible
    try {
      if (typeof window.close === 'function') window.close();
    } catch (e) { /* browsers block window.close() on user-opened tabs; fallback screen handles it */ }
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
    if (window.RaceAudio && window.RaceAudio.setMusicContext) {
      // Keep the same soundtrack playing continuously; only adjust subtle volume context
      window.RaceAudio.setMusicContext(inRace ? 'pause' : 'menu');
    }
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
        playTrackSelect();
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
        playCarSelect();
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
      playCarSelect();
      applyCarCustomization();
    });

    var resetBtn = $('btn-car-reset');
    if (resetBtn) resetBtn.addEventListener('click', function () {
      playCarSelect();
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
        playTrackSelect();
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
        playTrackSelect();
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
    // Single centralized audio gesture unlock (handles async ctx.resume() & auto-removes once running)
    var audioGestureEvents = ['pointerdown', 'keydown', 'touchstart'];
    var audioUnlockedHandled = false;
    var onAudioUnlocked = function (wasRunning) {
      if (audioUnlockedHandled) return;
      audioUnlockedHandled = true;
      syncIntroPrompt();
      // If browser autoplay blocked initial sound and user tapped during intro, play active engine cue
      if (!wasRunning && introPlaying && window.RaceAudio) {
        if (introCurrentStage === 0 && window.RaceAudio.playIntroIgnition) window.RaceAudio.playIntroIgnition();
        else if ((introCurrentStage === 1 || introCurrentStage === 2) && window.RaceAudio.playIntroFlyby) window.RaceAudio.playIntroFlyby();
      }
      audioGestureEvents.forEach(function (ev) {
        window.removeEventListener(ev, unlockOnce);
      });
    };
    var unlockOnce = function () {
      var wasRunning = window.RaceAudio && window.RaceAudio.isAudioRunning ? window.RaceAudio.isAudioRunning() : false;
      if (window.RaceAudio) {
        window.RaceAudio.unlock(function () {
          onAudioUnlocked(wasRunning);
        });
      }
    };
    audioGestureEvents.forEach(function (ev) {
      window.addEventListener(ev, unlockOnce, { passive: true });
    });

    // Default Fullscreen Mode on first user interaction (respects browser gesture rules & Settings preference)
    var fsGestureEvents = ['pointerdown', 'touchstart', 'keydown'];
    var clearAutoFullscreenListeners = function () {
      fsGestureEvents.forEach(function (ev) {
        window.removeEventListener(ev, requestDefaultFullscreenOnce);
      });
    };
    var requestDefaultFullscreenOnce = function (e) {
      if (launchGateActive) return; // handled synchronously inside Click-to-Launch click/keydown gesture
      if (!autoFullscreenPending) {
        clearAutoFullscreenListeners();
        return;
      }
      // Do not hijack Escape / modifier keys or explicit fullscreen toggles
      if (e && e.type === 'keydown') {
        if (e.key === 'Escape' || e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') return;
      }
      if (e && e.target && (e.target.id === 'set-fullscreen' || e.target.id === 'btn-fullscreen')) {
        autoFullscreenPending = false;
        clearAutoFullscreenListeners();
        return;
      }
      autoFullscreenPending = false;
      clearAutoFullscreenListeners();
      if (window.F1Race && window.F1Race.setFullscreen && !window.F1Race.isFullscreen()) {
        window.F1Race.setFullscreen(true, function () {
          syncIntroPrompt();
        });
      } else {
        syncIntroPrompt();
      }
    };
    if (autoFullscreenPending && window.F1Race && window.F1Race.isFullscreenSupported && window.F1Race.isFullscreenSupported()) {
      fsGestureEvents.forEach(function (ev) {
        window.addEventListener(ev, requestDefaultFullscreenOnce, { passive: true });
      });
    } else {
      autoFullscreenPending = false;
    }

    var gateEl = $('launch-gate');
    var gateBtn = $('btn-click-launch');
    if (gateEl) gateEl.addEventListener('click', function (e) {
      if (!launchGateActive) return;
      if (e && e.stopPropagation) e.stopPropagation();
      clearAutoFullscreenListeners();
      activateFromLaunchGate();
    });
    if (gateBtn) gateBtn.addEventListener('click', function (e) {
      if (!launchGateActive) return;
      if (e && e.stopPropagation) e.stopPropagation();
      clearAutoFullscreenListeners();
      activateFromLaunchGate();
    });

    var skipIntroBtn = $('btn-skip-intro');
    if (skipIntroBtn) skipIntroBtn.addEventListener('click', function (e) {
      if (e && e.stopPropagation) e.stopPropagation();
      finishLaunchIntro(true);
    });

    var introAudioBtn = $('intro-audio-hint');
    if (introAudioBtn) introAudioBtn.addEventListener('click', function (e) {
      if (e && e.stopPropagation) e.stopPropagation();
      unlockOnce();
      if (autoFullscreenPending) requestDefaultFullscreenOnce(e);
      else if (window.F1Race && window.F1Race.setFullscreen && window.F1Race.isFullscreenSupported && window.F1Race.isFullscreenSupported() && !window.F1Race.isFullscreen() && !(prefs.settings && prefs.settings.fullscreen === false)) {
        window.F1Race.setFullscreen(true, syncIntroPrompt);
      }
      syncIntroPrompt();
    });

    var btnQuit = $('btn-menu-quit');
    if (btnQuit) btnQuit.addEventListener('click', openQuitModal);

    var btnQuitCancel = $('btn-quit-cancel');
    if (btnQuitCancel) btnQuitCancel.addEventListener('click', function () { closeQuitModal(false); });

    var btnQuitConfirm = $('btn-quit-confirm');
    if (btnQuitConfirm) btnQuitConfirm.addEventListener('click', executeGameShutdown);

    var quitModalEl = $('quit-modal');
    if (quitModalEl) quitModalEl.addEventListener('click', function (e) {
      if (e && e.target === quitModalEl) closeQuitModal(false);
    });

    var btnRelaunch = $('btn-relaunch-game');
    if (btnRelaunch) btnRelaunch.addEventListener('click', function () {
      if (window.location && typeof window.location.reload === 'function') {
        window.location.reload();
      }
    });

    var btnStart = $('btn-menu-start');
    if (btnStart) btnStart.addEventListener('click', function () {
      if (isLoadingTransition) return;
      playStartRace();
      showLoadingTransition({
        message: 'PREPARING YOUR RACE...',
        subMeta: getActiveRaceMetaLabel(),
        onMidpoint: function () {
          showScreen('screen-race');
        },
        onReveal: function () {
          if (window.F1Race) window.F1Race.start();
        }
      });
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
        playBack();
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
      if (quitModalOpen) {
        if (e.key === 'Escape') {
          if (e.preventDefault) e.preventDefault();
          closeQuitModal(false);
        }
        return;
      }
      if (launchGateActive) {
        if (e.key === 'Enter' || e.key === ' ') {
          if (e.preventDefault) e.preventDefault();
          clearAutoFullscreenListeners();
          activateFromLaunchGate();
        }
        return;
      }
      if (introPlaying) {
        if (e.key === 'Escape' && window.F1Race && window.F1Race.isFullscreen && window.F1Race.isFullscreen()) {
          return; // allow ESC to exit fullscreen gracefully without unexpected intro jump
        }
        if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
          if (e.preventDefault) e.preventDefault();
          finishLaunchIntro(true);
          return;
        }
      }
      if (e.key === 'Escape' && !isLoadingTransition && activeScreen === 'screen-race' && window.F1Race && window.F1Race.setPaused) {
        if (!window.F1Race.state.finished) {
          playClick();
          window.F1Race.setPaused(!window.F1Race.state.paused);
        }
      }
    });

    function quitRaceToMenu() {
      if (isLoadingTransition) return;
      playBack();
      settingsReturnScreen = 'screen-menu';
      showLoadingTransition({
        message: 'RETURNING TO MENU...',
        subMeta: 'CHAMPIONSHIP HUB · MAIN MENU',
        onMidpoint: function () {
          showScreen('screen-menu');
        }
      });
    }

    var backMenu = $('btn-back-menu');
    if (backMenu) backMenu.addEventListener('click', quitRaceToMenu);

    var raceStart = $('btn-start');
    if (raceStart) raceStart.addEventListener('click', function () { playStartRace(); });

    var resRestart = $('btn-results-restart');
    if (resRestart) resRestart.addEventListener('click', function () {
      playStartRace();
      if (window.F1Race) window.F1Race.start();
    });

    var resMenu = $('btn-results-menu');
    if (resMenu) resMenu.addEventListener('click', quitRaceToMenu);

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
        autoFullscreenPending = false;
        clearAutoFullscreenListeners();
        if (!prefs.settings) prefs.settings = {};
        prefs.settings.fullscreen = fsToggle.checked;
        persist();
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

    // Single delegated hover SFX listener (covers all static & dynamically rendered buttons/cards without duplicates)
    var HOVER_SEL = '.menu-start-btn, .menu-quit-btn, .menu-btn, .top-utility-btn, .choice-card, .swatch, .avatar-card, button.action, .pause-btn, .intro-skip-btn, .launch-gate-btn, .shutdown-relaunch-btn';
    var lastHoverEl = null;
    document.addEventListener('pointerover', function (e) {
      var target = e.target && e.target.closest ? e.target.closest(HOVER_SEL) : null;
      if (target && target !== lastHoverEl) {
        lastHoverEl = target;
        if (window.RaceAudio) window.RaceAudio.playHover();
      } else if (!target) {
        lastHoverEl = null;
      }
    }, { passive: true });
    document.addEventListener('pointerout', function (e) {
      if (!lastHoverEl) return;
      var related = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest(HOVER_SEL) : null;
      if (related !== lastHoverEl) lastHoverEl = null;
    }, { passive: true });

    window.addEventListener('resize', function () {
      resizeCarPreview();
      resizeDriverPreview();
    });
    // Register showroom resize & intro prompt hook with the single unified fullscreenchange handler
    if (window.F1Race && window.F1Race.onFullscreenChange) {
      window.F1Race.onFullscreenChange(function () {
        autoFullscreenPending = false;
        clearAutoFullscreenListeners();
        syncIntroPrompt();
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

    // Strict Launch Sequence:
    // 1. Main Menu stays hidden on initial HTML render (never flashes before intro/loading).
    // 2. If default Fullscreen is enabled & browser blocks automatic fullscreen without a gesture,
    //    display the cinematic "Click to Launch" gate -> single click activates Fullscreen, Audio & 3D Intro.
    // 3. Intro -> "LOADING F1 GRAND PRIX..." (0%-100% + preload) -> Main Menu.
    var hasIntro = !!(window.F1Race && window.F1Race.startIntro);
    if (!hasIntro) {
      dismissLaunchGate(true);
      showScreen('screen-menu');
      return;
    }

    var wantDefaultFs = !(prefs.settings && prefs.settings.fullscreen === false);
    var fsSupported = !!(window.F1Race.isFullscreenSupported && window.F1Race.isFullscreenSupported());
    var alreadyFs = !!(window.F1Race.isFullscreen && window.F1Race.isFullscreen());
    var gateEl = $('launch-gate');

    if (wantDefaultFs && fsSupported && !alreadyFs && gateEl) {
      launchGateActive = true;
      activeScreen = 'launch-gate';
      gateEl.classList.add('active');
      gateEl.setAttribute('aria-hidden', 'false');
    } else {
      dismissLaunchGate(true);
      if (window.RaceAudio && window.RaceAudio.tryAutoplay) {
        window.RaceAudio.tryAutoplay();
      }
      startLaunchIntro();
    }
  });
})();
