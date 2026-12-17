/* Dino Volante HD — macchine e persone in 3D al posto degli sprite piatti.
   Il gioco continua a creare gli sprite con flat(personC(...)) e flat(carC(...)):
   qui quelle funzioni vengono avvolte e restituiscono modelli 3D con la stessa interfaccia
   (un Group che il gioco sposta, ruota e nasconde come prima).
   Ogni modello è fatto di pochi pezzi uniti, per non pesare sul processore. */
HDX.safe('modelli', () => {
  const H = HDX, T = THREE;
  const matCache = new Map();
  const M = (key, make) => { let m = matCache.get(key); if (!m) { m = make(); matCache.set(key, m); } return m; };
  const std = (hex, o) => { const m = new T.MeshStandardMaterial(Object.assign({ roughness: 0.6, metalness: 0 }, o || {})); m.color = H.col(hex); return m; };

  /* materiali condivisi delle macchine */
  const CM = {
    glass: new T.MeshPhysicalMaterial({ color: H.col('#0d1720'), roughness: 0.04, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.6 }),
    chrome: new T.MeshStandardMaterial({ color: H.col('#e6eaee'), roughness: 0.12, metalness: 1, envMapIntensity: 1.4 }),
    dark: new T.MeshStandardMaterial({ roughness: 0.85, metalness: 0, vertexColors: true }),
    head: new T.MeshStandardMaterial({ color: H.col('#fff7dc'), emissive: H.col('#ffe9b0'), emissiveIntensity: 0, roughness: 0.15, metalness: 0.2 }),
    tail: new T.MeshStandardMaterial({ color: H.col('#7a0d0d'), emissive: H.col('#ff2a1a'), emissiveIntensity: 0, roughness: 0.3 })
  };
  H.carMats = CM;
  const paint = hex => M('paint' + hex, () => new T.MeshPhysicalMaterial({ color: H.col(hex), roughness: 0.3, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.2 }));

  /* rettangolo arrotondato (davanti = +y della forma = -z nel mondo) */
  const rr = (w, l, r) => {
    r = Math.min(r, w / 2 - 1e-3, l / 2 - 1e-3); const s = new T.Shape(), x = w / 2, y = l / 2;
    s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
    s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
    s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
    return s;
  };
  // normali morbide: media delle normali dei vertici nello stesso punto
  const smooth = g => {
    g.computeVertexNormals();
    const p = g.attributes.position.array, n = g.attributes.normal.array, acc = new Map(), key = i => Math.round(p[i] * 2000) + ',' + Math.round(p[i + 1] * 2000) + ',' + Math.round(p[i + 2] * 2000);
    for (let i = 0; i < p.length; i += 3) { const k = key(i); let a = acc.get(k); if (!a) acc.set(k, a = [0, 0, 0]); a[0] += n[i]; a[1] += n[i + 1]; a[2] += n[i + 2]; }
    for (let i = 0; i < p.length; i += 3) { const a = acc.get(key(i)), l = Math.hypot(a[0], a[1], a[2]) || 1; n[i] = a[0] / l; n[i + 1] = a[1] / l; n[i + 2] = a[2] / l; }
    g.attributes.normal.needsUpdate = true; return g;
  };
  // blocco estruso in verticale, arrotondato sugli spigoli, da y=0 a y=h
  const pod = (w, l, r, h, bev, segs) => {
    bev = Math.min(bev, h * 0.45, w * 0.3);
    const g = new T.ExtrudeGeometry(rr(w - 2 * bev, l - 2 * bev, Math.max(0.002, r - bev)), { depth: Math.max(0.001, h - 2 * bev), bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: segs || 3, curveSegments: 7 });
    g.rotateX(-Math.PI / 2); g.translate(0, bev, 0); g.deleteAttribute('uv');
    return g;
  };
  const taper = (g, h, kx, kz, zc) => { // stringe la parte alta (parabrezza inclinati)
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = Math.max(0, Math.min(1, y / h)); p.setX(i, p.getX(i) * (1 - kx * k)); p.setZ(i, zc + (p.getZ(i) - zc) * (1 - kz * k)); }
    p.needsUpdate = true; return g;
  };
  const noUV = g => { g.deleteAttribute('uv'); return g; };

  /* tipi di macchina: proporzioni (in frazioni di larghezza w e lunghezza d) */
  const TYPES = {
    seicento: { hb: 0.30, bev: 0.10, r: 0.36, cab: [0.84, 0.46, 0.06], hc: 0.30, tk: [0.16, 0.22], roof: 'paint', chromeLine: false, wheel: 0.15 },
    cinquecento: { hb: 0.28, bev: 0.11, r: 0.42, cab: [0.82, 0.48, 0.07], hc: 0.32, tk: [0.18, 0.2], roof: 'canvas', chromeLine: false, wheel: 0.14 },
    giulietta: { hb: 0.30, bev: 0.08, r: 0.26, cab: [0.80, 0.40, 0.02], hc: 0.27, tk: [0.16, 0.24], roof: 'paint', chromeLine: true, wheel: 0.15 },
    sedan: { hb: 0.31, bev: 0.08, r: 0.24, cab: [0.80, 0.42, 0.03], hc: 0.28, tk: [0.15, 0.22], roof: 'paint', chromeLine: true, wheel: 0.15 },
    ferrari: { hb: 0.22, bev: 0.08, r: 0.32, cab: [0.70, 0.30, 0.14], hc: 0.2, tk: [0.2, 0.3], roof: 'paint', chromeLine: false, wheel: 0.16 }
  };
  const SPECIAL = { '#9cc9e8': 'seicento', '#d8c9a3': 'seicento', '#c0392b': 'giulietta', '#7a1010': 'giulietta', '#e03a2f': 'cinquecento', '#d10000': 'ferrari', '#f4f1ea': 'sedan' };
  const typeFor = (col, w, d) => {
    col = String(col).toLowerCase();
    if (w < 0.75) return 'cinquecento';
    if (SPECIAL[col]) return SPECIAL[col];
    const h = H.hash(parseInt(col.slice(1), 16) || 7, 3);
    return ['sedan', 'seicento', 'cinquecento', 'sedan', 'giulietta'][Math.floor(h * 5)];
  };

  const geoCache = new Map();
  const carGeo = (type, w, d) => {
    const key = type + '|' + w.toFixed(2) + '|' + d.toFixed(2);
    let G = geoCache.get(key); if (G) return G;
    const P = TYPES[type], wb = P.wheel * w * 1.05, lift = wb * 0.55;
    const hb = P.hb * w * 1.05, body = smooth(pod(w * 0.98, d * 0.98, P.r * w, hb, P.bev * w, 4)); body.translate(0, lift, 0);
    const cw = P.cab[0] * w, cl = P.cab[1] * d, cz = P.cab[2] * d, hc = P.hc * w;
    const cab = smooth(taper(pod(cw, cl, P.r * w * 0.6, hc, 0.035 * w, 2), hc, P.tk[0], P.tk[1], 0)); cab.translate(0, lift + hb - 0.01, cz);
    const roofW = cw * (1 - P.tk[0]) * 0.94, roofL = cl * (1 - P.tk[1]) * 0.9;
    const roof = smooth(pod(roofW, roofL, P.r * w * 0.45, 0.03 * w, 0.012 * w, 2)); roof.translate(0, lift + hb + hc - 0.025 * w, cz);
    const chrome = [], dark = [], lamps = [], tails = [];
    const C = h => H.col(h);
    dark.push([noUV(new T.BoxGeometry(w * 0.86, lift * 1.1, d * 0.8)), H.mtx(0, lift * 0.55, 0), C('#1c1c1c')]);
    for (const s of [-1, 1]) {
      chrome.push([smooth(pod(w * 0.92, 0.05 * w, 0.02 * w, 0.06 * w, 0.02 * w, 2)), H.mtx(0, lift + hb * 0.22, s * d * 0.49)]);
      lamps.push([noUV(new T.SphereGeometry(0.075 * w, 10, 8)), H.mtx(s * w * 0.3, lift + hb * 0.62, -d * 0.485, 0, 0, 0, 1, 1, 0.55)]);
      tails.push([noUV(new T.BoxGeometry(0.11 * w, 0.06 * w, 0.03 * w)), H.mtx(s * w * 0.33, lift + hb * 0.62, d * 0.488)]);
      dark.push([noUV(new T.BoxGeometry(0.26 * w, 0.06 * w, 0.012)), H.mtx(0, lift + hb * (s < 0 ? 0.3 : 0.45), s * d * 0.497), C('#0e0e0e')]);
      if (P.chromeLine) chrome.push([noUV(new T.BoxGeometry(0.012, 0.012 * w, d * 0.86)), H.mtx(s * w * 0.49, lift + hb * 0.55, 0)]);
    }
    const tire = noUV(new T.CylinderGeometry(wb, wb, 0.12 * w, 16)), hub = noUV(new T.CylinderGeometry(wb * 0.55, wb * 0.55, 0.125 * w, 12));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const m = H.mtx(sx * w * 0.43, wb, sz * d * 0.31, 0, 0, Math.PI / 2); dark.push([tire, m, C('#141414')]); chrome.push([hub, m]); }
    const paintParts = [[body, null]];
    if (P.roof === 'canvas') dark.push([roof, null, C('#2a2520')]); else paintParts.push([roof, null]);
    G = { paint: H.merge(paintParts), glass: cab, chrome: H.merge(chrome), dark: H.merge(dark, true), head: H.merge(lamps), tail: H.merge(tails) };
    geoCache.set(key, G); return G;
  };

  /* texture condivise: fascio dei fari e ombra morbida */
  const beamTex = (() => {
    const c = H.canvas(128, 256), g = c.getContext('2d'), img = g.createImageData(128, 256), d = img.data;
    for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) {
      const v = 1 - y / 256, u = (x - 64) / 64, spread = 0.18 + 0.82 * (1 - v), a = Math.max(0, 1 - Math.abs(u) / spread) * Math.pow(v, 0.7) * H.smooth(0, 0.12, 1 - v);
      const i = (y * 128 + x) * 4; d[i] = 255; d[i + 1] = 236; d[i + 2] = 190; d[i + 3] = Math.min(255, a * a * 255 * 1.6);
    }
    g.putImageData(img, 0, 0); return H.texture(c, { repeat: false });
  })();
  const blobTex = (() => { const c = H.canvas(64, 64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(0,0,0,0.9)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return H.texture(c, { repeat: false }); })();
  H.beamMat = new H._Bas({ map: beamTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0, toneMapped: false });
  H.blobMat = new H._Bas({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.55 });
  const planeGeo = new T.PlaneGeometry(1, 1); planeGeo.rotateX(-Math.PI / 2);
  H.planeGeo = planeGeo;

  const near = (g, r) => { const f = H.focus; return !f || (g.position.x - f.x) ** 2 + (g.position.z - f.z) ** 2 < r * r; };
  const cars = new Set(); H.cars = cars;
  H.car = (col, w, d) => {
    const type = typeFor(col, w, d), G = carGeo(type, w, d), pm = paint(String(col).toLowerCase());
    const g = new T.Group(), m = new T.Group(); g.add(m); m.position.y = -0.05;
    const body = new T.Group(); m.add(body);
    for (const [geo, mat, cast] of [[G.paint, pm, 1], [G.glass, CM.glass, 1], [G.chrome, CM.chrome, 0], [G.dark, CM.dark, 1], [G.head, CM.head, 0], [G.tail, CM.tail, 0]]) {
      const x = new T.Mesh(geo, mat); x.castShadow = !!cast; x.receiveShadow = true; x.userData.hdSeen = 1; body.add(x);
    }
    const blob = new T.Mesh(planeGeo, H.blobMat); blob.scale.set(w * 1.25, 1, d * 1.15); blob.position.y = 0.065; blob.renderOrder = 1; m.add(blob);
    const beam = new T.Mesh(planeGeo, H.beamMat); beam.scale.set(w * 1.9, 1, d * 2.1); beam.position.set(0, 0.075, -d * 0.5 - d * 1.05); beam.renderOrder = 2; m.add(beam);
    const st = { g, m, body, beam, px: null, pz: 0, pa: 0, v: 0, roll: 0, pitch: 0, f: -1, w, d, col: String(col).toLowerCase(), type };
    g.userData.hdCar = st; cars.add(st);
    const umw = g.updateMatrixWorld;
    g.updateMatrixWorld = function (force) { if (st.f !== H.frame) { st.f = H.frame; if (near(g, 40)) H.safe('anima macchina', () => animCar(st)); } return umw.call(this, force); };
    return g;
  };
  function animCar(s) {
    const g = s.g, dt = Math.max(1e-3, H.dt), x = g.position.x, z = g.position.z, a = g.rotation.y;
    if (s.px === null) { s.px = x; s.pz = z; s.pa = a; return; }
    const dx = x - s.px, dz = z - s.pz, fx = -Math.sin(a), fz = -Math.cos(a), fwd = dx * fx + dz * fz;
    let da = a - s.pa; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    const jump = Math.hypot(dx, dz) > 3;
    const v = jump ? 0 : fwd / dt, acc = jump ? 0 : (v - s.v) / dt;
    s.v = v; s.px = x; s.pz = z; s.pa = a;
    const yawRate = jump ? 0 : da / dt;
    s.roll += (Math.max(-0.09, Math.min(0.09, yawRate * v * 0.012)) - s.roll) * Math.min(1, dt * 6);
    s.pitch += (Math.max(-0.05, Math.min(0.05, acc * 0.004)) - s.pitch) * Math.min(1, dt * 5);
    s.body.rotation.z = s.roll; s.body.rotation.x = s.pitch;
    s.speed = v; s.acc = acc; s.yawRate = yawRate;
  }

  /* --- persone: corpo unico + braccia e gambe che si muovono (colori nei vertici, un solo materiale) --- */
  const FEM = { ragazza: 1, signora: 1, moglie: 1 };
  const PG = {
    leg: (() => { const g = noUV(new T.CylinderGeometry(0.05, 0.045, 0.32, 8)); g.translate(0, -0.16, 0); return g; })(),
    shoe: (() => { const g = noUV(new T.BoxGeometry(0.085, 0.045, 0.14)); g.translate(0, -0.33, -0.025); return g; })(),
    torso: (() => { const g = noUV(new T.CylinderGeometry(0.16, 0.13, 0.3, 12)); g.scale(1, 1, 0.62); g.translate(0, 0.48, 0); return g; })(),
    torsoBig: (() => { const g = noUV(new T.CylinderGeometry(0.2, 0.18, 0.32, 12)); g.scale(1, 1, 0.75); g.translate(0, 0.49, 0); return g; })(),
    shoulders: (() => { const g = noUV(new T.SphereGeometry(0.16, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2)); g.scale(1, 0.35, 0.62); g.translate(0, 0.63, 0); return g; })(),
    skirt: (() => { const g = noUV(new T.CylinderGeometry(0.13, 0.21, 0.3, 12, 1, true)); g.translate(0, 0.2, 0); return g; })(),
    arm: (() => { const g = noUV(new T.CylinderGeometry(0.044, 0.038, 0.27, 7)); g.translate(0, -0.135, 0); return g; })(),
    hand: (() => { const g = noUV(new T.SphereGeometry(0.04, 8, 6)); g.translate(0, -0.29, 0); return g; })(),
    head: noUV(new T.SphereGeometry(0.125, 16, 12)),
    nose: (() => { const g = noUV(new T.BoxGeometry(0.03, 0.035, 0.035)); g.translate(0, -0.01, -0.125); return g; })(),
    hair: (() => { const g = noUV(new T.SphereGeometry(0.132, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)); g.rotateX(0.35); g.translate(0, 0.014, 0.01); return g; })(),
    hairLong: (() => { const g = noUV(new T.CylinderGeometry(0.125, 0.15, 0.25, 12, 1, true, Math.PI * 0.3, Math.PI * 1.4)); g.translate(0, -0.075, 0.025); return g; })(),
    brim: (() => { const g = noUV(new T.CylinderGeometry(0.2, 0.2, 0.018, 18)); g.translate(0, 0.105, 0); return g; })(),
    crown: (() => { const g = noUV(new T.CylinderGeometry(0.118, 0.125, 0.1, 16)); g.translate(0, 0.155, 0); return g; })(),
    helmet: (() => { const g = noUV(new T.SphereGeometry(0.155, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2)); g.scale(1, 0.8, 1.15); g.translate(0, 0.035, 0); return g; })()
  };
  const pMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0 });
  const pCache = new Map();
  const look = o => {
    const fem = !!FEM[o.kind], big = o.kind === 'ruggeri', old = o.kind === 'vecchio';
    const shirt = o.shirt || '#888888', skin = o.skin || '#e0b088', hair = o.hair || '#222222';
    const dark = new T.Color(shirt).getHSL({}).l < 0.25;
    const pants = o.pants || (dark ? shirt : (o.kind === 'vigile' ? '#f4f1ea' : '#2b2d38'));
    const key = [fem, big, old, shirt, skin, hair, pants, o.hat || '', o.kind === 'vigile'].join('|');
    let L = pCache.get(key); if (L) return L;
    const C = h => H.col(h), hy = 0.8, hz = old ? -0.03 : 0;
    const body = [[fem ? PG.skirt : PG.torso, fem ? H.mtx(0, 0, 0) : null, C(fem ? shirt : shirt)]];
    if (fem) body.push([PG.torso, null, C(shirt)]);
    body[0] = fem ? [PG.skirt, null, C(shirt)] : [big ? PG.torsoBig : PG.torso, null, C(shirt)];
    body.push([PG.shoulders, null, C(shirt)], [PG.head, H.mtx(0, hy, hz), C(skin)], [PG.nose, H.mtx(0, hy, hz), C(skin)]);
    if (o.hat && o.kind === 'vigile') body.push([PG.helmet, H.mtx(0, hy, hz), C(o.hat)]);
    else {
      body.push([PG.hair, H.mtx(0, hy, hz), C(hair)]);
      if (fem) body.push([PG.hairLong, H.mtx(0, hy, hz), C(hair)]);
      if (o.hat) body.push([PG.brim, H.mtx(0, hy, hz), C(o.hat)], [PG.crown, H.mtx(0, hy, hz), C(o.hat)]);
    }
    L = {
      body: H.merge(body, true),
      leg: H.merge([[PG.leg, null, C(fem ? skin : pants)], [PG.shoe, null, C(fem ? '#7a1f2b' : '#1a1410')]], true),
      arm: H.merge([[PG.arm, null, C(shirt)], [PG.hand, null, C(skin)]], true),
      big, old
    };
    pCache.set(key, L); return L;
  };
  const people = new Set(); H.people = people;
  const SC = 1.05;
  H.charScale = 1;
  H.person = (o) => {
    o = o || {};
    const L = look(o);
    const g = new T.Group(), m = new T.Group(); g.add(m); m.position.y = -0.06; m.scale.setScalar(SC);
    const mk = (geo, parent, cast) => { const x = new T.Mesh(geo, pMat); x.castShadow = cast !== false; x.receiveShadow = true; x.userData.hdSeen = 1; parent.add(x); return x; };
    mk(L.body, m);
    const legs = [], arms = [];
    for (const s of [-1, 1]) {
      const lg = new T.Group(); lg.position.set(s * 0.07, 0.34, 0); m.add(lg); legs.push(lg); mk(L.leg, lg, s < 0);
      const ag = new T.Group(); ag.position.set(s * (L.big ? 0.22 : 0.19), 0.6, 0); ag.rotation.z = s * 0.08; m.add(ag); arms.push(ag); mk(L.arm, ag, false);
    }
    const blob = new T.Mesh(planeGeo, H.blobMat); blob.scale.set(0.55, 1, 0.46); blob.position.y = 0.075; blob.renderOrder = 1; g.add(blob);
    const st = { g, m, legs, arms, old: L.old, px: null, pz: 0, ph: Math.random() * 6, amp: 0, yaw: null, f: -1 };
    if (L.old) m.rotation.x = 0.12;
    g.userData.hdPerson = st; people.add(st);
    const umw = g.updateMatrixWorld;
    g.updateMatrixWorld = function (force) { if (st.f !== H.frame) { st.f = H.frame; if (near(g, 32)) H.safe('anima persona', () => animPerson(st)); } return umw.call(this, force); };
    return g;
  };
  function animPerson(s) {
    const g = s.g, dt = Math.max(1e-3, H.dt), x = g.position.x, z = g.position.z;
    s.m.scale.setScalar(SC * H.charScale);
    if (s.px === null) { s.px = x; s.pz = z; s.yaw = g.rotation.y; return; }
    const d = Math.hypot(x - s.px, z - s.pz); s.px = x; s.pz = z;
    const sp = d > 2 ? 0 : d / dt, moving = sp > 0.15;
    s.amp += ((moving ? Math.min(1, sp / 3) : 0) - s.amp) * Math.min(1, dt * 10);
    s.ph += Math.min(d, 0.5) * 9;
    const sw = Math.sin(s.ph) * 0.75 * s.amp;
    s.legs[0].rotation.x = sw; s.legs[1].rotation.x = -sw;
    s.arms[0].rotation.x = -sw * 0.9; s.arms[1].rotation.x = sw * 0.9;
    s.m.position.y = -0.06 + Math.abs(Math.cos(s.ph)) * 0.02 * s.amp + Math.sin(H.t * 2 + s.ph) * 0.003;
    // girata morbida: il gioco ruota il gruppo di scatto, il modello lo segue con calma
    let dd = g.rotation.y - s.yaw; while (dd > Math.PI) dd -= 2 * Math.PI; while (dd < -Math.PI) dd += 2 * Math.PI;
    s.yaw += dd * Math.min(1, dt * 14);
    s.m.rotation.y = s.yaw - g.rotation.y;
  }

  /* --- aggancio agli sprite del gioco --- */
  const _personC = personC, _carC = carC, _flat = flat;
  personC = function (o) { const c = _personC(o); c.__hd = { k: 'p', o: Object.assign({}, o) }; return c; };
  carC = function (col) { const c = _carC(col); c.__hd = { k: 'c', col }; return c; };
  flat = function (c, w, d) {
    if (c && c.__hd) { const g = H.safe('modello 3D', () => c.__hd.k === 'p' ? H.person(c.__hd.o, w, d) : H.car(c.__hd.col, w, d)); if (g) return g; }
    return _flat(c, w, d);
  };
});
