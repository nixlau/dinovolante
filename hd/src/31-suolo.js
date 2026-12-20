/* Dino Volante HD — suolo e acqua: asfalto, marciapiedi, sampietrini, sabbia, prato, massicciata
   e assi del molo con dettaglio fine e rilievo; ombre di contatto ai piedi dei palazzi;
   cordoli in pietra; mare e fiume con onde, schiuma sulla battigia e riflessi del sole. */
HDX.safe('suolo', () => {
  const hd = HDX, A = hd.cfg.atlas;
  const DET = { R: 0, X: 0, W: 1, K: 1, P: 2, B: 3, G: 4, F: 4, O: 4, T: 5, Q: 6, V: 7, S: 7 };
  const isWater = t => t === 'S' || t === 'V';

  /* ---------- mappa dei tipi (1 texel per casella) ---------- */
  const td = new Uint8Array(W * H * 4);
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    const t = G[z][x], i = (z * W + x) * 4;
    td[i] = (DET[t] != null ? DET[t] : 4) * 32; td[i + 1] = isWater(t) ? 255 : 0; td[i + 2] = t === 'V' ? 255 : 0; td[i + 3] = 255;
  }
  // salvataggio già nel 1988: l'Ex Ponte Ferroviario (Q sui vecchi binari, sopra il fiume) è cemento
  if (ACT === 3 && typeof RAILX !== 'undefined') for (let z = 0; z < H; z++) for (let x = RAILX; x <= RAILX + 1; x++) if (G[z][x] === 'Q' && (T(RAILX - 1, z) === 'V' || T(RAILX + 2, z) === 'V')) td[(z * W + x) * 4] = 32;
  const tType = new THREE.DataTexture(td, W, H, THREE.RGBAFormat);
  tType.magFilter = tType.minFilter = THREE.NearestFilter; tType.needsUpdate = true;

  /* ---------- distanza dalla riva (per colore dell'acqua e schiuma) ---------- */
  const dist = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) { const t = G[Math.floor(i / W)][i % W]; dist[i] = isWater(t) ? 99 : 0; }
  const D2 = Math.SQRT2;
  for (let pass = 0; pass < 2; pass++) {
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) { const i = z * W + x; if (!dist[i]) continue; let v = dist[i]; if (x > 0) v = Math.min(v, dist[i - 1] + 1); if (z > 0) { v = Math.min(v, dist[i - W] + 1); if (x > 0) v = Math.min(v, dist[i - W - 1] + D2); if (x < W - 1) v = Math.min(v, dist[i - W + 1] + D2); } dist[i] = v; }
    for (let z = H - 1; z >= 0; z--) for (let x = W - 1; x >= 0; x--) { const i = z * W + x; if (!dist[i]) continue; let v = dist[i]; if (x < W - 1) v = Math.min(v, dist[i + 1] + 1); if (z < H - 1) { v = Math.min(v, dist[i + W] + 1); if (x < W - 1) v = Math.min(v, dist[i + W + 1] + D2); if (x > 0) v = Math.min(v, dist[i + W - 1] + D2); } dist[i] = v; }
  }
  const dd = new Uint8Array(W * H * 4);
  // fiume → mare: maschera del fiume sfumata (solo sull'acqua), così alla foce il colore passa gradualmente
  // dall'acqua verde e torbida del Pescara al blu del mare, con un pennacchio che entra un po' in mare
  const riv = new Float32Array(W * H), wat = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) { const t = G[Math.floor(i / W)][i % W]; wat[i] = isWater(t) ? 1 : 0; riv[i] = t === 'V' ? 1 : 0; }
  const blur = (src, R) => { // sfocatura separabile pesata solo sulle caselle d'acqua
    const a = new Float32Array(W * H), wa = new Float32Array(W * H), o = new Float32Array(W * H), wo = new Float32Array(W * H);
    for (let z = 0; z < H; z++) { let s = 0, w = 0; for (let x = -R; x < W + R; x++) { const xi = x + R, xo = x - R - 1; if (xi >= 0 && xi < W) { s += src[z * W + xi] * wat[z * W + xi]; w += wat[z * W + xi]; } if (xo >= 0 && xo < W) { s -= src[z * W + xo] * wat[z * W + xo]; w -= wat[z * W + xo]; } if (x >= 0 && x < W) { a[z * W + x] = s; wa[z * W + x] = w; } } }
    for (let x = 0; x < W; x++) { let s = 0, w = 0; for (let z = -R; z < H + R; z++) { const zi = z + R, zo = z - R - 1; if (zi >= 0 && zi < H) { s += a[zi * W + x]; w += wa[zi * W + x]; } if (zo >= 0 && zo < H) { s -= a[zo * W + x]; w -= wa[zo * W + x]; } if (z >= 0 && z < H) { o[z * W + x] = s; wo[z * W + x] = w; } } }
    for (let i = 0; i < W * H; i++) o[i] = wo[i] > 0 ? o[i] / wo[i] : 0; return o;
  };
  let rb = blur(riv, 4); rb = blur(rb, 4); rb = blur(rb, 3);
  for (let i = 0; i < W * H; i++) { const v = Math.min(dist[i], 12) / 12 * 255; dd[i * 4] = v; dd[i * 4 + 1] = Math.round(Math.min(1, rb[i] * 1.15) * 255); dd[i * 4 + 2] = v; dd[i * 4 + 3] = 255; }
  const tDist = new THREE.DataTexture(dd, W, H, THREE.RGBAFormat);
  tDist.magFilter = tDist.minFilter = THREE.LinearFilter; tDist.needsUpdate = true;
  hd.world = hd.world || {}; hd.world.tType = tType; hd.world.tDist = tDist;

  /* ---------- atlante dei dettagli (4 x 2 riquadri ripetibili) ---------- */
  const DS = Math.round(512 * A), AWd = DS * 4, AHd = DS * 2;
  const dc = hd.canvas(AWd, AHd), dctx = dc.getContext('2d'), img = dctx.createImageData(AWd, AHd), px = img.data;
  const hgt = new Float32Array(AWd * AHd);
  const NT = hd.NT, nt = (x, y) => NT[((y & 255) << 8) | (x & 255)];
  const put = (cx, cy, x, y, l, h, r) => { const X = cx * DS + x, Y = cy * DS + y, i = (Y * AWd + X) * 4; px[i] = px[i + 1] = px[i + 2] = Math.max(0, Math.min(255, l * 255)); px[i + 3] = Math.max(0, Math.min(255, r * 255)); hgt[Y * AWd + X] = h; };
  const sc = 512 / DS;
  const wrapN = (x, y, f) => H_n(x * f, y * f, DS * f / 32);
  function H_n(x, y, per) { return hd.noise(x / 32, y / 32, Math.max(1, Math.round(per))); }
  // valori casuali ripetibili per piccoli oggetti
  const rnd = hd.rng(4242);
  // 0 asfalto
  {
    const crack = new Uint8Array(DS * DS);
    for (let k = 0; k < 7; k++) { let x = rnd() * DS, y = rnd() * DS, a = rnd() * 6.28; for (let s = 0; s < DS * 0.35; s++) { a += (rnd() - 0.5) * 0.7; x = (x + Math.cos(a) + DS) % DS; y = (y + Math.sin(a) + DS) % DS; crack[(y | 0) * DS + (x | 0)] = 1; } }
    for (let y = 0; y < DS; y++) for (let x = 0; x < DS; x++) {
      const g1 = nt(x * 5 * sc, y * 5 * sc), g2 = nt(x * 13 * sc + 7, y * 13 * sc + 3), big = nt(x * sc * 0.5, y * sc * 0.5), stain = Math.max(0, nt(x * sc * 0.8 + 99, y * sc * 0.8 + 41) - 0.68) * 3;
      let l = 0.5 + (g1 - 0.5) * 0.12 + (g2 - 0.5) * 0.16 + (big - 0.5) * 0.1 - stain * 0.12, h = 0.5 + (g2 - 0.5) * 0.5;
      if (g2 > 0.78) l += 0.07;
      if (crack[y * DS + x]) { l -= 0.16; h = 0.1; }
      put(0, 0, x, y, l, h, 0.84 - stain * 0.35);
    }
  }
  // 1 lastra di marciapiede
  for (let y = 0; y < DS; y++) for (let x = 0; x < DS; x++) {
    const e = Math.min(x, y, DS - 1 - x, DS - 1 - y) / DS, g1 = nt(x * 4 * sc, y * 4 * sc), chip = nt(x * 2 * sc + 50, y * 2 * sc + 20);
    let l = 0.5 + (g1 - 0.5) * 0.1 + (nt(x * 11 * sc, y * 11 * sc) - 0.5) * 0.06, h = 0.6 + (g1 - 0.5) * 0.12;
    if (e < 0.012 + (chip > 0.7 ? 0.01 : 0)) { l = 0.3; h = 0.2; } else if (e < 0.03) { l -= 0.04; h -= 0.08; }
    put(1, 0, x, y, l, h, 0.8);
  }
  // 2 sampietrini (cubetti di porfido/basalto)
  {
    const n = 8, s = DS / n;
    for (let y = 0; y < DS; y++) for (let x = 0; x < DS; x++) {
      const r = Math.floor(y / s), off = (r % 2) * s * 0.5, xx = (x + off) % DS, c = Math.floor(xx / s), fx = (xx % s) / s - 0.5, fy = (y % s) / s - 0.5;
      const hsh = hd.hash(c, r), dd2 = Math.max(Math.abs(fx), Math.abs(fy)), dome = Math.max(0, 1 - Math.pow(dd2 * 2.15, 6));
      const joint = dd2 > 0.43;
      let l = joint ? 0.36 : 0.44 + hsh * 0.18 + (nt(x * 6 * sc, y * 6 * sc) - 0.5) * 0.08;
      put(2, 0, x, y, l, joint ? 0.15 : 0.3 + dome * 0.6, joint ? 0.95 : 0.55 + hsh * 0.15);
    }
  }
  // 3 sabbia con le increspature del vento
  for (let y = 0; y < DS; y++) for (let x = 0; x < DS; x++) {
    const w = nt(x * sc * 0.7, y * sc * 0.7), rip = Math.sin((x * 0.06 / sc + y * 0.025 / sc + w * 6) * 2 * Math.PI / 6 * 6) * 0.5 + 0.5, g1 = nt(x * 9 * sc, y * 9 * sc);
    const l = 0.5 + (rip - 0.5) * 0.05 + (g1 - 0.5) * 0.12 + (g1 > 0.82 ? 0.08 : 0);
    put(3, 0, x, y, l, 0.5 + (rip - 0.5) * 0.3 + (g1 - 0.5) * 0.2, 0.97);
  }
  // 4 prato
  for (let y = 0; y < DS; y++) for (let x = 0; x < DS; x++) {
    const g1 = nt(x * 7 * sc, y * 3 * sc), g2 = nt(x * 3 * sc + 77, y * 9 * sc + 11), patch = nt(x * sc * 0.6, y * sc * 0.6);
    const l = 0.5 + (g1 - 0.5) * 0.22 + (g2 - 0.5) * 0.16 + (patch - 0.5) * 0.12;
    put(0, 1, x, y, l, 0.4 + g1 * 0.4, 0.9);
  }
  // 5 massicciata della ferrovia
  for (let y = 0; y < DS; y++) for (let x = 0; x < DS; x++) {
    const g1 = nt(x * 10 * sc, y * 10 * sc), g2 = nt(x * 20 * sc + 5, y * 20 * sc + 9);
    const st = Math.abs(g1 - 0.5) < 0.04 ? 0.25 : 0.5 + (g2 - 0.5) * 0.3;
    put(1, 1, x, y, st, st, 0.92);
  }
  // 6 assi di legno del molo
  for (let y = 0; y < DS; y++) for (let x = 0; x < DS; x++) {
    const pl = Math.floor(y / (DS / 4)), fy = (y % (DS / 4)) / (DS / 4), grain = nt(x * 1.2 * sc + pl * 40, y * 14 * sc), gap = fy < 0.06;
    const nail = (Math.abs(fy - 0.5) < 0.08) && ((x + pl * 37) % Math.round(DS / 2) < 4);
    const l = gap ? 0.15 : 0.45 + (grain - 0.5) * 0.3 + hd.hash(pl, 3) * 0.1 - (nail ? 0.2 : 0);
    put(2, 1, x, y, l, gap ? 0.05 : 0.6 + (grain - 0.5) * 0.2, gap ? 0.95 : 0.72);
  }
  // 7 fondale
  for (let y = 0; y < DS; y++) for (let x = 0; x < DS; x++) { const g1 = nt(x * 3 * sc, y * 3 * sc); put(3, 1, x, y, 0.45 + g1 * 0.1, 0.5, 0.9); }
  dctx.putImageData(img, 0, 0);
  const dn = hd.normalCanvas(hgt, AWd, AHd, 3.2 * A, false);
  const tDet = hd.texture(dc, { linear: true, flipY: false }), tDetN = hd.texture(dn, { linear: true, flipY: false });
  tDet.wrapS = tDet.wrapT = tDetN.wrapS = tDetN.wrapT = THREE.ClampToEdgeWrapping;

  /* ---------- ombre di contatto (occlusione ambientale) ---------- */
  const AOP = 8, ac = hd.canvas(W * AOP, H * AOP), ax = ac.getContext('2d');
  const ac2 = hd.canvas(ac.width, ac.height), ax2 = ac2.getContext('2d');
  const paintAO = () => {
    ax.fillStyle = '#fff'; ax.fillRect(0, 0, ac.width, ac.height);
    ax.fillStyle = '#000';
    for (const b of BUILD) if (!b.gone && !(hd.asseLotti || []).includes(b)) ax.fillRect(b.x0 * AOP, b.z0 * AOP, (b.x1 - b.x0 + 1) * AOP, (b.z1 - b.z0 + 1) * AOP);
    ax.fillStyle = 'rgba(0,0,0,0.45)';
    for (const k of TREES) { const x = k % W, z = Math.floor(k / W); ax.beginPath(); ax.arc((x + 0.5) * AOP, (z + 0.5) * AOP, AOP * 0.55, 0, 7); ax.fill(); }
    ax2.fillStyle = '#fff'; ax2.fillRect(0, 0, ac2.width, ac2.height);
    ax2.filter = `blur(${AOP * 0.55}px)`; ax2.drawImage(ac, 0, 0); ax2.filter = 'none';
  };
  paintAO();
  const tAO = hd.texture(ac2, { linear: true, repeat: false, flipY: false });
  // 1988 (atto 3): il gioco demolisce i lotti davanti a Pescara Centrale nuova: via palazzi, cordoli e ombre di contatto
  addEventListener('dv-1988', e => {
    for (const m of hd.demMeshes || []) m.visible = false;
    const dem = (e.detail && e.detail.demoliti) || [];
    for (const [x0, z0, x1, z1] of dem) for (const b of BUILD) if (!b.id && b.x0 >= x0 && b.x1 <= x1 && b.z0 >= z0 && b.z1 <= z1) b.gone = 1;
    if (hd.world && hd.world.bid) for (const b of BUILD) if (b.gone) for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) { hd.world.bid[z * W + x] = -1; if (hd.world.bht) hd.world.bht[z * W + x] = 0; }
    paintAO(); tAO.needsUpdate = true;
    // Ex Ponte Ferroviario: il piano è cemento, non le assi del molo → dettaglio "lastre" (come i marciapiedi)
    const pz = e.detail && e.detail.ponte;
    if (pz) { const d = tType.image.data; for (let z = pz.z0; z <= pz.z1; z++) for (let x = pz.x0; x <= pz.x1; x++) if (x >= 0 && z >= 0 && x < W && z < H) d[(z * W + x) * 4] = 1 * 32; tType.needsUpdate = true; }
  });

  /* ---------- materiale del suolo ---------- */
  const gmap = ground.material.map;
  gmap.encoding = THREE.sRGBEncoding; gmap.anisotropy = hd.maxAniso; gmap.needsUpdate = true;
  const GU = { tType: { value: tType }, tDet: { value: tDet }, tDetN: { value: tDetN }, tAO: { value: tAO }, uMap: { value: new THREE.Vector2(W, H) } };
  const mkGround = (detail, useAO, useN) => {
    const gm = new THREE.MeshStandardMaterial({ map: gmap, roughness: 0.9, metalness: 0 });
  hd.patch(gm, sh => {
    Object.assign(sh.uniforms, GU);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vHdXZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHdXZ = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vHdXZ;\nuniform sampler2D tType, tDet, tDetN, tAO;\nuniform vec2 uMap;\nfloat hdHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }')
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec4 hdDet = vec4( 0.5, 0.5, 0.5, 0.9 ); vec3 hdN = vec3( 0.0, 0.0, 1.0 );
        ${detail ? `{
          vec4 hdT = texture2D( tType, ( floor( vHdXZ ) + 0.5 ) / uMap );
          float hdId = floor( hdT.r * 255.0 / 32.0 + 0.5 );
          vec2 hdCell = vec2( mod( hdId, 4.0 ), floor( hdId / 4.0 ) );
          vec2 hdU = vHdXZ * 2.0, hdC = floor( hdU ), hdF = fract( hdU );
          float h1 = hdHash( hdC ), h2 = hdHash( hdC + 17.3 ), h3 = hdHash( hdC + 41.9 );
          if ( h1 > 0.5 ) hdF.x = 1.0 - hdF.x; if ( h2 > 0.5 ) hdF.y = 1.0 - hdF.y;
          hdF = clamp( hdF, 0.002, 0.998 );
          vec2 hdA = ( hdCell + hdF ) * vec2( 0.25, 0.5 );
          vec2 hdDx = dFdx( hdU ) * vec2( 0.25, 0.5 ), hdDy = dFdy( hdU ) * vec2( 0.25, 0.5 );
          hdDet = textureGrad( tDet, hdA, hdDx, hdDy );
          hdN = textureGrad( tDetN, hdA, hdDx, hdDy ).xyz * 2.0 - 1.0;
          if ( h1 > 0.5 ) hdN.x = -hdN.x; if ( h2 > 0.5 ) hdN.y = -hdN.y;
          float hdVar = hdId == 1.0 ? ( 0.93 + 0.14 * h3 ) : 1.0;
          diffuseColor.rgb *= ( 0.5 + hdDet.rgb ) * hdVar;
        }` : ''}
        ${useAO ? `float hdAO = texture2D( tAO, vHdXZ / uMap ).r;
        diffuseColor.rgb *= mix( 1.0, hdAO, 0.78 );` : ''}
        diffuseColor.rgb *= 0.86;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor, hdDet.a, 0.9 );')
      .replace('#include <normal_fragment_maps>', useN ? `#include <normal_fragment_maps>
        { vec3 hdNw = normalize( vec3( hdN.x * 0.9, 1.0, -hdN.y * 0.9 ) ); normal = normalize( ( viewMatrix * vec4( hdNw, 0.0 ) ).xyz ); }` : '#include <normal_fragment_maps>');
  }, 'hd-ground-' + detail + useAO + useN);
    return gm;
  };
  const detail = hd.cfg.detail && hd.gl2;
  const gm = mkGround(detail, true, true);
  hd.dbgGround = { mkGround, GU };
  ground.material = gm; ground.receiveShadow = true; ground.castShadow = false;

  // fuori città: prato con un po' di grana
  {
    const c = hd.canvas(256, 256), x = c.getContext('2d'), id = x.createImageData(256, 256), d = id.data;
    for (let y = 0; y < 256; y++) for (let xx = 0; xx < 256; xx++) { const i = (y * 256 + xx) * 4, n = nt(xx * 4, y * 2) * 0.6 + nt(xx >> 1, y >> 1) * 0.4; d[i] = 70 + n * 40; d[i + 1] = 92 + n * 46; d[i + 2] = 50 + n * 24; d[i + 3] = 255; }
    x.putImageData(id, 0, 0); const t = hd.texture(c); t.repeat.set(160, 160);
    outer.material = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }); outer.receiveShadow = true;
  }

  /* ---------- cordoli in pietra tra marciapiede e strada ---------- */
  const curbs = [];
  const road = t => t === 'R' || t === 'X';
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    const t = G[z][x]; if (t !== 'W' && t !== 'P') continue;
    if (road(T(x + 1, z))) curbs.push([x + 0.97, z + 0.5, 1]); if (road(T(x - 1, z))) curbs.push([x + 0.03, z + 0.5, 1]);
    if (road(T(x, z + 1))) curbs.push([x + 0.5, z + 0.97, 0]); if (road(T(x, z - 1))) curbs.push([x + 0.5, z + 0.03, 0]);
  }
  if (curbs.length) {
    const geo = new THREE.BoxGeometry(1.0, 0.05, 0.06); geo.translate(0, 0.025, 0);
    const cc = hd.col('#c2baa9');
    for (const [x, z, r] of curbs) hd.chunkGB('trim', x, z).add(geo, hd.mtx(x, 0, z, 0, r ? Math.PI / 2 : 0, 0), cc);
  }

  /* ---------- mare e fiume ---------- */
  const rip = (() => { // increspature ripetibili
    const S = 256, f = new Float32Array(S * S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) f[y * S + x] = hd.fbm(x / 32, y / 32, 8, 4) * 0.7 + hd.noise(x / 8, y / 8, 32) * 0.3;
    const c = hd.normalCanvas(f, S, S, 6, true), t = hd.texture(c, { linear: true }); return t;
  })();
  const WU = { tType: { value: tType }, tDist: { value: tDist }, tRip: { value: rip }, uMap: { value: new THREE.Vector2(W, H) }, uTime: { value: 0 }, uSun: { value: 1 } };
  hd.waterU = WU;
  const wm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.06, metalness: 0.0, envMapIntensity: 1.0 });
  hd.patch(wm, sh => {
    Object.assign(sh.uniforms, WU);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vHdXZ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHdXZ = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vHdXZ; uniform sampler2D tType, tDist, tRip; uniform vec2 uMap; uniform float uTime;
      float hdWave( vec2 p, vec2 d, float f, float a, float s, inout vec2 g ) { float ph = dot( p, d ) * f + uTime * s; g += d * f * a * cos( ph ); return a * sin( ph ); }`)
      .replace('#include <map_fragment>', `
        float hdRiver = 0.0, hdD = 0.0;
        vec2 hdM = vHdXZ / uMap;
        if ( vHdXZ.x >= uMap.x ) {
          ${ACT === 2 ? 'discard; // Monaco non ha il mare: oltre il bordo est solo prati' : ''}
          hdD = texture2D( tDist, vec2( ( uMap.x - 0.5 ) / uMap.x, clamp( hdM.y, 0.0, 1.0 ) ) ).r * 12.0 + ( vHdXZ.x - uMap.x );
        } else {
          vec2 hdTc = ( floor( vec2( clamp( vHdXZ.x, 0.0, uMap.x - 1.0 ), clamp( vHdXZ.y, 0.0, uMap.y - 1.0 ) ) ) + 0.5 ) / uMap;
          vec4 hdT = texture2D( tType, hdTc );
          if ( hdT.g < 0.5 || vHdXZ.x < 0.0 ) discard;
          vec4 hdDT = texture2D( tDist, vec2( hdM.x, clamp( hdM.y, 0.0, 1.0 ) ) );
          hdRiver = smoothstep( 0.0, 1.0, hdDT.g );
          hdD = hdDT.r * 12.0;
        }
        float hdS = max( hdD - 0.5, 0.0 );
        vec2 hdG = vec2( 0.0 );
        float hdCalm = mix( 1.0, 0.25, hdRiver );
        hdWave( vHdXZ, normalize( vec2( -1.0, 0.25 ) ), 0.55, 0.06 * hdCalm, 1.3, hdG );
        hdWave( vHdXZ, normalize( vec2( -1.0, -0.4 ) ), 0.9, 0.035 * hdCalm, 1.9, hdG );
        hdWave( vHdXZ, normalize( vec2( -0.6, 1.0 ) ), 1.7, 0.018 * hdCalm, 2.6, hdG );
        hdWave( vHdXZ, normalize( vec2( 0.3, -1.0 ) ), 2.9, 0.01, 3.4, hdG );
        vec2 hdFlow = mix( vec2( uTime * 0.02, uTime * 0.013 ), vec2( uTime * 0.09, 0.0 ), hdRiver );
        vec4 hdR1 = texture2D( tRip, vHdXZ * 0.32 + hdFlow );
        vec4 hdR2 = texture2D( tRip, vHdXZ * 0.83 - hdFlow * 1.7 + vec2( 0.31, 0.77 ) );
        vec2 hdRg = ( hdR1.xy - 0.5 + ( hdR2.xy - 0.5 ) * 0.7 ) * 0.55;
        vec3 hdNw = normalize( vec3( -hdG.x - hdRg.x, 1.0, -hdG.y - hdRg.y ) );
        vec3 hdShallow = vec3( 0.10, 0.42, 0.44 ), hdMid = vec3( 0.025, 0.17, 0.27 ), hdDeep = vec3( 0.008, 0.06, 0.14 );
        vec3 hdC = mix( hdShallow, hdMid, smoothstep( 0.0, 2.2, hdS ) );
        hdC = mix( hdC, hdDeep, smoothstep( 2.2, 10.0, hdS ) );
        hdC = mix( hdC, mix( vec3( 0.07, 0.17, 0.13 ), vec3( 0.025, 0.09, 0.09 ), smoothstep( 0.0, 1.2, hdS ) ), hdRiver );
        float hdNz = hdR1.z;
        float hdShore = smoothstep( 1.8, 0.0, hdS ) * ( 1.0 - hdRiver );
        float hdBand = smoothstep( 0.8, 0.96, fract( hdS * 0.85 + uTime * 0.16 + hdNz * 0.35 ) ) * hdShore;
        float hdEdge = smoothstep( 0.4, 0.0, hdS ) * mix( 1.0, 0.35, hdRiver );
        float hdFoam = clamp( hdBand * 0.85 + hdEdge, 0.0, 1.0 ) * ( 0.55 + 0.45 * smoothstep( 0.35, 0.7, hdNz ) );
        diffuseColor.rgb = mix( hdC, vec3( 0.82, 0.85, 0.84 ), hdFoam );`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( 0.05, 0.75, hdFoam );')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize( ( viewMatrix * vec4( normalize( mix( hdNw, vec3( 0.0, 1.0, 0.0 ), hdFoam * 0.7 ) ), 0.0 ) ).xyz );');
  }, 'hd-water');
  const wgeo = new THREE.PlaneGeometry(W + 220, H + 300); wgeo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(wgeo, wm); water.position.set((W + 220) / 2 - 20 + 0.0, 0.014, H / 2); water.receiveShadow = true; water.userData.hd = 1;
  scene.add(water); sea.visible = false;
  hd.water = water;
});
