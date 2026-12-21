/* Dino Volante HD — la villa di Dino (atto 3, in fondo al lungomare, oltre il bordo sud della mappa).
   Il gioco base la costruisce nel gruppo VILLA3D (userData.villa=1): qui si rifà in stile HD con le stesse misure.
   Restano del gioco: i globi dei lampioni (lampMat, già nella lista luci), il cartello VENDESI (villaVendesi),
   la sabbia e il mare oltre il bordo. Via il promontorio tondo: il terrazzamento ora poggia sul terreno.
   - terrazzamento con muro in pietra calcarea a conci, copertina in travertino, scala d'ingresso
   - prato all'inglese a strisce, siepi di bosso, vialetto e loggia in travertino
   - casa bianca a due piani: persiane verdi, finestre che di sera si accendono, cornicione, tetto a padiglione in coppi
   - loggia a colonne con terrazza e balaustra; piscina con bordo in travertino, acqua che si muove e luci subacquee
   - lettini e ombrellone, palme HD, cancello in ferro battuto e insegna VILLA VOLANTE */
HDX.safe('villa', () => {
  const hd = HDX;
  if (ACT !== 3 || typeof VILLA3D === 'undefined' || !VILLA3D || !hd.lmk) return;
  const { C, painter, wall, mesh, tbox, tgeo, roofGB, hipFaces, tilesBG } = hd.lmk;

  /* ---------- via la villa a blocchi del gioco (restano lampioni, VENDESI, sabbia e mare) ---------- */
  const keep = new Set();
  if (typeof villaVendesi !== 'undefined' && villaVendesi) villaVendesi.traverse(o => keep.add(o));
  VILLA3D.traverse(o => {
    if (!o.isMesh || keep.has(o)) return;
    if (o.material === lampMat) { if (o.position.z > 198.8 && o.position.z < 199.4) o.visible = false; return; } // i due globi che nel gioco base finiscono dentro la casa
    const g = o.geometry, pa = g && g.parameters;
    const isFlatBeyond = g && g.type === 'PlaneGeometry' && pa && ((pa.width === 5 && pa.height === 8) || (pa.width === 6.4 && pa.height === 40));
    if (isFlatBeyond) return; // sabbia e mare oltre il bordo
    o.visible = false;
  });
  hd.villaBase = VILLA3D;

  const yb = 0.95;                                   // quota del prato (come nel gioco)
  const TX0 = 54.8, TX1 = 66.4, TZ0 = 196.0, TZ1 = 202.6; // terrazzamento
  const SX0 = 58.55, SX1 = 60.45, SZ1 = 197.1;        // scala d'ingresso (incassata nel terrazzamento)
  const HX0 = 55.5, HX1 = 61.7, HZ0 = 198.0, HZ1 = 201.8, HH = 2.1; // la casa
  const PX0 = 62.05, PX1 = 65.95, PZ0 = 197.05, PZ1 = 201.35;       // la piscina (bordo)
  const TRAV = C('#ece4d2'), TRAV2 = C('#ddd3bf'), WHITE = C('#f6f1e6'), IRON = C('#26292b');
  const quadH = (gb, x0, z0, x1, z1, y, s) => gb.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], [x0 / s, -z1 / s, x1 / s, -z0 / s]);

  /* ---------- muro di contenimento in pietra ---------- */
  const stone = (() => {
    const p = painter(4, 1, 140); p.fill('#cbbd9f');
    const r = hd.rng(4242);
    for (let v = 0, row = 0; v < 1; v += 0.19, row++) for (let u = -(row % 2) * 0.2; u < 4; u += 0.32 + r() * 0.2) {
      const w = 0.28 + r() * 0.2, l = 0.82 + r() * 0.3, c = `rgb(${Math.round(196 * l)},${Math.round(182 * l)},${Math.round(150 * l)})`;
      p.rect(u + 0.015, v + 0.015, w, 0.16, c, 0.62 + r() * 0.12);
    }
    p.rect(0, 0, 4, 0.12, 'rgba(70,90,50,0.25)', null); p.grain(0.14);
    const m = p.material({ repeat: true, night: 0, rough: 0.95 }); return m;
  })();
  {
    const g = new hd.GB(), y0 = 0, y1 = yb, s = 4;
    const W = (side, a0, a1, c) => wall(g, side, a0, a1, c, y0, y1, [a0 / s, 0, a1 / s, 1]);
    W('n', TX0, SX0, TZ0); W('n', SX1, TX1, TZ0); W('s', TX0, TX1, TZ1); W('e', TZ0, TZ1, TX1); W('w', TZ0, TZ1, TX0);
    // fianchi della scala
    W('e', TZ0, SZ1, SX0); W('w', TZ0, SZ1, SX1);
    mesh(g, stone);
    // copertina in travertino sul bordo
    const o = 0.06, t = 0.07;
    tbox(TX0 - o, yb - 0.01, TZ0 - o, SX0, yb + t, TZ0 + 0.22, TRAV); tbox(SX1, yb - 0.01, TZ0 - o, TX1 + o, yb + t, TZ0 + 0.22, TRAV);
    tbox(TX0 - o, yb - 0.01, TZ1 - 0.22, TX1 + o, yb + t, TZ1 + o, TRAV);
    tbox(TX0 - o, yb - 0.01, TZ0, TX0 + 0.22, yb + t, TZ1, TRAV); tbox(TX1 - 0.22, yb - 0.01, TZ0, TX1 + o, yb + t, TZ1, TRAV);
    tbox(SX0 - 0.16, yb - 0.01, TZ0 - o, SX0, yb + 0.1, SZ1, TRAV); tbox(SX1, yb - 0.01, TZ0 - o, SX1 + 0.16, yb + 0.1, SZ1, TRAV);
    // gradini in travertino
    const n = 6, dz = (SZ1 - TZ0) / n, dy = yb / n;
    for (let k = 0; k < n; k++) tbox(SX0, 0, TZ0 + k * dz, SX1, (k + 1) * dy, SZ1, k % 2 ? TRAV : TRAV2);
    // il piazzale davanti al cancello: lastre di pietra
    const pv = new hd.GB(); quadH(pv, 57.6, 194.9, 61.4, 196.0, 0.02, 1.2); mesh(pv, (() => { const p = painter(1.2, 1.2, 160); p.fill('#bdb4a3'); p.blocks(0.3, 0.4, '#8f877a', 0.4); p.grain(0.1); return p.material({ repeat: true, night: 0, rough: 0.9 }); })(), false);
  }

  /* ---------- prato a strisce, vialetto, siepi ---------- */
  {
    const p = painter(2, 2, 120); p.fill('#5f9a45');
    for (let k = 0; k < 4; k++) p.rect(k * 0.5, 0, 0.25, 2, 'rgba(255,255,220,0.07)', null);
    p.grain(0.22);
    const lawn = p.material({ repeat: true, night: 0, rough: 1 });
    const g = new hd.GB(), y = yb + 0.004;
    quadH(g, TX0, TZ0, SX0, TZ1, y, 2); quadH(g, SX1, TZ0, TX1, TZ1, y, 2); quadH(g, SX0, SZ1, SX1, TZ1, y, 2);
    mesh(g, lawn, false);
    // vialetto e pavimento della loggia
    const tr = (() => { const q = painter(1, 1, 160); q.fill('#e9e0cc'); q.blocks(0.25, 0.5, '#c9bea8', 0.45); q.grain(0.06); return q.material({ repeat: true, night: 0, rough: 0.7 }); })();
    const t = new hd.GB();
    quadH(t, 58.95, SZ1 - 0.02, 60.05, HZ0, yb + 0.012, 1);
    quadH(t, HX0, 197.15, HX1, HZ0, yb + 0.014, 1);
    quadH(t, 61.85, 196.75, 66.15, 201.75, yb + 0.012, 1); // solarium della piscina
    quadH(t, 61.85, 201.75, 66.15, 202.45, yb + 0.012, 1);
    mesh(t, tr, false);
    // siepi di bosso lungo il bordo
    const hedge = new THREE.MeshStandardMaterial({ color: C('#2f5a28'), roughness: 1, vertexColors: true });
    hd.kindMat.villaHedge = hedge;
    const hc = [0.85, 1, 0.85], H2 = 0.34, th = 0.3;
    const hb = (x0, z0, x1, z1) => hd.chunkGB('villaHedge', (x0 + x1) / 2, (z0 + z1) / 2).box(x0, yb, z0, x1, yb + H2, z1, hc);
    hb(TX0 + 0.25, TZ0 + 0.25, TX0 + 0.25 + th, TZ1 - 0.25);            // ovest
    hb(TX0 + 0.25, TZ1 - 0.25 - th, 61.6, TZ1 - 0.25);                   // sud (fino al solarium)
    hb(TX0 + 0.25, TZ0 + 0.25, 57.9, TZ0 + 0.25 + th);                   // nord, a sinistra della scala
    // vasi di limoni ai lati della scala
    const pot = new THREE.CylinderGeometry(0.15, 0.11, 0.26, 12); pot.translate(0, 0.13, 0);
    const crown = new THREE.IcosahedronGeometry(0.22, 1); crown.translate(0, 0.55, 0);
    for (const x of [SX0 - 0.45, SX1 + 0.45]) { tgeo(pot, hd.mtx(x, yb, 196.45), C('#b5643c')); hd.chunkGB('villaHedge', x, 196.45).add(crown, hd.mtx(x, yb, 196.45), [0.75, 1.05, 0.6]); }
  }

  /* ---------- la casa ---------- */
  const shutters = '#3f6b4a', glass = '#2b3340', lights = ['#ffcf86', '#ffd9a0', null, '#ffc070', '#ffe0b0'];
  const facade = (len, wins, door) => {
    const p = painter(len, HH, 130); p.fill('#f4eee1');
    p.rect(0, 0, len, 0.16, '#e2d9c6', 0.55);                         // zoccolo
    p.rect(0, 1.02, len, 0.05, '#ebe3d2', 0.62);                      // marcapiano
    wins.forEach((u, k) => {
      for (const [v, hgt] of [[0.3, 0.55], [1.26, 0.55]]) {
        if (door && v < 1 && Math.abs(u - len / 2) < 0.01) {           // portone d'ingresso
          p.rect(u - 0.32, 0, 0.64, 0.86, '#e6dcc7', 0.7); p.rect(u - 0.24, 0.02, 0.48, 0.78, '#5b3a22', 0.35, '#ffcf86');
          p.rect(u - 0.01, 0.02, 0.02, 0.78, '#3d2716', 0.3); continue;
        }
        p.rect(u - 0.2, v - 0.04, 0.4, hgt + 0.08, '#e9e1cf', 0.68);   // cornice
        p.rect(u - 0.14, v, 0.28, hgt, glass, 0.3, lights[(k + Math.round(v)) % 5]);
        p.rect(u - 0.006, v, 0.012, hgt, '#e9e1cf', 0.5); p.rect(u - 0.14, v + hgt * 0.62, 0.28, 0.012, '#e9e1cf', 0.5);
        for (const s of [-1, 1]) {                                     // persiane aperte
          const x0 = s < 0 ? u - 0.31 : u + 0.17; p.rect(x0, v, 0.14, hgt, shutters, 0.62);
          for (let y = v + 0.03; y < v + hgt; y += 0.05) p.rect(x0 + 0.01, y, 0.12, 0.012, '#335a3e', 0.5);
        }
        p.rect(u - 0.18, v - 0.06, 0.36, 0.03, '#ddd3be', 0.7);        // davanzale
      }
    });
    p.grain(0.035); return p.material({ night: 1.7, rough: 0.9 });
  };
  {
    const hx = (HX0 + HX1) / 2, L = HX1 - HX0, D = HZ1 - HZ0, y0 = yb, y1 = yb + HH;
    const xs = [hx - 2, hx, hx + 2].map(x => x - HX0);
    const N = facade(L, xs, true), S = facade(L, xs, false), E = facade(D, [D / 2], false), Wm = facade(D, [D / 2], false);
    for (const [side, a0, a1, c, m] of [['n', HX0, HX1, HZ0, N], ['s', HX0, HX1, HZ1, S], ['e', HZ0, HZ1, HX1, E], ['w', HZ0, HZ1, HX0, Wm]]) {
      const g = new hd.GB(); wall(g, side, a0, a1, c, y0, y1, [0, 0, 1, 1]); mesh(g, m);
    }
    // cornicione e gronda
    tbox(HX0 - 0.08, y1 - 0.08, HZ0 - 0.08, HX1 + 0.08, y1 + 0.02, HZ1 + 0.08, WHITE);
    // tetto a padiglione in coppi
    const o = 0.22, X0 = HX0 - o, X1 = HX1 + o, Z0 = HZ0 - o, Z1 = HZ1 + o, w = X1 - X0, d = Z1 - Z0;
    const ppu = Math.round(90 * hd.cfg.atlas), cw = Math.min(2048, Math.round(w * ppu)), ch = Math.min(2048, Math.round(d * ppu));
    const c = hd.canvas(cw, ch); tilesBG('#f0d8c8')(c.getContext('2d'), cw, ch, w);
    const rm = new THREE.MeshStandardMaterial({ map: hd.texture(c, { repeat: false }), roughness: 0.78 });
    rm.map.wrapS = rm.map.wrapT = THREE.ClampToEdgeWrapping;
    mesh(roofGB(hipFaces(X0, Z0, X1, Z1, y1 + 0.02, 1.05), X0, Z0, X1, Z1), rm);
    // sotto la gronda
    const sg = new hd.GB(); sg.quad([X0, y1 + 0.02, Z0], [X1, y1 + 0.02, Z0], [X1, y1 + 0.02, Z1], [X0, y1 + 0.02, Z1], [0, -1, 0], [0, 0, 1, 1]);
    mesh(sg, new THREE.MeshStandardMaterial({ color: C('#d9cdb4'), roughness: 0.9 }), false);
    // comignoli
    for (const [x, z] of [[hx - 1.6, (HZ0 + HZ1) / 2 + 0.3], [hx + 1.9, (HZ0 + HZ1) / 2 - 0.2]]) {
      tbox(x - 0.13, y1 + 0.5, z - 0.13, x + 0.13, y1 + 1.35, z + 0.13, WHITE);
      tbox(x - 0.17, y1 + 1.35, z - 0.17, x + 0.17, y1 + 1.42, z + 0.17, C('#b46a46'));
    }
  }

  /* ---------- loggia a colonne con terrazza ---------- */
  {
    const zc = 197.3, ys = yb + 1.48;
    for (const x of [55.62, 56.95, 58.1, 60.95, 61.58]) {
      tbox(x - 0.1, yb, zc - 0.1, x + 0.1, yb + 0.06, zc + 0.1, TRAV2);
      const col = new THREE.CylinderGeometry(0.065, 0.075, ys - yb - 0.12, 12); col.translate(0, (ys - yb - 0.12) / 2 + 0.06, 0); tgeo(col, hd.mtx(x, yb, zc), WHITE);
      tbox(x - 0.095, ys - 0.06, zc - 0.095, x + 0.095, ys, zc + 0.095, TRAV2);
    }
    tbox(HX0, ys, 197.15, HX1, ys + 0.14, HZ0, WHITE);                // solaio della loggia
    tbox(HX0 - 0.03, ys + 0.1, 197.12, HX1 + 0.03, ys + 0.16, 197.2, TRAV2);
    // balaustra della terrazza
    const bal = new THREE.CylinderGeometry(0.025, 0.035, 0.24, 8); bal.translate(0, 0.12, 0);
    for (let x = HX0 + 0.1; x <= HX1 - 0.1; x += 0.14) tgeo(bal, hd.mtx(x, ys + 0.14, 197.24), WHITE);
    for (let z = 197.38; z < HZ0; z += 0.14) for (const x of [HX0 + 0.06, HX1 - 0.06]) tgeo(bal, hd.mtx(x, ys + 0.14, z), WHITE);
    tbox(HX0, ys + 0.38, 197.17, HX1, ys + 0.43, 197.31, TRAV);
    tbox(HX0, ys + 0.38, 197.17, HX0 + 0.12, ys + 0.43, HZ0, TRAV); tbox(HX1 - 0.12, ys + 0.38, 197.17, HX1, ys + 0.43, HZ0, TRAV);
    // bouganville sulla colonna d'angolo
    const bg = new THREE.IcosahedronGeometry(0.2, 1);
    for (const [x, y, z, s] of [[55.62, yb + 1.25, 197.3, 1], [55.7, yb + 0.95, 197.32, 0.8], [61.58, yb + 1.3, 197.3, 0.9]]) hd.chunkGB('villaHedge', x, z).add(bg, hd.mtx(x, y, z, 0, 0, 0, s, s * 0.8, s), [1.5, 0.45, 0.95]);
  }

  /* ---------- piscina ---------- */
  {
    const yw = yb + 0.07, cp = 0.3;
    tbox(PX0, yb, PZ0, PX1, yb + 0.1, PZ0 + cp, TRAV); tbox(PX0, yb, PZ1 - cp, PX1, yb + 0.1, PZ1, TRAV);
    tbox(PX0, yb, PZ0 + cp, PX0 + cp, yb + 0.1, PZ1 - cp, TRAV); tbox(PX1 - cp, yb, PZ0 + cp, PX1, yb + 0.1, PZ1 - cp, TRAV);
    // acqua: colore che va col fondo a mosaico, onde che si muovono, luci subacquee di sera
    const hp = painter(2, 2, 100); hp.fill('#2aa8d8');
    const r = hd.rng(77);
    for (let k = 0; k < 90; k++) hp.circle(r() * 2, r() * 2, 0.05 + r() * 0.14, null, 0.5 + (r() - 0.5) * 0.35);
    for (let k = 0; k < 14; k++) hp.rect(0, k / 7, 2, 0.01, 'rgba(255,255,255,0.12)', null);
    const wm = hp.material({ repeat: true, night: 0, rough: 0.08 });
    wm.color = C('#ffffff'); wm.metalness = 0.05; wm.emissive = C('#45d2ff'); wm.emissiveMap = null; wm.normalScale = new THREE.Vector2(0.6, 0.6);
    const g = new hd.GB(); quadH(g, PX0 + cp, PZ0 + cp, PX1 - cp, PZ1 - cp, yw, 2); const water = mesh(g, wm, false);
    hd.onTick(() => { const t = hd.t || 0; if (wm.normalMap) wm.normalMap.offset.set(t * 0.03, t * 0.017); wm.emissiveIntensity = 0.03 + hd.night * 0.28; });
    if (water) water.renderOrder = 1;
    // scaletta
    for (const z of [PZ0 + 0.55, PZ0 + 0.85]) { const a = new THREE.TorusGeometry(0.12, 0.012, 6, 12, Math.PI); tgeo(a, hd.mtx(PX1 - 0.28, yb + 0.1, z, 0, Math.PI / 2, 0), C('#c9ced2')); }
  }

  /* ---------- lettini e ombrellone ---------- */
  {
    const frame = C('#f2efe8'), cush = [C('#2a62a8'), C('#f4f4f0')];
    for (const [k, x] of [[0, 62.7], [1, 63.6], [2, 64.5]].map(([k, x]) => [k, x])) {
      const z = 202.0;
      tbox(x - 0.22, yb, z - 0.5, x + 0.22, yb + 0.14, z + 0.5, frame);
      tbox(x - 0.2, yb + 0.14, z - 0.48, x + 0.2, yb + 0.18, z + 0.3, cush[k % 2]);
      const back = new THREE.BoxGeometry(0.4, 0.04, 0.36); tgeo(back, hd.mtx(x, yb + 0.28, z + 0.45, -0.75, 0, 0), cush[k % 2]);
    }
    const pole = new THREE.CylinderGeometry(0.02, 0.02, 1.25, 6); pole.translate(0, 0.62, 0); tgeo(pole, hd.mtx(65.5, yb, 202.0), C('#d9d4c8'));
    const um = new THREE.ConeGeometry(0.75, 0.32, 12, 1, true); um.translate(0, 1.2, 0);
    const ucol = []; const pa = um.attributes.position; for (let i = 0; i < pa.count; i++) { const a = Math.atan2(pa.getZ(i), pa.getX(i)), s = Math.floor((a + Math.PI) / (Math.PI * 2) * 12) % 2; ucol.push(...(s ? [0.95, 0.95, 0.92] : [0.16, 0.38, 0.66])); }
    um.setAttribute('color', new THREE.Float32BufferAttribute(ucol, 3));
    const umb = new THREE.Mesh(um, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide })); umb.position.set(65.5, yb, 202.0); umb.castShadow = true; umb.userData.hd = 1; scene.add(umb);
  }

  /* ---------- palme ---------- */
  if (hd.palm) [[55.4, 196.9], [55.6, 202.0], [66.0, 196.9], [66.1, 201.7], [61.9, 196.6]].forEach(([x, z], k) => hd.palm(x, z, 9001 + k * 37, yb, 0.92));

  /* ---------- cancello, pilastri, lampioncini e insegna ---------- */
  {
    for (const x of [58.25, 60.75]) {
      tbox(x - 0.23, 0, 195.32, x + 0.23, 1.22, 195.78, C('#d8ccb3'));
      tbox(x - 0.27, 1.22, 195.28, x + 0.27, 1.3, 195.82, TRAV);
      const base = new THREE.CylinderGeometry(0.06, 0.09, 0.1, 10); tgeo(base, hd.mtx(x, 1.3, 195.55), IRON);
    }
    // anta in ferro battuto: aste con le punte di lancia, traversi e riccioli
    const bar = new THREE.BoxGeometry(0.035, 1, 0.035), tip = new THREE.ConeGeometry(0.035, 0.1, 6);
    for (let i = 0; i < 7; i++) {
      const x = 58.65 + i * 0.3, h = 1.0 + Math.sin(i / 6 * Math.PI) * 0.18;
      tgeo(new THREE.BoxGeometry(0.035, h, 0.035), hd.mtx(x, h / 2, 195.55), IRON); tgeo(tip, hd.mtx(x, h + 0.05, 195.55), IRON);
    }
    for (const y of [0.18, 0.86]) tgeo(new THREE.BoxGeometry(2.05, 0.04, 0.04), hd.mtx(59.5, y, 195.55), IRON);
    const curl = new THREE.TorusGeometry(0.09, 0.012, 6, 14); for (let i = 0; i < 6; i++) tgeo(curl, hd.mtx(58.8 + i * 0.3, 0.52, 195.55), IRON);
    // lampioncini del vialetto: palo in ghisa sotto il globo del gioco
    for (const z of [196.6, 197.9]) for (const x of [58.3, 60.7]) {
      const pl = new THREE.CylinderGeometry(0.022, 0.035, 0.5, 8); pl.translate(0, 0.25, 0); tgeo(pl, hd.mtx(x, yb, z), IRON);
      const cap = new THREE.CylinderGeometry(0.05, 0.04, 0.04, 8); tgeo(cap, hd.mtx(x, yb + 0.5, z), IRON);
    }
    // insegna su un arco in ferro tra i pilastri
    const cv = hd.canvas(640, 128), g = cv.getContext('2d');
    const draw = () => {
      g.fillStyle = '#f3ecdc'; g.fillRect(0, 0, 640, 128); g.strokeStyle = '#b86a3e'; g.lineWidth = 10; g.strokeRect(6, 6, 628, 116);
      g.fillStyle = '#1d3f8a'; g.font = 'bold 66px Bungee, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('VILLA VOLANTE', 320, 68);
    };
    draw();
    const em = hd.canvas(640, 128), ge = em.getContext('2d'); const drawE = () => { ge.fillStyle = '#000'; ge.fillRect(0, 0, 640, 128); ge.fillStyle = '#fff'; ge.font = 'bold 66px Bungee, sans-serif'; ge.textAlign = 'center'; ge.textBaseline = 'middle'; ge.fillText('VILLA VOLANTE', 320, 68); }; drawE();
    const tm = hd.texture(cv, { repeat: false }), te = hd.texture(em, { repeat: false });
    const sm = new THREE.MeshStandardMaterial({ map: tm, emissiveMap: te, emissive: C('#ffd890'), emissiveIntensity: 0, roughness: 0.6 });
    document.fonts && document.fonts.ready.then(() => { draw(); drawE(); tm.needsUpdate = te.needsUpdate = true; });
    /* niente neon: di sera la illuminano i globi del cancello */
    const sg = new THREE.PlaneGeometry(2.6, 0.52), sign = new THREE.Mesh(sg, sm);
    sign.position.set(59.5, 1.7, 195.4); sign.rotation.x = -Math.PI / 2.6; /* come nel gioco: si legge dalla telecamera dall'alto */ sign.castShadow = true; sign.userData.hd = 1; scene.add(sign); hd.villaSign = sign;
    for (const x of [58.25, 60.75]) tgeo(new THREE.BoxGeometry(0.03, 0.42, 0.03), hd.mtx(x + (x < 59.5 ? 0.12 : -0.12), 1.5, 195.5), IRON);
    tgeo(new THREE.BoxGeometry(2.6, 0.03, 0.03), hd.mtx(59.5, 1.6, 195.5), IRON);
  }
  Object.assign(hd.kindOpt, { villaHedge: { cast: true } });
});
