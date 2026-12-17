/* ============================================================================
   js/race-storage.js — Safe localStorage persistence for F1 Grand Prix
   Stores car customization, player/driver profile, difficulty, and audio.
   ============================================================================ */
(function () {
  'use strict';

  var STORAGE_KEY = 'f1_grand_prix_prefs_v1';

  var DEFAULTS = {
    trackId: 'classic',
    car: {
      primary: 0xffd700,
      secondary: 0x151820,
      frontWing: 0xffd700,
      rearWing: 0xe10600,
      rim: 0xffd700,
      helmet: 0xffffff,
      number: 7,
      stripe: 'twin'
    },
    driver: {
      name: 'You',
      avatar: 'classic',
      number: 7,
      aiCount: 9
    },
    difficulty: 'medium',
    settings: {
      laps: 3,
      camera: 'chase',
      quality: 'high',
      fullscreen: true,
      volMusic: 70,
      volEngine: 75,
      volEnv: 75,
      musicEnabled: true,
      muted: false
    }
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function load() {
    var base = clone(DEFAULTS);
    try {
      var raw = window.localStorage && window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return base;
      if (parsed.trackId) base.trackId = parsed.trackId;
      if (parsed.difficulty) base.difficulty = parsed.difficulty;
      if (parsed.car) Object.assign(base.car, parsed.car);
      if (parsed.driver) Object.assign(base.driver, parsed.driver);
      if (parsed.settings) Object.assign(base.settings, parsed.settings);
      var qMap = { 'fhd': 'low', 'qhd': 'medium', '4k': 'high' };
      if (qMap[base.settings.quality]) base.settings.quality = qMap[base.settings.quality];
      return base;
    } catch (e) {
      return base;
    }
  }

  function save(prefs) {
    try {
      if (window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
      }
    } catch (e) {
      /* Ignore storage quota or private-mode restrictions */
    }
  }

  window.RaceStorage = {
    defaults: function () { return clone(DEFAULTS); },
    load: load,
    save: save
  };
})();
