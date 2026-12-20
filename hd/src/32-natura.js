/* Dino Volante HD — alberi (pini marittimi a ombrello e latifoglie), palme, oleandri,
   tutti mossi dal vento; sostituiscono le palline verdi del gioco. */
HDX.safe('natura', () => {
  const hd = HDX, q = hd.cfg.blobs;
  const WU = { uTime: { value: 0 }, uWind: { value: 1 } };
  hd.windU = WU;
  const windy = (mat, key, k) => hd.patch(mat, sh => {
    Object.assign(sh.uniforms, WU);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime, uWind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        {
          #ifdef USE_INSTANCING
          vec3 hdO = vec3( instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2] );
          #else
          vec3 hdO = vec3( 0.0 );
          #endif
          float hdPh = uTime * 1.3 + hdO.x * 0.37 + hdO.z * 0.29;
          float hdK = ${k.toFixed(3)} * uWind;
          transformed.x += ( sin( hdPh ) * 0.6 + sin( hdPh * 2.7 + position.y * 3.0 ) * 0.25 ) * hdK * ( 0.5 + position.y );
          transformed.z += ( cos( hdPh * 0.8 ) * 0.4 + sin( hdPh * 3.1 + position.x * 4.0 ) * 0.2 ) * hdK * ( 0.5 + position.y );
        }`);
  }, key);

  /* fogliame: chiazze di foglie con rilievo */
  const leaf = (() => {
    const S = 256, c = hd.canvas(S, S), x = c.getContext('2d'), f = new Float32Array(S * S), id = x.createImageData(S, S), d = id.data;
    for (let y = 0; y < S; y++) for (let xx = 0; xx < S; xx++) {
      const n = hd.fbm(xx / 16, y / 16, 16, 3), m = hd.noise(xx / 5, y / 5, 51), v = n * 0.6 + m * 0.4, i = (y * S + xx) * 4;
      f[y * S + xx] = v; const l = 0.55 + v * 0.75; d[i] = 255 * Math.min(1, l * 0.9); d[i + 1] = 255 * Math.min(1, l); d[i + 2] = 255 * Math.min(1, l * 0.8); d[i + 3] = 255;
    }
    x.putImageData(id, 0, 0);
    return { map: hd.texture(c), normal: hd.texture(hd.normalCanvas(f, S, S, 7, true), { linear: true }) };
  })();
  const blobGeo = (() => {
    const g = new THREE.IcosahedronGeometry(1, q >= 1 ? 2 : 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)), n = hd.noise(v.x * 2 + 5, v.z * 2 + v.y * 3, 256) * 0.35 + hd.noise(v.x * 5, v.y * 5 + v.z, 256) * 0.12; v.multiplyScalar(0.82 + n); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals();
    // normali morbide (icosaedro non indicizzato)
    const P = p.array, N = g.attributes.normal.array, acc = new Map(), key = j => Math.round(P[j] * 1e3) + ',' + Math.round(P[j + 1] * 1e3) + ',' + Math.round(P[j + 2] * 1e3);
    for (let j = 0; j < P.length; j += 3) { const k = key(j); let a = acc.get(k); if (!a) acc.set(k, a = [0, 0, 0]); a[0] += N[j]; a[1] += N[j + 1]; a[2] += N[j + 2]; }
    for (let j = 0; j < P.length; j += 3) { const a = acc.get(key(j)), l = Math.hypot(a[0], a[1], a[2]) || 1; N[j] = a[0] / l; N[j + 1] = a[1] / l; N[j + 2] = a[2] / l; }
    return g;
  })();
  const foliage = windy(new THREE.MeshStandardMaterial({ map: leaf.map, normalMap: leaf.normal, roughness: 0.8, metalness: 0 }), 'hd-foliage', 0.035);
  const barkGeo = (() => { const g = new THREE.CylinderGeometry(0.045, 0.085, 1, 8, 4); g.translate(0, 0.5, 0); return g; })();
  const bark = new THREE.MeshStandardMaterial({ color: hd.col('#5b4a3c'), roughness: 0.95 });

  /* ---------- dove vanno gli alberi ---------- */
  const pineta = ACT !== 2; // a Pescara (atti 1 e 3) tanti pini, a Monaco latifoglie
  const blobs = [], trunks = [];
  const rr = hd.rng(1961);
  // attorno ai luoghi piccoli in mezzo al verde (il Baretto in Pineta) niente chiome che li coprano dall'alto
  const clear = (hd.landmarks || []).filter(l => l.b && l.b.id === 'baretto').map(l => l.b);
  const nearClear = (x, z) => clear.some(b => x >= b.x0 - 2 && x <= b.x1 + 2 && z >= b.z0 - 2 && z <= b.z1 + 3);
  for (const k of TREES) {
    const x = k % W, z = Math.floor(k / W), r = hd.rng(k * 17 + 3);
    if (nearClear(x, z)) continue;
    const cx = x + 0.5 + (r() - 0.5) * 0.3, cz = z + 0.5 + (r() - 0.5) * 0.3;
    const isPine = pineta && (z > H * 0.62 ? r() < 0.85 : r() < 0.3);
    if (isPine) {
      const th = 1.7 + r() * 0.7, lean = (r() - 0.5) * 0.25, ang = r() * 6.28, tx = cx + Math.sin(ang) * lean * th * 0.5, tz = cz + Math.cos(ang) * lean * th * 0.5;
      trunks.push([cx, 0, cz, 0.85, th, Math.sin(ang) * lean, Math.cos(ang) * lean]);
      const n = Math.max(3, Math.round((5 + r() * 3) * q)), rad = 0.75 + r() * 0.25;
      const base = new THREE.Color().setHSL(0.27 + r() * 0.04, 0.42, 0.17 + r() * 0.05);
      for (let i = 0; i < n; i++) { const a = i / n * 6.28 + r(), dr = rad * (0.35 + r() * 0.45); blobs.push([tx + Math.cos(a) * dr, th + 0.12 + r() * 0.12, tz + Math.sin(a) * dr, 0.42 + r() * 0.2, 0.17 + r() * 0.06, base, r()]); }
      blobs.push([tx, th + 0.22, tz, rad * 0.75, 0.2, base, r()]);
    } else {
      const th = 0.75 + r() * 0.5; trunks.push([cx, 0, cz, 1, th, 0, 0]);
      const n = Math.max(3, Math.round((6 + r() * 4) * q)), rad = 0.5 + r() * 0.25;
      const base = new THREE.Color().setHSL(0.22 + r() * 0.08, 0.45 + r() * 0.15, 0.2 + r() * 0.08);
      for (let i = 0; i < n; i++) { const a = r() * 6.28, el = r() * 1.2, dr = rad * (0.3 + r() * 0.55); blobs.push([cx + Math.cos(a) * dr * Math.cos(el), th + 0.45 + Math.sin(el) * rad * 0.7, cz + Math.sin(a) * dr * Math.cos(el), 0.34 + r() * 0.2, 0.3 + r() * 0.12, base, r()]); }
    }
  }
  // oleandri e siepi fiorite nei giardini
  const FLOW = ['#e56b9a', '#f2efe6', '#d23a55', '#e98fb3'];
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    if (G[z][x] !== 'F' && G[z][x] !== 'G') continue; if (TREES.has(z * W + x)) continue;
    const h = hd.hash(x, z * 3 + 1); if (h > 0.35 * q) continue;
    const r = hd.rng(x * 999 + z), cx = x + 0.2 + r() * 0.6, cz = z + 0.2 + r() * 0.6, fl = r() < 0.6;
    const col = fl ? new THREE.Color(FLOW[Math.floor(r() * 4)]) : new THREE.Color().setHSL(0.26, 0.45, 0.22);
    blobs.push([cx, 0.16, cz, 0.2 + r() * 0.1, 0.16, col, r(), true]);
  }

  if (blobs.length) {
    const C = new THREE.Color();
    hd.inst(scene, blobGeo, foliage, blobs, it => [it[0], it[2]], ([x, y, z, s, sy, base, v], p, e, sc) => { e.set(v * 3, v * 7, v * 2); p.set(x, y, z); sc.set(s, s * (sy / 0.3) * 0.75 + 0.05, s); },
      { color: ([x, y, z, s, sy, base, v, raw]) => { C.copy(base); if (!raw) C.offsetHSL((v - 0.5) * 0.03, 0, (v - 0.5) * 0.06); return C.clone().convertSRGBToLinear(); } });
  }
  if (trunks.length) hd.inst(scene, barkGeo, bark, trunks, it => [it[0], it[2]], ([x, y, z, w, h, lx, lz], p, e, s) => { e.set(lz * 0.5, 0, -lx * 0.5); p.set(x, y, z); s.set(w, h, w); });

  /* ---------- via le palline verdi del gioco ---------- */
  const kill = [];
  scene.traverse(o => { if (o.isInstancedMesh && !o.userData.hd && (o.material === green || o.material === trunk)) kill.push(o); });
  for (const o of kill) o.parent.remove(o);

  /* ---------- palme ---------- */
  const frondTex = (() => {
    const c = hd.canvas(64, 256), x = c.getContext('2d');
    x.clearRect(0, 0, 64, 256); x.strokeStyle = '#4c7a33'; x.lineWidth = 3; x.beginPath(); x.moveTo(32, 0); x.lineTo(32, 256); x.stroke();
    for (let y = 8; y < 250; y += 6) { const l = 30 * Math.sin(y / 256 * Math.PI) + 2; x.strokeStyle = y % 12 ? '#3e7a2e' : '#5a9440'; x.lineWidth = 3; x.beginPath(); x.moveTo(32, y); x.lineTo(32 - l, y + 14); x.moveTo(32, y); x.lineTo(32 + l, y + 14); x.stroke(); }
    return hd.texture(c, { repeat: false });
  })();
  const frondGeo = (() => { // foglia lunga che si piega verso il basso
    const n = 10, P = [], U = [], I = [];
    for (let i = 0; i <= n; i++) { const t = i / n, z = t * 1.05, y = 0.18 * t - 0.75 * t * t * t, w = 0.17 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.05)) + 0.02; P.push(-w, y, z, w, y, z); U.push(0, 1 - t, 1, 1 - t); if (i < n) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  })();
  const frondMat = windy(new THREE.MeshStandardMaterial({ map: frondTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.7 }), 'hd-frond', 0.05);
  const palmBark = new THREE.MeshStandardMaterial({ color: hd.col('#8a7356'), roughness: 0.95, vertexColors: true });
  const palmKill = [];
  scene.traverse(o => { if (o.isMesh && !o.userData.hd && (o.material === palmLeaf || (o.material === trunk && o.geometry.parameters && o.geometry.parameters.height === 2))) palmKill.push(o); });
  for (const o of palmKill) o.parent.remove(o);
  // una palma in (px, pz), con la base a quota y0 (riusata anche dalla villa)
  hd.palm = (px, pz, seed, y0, hmul) => {
    const r = hd.rng(seed), grp = new THREE.Group(), hgt = (2.3 + r() * 0.5) * (hmul || 1), bend = (r() - 0.5) * 0.5;
    const tg = new THREE.CylinderGeometry(0.06, 0.1, hgt, 10, 16, true), p = tg.attributes.position, cols = [];
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) + hgt / 2, t = y / hgt; p.setX(i, p.getX(i) + bend * t * t); p.setY(i, y); const ring = (Math.floor(y * 14) % 2) ? 0.82 : 1; cols.push(ring, ring, ring); }
    tg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); tg.computeVertexNormals();
    const tm = new THREE.Mesh(tg, palmBark); tm.castShadow = true; tm.receiveShadow = true; grp.add(tm);
    const nf = 13, top = new THREE.Group(); top.position.set(bend, hgt, 0); grp.add(top);
    for (let i = 0; i < nf; i++) { const f = new THREE.Mesh(frondGeo, frondMat); f.rotation.set(-0.15 + r() * 0.3, i / nf * 6.28 + r() * 0.3, 0, 'YXZ'); f.scale.setScalar(0.9 + r() * 0.35); f.castShadow = true; top.add(f); }
    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshStandardMaterial({ color: hd.col('#6b5a2a'), roughness: 0.8 })); nut.position.y = -0.05; top.add(nut);
    grp.position.set(px, y0 || 0, pz); grp.userData.hd = 1; scene.add(grp); return grp;
  };
  for (const [x, z] of PALMS) hd.palm(x + 0.5, z + 0.5, x * 131 + z * 7, 0);
});
