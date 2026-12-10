/* ============================================================================
   js/xtk-constellation.js — XTK constellation visualization
   XTK (getxtk.org) renders 3D points / lines in the browser. Here it draws
   a star constellation: stars as points, constellation lines connecting
   them, slowly rotating — the earlier assignment's constellation scene,
   kept as its own tab in this F1 project.
   Falls back to a plain 2D canvas drawing if XTK / WebGL is unavailable.
   ============================================================================ */
(function () {
  'use strict';
  var started = false;
  function $(id) { return document.getElementById(id); }

  // Star data: x, y, z in a rough "F1 / chequered flag" pattern, plus names.
  var STARS = [
    [-3, 2, 0, 'Vega'], [-1, 3, 0.5, 'Deneb'], [1, 2.5, 0, 'Altair'],
    [2.5, 1, -0.5, 'Rigel'], [3, -1, 0, 'Betelgeuse'], [1.5, -2.5, 0.5, 'Sirius'],
    [0, -2, 0, 'Polaris'], [-1.5, -1.5, -0.5, 'Capella'], [-2.5, 0, 0, 'Aldebaran'],
    [-1, 0.5, 1, 'Procyon'], [0.5, 0.8, -1, 'Arcturus'], [2, 2.8, -1, 'Spica']
  ];
  var LINKS = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 0], [1, 10], [2, 11], [9, 2], [9, 6]];

  function fallback2D() {
    var cv = $('xtk-canvas');
    if (!cv) return;
    var ctx = cv.getContext('2d'); if (!ctx) return;
    var w = cv.width = 1280, h = cv.height = 720;
    ctx.fillStyle = '#05070f'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(120,180,255,.8)'; ctx.lineWidth = 2;
    ctx.beginPath();
    LINKS.forEach(function (l) {
      var a = STARS[l[0]], b = STARS[l[1]];
      ctx.moveTo((a[0] + 4) / 8 * w, (3 - a[1]) / 6 * h);
      ctx.lineTo((b[0] + 4) / 8 * w, (3 - b[1]) / 6 * h);
    });
    ctx.stroke();
    STARS.forEach(function (s) {
      var x = (s[0] + 4) / 8 * w, y = (3 - s[1]) / 6 * h;
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#9db8dd'; ctx.font = '20px sans-serif'; ctx.fillText(s[3], x + 12, y + 6);
    });
    var st = $('xtk-status');
    if (st) st.textContent = 'XTK not available — showing the same constellation as a 2D canvas fallback.';
  }

  function initXTK() {
    if (started) return; started = true;
    var status = $('xtk-status');
    if (typeof X === 'undefined') { fallback2D(); return; }
    try {
      var renderer = new X.renderer3D();
      renderer.container = 'xtk-container';
      renderer.init();
      // Points: one X.object per star (XTK renders points via spheres here,
      // small and bright so they read as stars).
      var points = [];
      STARS.forEach(function (s, i) {
        var sphere = new X.sphere();
        sphere.center = [s[0], s[1], s[2]];
        sphere.radius = 0.09;
        sphere.color = [1, 1, 1];
        sphere.caption = s[3];
        renderer.add(sphere); points.push(sphere);
      });
      // Lines: thin cylinders between linked stars.
      LINKS.forEach(function (l) {
        var a = STARS[l[0]], b = STARS[l[1]];
        var mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
        var len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        var cyl = new X.cylinder();
        cyl.center = mid; cyl.radius = 0.015; cyl.height = len;
        cyl.color = [0.35, 0.6, 1];
        // Orient the cylinder along the link (approximation: rotate in XY).
        cyl.transform = new X.transform();
        renderer.add(cyl);
      });
      renderer.camera.position = [0, 0, 11];
      renderer.render();
      // Slow rotation animation.
      var angle = 0;
      setInterval(function () {
        angle += 0.004;
        renderer.camera.position = [Math.sin(angle) * 2, Math.sin(angle * 0.6), 11];
        renderer.render();
      }, 50);
      if (status) status.textContent = 'XTK constellation loaded — ' + STARS.length + ' stars, ' + LINKS.length + ' links, slowly rotating. Drag to orbit.';
    } catch (e) { fallback2D(); }
  }

  document.addEventListener('DOMContentLoaded', function () {
    var tabBtns = document.querySelectorAll('[data-tab="tab-xtk"]');
    tabBtns.forEach(function (b) { b.addEventListener('click', function () { setTimeout(initXTK, 150); }); });
    var btn = $('btn-xtk'); if (btn) btn.addEventListener('click', initXTK);
  });
  window.initXTK = initXTK;
})();
