/* ============================================================================
   js/webgl-utils.js — Raw WebGL (the API underneath Three.js)
   A small, dependency-free WebGL demo: a rotating chequered / gradient
   triangle fan drawn with hand-written vertex + fragment shaders, compiled
   and linked directly against the WebGL API — no Three.js, no framework.
   This is the "underlying API" tab of the project.
   ============================================================================ */
(function () {
  'use strict';
  var started = false;
  function $(id) { return document.getElementById(id); }

  var VS = [
    'attribute vec2 aPos;',
    'attribute vec3 aColor;',
    'uniform float uAngle;',
    'varying vec3 vColor;',
    'void main() {',
    '  float c = cos(uAngle), s = sin(uAngle);',
    '  vec2 p = vec2(aPos.x * c - aPos.y * s, aPos.x * s + aPos.y * c);',
    '  gl_Position = vec4(p, 0.0, 1.0);',
    '  vColor = aColor;',
    '}'
  ].join('\n');

  var FS = [
    'precision mediump float;',
    'varying vec3 vColor;',
    'void main() { gl_FragColor = vec4(vColor, 1.0); }'
  ].join('\n');

  function compile(gl, type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error('Shader compile failed: ' + gl.getShaderInfoLog(sh));
    }
    return sh;
  }

  function initWebGL() {
    if (started) return; started = true;
    var canvas = $('webgl-canvas'), status = $('webgl-status');
    if (!canvas) return;
    canvas.width = 1280; canvas.height = 720;
    var gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl) { if (status) status.textContent = 'WebGL is not available in this browser.'; return; }
    try {
      var prog = gl.createProgram();
      gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('Program link failed');
      gl.useProgram(prog);

      // A spinning F1-flag / star shape: centre + 8 points, RGB colours.
      var verts = [], cols = [];
      var palette = [[0.88, 0.02, 0], [1, 1, 1], [0, 0, 0], [1, 0.84, 0], [0.13, 0.83, 0.93]];
      for (var i = 0; i < 8; i++) {
        var a0 = i / 8 * Math.PI * 2, a1 = (i + 1) / 8 * Math.PI * 2;
        verts.push(0, 0, Math.cos(a0) * 0.8, Math.sin(a0) * 0.8, Math.cos(a1) * 0.8, Math.sin(a1) * 0.8);
        var c = palette[i % palette.length];
        cols.push(1, 1, 1, c[0], c[1], c[2], c[0], c[1], c[2]);
      }
      function buffer(data, size, loc) {
        var b = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
      }
      buffer(verts, 2, gl.getAttribLocation(prog, 'aPos'));
      buffer(cols, 3, gl.getAttribLocation(prog, 'aColor'));
      var uAngle = gl.getUniformLocation(prog, 'uAngle');
      var angle = 0;
      (function frame() {
        angle += 0.012;
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0.04, 0.05, 0.08, 1); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(uAngle, angle);
        gl.drawArrays(gl.TRIANGLES, 0, 24);
        requestAnimationFrame(frame);
      })();
      if (status) status.textContent = 'Raw WebGL running — shaders compiled by hand, no framework. This is the API Three.js is built on. Renderer: ' + (gl.getParameter(gl.VERSION) || 'WebGL');
    } catch (e) {
      if (status) status.textContent = 'WebGL demo failed: ' + e.message;
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    var tabBtns = document.querySelectorAll('[data-tab="tab-webgl"]');
    tabBtns.forEach(function (b) { b.addEventListener('click', function () { setTimeout(initWebGL, 150); }); });
    var btn = $('btn-webgl'); if (btn) btn.addEventListener('click', initWebGL);
  });
  window.initWebGL = initWebGL;
})();
