/* Dino Volante HD — nucleo (dentro il gioco, appena creati scena e renderer).
   Qui si sistemano renderer e materiali; tutto il resto dell'HD sta nell'oggetto HDX,
   così non si scontra mai con i nomi del gioco. */
const HDX = (() => {
  const D = window.DVHD || { q: 'ultra', touch: false };
  const PRESETS = {
    ultra: { px: 3.7e6, pr: 2, shadow: 4096, msaa: 4, bloom: 1, lamps: 8, detail: 1, blobs: 1, tilt: 1, grain: 1, atlas: 1 },
    alta: { px: 2.2e6, pr: 1.5, shadow: 2048, msaa: 4, bloom: 1, lamps: 4, detail: 1, blobs: 0.75, tilt: 0, grain: 1, atlas: 1 },
    media: { px: 1.3e6, pr: 1, shadow: 2048, msaa: 0, bloom: 0.5, lamps: 0, detail: 0, blobs: 0.5, tilt: 0, grain: 0, atlas: 0.5 }
  };
  const H = {
    D, PRESETS, q: D.q, cfg: Object.assign({}, PRESETS[D.q] || PRESETS.ultra),
    t: 0, dt: 0.016, frame: 0, day: 1, night: 0, dusk: 0, ok: true, errors: [],
    gl2: !!(renderer.capabilities && renderer.capabilities.isWebGL2),
    maxAniso: Math.min(16, renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 4)
  };
  H.safe = (what, fn) => { try { return fn(); } catch (e) { H.errors.push(what + ': ' + (e && e.message)); console.warn('[HD] ' + what, e); return null; } };

  /* --- renderer --- */
  // risoluzione: al massimo cfg.pr volte lo schermo, e comunque non più di cfg.px pixel
  // (su un portatile con schermo ad alta densità "ultra" arrivava a 3072x1588: troppi per una GTX 1050)
  H.pixelRatio = () => { const d = window.devicePixelRatio || 1, a = window.innerWidth * window.innerHeight || 1; return Math.max(0.6, Math.min(d, H.cfg.pr, Math.sqrt((H.cfg.px || 9e9) / a)) * (H.resScale || 1)); };
  H.resScale = 1; // risoluzione dinamica: scende se il PC non ce la fa, risale quando c'è margine
  renderer.setPixelRatio(H.pixelRatio());
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = true;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  /* --- materiali del gioco: Lambert → PBR con colori in spazio lineare --- */
  const _Lam = THREE.MeshLambertMaterial, _Bas = THREE.MeshBasicMaterial;
  H.fixMat = m => {
    if (!m || m.userData.hdLin) return m;
    m.userData.hdLin = true;
    if (m.color) m.color.convertSRGBToLinear();
    if (m.emissive) m.emissive.convertSRGBToLinear();
    for (const k of ['map', 'emissiveMap']) if (m[k]) { m[k].encoding = THREE.sRGBEncoding; m[k].anisotropy = H.maxAniso; }
    return m;
  };
  THREE.MeshLambertMaterial = function (p) {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0 });
    if (p) m.setValues(p);
    m.userData.hdLam = true;
    return H.fixMat(m);
  };
  THREE.MeshLambertMaterial.prototype = _Lam.prototype;
  THREE.MeshBasicMaterial = function (p) { return H.fixMat(new _Bas(p)); };
  THREE.MeshBasicMaterial.prototype = _Bas.prototype;
  H._Bas = _Bas; H._Lam = _Lam;

  /* --- numeri casuali ripetibili e rumore --- */
  H.rng = seed => { let s = (seed | 0) || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  H.hash = (a, b) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  H.noise = (seed => {
    const P = new Uint8Array(512), r = H.rng(seed);
    for (let i = 0; i < 256; i++) P[i] = i;
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = P[i]; P[i] = P[j]; P[j] = t; }
    for (let i = 0; i < 256; i++) P[i + 256] = P[i];
    const h = (i, j) => P[P[i & 255] + (j & 255)] / 255;
    return (x, y, per) => {
      per = per || 256;
      const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      const x0 = ((xi % per) + per) % per, y0 = ((yi % per) + per) % per, x1 = (x0 + 1) % per, y1 = (y0 + 1) % per;
      const a = h(x0, y0), b = h(x1, y0), c = h(x0, y1), d = h(x1, y1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
  })(1961);
  H.fbm = (x, y, per, oct) => { let s = 0, a = 0.5, n = 0; for (let i = 0; i < (oct || 4); i++) { s += a * H.noise(x, y, per); n += a; x *= 2; y *= 2; per *= 2; a *= 0.5; } return s / n; };

  /* --- tele e texture --- */
  H.canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  H.texture = (c, o) => {
    o = o || {};
    const t = new THREE.CanvasTexture(c);
    t.encoding = o.linear ? THREE.LinearEncoding : THREE.sRGBEncoding;
    if (o.repeat !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = H.maxAniso;
    if (o.flipY === false) t.flipY = false;
    return t;
  };
  // mappa delle normali da un'altezza (Float32Array 0..1), con bordi che si ripetono se wrap
  H.normalCanvas = (hf, w, h, strength, wrap) => {
    const c = H.canvas(w, h), g = c.getContext('2d'), img = g.createImageData(w, h), d = img.data;
    const at = (x, y) => { if (wrap) { x = (x + w) % w; y = (y + h) % h; } else { x = Math.max(0, Math.min(w - 1, x)); y = Math.max(0, Math.min(h - 1, y)); } return hf[y * w + x]; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const l = 1 / Math.sqrt(dx * dx + dy * dy + 1), i = (y * w + x) * 4;
      d[i] = (-dx * l * 0.5 + 0.5) * 255; d[i + 1] = (dy * l * 0.5 + 0.5) * 255; d[i + 2] = (l * 0.5 + 0.5) * 255; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return c;
  };
  // altezza in scala di grigi da una tela (canale rosso)
  H.heightOf = (c) => { const g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data, f = new Float32Array(c.width * c.height); for (let i = 0; i < f.length; i++) f[i] = d[i * 4] / 255; return f; };
  H.col = (hex) => new THREE.Color(hex).convertSRGBToLinear();
  H.lerp = (a, b, k) => a + (b - a) * k;
  H.smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  /* --- geometria unita: tanti quadrati in un solo buffer --- */
  class GB {
    constructor(attrs) { this.p = []; this.n = []; this.u = []; this.c = attrs && attrs.color ? [] : null; this.a = attrs && attrs.extra ? [] : null; }
    tri(a, b, c, n, ua, ub, uc, col, ex) {
      this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      for (let i = 0; i < 3; i++) this.n.push(n[0], n[1], n[2]);
      this.u.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
      if (this.c) for (let i = 0; i < 3; i++) this.c.push(col[0], col[1], col[2]);
      if (this.a) for (let i = 0; i < 3; i++) this.a.push(ex || 0);
    }
    // a,b,c,d in senso antiorario visti da fuori; uv: [u0,v0,u1,v1]
    quad(a, b, c, d, n, uv, col, ex) {
      const [u0, v0, u1, v1] = uv;
      this.tri(a, b, c, n, [u0, v0], [u1, v0], [u1, v1], col, ex);
      this.tri(a, c, d, n, [u0, v0], [u1, v1], [u0, v1], col, ex);
    }
    // scatola allineata agli assi (senza faccia sotto)
    box(x0, y0, z0, x1, y1, z1, col, s) {
      s = s || 1;
      this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], [x0 * s, z1 * s, x1 * s, z0 * s], col);
      this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], [x0 * s, y0 * s, x1 * s, y1 * s], col);
      this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], [x1 * s, y0 * s, x0 * s, y1 * s], col);
      this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], [z1 * s, y0 * s, z0 * s, y1 * s], col);
      this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], [z0 * s, y0 * s, z1 * s, y1 * s], col);
    }
    // aggiunge una geometria qualsiasi, spostata da una matrice (colore costante, uv opzionalmente rimappate)
    add(geo, mtx, col, uvMap, ex) {
      let g = GB.ni.get(geo); if (!g) { g = geo.index ? geo.toNonIndexed() : geo; if (!g.attributes.normal) g.computeVertexNormals(); GB.ni.set(geo, g); }
      const P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv ? g.attributes.uv.array : null, e = mtx.elements;
      const nm = GB.nm.getNormalMatrix(mtx).elements, c = col ? (col.isColor ? [col.r, col.g, col.b] : col) : [1, 1, 1];
      for (let i = 0, k = 0; i < P.length; i += 3, k += 2) {
        const x = P[i], y = P[i + 1], z = P[i + 2];
        this.p.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
        const a = N[i], b = N[i + 1], d = N[i + 2]; let nx = nm[0] * a + nm[3] * b + nm[6] * d, ny = nm[1] * a + nm[4] * b + nm[7] * d, nz = nm[2] * a + nm[5] * b + nm[8] * d; const l = Math.hypot(nx, ny, nz) || 1;
        this.n.push(nx / l, ny / l, nz / l);
        if (U) { if (uvMap) { const r = uvMap(U[k], U[k + 1]); this.u.push(r[0], r[1]); } else this.u.push(U[k], U[k + 1]); } else this.u.push(0, 0);
        if (this.c) this.c.push(c[0], c[1], c[2]);
        if (this.a) this.a.push(ex || 0);
      }
    }
    get size() { return this.p.length / 3; }
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
      if (this.c) g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
      if (this.a) g.setAttribute('aHd', new THREE.Float32BufferAttribute(this.a, 1));
      g.computeBoundingSphere(); g.computeBoundingBox();
      return g;
    }
  }
  GB.ni = new WeakMap(); GB.nm = new THREE.Matrix3();
  H.GB = GB;
  /* geometrie unite per quartiere: H.chunkGB('tipo', x, z) dà il contenitore giusto; H.flushChunks() crea le mesh */
  const CHK = new Map(); H.kindMat = {}; H.kindOpt = {};
  H.chunkGB = (kind, x, z) => { const key = kind + '@' + H.chunkKey(x, z); let gb = CHK.get(key); if (!gb) CHK.set(key, gb = new GB({ color: true, extra: kind === 'fac' })); return gb; };
  H.flushChunks = () => {
    let tris = 0, n = 0;
    for (const [key, gb] of CHK) {
      if (!gb.size) continue; const kind = key.split('@')[0], mat = H.kindMat[kind], o = H.kindOpt[kind] || {}; if (!mat) continue;
      const m = new THREE.Mesh(gb.geometry(), mat); m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false; m.matrixAutoUpdate = false; m.userData.hd = 1; scene.add(m); if (key.includes('@dem:')) { m.userData.dem = 1; H.demMeshes.push(m); }
      tris += gb.size / 3; n++;
    }
    CHK.clear(); return { tris: Math.round(tris), meshes: n };
  };


  /* unisce più geometrie in una sola (meno chiamate di disegno): parti = [geometria, matrice|null, colore|null] */
  H.merge = (parts, withColor) => {
    const gs = parts.map(([g0, mtx, col]) => { let g = g0.index ? g0.toNonIndexed() : g0.clone(); if (mtx) g.applyMatrix4(mtx); if (!g.attributes.normal) g.computeVertexNormals(); return [g, col]; });
    let n = 0; for (const [g] of gs) n += g.attributes.position.count;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = withColor ? new Float32Array(n * 3) : null; let o = 0;
    for (const [g, col] of gs) {
      const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3);
      if (C) { const cc = col || new THREE.Color(1, 1, 1); for (let i = 0; i < c; i++) { C[(o + i) * 3] = cc.r; C[(o + i) * 3 + 1] = cc.g; C[(o + i) * 3 + 2] = cc.b; } }
      o += c; g.dispose();
    }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    if (C) out.setAttribute('color', new THREE.BufferAttribute(C, 3));
    out.computeBoundingSphere(); return out;
  };
  H.mtx = (x, y, z, rx, ry, rz, sx, sy, sz) => new THREE.Matrix4().compose(new THREE.Vector3(x || 0, y || 0, z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(sx || 1, sy || sx || 1, sz || sx || 1));

  /* blocchi di città: ogni oggetto ripetuto viene diviso per quartiere, così si disegna solo quello che si vede */
  H.CH = 16;
  // zona che il gioco può demolire più avanti (atto 3, 1988: lo slargo davanti a Pescara Centrale nuova):
  // quello che ci cade dentro finisce in mesh a parte, che si possono nascondere
  H.demZone = null;   // la imposta 30-palazzi (qui ACT non è ancora definito)
  H.demMeshes = [];
  const inDem = (x, z) => { const d = H.demZone; return !!d && x >= d.x0 && x < d.x1 && z >= d.z0 && z < d.z1; };
  H.chunkKey = (x, z) => (inDem(x, z) ? 'dem:' : '') + Math.floor(x / H.CH) + ',' + Math.floor(z / H.CH);
  H.inst = (scene, geo, mat, items, pos, setM, opt) => {
    opt = opt || {}; const groups = new Map(), out = [];
    items.forEach(it => { const [x, z] = pos(it), k = H.chunkKey(x, z); let a = groups.get(k); if (!a) groups.set(k, a = []); a.push(it); });
    if (!geo.boundingSphere) geo.computeBoundingSphere();
    const gr = geo.boundingSphere.radius + Math.hypot(geo.boundingSphere.center.x, geo.boundingSphere.center.y, geo.boundingSphere.center.z);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
    for (const list of groups.values()) {
      const g2 = new THREE.BufferGeometry(); for (const k in geo.attributes) g2.setAttribute(k, geo.attributes[k]); if (geo.index) g2.setIndex(geo.index);
      const im = new THREE.InstancedMesh(g2, mat, list.length), box = new THREE.Box3(); let smax = 1;
      list.forEach((it, k) => { e.set(0, 0, 0); s.set(1, 1, 1); setM(it, p, e, s, k); q.setFromEuler(e); M.compose(p, q, s); im.setMatrixAt(k, M); box.expandByPoint(p); smax = Math.max(smax, s.x, s.y, s.z); if (opt.color) im.setColorAt(k, opt.color(it, k)); });
      g2.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); g2.boundingSphere.radius += gr * smax;
      im.frustumCulled = true; im.castShadow = opt.cast !== false; im.receiveShadow = opt.recv !== false; im.userData.hd = 1;
      if (opt.order != null) im.renderOrder = opt.order;
      scene.add(im); out.push(im);
    }
    return out;
  };

  /* --- ombre per un oggetto (e i figli) --- */
  H.shadow = (o, cast, recv) => { o.traverse(m => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = recv; } }); return o; };

  /* --- iniezione di codice negli shader dei materiali standard --- */
  H.patch = (mat, fn, key) => {
    const prev = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => { if (prev) prev(sh, r); fn(sh, r); };
    const k = key || ('hd' + Math.random());
    mat.customProgramCacheKey = () => k;
    return mat;
  };

  /* aggiornamento per fotogramma (chiamato dalla resa HD) */
  H.ticks = [];
  H.onTick = fn => H.ticks.push(fn);
  return H;
})();
