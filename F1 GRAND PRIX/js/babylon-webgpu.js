/* ============================================================================
   js/babylon-webgpu.js — Babylon.js with WebGPU
   Loads and renders a 3D model with the WebGPU engine when the browser
   supports it, and falls back to WebGL2 / WebGL1 with a clear status line.
   The model here is a procedural F1-style car built from Babylon meshes
   (no external model file needed, so it works offline from CDN + this file),
   plus an attempt to load a remote glTF sample when online.
   ============================================================================ */
(function () {
  'use strict';
  var statusEl, canvas, engine, scene, started = false;

  function $(id) { return document.getElementById(id); }
  function setStatus(msg) { if (statusEl) statusEl.textContent = msg; }

  // Build the same kind of F1 car as in Three.js, in Babylon.
  function buildF1Car(scene) {
    var car = new BABYLON.TransformNode('f1car', scene);
    var paint = new BABYLON.StandardMaterial('paint', scene);
    paint.diffuseColor = new BABYLON.Color3(0.88, 0.02, 0.0);
    paint.specularColor = new BABYLON.Color3(0.6, 0.6, 0.6);
    var dark = new BABYLON.StandardMaterial('dark', scene);
    dark.diffuseColor = new BABYLON.Color3(0.07, 0.07, 0.09);
    var tyreMat = new BABYLON.StandardMaterial('tyre', scene);
    tyreMat.diffuseColor = new BABYLON.Color3(0.04, 0.04, 0.04);

    function box(name, w, h, d, mat, x, y, z, parent) {
      var m = BABYLON.MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
      m.material = mat; m.position.set(x, y, z); m.parent = parent; return m;
    }
    box('body', 1.0, 0.34, 3.4, paint, 0, 0.42, 0, car);
    box('nose', 0.42, 0.2, 1.1, paint, 0, 0.36, 2.05, car);
    box('wingF', 1.9, 0.08, 0.45, dark, 0, 0.32, 2.45, car);
    box('wingR', 1.7, 0.5, 0.12, dark, 0, 0.72, -1.65, car);
    var helmet = BABYLON.MeshBuilder.CreateSphere('helmet', { diameter: 0.38 }, scene);
    helmet.material = paint; helmet.position.set(0, 0.66, 0.25); helmet.parent = car;
    var halo = BABYLON.MeshBuilder.CreateTorus('halo', { diameter: 0.68, thickness: 0.11 }, scene);
    halo.material = dark; halo.position.set(0, 0.68, 0.25); halo.rotation.x = Math.PI / 2; halo.parent = car;
    [[-0.58, 1.05], [0.58, 1.05], [-0.58, -1.05], [0.58, -1.05]].forEach(function (p, i) {
      var w = BABYLON.MeshBuilder.CreateCylinder('wheel' + i, { diameter: 0.72, height: 0.38 }, scene);
      w.material = tyreMat; w.rotation.z = Math.PI / 2;
      w.position.set(p[0], 0.36, p[1]); w.parent = car;
    });
    return car;
  }

  function createScene(engine) {
    var scene = new BABYLON.Scene(engine);
    scene.clearColor = new BABYLON.Color4(0.05, 0.06, 0.09, 1);
    var camera = new BABYLON.ArcRotateCamera('cam', -Math.PI / 2.4, Math.PI / 3.2, 11, new BABYLON.Vector3(0, 0.5, 0), scene);
    camera.attachControl(canvas, true);
    camera.wheelPrecision = 20;
    var light = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
    light.intensity = 0.9;
    var dir = new BABYLON.DirectionalLight('dir', new BABYLON.Vector3(-0.5, -1, 0.4), scene);
    dir.intensity = 0.9;
    var ground = BABYLON.MeshBuilder.CreateGround('ground', { width: 22, height: 22 }, scene);
    var gmat = new BABYLON.StandardMaterial('gmat', scene);
    gmat.diffuseColor = new BABYLON.Color3(0.1, 0.12, 0.16); ground.material = gmat;
    // Turntable disc under the car, like a showroom.
    var disc = BABYLON.MeshBuilder.CreateCylinder('disc', { diameter: 7, height: 0.12 }, scene);
    var dmat = new BABYLON.StandardMaterial('dmat', scene);
    dmat.diffuseColor = new BABYLON.Color3(0.88, 0.02, 0.0); dmat.emissiveColor = new BABYLON.Color3(0.25, 0, 0);
    disc.material = dmat; disc.position.y = 0.06;
    var car = buildF1Car(scene);
    car.position.y = 0.15;
    scene.registerBeforeRender(function () { car.rotation.y += 0.008; });
    return scene;
  }

  async function initBabylon() {
    if (started) return; started = true;
    canvas = $('babylon-canvas'); statusEl = $('babylon-status');
    if (!canvas || typeof BABYLON === 'undefined') {
      setStatus('Babylon.js did not load — check your internet connection (CDN).');
      return;
    }
    // HD buffer for this demo (1280 x 720 canvas, device pixels up to 2x).
    canvas.width = 1280; canvas.height = 720;
    setStatus('Checking for WebGPU…');
    try {
      if (BABYLON.WebGPUEngine && await BABYLON.WebGPUEngine.IsSupportedAsync) {
        var supported = await BABYLON.WebGPUEngine.IsSupportedAsync();
        if (supported) {
          engine = new BABYLON.WebGPUEngine(canvas);
          await engine.initAsync();
          setStatus('WebGPU engine active — 3D model rendering with WebGPU.');
        }
      }
    } catch (e) { setStatus('WebGPU check failed (' + e.message + ') — falling back to WebGL.'); }
    if (!engine) {
      try {
        engine = new BABYLON.Engine(canvas, true, { stencil: true });
        setStatus('WebGPU not available in this browser — running on WebGL fallback (same model, same scene). Try Chrome / Edge 113+ with WebGPU enabled for the WebGPU path.');
      } catch (e) { setStatus('Could not create a Babylon engine: ' + e.message); return; }
    }
    scene = createScene(engine);
    // Optional remote glTF sample load (Babylon sample model). Fails silently offline.
    if (BABYLON.SceneLoader) {
      BABYLON.SceneLoader.AppendAsync('https://models.babylonjs.com/BoomBox/', 'BoomBox.gltf', scene)
        .then(function () { setStatus((engine && engine.webGPU ? 'WebGPU' : 'WebGL') + ' — F1 car + BoomBox glTF sample loaded.'); })
        .catch(function () { /* offline: keep the procedural F1 car */ });
    }
    engine.runRenderLoop(function () { if (scene) scene.render(); });
    window.addEventListener('resize', function () { if (engine) engine.resize(); });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var btn = $('btn-babylon');
    if (btn) btn.addEventListener('click', initBabylon);
    // Lazy-start when the Babylon tab is opened.
    var tabBtns = document.querySelectorAll('[data-tab="tab-babylon"]');
    tabBtns.forEach(function (b) { b.addEventListener('click', function () { setTimeout(initBabylon, 150); }); });
  });
  window.initBabylon = initBabylon;
})();
