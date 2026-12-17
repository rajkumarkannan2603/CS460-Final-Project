/* ============================================================================
   js/natural-environment.js — Procedural Countryside Terrain, Mountains,
   Multi-Species Instanced Trees & Vegetation, Ground/Road Textures,
   Atmospheric Sky Shader, Clouds & GPU Wind Animation (Pure Three.js)
   ============================================================================ */
(function () {
  'use strict';

  var SUN_OFFSET = { x: 155, y: 112, z: 105 };
  var SUN_DIR_LEN = Math.hypot(SUN_OFFSET.x, SUN_OFFSET.y, SUN_OFFSET.z);
  var SUN_DIR = {
    x: SUN_OFFSET.x / SUN_DIR_LEN,
    y: SUN_OFFSET.y / SUN_DIR_LEN,
    z: SUN_OFFSET.z / SUN_DIR_LEN
  };

  var HORIZON_COLOR = 0xc8deee;

  // ---------- Seeded PRNG & Smooth 2D Noise (Deterministic) ----------
  function makeRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var PERM = new Uint8Array(512);
  (function initPerm() {
    var p = new Uint8Array(256);
    for (var i = 0; i < 256; i++) p[i] = i;
    var rng = makeRng(20260417);
    for (var j = 255; j > 0; j--) {
      var k = Math.floor(rng() * (j + 1));
      var tmp = p[j]; p[j] = p[k]; p[k] = tmp;
    }
    for (var m = 0; m < 512; m++) PERM[m] = p[m & 255];
  })();

  var GRADS = [
    [1, 1], [-1, 1], [1, -1], [-1, -1],
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [0.707, 0.707], [-0.707, 0.707], [0.707, -0.707], [-0.707, -0.707]
  ];

  function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function smoothstep(e0, e1, x) {
    var t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function noise2D(x, y) {
    var xi = Math.floor(x);
    var yi = Math.floor(y);
    var xf = x - xi;
    var yf = y - yi;
    var X = xi & 255;
    var Y = yi & 255;
    var u = fade(xf);
    var v = fade(yf);

    var g00 = GRADS[PERM[PERM[X] + Y] % 12];
    var g10 = GRADS[PERM[PERM[X + 1] + Y] % 12];
    var g01 = GRADS[PERM[PERM[X] + Y + 1] % 12];
    var g11 = GRADS[PERM[PERM[X + 1] + Y + 1] % 12];

    var d00 = g00[0] * xf + g00[1] * yf;
    var d10 = g10[0] * (xf - 1) + g10[1] * yf;
    var d01 = g01[0] * xf + g01[1] * (yf - 1);
    var d11 = g11[0] * (xf - 1) + g11[1] * (yf - 1);

    return lerp(lerp(d00, d10, u), lerp(d01, d11, u), v);
  }

  function fbm2D(x, y, octaves, lacunarity, gain) {
    var sum = 0, amp = 0.5, freq = 1.0, norm = 0;
    var oct = octaves || 4;
    var lac = lacunarity || 2.02;
    var g = gain || 0.5;
    for (var i = 0; i < oct; i++) {
      sum += noise2D(x * freq, y * freq) * amp;
      norm += amp;
      freq *= lac;
      amp *= g;
    }
    return sum / (norm || 1);
  }

  function ridged2D(x, y, octaves) {
    var sum = 0, amp = 0.5, freq = 1.0, norm = 0, weight = 1.0;
    var oct = octaves || 4;
    for (var i = 0; i < oct; i++) {
      var n = 1.0 - Math.abs(noise2D(x * freq, y * freq));
      n = n * n * weight;
      weight = clamp(n * 1.6, 0.25, 1.0);
      sum += n * amp;
      norm += amp;
      freq *= 2.08;
      amp *= 0.48;
    }
    return sum / (norm || 1);
  }

  // ---------- Unified 3-Track Euclidean Distance Field (Exact 2-Pass EDT) ----------
  var SDF_N = 320;
  var SDF_MIN = -800;
  var SDF_MAX = 800;
  var SDF_SPAN = SDF_MAX - SDF_MIN;
  var SDF_CELL = SDF_SPAN / (SDF_N - 1);
  var trackSdf = null;

  function edt1d(f, n, dOut, vBuf, zBuf) {
    var k = 0;
    vBuf[0] = 0;
    zBuf[0] = -1e20;
    zBuf[1] = 1e20;
    for (var q = 1; q < n; q++) {
      var s;
      while (true) {
        var r = vBuf[k];
        s = ((f[q] + q * q) - (f[r] + r * r)) / (2 * q - 2 * r);
        if (s <= zBuf[k]) {
          k--;
        } else {
          break;
        }
      }
      k++;
      vBuf[k] = q;
      zBuf[k] = s;
      zBuf[k + 1] = 1e20;
    }
    k = 0;
    for (var q2 = 0; q2 < n; q2++) {
      while (zBuf[k + 1] < q2) k++;
      var dx = q2 - vBuf[k];
      dOut[q2] = dx * dx + f[vBuf[k]];
    }
  }

  function markDisk(grid, wx, wz, extraRadius) {
    var gx = (wx - SDF_MIN) / SDF_CELL;
    var gz = (wz - SDF_MIN) / SDF_CELL;
    var radCells = Math.ceil((extraRadius || 0) / SDF_CELL);
    var ix0 = Math.max(0, Math.floor(gx) - radCells);
    var ix1 = Math.min(SDF_N - 1, Math.ceil(gx) + radCells);
    var iz0 = Math.max(0, Math.floor(gz) - radCells);
    var iz1 = Math.min(SDF_N - 1, Math.ceil(gz) + radCells);
    var r2 = (extraRadius || 0) * (extraRadius || 0);
    for (var iz = iz0; iz <= iz1; iz++) {
      var dz = (SDF_MIN + iz * SDF_CELL) - wz;
      for (var ix = ix0; ix <= ix1; ix++) {
        var dx = (SDF_MIN + ix * SDF_CELL) - wx;
        if (radCells === 0 || (dx * dx + dz * dz) <= r2) {
          grid[iz * SDF_N + ix] = 0;
        }
      }
    }
  }

  function buildTrackDistanceField(tracksSpec, flatPads) {
    var INF = 1e12;
    var grid = new Float32Array(SDF_N * SDF_N);
    for (var i = 0; i < grid.length; i++) grid[i] = INF;

    // Sample all three circuits densely so one shared countryside fits every track
    var keys = Object.keys(tracksSpec || {});
    for (var ti = 0; ti < keys.length; ti++) {
      var spec = tracksSpec[keys[ti]];
      if (!spec || !spec.points) continue;
      var pts = spec.points.map(function (p) { return new THREE.Vector3(p[0], 0, p[2]); });
      var curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', spec.tension || 0.5);
      var samples = 720;
      var pt = new THREE.Vector3();
      for (var s = 0; s < samples; s++) {
        curve.getPointAt(s / samples, pt);
        var gx = Math.round((pt.x - SDF_MIN) / SDF_CELL);
        var gz = Math.round((pt.z - SDF_MIN) / SDF_CELL);
        if (gx >= 0 && gx < SDF_N && gz >= 0 && gz < SDF_N) {
          grid[gz * SDF_N + gx] = 0;
        }
      }
      // Pit complex & trackside mini-stand pads for this track
      var tan = new THREE.Vector3();
      [
        { u: 0.0, lat: 19.2, rad: 22 },
        { u: 0.44, lat: -19.2, rad: 16 },
        { u: 0.85, lat: -19.2, rad: 16 }
      ].forEach(function (pad) {
        curve.getPointAt(pad.u, pt);
        curve.getTangentAt(pad.u, tan);
        var nx = -tan.z, nz = tan.x;
        var l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
        markDisk(grid, pt.x + nx * pad.lat, pt.z + nz * pad.lat, pad.rad);
      });
    }

    // Shared grandstand & stadium flat pads
    if (flatPads && flatPads.length) {
      for (var pIdx = 0; pIdx < flatPads.length; pIdx++) {
        var fp = flatPads[pIdx];
        markDisk(grid, fp.x, fp.z, fp.radius || 28);
      }
    }

    // Exact 2-pass 2D Euclidean Distance Transform
    var fBuf = new Float32Array(SDF_N);
    var dBuf = new Float32Array(SDF_N);
    var vBuf = new Int32Array(SDF_N);
    var zBuf = new Float32Array(SDF_N + 1);

    // Pass 1: columns
    for (var x = 0; x < SDF_N; x++) {
      for (var y = 0; y < SDF_N; y++) fBuf[y] = grid[y * SDF_N + x];
      edt1d(fBuf, SDF_N, dBuf, vBuf, zBuf);
      for (var y2 = 0; y2 < SDF_N; y2++) grid[y2 * SDF_N + x] = dBuf[y2];
    }
    // Pass 2: rows
    for (var y3 = 0; y3 < SDF_N; y3++) {
      var rowOff = y3 * SDF_N;
      for (var x2 = 0; x2 < SDF_N; x2++) fBuf[x2] = grid[rowOff + x2];
      edt1d(fBuf, SDF_N, dBuf, vBuf, zBuf);
      for (var x3 = 0; x3 < SDF_N; x3++) {
        grid[rowOff + x3] = Math.sqrt(dBuf[x3]) * SDF_CELL;
      }
    }

    trackSdf = grid;
  }

  function getTrackDistance(x, z) {
    if (!trackSdf) return 200;
    var fx = (x - SDF_MIN) / SDF_CELL;
    var fz = (z - SDF_MIN) / SDF_CELL;
    var extra = 0;
    if (fx < 0 || fx > SDF_N - 1 || fz < 0 || fz > SDF_N - 1) {
      var cx = clamp(x, SDF_MIN, SDF_MAX);
      var cz = clamp(z, SDF_MIN, SDF_MAX);
      extra = Math.hypot(x - cx, z - cz);
      fx = clamp(fx, 0, SDF_N - 1.001);
      fz = clamp(fz, 0, SDF_N - 1.001);
    }
    var ix = Math.floor(fx);
    var iz = Math.floor(fz);
    var tx = fx - ix;
    var tz = fz - iz;
    var ix1 = Math.min(SDF_N - 1, ix + 1);
    var iz1 = Math.min(SDF_N - 1, iz + 1);
    var d00 = trackSdf[iz * SDF_N + ix];
    var d10 = trackSdf[iz * SDF_N + ix1];
    var d01 = trackSdf[iz1 * SDF_N + ix];
    var d11 = trackSdf[iz1 * SDF_N + ix1];
    return lerp(lerp(d00, d10, tx), lerp(d01, d11, tx), tz) + extra;
  }

  // ---------- Continuous Procedural Countryside Heightfield ----------
  function getTerrainHeight(x, z) {
    var tDist = getTrackDistance(x, z);
    // Strict flat plateau for tracks, kerbs, barriers, pit garages & grandstands
    if (tDist <= 28.5) return 0;

    // Smooth quintic-like ramp away from track & structures
    var flatBlend = smoothstep(28.5, 96.0, tDist);
    flatBlend = flatBlend * flatBlend * (0.45 + 0.55 * flatBlend);

    var r = Math.hypot(x, z);

    // Broad rolling pastoral hills & gentle valleys
    var roll1 = (fbm2D(x * 0.0022 + 12.4, z * 0.0022 - 7.1, 4, 2.02, 0.5) + 0.52);
    var roll2 = fbm2D(x * 0.0062 - 3.7, z * 0.0062 + 18.2, 3, 2.05, 0.48);
    var ridge = ridged2D(x * 0.0016 + 4.1, z * 0.0016 + 9.3, 4);

    // Gentle scenic mounds in wide open infield pockets (r < 480)
    var infieldAmp = 14.0 * (1.0 - smoothstep(320, 560, r));
    var infieldH = Math.max(0, roll1 * 0.72 + roll2 * 0.35) * infieldAmp;

    // Surrounding valley hills & wooded foothills (r = 450 .. 1150)
    var outerMask = smoothstep(430, 760, r);
    var hillBase = 16.0 + 48.0 * smoothstep(520, 1080, r);
    var foothillH = outerMask * (hillBase * (0.45 + roll1 * 0.92) + roll2 * 14.0);

    // Rising outer mountain shoulders toward the distant ranges (r > 900)
    var mtnMask = smoothstep(880, 1480, r);
    var mtnShoulder = mtnMask * (30.0 + ridge * 135.0);

    var h = (infieldH + foothillH + mtnShoulder) * flatBlend;
    return Math.max(0, h);
  }

  function getTerrainSlope(x, z) {
    var e = 4.0;
    var hx = getTerrainHeight(x + e, z) - getTerrainHeight(x - e, z);
    var hz = getTerrainHeight(x, z + e) - getTerrainHeight(x, z - e);
    var nx = -hx, ny = 2.0 * e, nz = -hz;
    var len = Math.hypot(nx, ny, nz) || 1;
    return 1.0 - (ny / len);
  }

  // ---------- Lightweight Geometry Merger (No external BufferGeometryUtils) ----------
  function mergeGeometries(geos) {
    var totalVerts = 0;
    var normalized = [];
    for (var i = 0; i < geos.length; i++) {
      var g = geos[i].index ? geos[i].toNonIndexed() : geos[i].clone();
      if (!g.attributes.normal) g.computeVertexNormals();
      var count = g.attributes.position.count;
      if (!g.attributes.color) {
        var cArr = new Float32Array(count * 3);
        cArr.fill(1.0);
        g.setAttribute('color', new THREE.BufferAttribute(cArr, 3));
      }
      if (!g.attributes.uv) {
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
      }
      normalized.push(g);
      totalVerts += count;
    }

    var positions = new Float32Array(totalVerts * 3);
    var normals = new Float32Array(totalVerts * 3);
    var colors = new Float32Array(totalVerts * 3);
    var uvs = new Float32Array(totalVerts * 2);

    var vOff = 0;
    for (var j = 0; j < normalized.length; j++) {
      var ng = normalized[j];
      var cnt = ng.attributes.position.count;
      positions.set(ng.attributes.position.array, vOff * 3);
      normals.set(ng.attributes.normal.array, vOff * 3);
      colors.set(ng.attributes.color.array, vOff * 3);
      uvs.set(ng.attributes.uv.array, vOff * 2);
      vOff += cnt;
      ng.dispose();
    }

    var merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    return merged;
  }

  function tintGeometry(geo, bottomHex, topHex, minY, maxY, jitter) {
    var g = geo.index ? geo.toNonIndexed() : geo;
    var pos = g.attributes.position;
    var colors = new Float32Array(pos.count * 3);
    var cBot = new THREE.Color(bottomHex);
    var cTop = new THREE.Color(topHex);
    var tmp = new THREE.Color();
    var span = Math.max(0.001, maxY - minY);
    var jAmt = jitter || 0.06;
    for (var i = 0; i < pos.count; i++) {
      var vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      var t = clamp((vy - minY) / span, 0, 1);
      tmp.copy(cBot).lerp(cTop, t);
      var n = noise2D(vx * 1.9 + vy * 1.1, vz * 1.9 - vy * 0.7) * jAmt;
      colors[i * 3] = clamp(tmp.r + n, 0, 1);
      colors[i * 3 + 1] = clamp(tmp.g + n * 1.05, 0, 1);
      colors[i * 3 + 2] = clamp(tmp.b + n * 0.8, 0, 1);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return g;
  }

  function deformCluster(geo, rx, ry, rz, amp, seedOffset) {
    var pos = geo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      var n = noise2D(vx * 1.7 + seedOffset, vz * 1.7 + vy * 1.3 - seedOffset);
      var k = 1.0 + n * amp;
      pos.setXYZ(i, vx * rx * k, vy * ry * k, vz * rz * k);
    }
    geo.computeVertexNormals();
    return geo;
  }

  // ---------- Procedural Seamless Natural Textures ----------
  var texCache = {};

  function getGroundDetailTextures() {
    if (texCache.groundAlbedo) {
      return { map: texCache.groundAlbedo, bumpMap: texCache.groundBump };
    }
    var S = 512;
    var cv = document.createElement('canvas');
    cv.width = S; cv.height = S;
    var ctx = cv.getContext('2d');

    var bCv = document.createElement('canvas');
    bCv.width = S; bCv.height = S;
    var bCtx = bCv.getContext('2d');

    // Neutral light organic base so vertex colors carry true natural meadow hues
    ctx.fillStyle = '#d3d6c8';
    ctx.fillRect(0, 0, S, S);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, S, S);

    var rng = makeRng(99123);

    // Wrap-safe organic blotches (drawn across 3x3 periodic offsets so edges tile seamlessly)
    function stampWrap(context, x, y, rad, fill) {
      for (var ox = -S; ox <= S; ox += S) {
        if (x + ox + rad < 0 || x + ox - rad > S) continue;
        for (var oy = -S; oy <= S; oy += S) {
          if (y + oy + rad < 0 || y + oy - rad > S) continue;
          var gr = context.createRadialGradient(x + ox, y + oy, rad * 0.1, x + ox, y + oy, rad);
          gr.addColorStop(0, fill);
          gr.addColorStop(1, 'rgba(210,214,200,0)');
          context.fillStyle = gr;
          context.beginPath();
          context.arc(x + ox, y + oy, rad, 0, Math.PI * 2);
          context.fill();
        }
      }
    }

    // Soft organic earth, golden straw & lush moss mottling
    for (var p = 0; p < 55; p++) {
      var px = rng() * S, py = rng() * S;
      var rad = 28 + rng() * 58;
      var pick = p % 4;
      var col = pick === 0 ? 'rgba(182,196,154,0.22)'
        : (pick === 1 ? 'rgba(222,216,170,0.20)'
          : (pick === 2 ? 'rgba(164,158,136,0.16)' : 'rgba(202,214,174,0.18)'));
      stampWrap(ctx, px, py, rad, col);
      var bCol = (p % 2 === 0) ? 'rgba(170,170,170,0.18)' : 'rgba(92,92,92,0.18)';
      stampWrap(bCtx, px, py, rad * 0.75, bCol);
    }

    // Fine directional grass blades, dry straw flecks & soil micro-grain (wrap-safe)
    for (var i = 0; i < 14000; i++) {
      var gx = rng() * S, gy = rng() * S;
      var len = 3 + rng() * 6;
      var ang = (rng() - 0.5) * 1.4 - Math.PI * 0.5;
      var ex = gx + Math.cos(ang) * len;
      var ey = gy + Math.sin(ang) * len;
      var mode = i % 5;
      ctx.strokeStyle = mode === 0 ? 'rgba(232,226,184,0.34)'
        : (mode === 1 ? 'rgba(148,164,122,0.30)'
          : (mode === 2 ? 'rgba(130,122,104,0.20)' : 'rgba(196,208,168,0.28)'));
      ctx.lineWidth = 1.0 + (i % 2) * 0.5;
      ctx.beginPath();
      ctx.moveTo(gx, gy); ctx.lineTo(ex, ey);
      ctx.stroke();

      if (i % 2 === 0) {
        bCtx.fillStyle = (i % 4 === 0) ? 'rgba(225,225,225,0.26)' : 'rgba(55,55,55,0.24)';
        bCtx.fillRect(gx, gy, 2, 2);
      }
    }

    var map = new THREE.CanvasTexture(cv);
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(160, 160);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;

    var bump = new THREE.CanvasTexture(bCv);
    bump.wrapS = THREE.RepeatWrapping;
    bump.wrapT = THREE.RepeatWrapping;
    bump.repeat.set(160, 160);
    bump.anisotropy = 4;

    texCache.groundAlbedo = map;
    texCache.groundBump = bump;
    return { map: map, bumpMap: bump };
  }

  function getAsphaltTextures() {
    if (texCache.asphaltMap) {
      return {
        map: texCache.asphaltMap,
        bumpMap: texCache.asphaltBump,
        roughnessMap: texCache.asphaltRough
      };
    }
    var S = 1024;
    var cv = document.createElement('canvas');
    cv.width = S; cv.height = S;
    var ctx = cv.getContext('2d');

    var bCv = document.createElement('canvas');
    bCv.width = S; bCv.height = S;
    var bCtx = bCv.getContext('2d');

    var rCv = document.createElement('canvas');
    rCv.width = S; rCv.height = S;
    var rCtx = rCv.getContext('2d');

    // Realistic sun-weathered dark tarmac base (not flat cartoon navy)
    ctx.fillStyle = '#31343a';
    ctx.fillRect(0, 0, S, S);
    bCtx.fillStyle = '#7e7e7e';
    bCtx.fillRect(0, 0, S, S);
    rCtx.fillStyle = '#dadada'; // ~0.85 roughness default
    rCtx.fillRect(0, 0, S, S);

    // Natural racing groove rubber buildup & edge dust/marbles
    var groove = ctx.createLinearGradient(0, 0, S, 0);
    groove.addColorStop(0.0, 'rgba(72,68,58,0.22)');
    groove.addColorStop(0.08, 'rgba(34,36,40,0.0)');
    groove.addColorStop(0.26, 'rgba(18,19,22,0.30)');
    groove.addColorStop(0.40, 'rgba(28,30,34,0.08)');
    groove.addColorStop(0.50, 'rgba(20,22,25,0.22)');
    groove.addColorStop(0.60, 'rgba(28,30,34,0.08)');
    groove.addColorStop(0.74, 'rgba(18,19,22,0.30)');
    groove.addColorStop(0.92, 'rgba(34,36,40,0.0)');
    groove.addColorStop(1.0, 'rgba(72,68,58,0.22)');
    ctx.fillStyle = groove;
    ctx.fillRect(0, 0, S, S);

    // Slightly smoother polished sheen along tyre grooves in roughness map
    var rGroove = rCtx.createLinearGradient(0, 0, S, 0);
    rGroove.addColorStop(0.0, 'rgba(245,245,245,0.45)');
    rGroove.addColorStop(0.28, 'rgba(155,155,155,0.50)');
    rGroove.addColorStop(0.50, 'rgba(175,175,175,0.40)');
    rGroove.addColorStop(0.72, 'rgba(155,155,155,0.50)');
    rGroove.addColorStop(1.0, 'rgba(245,245,245,0.45)');
    rCtx.fillStyle = rGroove;
    rCtx.fillRect(0, 0, S, S);

    var rng = makeRng(44118);

    // Subtle asphalt tonal variation patches (wrap vertically along T)
    for (var patch = 0; patch < 34; patch++) {
      var px = rng() * S, py = rng() * S, pr = 45 + rng() * 90;
      var shade = patch % 2 === 0 ? 'rgba(66,70,76,0.10)' : 'rgba(16,18,21,0.12)';
      for (var oy = -S; oy <= S; oy += S) {
        if (py + oy + pr < 0 || py + oy - pr > S) continue;
        var g = ctx.createRadialGradient(px, py + oy, 6, px, py + oy, pr);
        g.addColorStop(0, shade);
        g.addColorStop(1, 'rgba(48,52,58,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py + oy, pr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Fine mineral aggregate stones (creates crisp close-up tarmac realism)
    for (var i = 0; i < 38000; i++) {
      var x = rng() * S, y = rng() * S;
      var v = 34 + Math.floor(rng() * 44);
      var sz = (i % 6 === 0) ? 2.4 : 1.5;
      ctx.fillStyle = 'rgb(' + v + ',' + (v + 1) + ',' + (v + 3) + ')';
      ctx.fillRect(x, y, sz, sz);
      if (i % 2 === 0) {
        var bv = 72 + Math.floor(rng() * 115);
        bCtx.fillStyle = 'rgb(' + bv + ',' + bv + ',' + bv + ')';
        bCtx.fillRect(x, y, sz, sz);
      }
    }

    // Subtle longitudinal tyre scrub lines along racing lanes
    ctx.strokeStyle = 'rgba(14,15,18,0.14)';
    ctx.lineWidth = 3;
    [255, 290, 485, 535, 735, 770].forEach(function (lx) {
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx + (rng() - 0.5) * 14, S);
      ctx.stroke();
    });

    // Subtle sealed tar cracks
    ctx.strokeStyle = 'rgba(14,15,18,0.22)';
    ctx.lineWidth = 1.6;
    for (var cr = 0; cr < 7; cr++) {
      var cy = (cr + 0.35) * (S / 7);
      ctx.beginPath();
      ctx.moveTo(55, cy);
      ctx.bezierCurveTo(320, cy + 12, 680, cy - 14, S - 55, cy + 4);
      ctx.stroke();
    }

    // Crisp slightly weathered FIA white track-limit lines
    ctx.fillStyle = 'rgba(241, 244, 248, 0.94)';
    ctx.fillRect(18, 0, 22, S);
    ctx.fillRect(S - 40, 0, 22, S);
    // Subtle micro-wear over white lines
    for (var w = 0; w < 520; w++) {
      var wx = (w % 2 === 0) ? (18 + rng() * 22) : (S - 40 + rng() * 22);
      ctx.fillStyle = 'rgba(46,50,56,0.26)';
      ctx.fillRect(wx, rng() * S, 3, 2);
    }

    // Faint centerline reference dashes
    ctx.fillStyle = 'rgba(235, 240, 246, 0.20)';
    for (var d = 24; d < S; d += 128) {
      ctx.fillRect(S / 2 - 4, d, 8, 42);
    }

    var map = new THREE.CanvasTexture(cv);
    map.wrapS = THREE.ClampToEdgeWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 12;

    var bump = new THREE.CanvasTexture(bCv);
    bump.wrapS = THREE.ClampToEdgeWrapping;
    bump.wrapT = THREE.RepeatWrapping;
    bump.anisotropy = 8;

    var rough = new THREE.CanvasTexture(rCv);
    rough.wrapS = THREE.ClampToEdgeWrapping;
    rough.wrapT = THREE.RepeatWrapping;
    rough.anisotropy = 8;

    texCache.asphaltMap = map;
    texCache.asphaltBump = bump;
    texCache.asphaltRough = rough;
    return { map: map, bumpMap: bump, roughnessMap: rough };
  }

  // Seamless gravel / compacted dirt runoff verge texture with soft outer alpha fade
  function getGravelVergeTexture() {
    if (texCache.gravelVerge) return texCache.gravelVerge;
    var W = 512, H = 512;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var rng = makeRng(77211);

    // Base compacted earth & pale gravel
    var grad = ctx.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0.0, '#7c7668');
    grad.addColorStop(0.18, '#9b9382');
    grad.addColorStop(0.58, '#8d8471');
    grad.addColorStop(0.84, '#6d6b50');
    grad.addColorStop(1.0, '#55693c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Pebbles, sand grains & raked gravel ridges
    for (var r = 0; r < 14; r++) {
      var rx = 40 + r * 26;
      ctx.fillStyle = r % 2 === 0 ? 'rgba(60,55,46,0.14)' : 'rgba(210,202,184,0.12)';
      ctx.fillRect(rx, 0, 5, H);
    }
    for (var i = 0; i < 16000; i++) {
      var x = rng() * W, y = rng() * H;
      var tone = 92 + Math.floor(rng() * 88);
      ctx.fillStyle = 'rgb(' + (tone + 8) + ',' + (tone + 3) + ',' + (tone - 8) + ')';
      var sz = (i % 7 === 0) ? 3 : 1.8;
      ctx.fillRect(x, y, sz, sz);
    }

    // Soft organic alpha fade along outer verge edge (x -> W) so gravel blends into meadow grass
    ctx.globalCompositeOperation = 'destination-in';
    var alphaGrad = ctx.createLinearGradient(0, 0, W, 0);
    alphaGrad.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    alphaGrad.addColorStop(0.58, 'rgba(255,255,255,0.96)');
    alphaGrad.addColorStop(0.80, 'rgba(255,255,255,0.58)');
    alphaGrad.addColorStop(0.94, 'rgba(255,255,255,0.16)');
    alphaGrad.addColorStop(1.0, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = alphaGrad;
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';

    var tex = new THREE.CanvasTexture(cv);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    texCache.gravelVerge = tex;
    return tex;
  }

  // Procedural grass-tuft alpha cutout blade cluster texture
  function getGrassTuftTexture() {
    if (texCache.grassTuft) return texCache.grassTuft;
    var S = 256;
    var cv = document.createElement('canvas');
    cv.width = S; cv.height = S;
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, S, S);
    var rng = makeRng(314159);

    for (var b = 0; b < 46; b++) {
      var bx = 26 + rng() * (S - 52);
      var h = 95 + rng() * 145;
      var lean = (rng() - 0.5) * 68;
      var w = 4 + rng() * 6;
      var isDry = (b % 6 === 0);
      var gr = ctx.createLinearGradient(bx, S, bx + lean, S - h);
      if (isDry) {
        gr.addColorStop(0, '#5a6330');
        gr.addColorStop(0.55, '#929648');
        gr.addColorStop(1, '#c4b868');
      } else {
        gr.addColorStop(0, '#2a471f');
        gr.addColorStop(0.55, '#527c34');
        gr.addColorStop(1, '#84a649');
      }
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.moveTo(bx - w * 0.5, S);
      ctx.quadraticCurveTo(bx + lean * 0.35 - w * 0.25, S - h * 0.55, bx + lean, S - h);
      ctx.quadraticCurveTo(bx + lean * 0.35 + w * 0.25, S - h * 0.55, bx + w * 0.5, S);
      ctx.closePath();
      ctx.fill();
    }

    var tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    texCache.grassTuft = tex;
    return tex;
  }

  // Weathered kerb paint texture (subtle tyre rubber scuffing)
  function getKerbTexture(baseColor) {
    var key = 'kerb_' + baseColor;
    if (texCache[key]) return texCache[key];
    var cv = document.createElement('canvas');
    cv.width = 128; cv.height = 128;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, 128, 128);
    var rng = makeRng(baseColor === '#d62420' ? 512 : 913);
    // Grooved rumble ridges
    for (var y = 0; y < 128; y += 16) {
      ctx.fillStyle = 'rgba(0,0,0,0.09)';
      ctx.fillRect(0, y, 128, 4);
    }
    // Tyre rubber scuffs
    for (var i = 0; i < 420; i++) {
      ctx.fillStyle = 'rgba(20,22,26,0.14)';
      ctx.fillRect(rng() * 128, rng() * 128, 2 + rng() * 12, 1.5);
    }
    var tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    texCache[key] = tex;
    return tex;
  }

  // ---------- GPU Shader Hooks: World-Space Macro Terrain Variation & Wind Sway ----------
  var windUniforms = {
    uWindTime: { value: 0.0 },
    uWindStrength: { value: 1.0 }
  };

  function applyMacroTerrainShader(mat) {
    mat.onBeforeCompile = function (shader) {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vEnvWorldPos;')
        .replace(
          '#include <worldpos_vertex>',
          '#include <worldpos_vertex>\nvEnvWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;'
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          [
            '#include <common>',
            'varying vec3 vEnvWorldPos;',
            'float envHash(vec2 p) {',
            '  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);',
            '}',
            'float envNoise(vec2 p) {',
            '  vec2 i = floor(p);',
            '  vec2 f = fract(p);',
            '  f = f * f * (3.0 - 2.0 * f);',
            '  float a = envHash(i);',
            '  float b = envHash(i + vec2(1.0, 0.0));',
            '  float c = envHash(i + vec2(0.0, 1.0));',
            '  float d = envHash(i + vec2(1.0, 1.0));',
            '  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);',
            '}'
          ].join('\n')
        )
        .replace(
          '#include <map_fragment>',
          [
            '#include <map_fragment>',
            // Dual-scale world-space organic macro variation removes any texture repetition
            'float m1 = envNoise(vEnvWorldPos.xz * 0.018);',
            'float m2 = envNoise(vEnvWorldPos.xz * 0.068 + vec2(19.3, 7.1));',
            'float macro = (m1 * 0.65 + m2 * 0.35);',
            'vec3 warmTint = mix(vec3(0.88, 0.94, 0.86), vec3(1.10, 1.05, 0.90), macro);',
            'diffuseColor.rgb *= warmTint * (0.90 + macro * 0.20);'
          ].join('\n')
        );
    };
    mat.customProgramCacheKey = function () { return 'natural-terrain-macro-v1'; };
  }

  function applyWindSwayShader(mat, baseHeight, swayScale, freqScale) {
    var bH = (baseHeight !== undefined) ? baseHeight.toFixed(2) : '1.50';
    var sS = (swayScale !== undefined) ? swayScale.toFixed(3) : '0.180';
    var fS = (freqScale !== undefined) ? freqScale.toFixed(2) : '1.55';
    mat.onBeforeCompile = function (shader) {
      shader.uniforms.uWindTime = windUniforms.uWindTime;
      shader.uniforms.uWindStrength = windUniforms.uWindStrength;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform float uWindTime;\nuniform float uWindStrength;'
        )
        .replace(
          '#include <begin_vertex>',
          [
            '#include <begin_vertex>',
            'float wHeight = clamp((position.y - ' + bH + ') * 0.22, 0.0, 1.4);',
            'vec3 wOrigin = vec3(0.0);',
            '#ifdef USE_INSTANCING',
            '  wOrigin = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);',
            '#endif',
            'float phase = wOrigin.x * 0.045 + wOrigin.z * 0.037 + position.x * 0.35;',
            'float gust = sin(uWindTime * ' + fS + ' + phase) + 0.45 * sin(uWindTime * ' + fS + ' * 2.13 + phase * 1.7);',
            'float sway = gust * wHeight * ' + sS + ' * uWindStrength;',
            'transformed.x += sway;',
            'transformed.z += sway * 0.62;'
          ].join('\n')
        );
    };
    mat.customProgramCacheKey = function () { return 'wind-' + bH + '-' + sS + '-' + fS; };
  }

  // ---------- Atmospheric Procedural Sky Dome & Natural Clouds ----------
  function createSkyDome() {
    var skyGeo = new THREE.SphereGeometry(2800, 36, 22);
    var skyMat = new THREE.ShaderMaterial({
      uniforms: {
        uSunDir: { value: new THREE.Vector3(SUN_DIR.x, SUN_DIR.y, SUN_DIR.z) },
        uZenithColor: { value: new THREE.Color(0x326bb2) },
        uMidSkyColor: { value: new THREE.Color(0x74aedc) },
        uHorizonColor: { value: new THREE.Color(HORIZON_COLOR) },
        uGroundColor: { value: new THREE.Color(0x6b7c5a) },
        uSunColor: { value: new THREE.Color(0xfff4d6) }
      },
      vertexShader: [
        'varying vec3 vWorldDir;',
        'void main() {',
        '  vWorldDir = normalize(position);',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uSunDir;',
        'uniform vec3 uZenithColor;',
        'uniform vec3 uMidSkyColor;',
        'uniform vec3 uHorizonColor;',
        'uniform vec3 uGroundColor;',
        'uniform vec3 uSunColor;',
        'varying vec3 vWorldDir;',
        'void main() {',
        '  vec3 d = normalize(vWorldDir);',
        '  float y = d.y;',
        '  vec3 sky;',
        '  if (y >= 0.0) {',
        '    float h1 = pow(1.0 - clamp(y, 0.0, 1.0), 3.2);',
        '    float h2 = pow(clamp(y, 0.0, 1.0), 0.65);',
        '    sky = mix(uMidSkyColor, uZenithColor, h2);',
        '    sky = mix(sky, uHorizonColor, h1);',
        '  } else {',
        '    sky = mix(uHorizonColor, uGroundColor, clamp(-y * 4.0, 0.0, 1.0));',
        '  }',
        '  // Natural Rayleigh/Mie sun scattering halo + crisp sun disc',
        '  float sunDot = max(dot(d, normalize(uSunDir)), 0.0);',
        '  float halo = pow(sunDot, 10.0) * 0.24 + pow(sunDot, 72.0) * 0.36;',
        '  float disc = smoothstep(0.9992, 0.99975, sunDot) * 1.15;',
        '  sky += uSunColor * (halo + disc) * smoothstep(-0.08, 0.14, y);',
        '  gl_FragColor = vec4(sky, 1.0);',
        '  #include <tonemapping_fragment>',
        '  #include <colorspace_fragment>',
        '}'
      ].join('\n'),
      side: THREE.BackSide,
      depthWrite: false,
      fog: false
    });
    var mesh = new THREE.Mesh(skyGeo, skyMat);
    mesh.renderOrder = -10;
    return mesh;
  }

  function createCloudSystem() {
    var root = new THREE.Group();
    var clouds = [];
    var rng = makeRng(808808);

    // Build sculpted organic multi-puff cloud geometry with sunlit top / soft cool-grey base
    function makeCloudClusterGeo(puffs, seedOff) {
      var parts = [];
      for (var i = 0; i < puffs; i++) {
        var g = new THREE.IcosahedronGeometry(1.0, 2);
        var sx = 12 + rng() * 18;
        var sy = 4.2 + rng() * 6.5;
        var sz = 9 + rng() * 14;
        deformCluster(g, sx, sy, sz, 0.14, seedOff + i * 7.3);
        var ox = (i - (puffs - 1) * 0.5) * (11 + rng() * 5);
        var oy = (1.0 - Math.abs((i / Math.max(1, puffs - 1)) - 0.5) * 1.8) * (4.5 + rng() * 3.5);
        var oz = (rng() - 0.5) * 14;
        g.translate(ox, oy, oz);
        tintGeometry(g, 0xc9d7e6, 0xffffff, -4.0, 12.0, 0.025);
        parts.push(g);
      }
      return mergeGeometries(parts);
    }

    var cloudGeos = [
      makeCloudClusterGeo(5, 1.1),
      makeCloudClusterGeo(6, 17.4),
      makeCloudClusterGeo(4, 33.9)
    ];

    var cloudMat = new THREE.MeshLambertMaterial({
      color: 0xffffff,
      vertexColors: true,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
      fog: true
    });

    // Render all 30 clouds in just 3 InstancedMeshes (1 per cloud shape) for minimal draw calls
    var perGeo = [[], [], []];
    for (var c = 0; c < 30; c++) {
      var ang = (c / 30) * Math.PI * 2 + (rng() - 0.5) * 0.3;
      var dist = 260 + rng() * 1250;
      var sc = 0.85 + rng() * 1.45;
      perGeo[c % 3].push({
        x: Math.cos(ang) * dist,
        y: 175 + rng() * 105,
        z: Math.sin(ang) * dist,
        sx: sc,
        sy: sc * (0.72 + rng() * 0.35),
        sz: sc * (0.85 + rng() * 0.35),
        ry: rng() * Math.PI * 2,
        speed: 1.4 + rng() * 1.9,
        isExtra: c >= 15
      });
    }

    var dummy = new THREE.Object3D();
    var instClouds = [];
    for (var gIdx = 0; gIdx < 3; gIdx++) {
      var list = perGeo[gIdx];
      var inst = new THREE.InstancedMesh(cloudGeos[gIdx], cloudMat, list.length);
      inst.frustumCulled = false;
      for (var k = 0; k < list.length; k++) {
        var it = list[k];
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(0, it.ry, 0);
        dummy.scale.set(it.sx, it.sy, it.sz);
        dummy.updateMatrix();
        inst.setMatrixAt(k, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      inst.userData.fullCount = list.length;
      root.add(inst);
      instClouds.push({ mesh: inst, items: list });
    }

    return { group: root, clouds: instClouds };
  }

  // ---------- Continuous Sculpted Countryside Terrain Mesh ----------
  function createTerrainMesh() {
    var segs = 136;
    var geo = new THREE.PlaneGeometry(2, 2, segs, segs);
    geo.rotateX(-Math.PI / 2);

    var pos = geo.attributes.position;
    var uvs = geo.attributes.uv;
    var count = pos.count;
    var colors = new Float32Array(count * 3);

    // Non-linear coordinate warp: dense vertices around the 3 circuits, expansive hills outside
    var HALF_EXTENT = 1520;
    for (var i = 0; i < count; i++) {
      var ux = pos.getX(i); // -1..1
      var uz = pos.getZ(i); // -1..1
      var wx = HALF_EXTENT * (0.56 * ux + 0.44 * ux * ux * ux);
      var wz = HALF_EXTENT * (0.56 * uz + 0.44 * uz * uz * uz);
      var wy = getTerrainHeight(wx, wz);
      pos.setXYZ(i, wx, wy, wz);
      // World-space UVs so grass detail scale stays uniform across warped grid!
      uvs.setXY(i, wx / 19.0, wz / 19.0);
    }
    geo.computeVertexNormals();

    var norm = geo.attributes.normal;
    // Natural countryside color palette
    var cLush = new THREE.Color(0x4b7434);
    var cWarmGrass = new THREE.Color(0x738a3d);
    var cDryMeadow = new THREE.Color(0x9a8f4c);
    var cForestFloor = new THREE.Color(0x3a5a2c);
    var cSoil = new THREE.Color(0x7f6c50);
    var cRock = new THREE.Color(0x6e6f6a);
    var cVergeTurf = new THREE.Color(0x4e7637);
    var cVergeGravel = new THREE.Color(0x8e846c);
    var col = new THREE.Color();

    for (var v = 0; v < count; v++) {
      var x = pos.getX(v);
      var y = pos.getY(v);
      var z = pos.getZ(v);
      var ny = norm.getY(v);
      var slope = clamp(1.0 - ny, 0, 1);
      var tDist = getTrackDistance(x, z);

      var mNoise = clamp(fbm2D(x * 0.0048 + 5.2, z * 0.0048 - 3.8, 3) * 0.95 + 0.5, 0, 1);
      var dryNoise = clamp(fbm2D(x * 0.012 - 22.1, z * 0.012 + 14.7, 2) * 1.1 + 0.44, 0, 1);
      var forestNoise = clamp(fbm2D(x * 0.0031 + 41.0, z * 0.0031 + 19.0, 3) * 1.0 + 0.52, 0, 1);

      // Base organic green / yellow-green meadow variation
      col.copy(cLush).lerp(cWarmGrass, smoothstep(0.32, 0.72, mNoise));
      col.lerp(cDryMeadow, smoothstep(0.62, 0.92, dryNoise) * 0.52);

      // Deeper shaded woodland moss on wooded hillsides
      var elevForest = smoothstep(14, 62, y) * smoothstep(0.38, 0.72, forestNoise);
      col.lerp(cForestFloor, elevForest * 0.55);

      // Warm soil & exposed rock on steeper slopes and higher hills
      var soilBlend = smoothstep(0.08, 0.24, slope) * 0.65;
      col.lerp(cSoil, soilBlend);
      var rockBlend = smoothstep(0.20, 0.42, slope) * 0.82 + smoothstep(82, 165, y) * 0.42;
      col.lerp(cRock, clamp(rockBlend, 0, 0.88));

      // Natural manicured turf & sandy gravel transition near the circuit
      if (tDist < 28) {
        var turfMask = 1.0 - smoothstep(14, 28, tDist);
        col.lerp(cVergeTurf, turfMask * 0.48);
        var vergeMask = 1.0 - smoothstep(9.5, 16.5, tDist);
        col.lerp(cVergeGravel, vergeMask * 0.58);
      }

      colors[v * 3] = col.r;
      colors[v * 3 + 1] = col.g;
      colors[v * 3 + 2] = col.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    var detail = getGroundDetailTextures();
    var mat = new THREE.MeshStandardMaterial({
      map: detail.map,
      bumpMap: detail.bumpMap,
      bumpScale: 0.34,
      vertexColors: true,
      roughness: 0.95,
      metalness: 0.0
    });
    applyMacroTerrainShader(mat);

    var terrain = new THREE.Mesh(geo, mat);
    terrain.receiveShadow = true;
    terrain.name = 'NaturalTerrain';
    return terrain;
  }

  // ---------- Multi-Layered Sculpted Distant Mountain Ranges ----------
  function createMountainRangeLayer(innerR, outerR, radSegs, ringSegs, maxH, minH, seed, palette, fogAffected) {
    var vertCount = (radSegs + 1) * (ringSegs + 1);
    var positions = new Float32Array(vertCount * 3);
    var colors = new Float32Array(vertCount * 3);
    var indices = [];

    var cBase = new THREE.Color(palette.base);
    var cMid = new THREE.Color(palette.mid);
    var cPeak = new THREE.Color(palette.peak);
    var cSnow = new THREE.Color(palette.snow);
    var tmp = new THREE.Color();

    var idx = 0;
    for (var r = 0; r <= ringSegs; r++) {
      var rt = r / ringSegs;
      var radius = lerp(innerR, outerR, rt);
      // Bell-shaped envelope so front and back skirts sit neatly below ground level
      var envelope = Math.sin(rt * Math.PI);
      envelope = Math.pow(envelope, 0.78);

      for (var a = 0; a <= radSegs; a++) {
        var ang = (a / radSegs) * Math.PI * 2;
        var x = Math.cos(ang) * radius;
        var z = Math.sin(ang) * radius;

        // Multi-scale ridged noise + broad range modulation for natural valleys & passes
        var rangeMod = 0.42 + 0.58 * (fbm2D(x * 0.00085 + seed, z * 0.00085 - seed, 3) + 0.55);
        var ridgeVal = ridged2D(x * 0.00145 - seed * 0.7, z * 0.00145 + seed * 0.4, 4);
        var cragVal = fbm2D(x * 0.0042 + seed * 1.9, z * 0.0042 - seed * 1.3, 2);

        var h = (minH + (maxH - minH) * ridgeVal * clamp(rangeMod, 0.35, 1.28) + cragVal * 26.0) * envelope;
        if (r === 0 || r === ringSegs) h = -18.0;

        positions[idx * 3] = x;
        positions[idx * 3 + 1] = h;
        positions[idx * 3 + 2] = z;

        // Elevation & ridge-based atmospheric natural coloring
        var hNorm = clamp(h / Math.max(1, maxH * 0.85), 0, 1);
        tmp.copy(cBase).lerp(cMid, smoothstep(0.15, 0.55, hNorm));
        tmp.lerp(cPeak, smoothstep(0.50, 0.84, hNorm));
        if (hNorm > 0.76) {
          var snowAmt = smoothstep(0.76, 0.96, hNorm) * clamp(0.45 + cragVal, 0, 1);
          tmp.lerp(cSnow, snowAmt * 0.55);
        }
        colors[idx * 3] = tmp.r;
        colors[idx * 3 + 1] = tmp.g;
        colors[idx * 3 + 2] = tmp.b;
        idx++;
      }
    }

    for (var r2 = 0; r2 < ringSegs; r2++) {
      for (var a2 = 0; a2 < radSegs; a2++) {
        var i0 = r2 * (radSegs + 1) + a2;
        var i1 = i0 + 1;
        var i2 = i0 + (radSegs + 1);
        var i3 = i2 + 1;
        indices.push(i0, i1, i2, i1, i3, i2);
      }
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    var mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.96,
      metalness: 0.0,
      fog: fogAffected !== false
    });
    return new THREE.Mesh(geo, mat);
  }

  function createMountainRanges() {
    var grp = new THREE.Group();
    // Mid-far rocky & pine-covered mountain range
    var nearRange = createMountainRangeLayer(1080, 1740, 180, 16, 265, 38, 11.4, {
      base: 0x455b42,
      mid: 0x626b6e,
      peak: 0x7e8a96,
      snow: 0xcbd5df
    }, true);
    grp.add(nearRange);

    // Far horizon atmospheric-perspective mountain silhouettes
    var farRange = createMountainRangeLayer(1620, 2380, 144, 10, 410, 80, 47.9, {
      base: 0x7f9ab2,
      mid: 0x8ea9c0,
      peak: 0xa4bdd2,
      snow: 0xc2d5e6
    }, true);
    grp.add(farRange);

    return grp;
  }

  // ---------- Natural Multi-Species Tree Geometries (Branches + Irregular Foliage) ----------
  function buildOakGeometries() {
    var woodParts = [];
    // Tapered root-flared main trunk
    var trunk = new THREE.CylinderGeometry(0.30, 0.58, 4.4, 8, 2);
    trunk.translate(0, 2.1, 0);
    tintGeometry(trunk, 0x3f2d20, 0x5c4634, 0, 4.5, 0.05);
    woodParts.push(trunk);

    // 4 natural spreading branches + sub-limbs
    var branchSpecs = [
      { ang: 0.4, tilt: 0.58, len: 2.8, y: 3.5, rTop: 0.10, rBot: 0.22 },
      { ang: 2.05, tilt: 0.64, len: 2.5, y: 3.3, rTop: 0.09, rBot: 0.20 },
      { ang: 3.7, tilt: 0.52, len: 2.9, y: 3.7, rTop: 0.10, rBot: 0.22 },
      { ang: 5.2, tilt: 0.60, len: 2.4, y: 3.2, rTop: 0.09, rBot: 0.19 }
    ];
    branchSpecs.forEach(function (b) {
      var br = new THREE.CylinderGeometry(b.rTop, b.rBot, b.len, 6);
      br.translate(0, b.len * 0.5, 0);
      br.rotateZ(b.tilt);
      br.rotateY(b.ang);
      br.translate(0, b.y, 0);
      tintGeometry(br, 0x4b3828, 0x624d39, 2.5, 6.2, 0.04);
      woodParts.push(br);
    });

    // Irregular multi-lobe organic foliage crown (9 sculpted leaf clusters)
    var leafParts = [];
    var crownLobes = [
      { x: 0.0, y: 6.4, z: 0.0, rx: 2.6, ry: 2.0, rz: 2.5, s: 1.1 },
      { x: 1.9, y: 5.3, z: 0.7, rx: 1.9, ry: 1.5, rz: 1.8, s: 2.3 },
      { x: -1.8, y: 5.5, z: 1.0, rx: 2.0, ry: 1.6, rz: 1.8, s: 3.7 },
      { x: 0.5, y: 5.1, z: -2.0, rx: 2.1, ry: 1.5, rz: 1.9, s: 5.2 },
      { x: -1.3, y: 5.0, z: -1.5, rx: 1.8, ry: 1.4, rz: 1.8, s: 6.8 },
      { x: 1.3, y: 6.6, z: -0.9, rx: 1.7, ry: 1.5, rz: 1.6, s: 8.4 },
      { x: -0.9, y: 7.2, z: 0.4, rx: 1.8, ry: 1.4, rz: 1.7, s: 10.1 },
      { x: 0.2, y: 5.4, z: 2.0, rx: 1.7, ry: 1.3, rz: 1.6, s: 12.6 },
      { x: 2.1, y: 4.9, z: -0.9, rx: 1.4, ry: 1.2, rz: 1.4, s: 14.2 }
    ];
    crownLobes.forEach(function (l, idx) {
      var g = new THREE.IcosahedronGeometry(1.0, idx === 0 ? 1 : 0);
      deformCluster(g, l.rx, l.ry, l.rz, 0.22, l.s);
      g.translate(l.x, l.y, l.z);
      // Darker shaded underside, warmer sunlit upper foliage
      tintGeometry(g, 0x2c4f24, 0x628c3c, 3.6, 8.6, 0.07);
      leafParts.push(g);
    });

    return {
      wood: mergeGeometries(woodParts),
      foliage: mergeGeometries(leafParts)
    };
  }

  function buildSpruceGeometries() {
    var woodParts = [];
    var trunk = new THREE.CylinderGeometry(0.14, 0.46, 8.2, 7);
    trunk.translate(0, 4.0, 0);
    tintGeometry(trunk, 0x3b281c, 0x573f2d, 0, 8.2, 0.05);
    woodParts.push(trunk);

    // Visible lower branch stubs
    for (var sb = 0; sb < 4; sb++) {
      var stub = new THREE.CylinderGeometry(0.05, 0.11, 1.5, 5);
      stub.translate(0, 0.75, 0);
      stub.rotateZ(1.18);
      stub.rotateY(sb * 1.57 + 0.3);
      stub.translate(0, 2.3 + (sb % 2) * 0.4, 0);
      tintGeometry(stub, 0x453022, 0x573f2d, 1.8, 3.2, 0.03);
      woodParts.push(stub);
    }

    // 5 irregular drooping bough tiers (built from radiating asymmetric bough fronds — NOT smooth cones!)
    var leafParts = [];
    var tiers = [
      { y: 3.4, rad: 2.7, fronds: 6, h: 1.15, twist: 0.0 },
      { y: 5.0, rad: 2.3, fronds: 6, h: 1.05, twist: 0.55 },
      { y: 6.5, rad: 1.85, fronds: 5, h: 0.95, twist: 1.15 },
      { y: 7.9, rad: 1.35, fronds: 5, h: 0.85, twist: 1.80 },
      { y: 9.1, rad: 0.85, fronds: 4, h: 0.75, twist: 2.40 }
    ];
    tiers.forEach(function (t, ti) {
      for (var f = 0; f < t.fronds; f++) {
        var ang = t.twist + (f / t.fronds) * Math.PI * 2 + (f % 2) * 0.18;
        var frond = new THREE.IcosahedronGeometry(1.0, 0);
        deformCluster(frond, t.rad * 0.58, t.h * 0.58, t.rad * 0.44, 0.24, ti * 9 + f * 3.1);
        frond.rotateZ(-0.28); // natural downward bough droop
        frond.translate(t.rad * 0.46, 0, 0);
        frond.rotateY(ang);
        frond.translate(0, t.y + (f % 2) * 0.18, 0);
        tintGeometry(frond, 0x1d3b23, 0x3d6935, 2.6, 10.6, 0.06);
        leafParts.push(frond);
      }
    });
    // Tapered organic crown spire tip
    var spire = new THREE.IcosahedronGeometry(0.75, 0);
    deformCluster(spire, 0.65, 1.35, 0.65, 0.20, 99.1);
    spire.translate(0, 10.3, 0);
    tintGeometry(spire, 0x2a502c, 0x4c7a3e, 9.0, 11.6, 0.05);
    leafParts.push(spire);

    return {
      wood: mergeGeometries(woodParts),
      foliage: mergeGeometries(leafParts)
    };
  }

  function buildPoplarGeometries() {
    var woodParts = [];
    var trunk = new THREE.CylinderGeometry(0.18, 0.36, 6.2, 7);
    trunk.translate(0, 3.0, 0);
    tintGeometry(trunk, 0x62574a, 0x9b9080, 0, 6.2, 0.06);
    woodParts.push(trunk);

    for (var b = 0; b < 3; b++) {
      var limb = new THREE.CylinderGeometry(0.06, 0.13, 2.2, 5);
      limb.translate(0, 1.1, 0);
      limb.rotateZ(0.32);
      limb.rotateY(b * 2.1 + 0.5);
      limb.translate(0, 3.4 + b * 0.55, 0);
      tintGeometry(limb, 0x6e6254, 0x8f8375, 3.0, 6.2, 0.04);
      woodParts.push(limb);
    }

    var leafParts = [];
    var puffs = [
      { x: 0.0, y: 5.2, z: 0.0, rx: 1.55, ry: 1.75, rz: 1.50, s: 2.1 },
      { x: 0.65, y: 6.4, z: 0.45, rx: 1.35, ry: 1.70, rz: 1.30, s: 4.4 },
      { x: -0.60, y: 6.9, z: -0.35, rx: 1.30, ry: 1.85, rz: 1.25, s: 6.7 },
      { x: 0.20, y: 8.3, z: -0.25, rx: 1.15, ry: 1.70, rz: 1.15, s: 8.9 },
      { x: -0.25, y: 9.6, z: 0.20, rx: 0.90, ry: 1.45, rz: 0.90, s: 11.2 },
      { x: 0.0, y: 10.6, z: 0.0, rx: 0.65, ry: 1.10, rz: 0.65, s: 13.5 }
    ];
    puffs.forEach(function (p) {
      var g = new THREE.IcosahedronGeometry(1.0, 0);
      deformCluster(g, p.rx, p.ry, p.rz, 0.20, p.s);
      g.translate(p.x, p.y, p.z);
      tintGeometry(g, 0x3b6329, 0x7b9e44, 3.8, 11.6, 0.07);
      leafParts.push(g);
    });

    return {
      wood: mergeGeometries(woodParts),
      foliage: mergeGeometries(leafParts)
    };
  }

  // Lightweight LOD tree geometry for dense distant hillside forests (~76 tris per tree)
  function buildDistantTreeLodGeo() {
    var parts = [];
    var trunk = new THREE.CylinderGeometry(0.28, 0.48, 3.6, 5);
    trunk.translate(0, 1.8, 0);
    tintGeometry(trunk, 0x3e2d20, 0x523c2b, 0, 3.6, 0.03);
    parts.push(trunk);

    var l1 = new THREE.IcosahedronGeometry(2.5, 0);
    deformCluster(l1, 1.05, 0.92, 1.0, 0.16, 1.7);
    l1.translate(0, 4.9, 0);
    tintGeometry(l1, 0x264723, 0x507c36, 2.8, 7.6, 0.06);
    parts.push(l1);

    var l2 = new THREE.IcosahedronGeometry(1.9, 0);
    deformCluster(l2, 0.95, 1.05, 0.92, 0.18, 5.9);
    l2.translate(0.55, 6.7, -0.35);
    tintGeometry(l2, 0x31592b, 0x628c3e, 5.0, 8.8, 0.06);
    parts.push(l2);

    return mergeGeometries(parts);
  }

  function buildBushGeo() {
    var parts = [];
    var specs = [
      { x: 0, y: 0.65, z: 0, rx: 1.15, ry: 0.78, rz: 1.05, s: 1.0 },
      { x: 0.78, y: 0.52, z: 0.32, rx: 0.82, ry: 0.62, rz: 0.78, s: 3.2 },
      { x: -0.72, y: 0.56, z: -0.25, rx: 0.86, ry: 0.64, rz: 0.82, s: 5.4 },
      { x: 0.15, y: 0.85, z: -0.45, rx: 0.72, ry: 0.58, rz: 0.72, s: 7.6 }
    ];
    specs.forEach(function (s) {
      var g = new THREE.IcosahedronGeometry(1.0, 0);
      deformCluster(g, s.rx, s.ry, s.rz, 0.22, s.s);
      g.translate(s.x, s.y, s.z);
      tintGeometry(g, 0x2d4e23, 0x648b3b, 0.0, 1.5, 0.07);
      parts.push(g);
    });
    return mergeGeometries(parts);
  }

  function buildGrassTuftGeo() {
    var parts = [];
    for (var i = 0; i < 3; i++) {
      var p = new THREE.PlaneGeometry(1.55, 1.05);
      p.translate(0, 0.48, 0);
      p.rotateY((i * Math.PI) / 3);
      parts.push(p);
    }
    return mergeGeometries(parts);
  }

  function buildRockGeo() {
    var g = new THREE.DodecahedronGeometry(1.0, 1);
    deformCluster(g, 1.35, 0.72, 1.12, 0.26, 22.4);
    tintGeometry(g, 0x5c5b55, 0x8d8b82, -0.7, 0.9, 0.06);
    return g;
  }

  // ---------- Quadrant-Chunked Instanced Mesh Helper (Automatic Frustum Culling) ----------
  function createQuadrantInstances(geo, mat, items, castShadow, receiveShadow, qualityTiers, useTint) {
    var quads = [[], [], [], []];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var q = (it.x >= 0 ? 1 : 0) + (it.z >= 0 ? 2 : 0);
      quads[q].push(it);
    }

    var group = new THREE.Group();
    var meshes = [];
    var dummy = new THREE.Object3D();
    var col = new THREE.Color();

    for (var qi = 0; qi < 4; qi++) {
      var list = quads[qi];
      if (!list.length) continue;
      var inst = new THREE.InstancedMesh(geo, mat, list.length);
      inst.castShadow = !!castShadow;
      inst.receiveShadow = !!receiveShadow;

      var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (var j = 0; j < list.length; j++) {
        var o = list[j];
        dummy.position.set(o.x, o.y, o.z);
        dummy.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
        dummy.scale.set(o.sx, o.sy, o.sz);
        dummy.updateMatrix();
        inst.setMatrixAt(j, dummy.matrix);
        if (useTint !== false && o.tint !== undefined) {
          col.setHex(o.tint);
          inst.setColorAt(j, col);
        }
        var pad = Math.max(o.sx, o.sy, o.sz) * 8.0;
        if (o.x - pad < minX) minX = o.x - pad;
        if (o.x + pad > maxX) maxX = o.x + pad;
        if (o.y - pad < minY) minY = o.y - pad;
        if (o.y + pad > maxY) maxY = o.y + pad;
        if (o.z - pad < minZ) minZ = o.z - pad;
        if (o.z + pad > maxZ) maxZ = o.z + pad;
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;

      // Compute tight bounding sphere for reliable Three.js frustum culling per quadrant
      var cx = (minX + maxX) * 0.5, cy = (minY + maxY) * 0.5, cz = (minZ + maxZ) * 0.5;
      var rad = Math.hypot(maxX - cx, maxY - cy, maxZ - cz);
      inst.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy, cz), rad);
      inst.frustumCulled = true;
      inst.userData.fullCount = list.length;
      inst.userData.qualityTiers = qualityTiers || { low: 0.42, medium: 0.72, high: 1.0 };

      group.add(inst);
      meshes.push(inst);
    }

    return { group: group, meshes: meshes };
  }

  // ---------- Populate Natural Countryside Vegetation ----------
  function createVegetationSystem() {
    var root = new THREE.Group();
    var allScalableMeshes = [];
    var shadowCasterMeshes = [];
    var rng = makeRng(20261209);

    var oakGeos = buildOakGeometries();
    var spruceGeos = buildSpruceGeometries();
    var poplarGeos = buildPoplarGeometries();
    var distantLodGeo = buildDistantTreeLodGeo();
    var bushGeo = buildBushGeo();
    var grassGeo = buildGrassTuftGeo();
    var rockGeo = buildRockGeo();

    // Shared PBR materials with GPU wind sway
    var barkMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.96, metalness: 0.0
    });
    var foliageOakMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.88, metalness: 0.0
    });
    var foliageSpruceMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.90, metalness: 0.0
    });
    var foliagePoplarMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.86, metalness: 0.0
    });
    var distantForestMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.94, metalness: 0.0
    });
    var bushMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.90, metalness: 0.0
    });
    var grassMat = new THREE.MeshStandardMaterial({
      map: getGrassTuftTexture(),
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: 0.88,
      metalness: 0.0
    });
    var rockMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: 0.94, metalness: 0.02
    });

    // Attach subtle GPU wind sway to canopies, bushes & grass tufts
    applyWindSwayShader(foliageOakMat, 3.2, 0.16, 1.35);
    applyWindSwayShader(foliageSpruceMat, 2.8, 0.14, 1.50);
    applyWindSwayShader(foliagePoplarMat, 3.4, 0.21, 1.65);
    applyWindSwayShader(bushMat, 0.10, 0.09, 2.20);
    applyWindSwayShader(grassMat, 0.05, 0.13, 2.90);

    var oakTints = [0xe8f2dc, 0xd8ebd0, 0xf2efc8, 0xcfe2c4, 0xeae4b8];
    var spruceTints = [0xd4e4d6, 0xc6dcc9, 0xdfebd6, 0xc0d6c8];
    var poplarTints = [0xecf2cf, 0xdbeac6, 0xf6ecc0, 0xd4e6be];
    var forestTints = [0xbcd4b8, 0xcde0bc, 0xdbe4be, 0xaec7aa, 0xe4e0b8, 0xc2d8b6];
    var bushTints = [0xd8e8c8, 0xe8ecc4, 0xc4dab8, 0xdfe4bc];
    var grassTints = [0xdce6c8, 0xece8bc, 0xcce0be, 0xf2e8b4];

    // 1. Detailed Near & Midground Multi-Species Trees (infield hills + perimeter + scenic groves)
    var oakItems = [], spruceItems = [], poplarItems = [];
    var nearTreeAttempts = 1550;
    for (var i = 0; i < nearTreeAttempts; i++) {
      // Concentrate detailed trees within radius 65..680m using natural clumping
      var ang = rng() * Math.PI * 2;
      var rad = 60 + Math.pow(rng(), 0.72) * 640;
      var x = Math.cos(ang) * rad;
      var z = Math.sin(ang) * rad;

      var tDist = getTrackDistance(x, z);
      // Safely clear of all 3 tracks, barriers, spectators, pit lane & grandstands
      if (tDist < 30.0) continue;

      // Natural woodland clumping (creates scenic groves & open sunny meadows)
      var grove = fbm2D(x * 0.0085 + 7.4, z * 0.0085 - 11.2, 2);
      if (grove < -0.14 && tDist < 75) continue;
      if (grove < -0.26) continue;

      var y = getTerrainHeight(x, z);
      var slope = getTerrainSlope(x, z);
      if (slope > 0.36) continue;

      var sc = 0.85 + rng() * 0.78;
      var ry = rng() * Math.PI * 2;
      var tiltX = (rng() - 0.5) * 0.07;
      var tiltZ = (rng() - 0.5) * 0.07;
      var speciesRoll = rng();

      if (speciesRoll < 0.44 && oakItems.length < 185) {
        oakItems.push({
          x: x, y: y - 0.35, z: z, rx: tiltX, ry: ry, rz: tiltZ,
          sx: sc * (0.9 + rng() * 0.25), sy: sc * (0.9 + rng() * 0.22), sz: sc * (0.9 + rng() * 0.25),
          tint: oakTints[oakItems.length % oakTints.length]
        });
      } else if (speciesRoll < 0.80 && spruceItems.length < 175) {
        spruceItems.push({
          x: x, y: y - 0.35, z: z, rx: tiltX * 0.6, ry: ry, rz: tiltZ * 0.6,
          sx: sc * (0.88 + rng() * 0.22), sy: sc * (0.95 + rng() * 0.38), sz: sc * (0.88 + rng() * 0.22),
          tint: spruceTints[spruceItems.length % spruceTints.length]
        });
      } else if (poplarItems.length < 95) {
        poplarItems.push({
          x: x, y: y - 0.35, z: z, rx: tiltX * 0.5, ry: ry, rz: tiltZ * 0.5,
          sx: sc * (0.85 + rng() * 0.2), sy: sc * (1.0 + rng() * 0.32), sz: sc * (0.85 + rng() * 0.2),
          tint: poplarTints[poplarItems.length % poplarTints.length]
        });
      }
    }

    // 2. Dense Distant Hillside Forest Masses (LOD trees carpeting hills at r = 530..1180m)
    var distantItems = [];
    for (var d = 0; d < 2800 && distantItems.length < 1150; d++) {
      var dang = rng() * Math.PI * 2;
      var drad = 535 + Math.pow(rng(), 0.85) * 660;
      var dx = Math.cos(dang) * drad;
      var dz = Math.sin(dang) * drad;

      var dtDist = getTrackDistance(dx, dz);
      if (dtDist < 42.0) continue;

      // Natural dense hillside forest patches + alpine clearings
      var fDensity = fbm2D(dx * 0.0042 - 15.1, dz * 0.0042 + 23.4, 3);
      if (fDensity < -0.18) continue;

      var dy = getTerrainHeight(dx, dz);
      if (dy > 118) continue; // Keep high rocky ridges above treeline!
      if (getTerrainSlope(dx, dz) > 0.34) continue;

      var dsc = 1.25 + rng() * 1.15;
      distantItems.push({
        x: dx, y: dy - 0.65, z: dz,
        rx: 0, ry: rng() * Math.PI * 2, rz: 0,
        sx: dsc * (0.88 + rng() * 0.28), sy: dsc * (0.95 + rng() * 0.45), sz: dsc * (0.88 + rng() * 0.28),
        tint: forestTints[distantItems.length % forestTints.length]
      });
    }

    // 3. Natural Roadside & Hillside Bushes / Shrubs (safely outside barriers & grandstands)
    var bushItems = [];
    for (var b = 0; b < 1700 && bushItems.length < 360; b++) {
      var bang = rng() * Math.PI * 2;
      var brad = 45 + Math.pow(rng(), 0.78) * 620;
      var bx = Math.cos(bang) * brad;
      var bz = Math.sin(bang) * brad;
      var btDist = getTrackDistance(bx, bz);
      if (btDist < 22.0) continue; // Outside barriers, banners, stands & pit lane
      var by = getTerrainHeight(bx, bz);
      if (getTerrainSlope(bx, bz) > 0.35) continue;

      // Prefer clustering near trackside verges (22..65m) or tree groves
      var nearTrack = btDist < 62.0;
      var bClump = fbm2D(bx * 0.016 + 3.1, bz * 0.016 - 8.7, 2);
      if (!nearTrack && bClump < -0.05) continue;

      var bsc = 0.65 + rng() * 0.85;
      bushItems.push({
        x: bx, y: by - 0.12, z: bz,
        rx: 0, ry: rng() * Math.PI * 2, rz: 0,
        sx: bsc * (0.9 + rng() * 0.35), sy: bsc * (0.72 + rng() * 0.38), sz: bsc * (0.9 + rng() * 0.35),
        tint: bushTints[bushItems.length % bushTints.length]
      });
    }

    // 4. Roadside & Meadow Grass Tufts (alpha-cutout waving grass clusters)
    var grassItems = [];
    for (var g = 0; g < 3600 && grassItems.length < 780; g++) {
      var gang = rng() * Math.PI * 2;
      var grad = 30 + Math.pow(rng(), 0.82) * 530;
      var gx = Math.cos(gang) * grad;
      var gz = Math.sin(gang) * grad;
      var gtDist = getTrackDistance(gx, gz);
      if (gtDist < 17.5 || gtDist > 125.0) continue; // Focus grass detail where players see it!
      var gy = getTerrainHeight(gx, gz);
      var gsc = 0.72 + rng() * 0.78;
      grassItems.push({
        x: gx, y: gy - 0.04, z: gz,
        rx: 0, ry: rng() * Math.PI * 2, rz: 0,
        sx: gsc * (0.9 + rng() * 0.4), sy: gsc * (0.75 + rng() * 0.55), sz: gsc * (0.9 + rng() * 0.4),
        tint: grassTints[grassItems.length % grassTints.length]
      });
    }

    // 5. Natural Countryside Rocks & Outcrops on hillsides
    var rockItems = [];
    for (var rk = 0; rk < 520 && rockItems.length < 68; rk++) {
      var rang = rng() * Math.PI * 2;
      var rrad = 180 + rng() * 720;
      var rx = Math.cos(rang) * rrad;
      var rz = Math.sin(rang) * rrad;
      if (getTrackDistance(rx, rz) < 42.0) continue;
      var ry2 = getTerrainHeight(rx, rz);
      if (ry2 < 4.0) continue;
      var rsc = 1.2 + rng() * 2.8;
      rockItems.push({
        x: rx, y: ry2 - rsc * 0.25, z: rz,
        rx: (rng() - 0.5) * 0.35, ry: rng() * Math.PI * 2, rz: (rng() - 0.5) * 0.35,
        sx: rsc, sy: rsc * (0.65 + rng() * 0.45), sz: rsc * (0.8 + rng() * 0.4)
      });
    }

    function addLayer(geo, mat, items, castS, recvS, tiers, useTint) {
      var built = createQuadrantInstances(geo, mat, items, castS, recvS, tiers, useTint);
      root.add(built.group);
      for (var m = 0; m < built.meshes.length; m++) {
        allScalableMeshes.push(built.meshes[m]);
        if (castS) shadowCasterMeshes.push(built.meshes[m]);
      }
    }

    // Add paired trunks + canopies for each species (only canopies cast shadows -> 50% faster shadow pass!)
    var treeTiers = { low: 0.45, medium: 0.78, high: 1.0 };
    addLayer(oakGeos.wood, barkMat, oakItems, false, false, treeTiers, false);
    addLayer(oakGeos.foliage, foliageOakMat, oakItems, true, false, treeTiers, true);

    addLayer(spruceGeos.wood, barkMat, spruceItems, false, false, treeTiers, false);
    addLayer(spruceGeos.foliage, foliageSpruceMat, spruceItems, true, false, treeTiers, true);

    addLayer(poplarGeos.wood, barkMat, poplarItems, false, false, treeTiers, false);
    addLayer(poplarGeos.foliage, foliagePoplarMat, poplarItems, true, false, treeTiers, true);

    // Distant hillside forest LODs (no shadow casting needed — huge performance win!)
    addLayer(distantLodGeo, distantForestMat, distantItems, false, false, { low: 0.38, medium: 0.72, high: 1.0 });

    // Roadside bushes, waving grass tufts & hillside rocks
    addLayer(bushGeo, bushMat, bushItems, false, false, { low: 0.30, medium: 0.68, high: 1.0 });
    addLayer(grassGeo, grassMat, grassItems, false, false, { low: 0.0, medium: 0.55, high: 1.0 });
    addLayer(rockGeo, rockMat, rockItems, false, false, { low: 0.5, medium: 0.8, high: 1.0 });

    return {
      group: root,
      scalableMeshes: allScalableMeshes,
      shadowCasterMeshes: shadowCasterMeshes
    };
  }

  // ---------- Trackside Gravel Runoff Shoulder Ribbon ----------
  function buildRoadShoulderMesh(curve, segments, innerHalfWidth, outerHalfWidth, lengthHint) {
    var positions = [], normals = [], uvs = [], indices = [];
    var pt = new THREE.Vector3(), tan = new THREE.Vector3();
    var uvRepeat = Math.max(48, Math.round((lengthHint || 1600) / 14));

    // Build left and right gravel runoff strips seamlessly feathering into meadow grass
    [-1, 1].forEach(function (side) {
      var baseVert = positions.length / 3;
      for (var i = 0; i <= segments; i++) {
        var u = i / segments;
        curve.getPointAt(u, pt);
        curve.getTangentAt(u, tan);
        var nx = -tan.z, nz = tan.x;
        var len = Math.hypot(nx, nz) || 1; nx /= len; nz /= len;

        var ix = pt.x + nx * side * innerHalfWidth;
        var iz = pt.z + nz * side * innerHalfWidth;
        var ox = pt.x + nx * side * outerHalfWidth;
        var oz = pt.z + nz * side * outerHalfWidth;

        positions.push(ix, 0.042, iz);
        positions.push(ox, 0.032, oz);
        normals.push(0, 1, 0, 0, 1, 0);
        uvs.push(0, u * uvRepeat, 1, u * uvRepeat);

        if (i < segments) {
          var a = baseVert + i * 2;
          if (side > 0) {
            indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
          } else {
            indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
          }
        }
      }
    });

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);

    var mat = new THREE.MeshStandardMaterial({
      map: getGravelVergeTexture(),
      transparent: true,
      roughness: 0.96,
      metalness: 0.0,
      depthWrite: false
    });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    return mesh;
  }

  // ---------- Environment Reflection Map (Per-Renderer Safe WeakMap) ----------
  var envMapByRenderer = typeof WeakMap !== 'undefined' ? new WeakMap() : null;

  function applyEnvironmentMap(targetScene, targetRenderer) {
    if (!targetScene || !targetRenderer || typeof THREE.PMREMGenerator === 'undefined') return;
    var cached = envMapByRenderer ? envMapByRenderer.get(targetRenderer) : null;
    if (!cached) {
      var pmrem = new THREE.PMREMGenerator(targetRenderer);
      var envScene = new THREE.Scene();
      var dome = createSkyDome();
      dome.scale.setScalar(0.02);
      envScene.add(dome);
      cached = pmrem.fromScene(envScene, 0.04).texture;
      dome.geometry.dispose();
      dome.material.dispose();
      pmrem.dispose();
      if (envMapByRenderer) envMapByRenderer.set(targetRenderer, cached);
    }
    targetScene.environment = cached;
  }

  // ---------- Main Environment Controller ----------
  var activeEnv = null;

  function build(scene, tracksSpec, flatPads) {
    buildTrackDistanceField(tracksSpec, flatPads);

    var envRoot = new THREE.Group();
    envRoot.name = 'NaturalCountrysideEnvironment';

    var skyDome = createSkyDome();
    envRoot.add(skyDome);

    var terrain = createTerrainMesh();
    envRoot.add(terrain);

    var mountains = createMountainRanges();
    envRoot.add(mountains);

    var vegetation = createVegetationSystem();
    envRoot.add(vegetation.group);

    var cloudSys = createCloudSystem();
    envRoot.add(cloudSys.group);

    scene.add(envRoot);

    activeEnv = {
      root: envRoot,
      skyDome: skyDome,
      terrain: terrain,
      mountains: mountains,
      vegetation: vegetation,
      clouds: cloudSys.clouds
    };
    return activeEnv;
  }

  function applyQuality(mode) {
    if (!activeEnv) return;
    var norm = (mode === 'low' || mode === 'medium' || mode === 'high') ? mode : 'high';
    var meshes = activeEnv.vegetation.scalableMeshes;
    for (var i = 0; i < meshes.length; i++) {
      var inst = meshes[i];
      var full = inst.userData.fullCount || 0;
      var ratio = (inst.userData.qualityTiers && inst.userData.qualityTiers[norm] !== undefined)
        ? inst.userData.qualityTiers[norm]
        : 1.0;
      var nextCount = Math.floor(full * ratio);
      inst.count = nextCount;
      inst.visible = nextCount > 0;
    }

    // Tree shadow casting only on Medium/High for fast Low preset
    var treeShadows = norm === 'high';
    var casters = activeEnv.vegetation.shadowCasterMeshes;
    for (var c = 0; c < casters.length; c++) {
      casters[c].castShadow = treeShadows;
    }

    // Terrain bump map detail toggle
    if (activeEnv.terrain && activeEnv.terrain.material) {
      activeEnv.terrain.material.bumpScale = norm === 'low' ? 0.0 : (norm === 'medium' ? 0.24 : 0.36);
    }

    // Cloud density scaling (instanced cloud batches)
    for (var cl = 0; cl < activeEnv.clouds.length; cl++) {
      var batch = activeEnv.clouds[cl];
      var fullC = batch.mesh.userData.fullCount || batch.items.length;
      batch.mesh.count = norm === 'low' ? Math.max(3, Math.floor(fullC * 0.5)) : fullC;
    }

    // Wind sway intensity (gentle on all modes, slightly muted on Low)
    windUniforms.uWindStrength.value = norm === 'low' ? 0.55 : 1.0;
  }

  var _cloudDummy = null;
  var _cloudTick = 0;
  var _cloudAccumDt = 0;
  function update(dt, elapsedSec) {
    if (!activeEnv) return;
    windUniforms.uWindTime.value = elapsedSec;
    // Throttle high-altitude drifting cloud matrix uploads to 20Hz (smooth motion, 3x fewer uploads)
    _cloudAccumDt += dt;
    _cloudTick++;
    if (_cloudTick % 3 !== 0) return;
    var stepDt = _cloudAccumDt;
    _cloudAccumDt = 0;
    if (!_cloudDummy) _cloudDummy = new THREE.Object3D();
    var clouds = activeEnv.clouds;
    for (var i = 0; i < clouds.length; i++) {
      var batch = clouds[i];
      var cnt = batch.mesh.count;
      for (var k = 0; k < cnt; k++) {
        var it = batch.items[k];
        it.x += it.speed * stepDt;
        if (it.x > 1450) it.x = -1450;
        _cloudDummy.position.set(it.x, it.y, it.z);
        _cloudDummy.rotation.set(0, it.ry, 0);
        _cloudDummy.scale.set(it.sx, it.sy, it.sz);
        _cloudDummy.updateMatrix();
        batch.mesh.setMatrixAt(k, _cloudDummy.matrix);
      }
      batch.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  window.NaturalEnv = {
    SUN_OFFSET: SUN_OFFSET,
    SUN_DIR: SUN_DIR,
    HORIZON_COLOR: HORIZON_COLOR,
    build: build,
    update: update,
    applyQuality: applyQuality,
    getTerrainHeight: getTerrainHeight,
    getTrackDistance: getTrackDistance,
    getAsphaltTextures: getAsphaltTextures,
    getKerbTexture: getKerbTexture,
    buildRoadShoulderMesh: buildRoadShoulderMesh,
    applyEnvironmentMap: applyEnvironmentMap
  };
})();
