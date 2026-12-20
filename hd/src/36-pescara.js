/* Dino Volante HD — altri luoghi di Pescara (atti 1 e 3), fatti su misura:
   - Chiesa del Sacro Cuore (piazza Sacro Cuore, verso la stazione): facciata in mattoni chiari con il grande
     arco e il rosone, portale ad arco, due pinnacoli, e il campanile a sinistra con l'orologio, la cella
     campanaria, il tamburo bianco con quattro guglie e la cuspide verde;
   - Palazzo di Città (il Comune), su piazza Italia e sul fiume: pianta a L in mattoni e travertino,
     con la Torre dell'Orologio all'angolo verso il ponte e il giardino nel cortile;
   - Palazzo del Governo (la Provincia): travertino, pilastri alti sulla piazza, le statue in cima e le bandiere. */
HDX.safe('luoghi di Pescara', () => {
  const hd = HDX; if (ACT === 2 || !hd.lmk) return;
  const { LMS, C, gray, painter, wall, mesh, tbox, tgeo, roofGB, labelRoof, killNear, hipFaces } = hd.lmk;
  const rgb = c => [c.r, c.g, c.b];
  const box4 = (x0, z0, x1, z1, y0, y1, mats) => {
    for (const [side, a0, a1, c] of [['s', x0, x1, z1], ['n', x0, x1, z0], ['e', z0, z1, x1], ['w', z0, z1, x0]]) {
      const m = mats[side]; if (!m) continue; const g = new hd.GB(); wall(g, side, a0, a1, c, y0, y1, [0, 0, 1, 1]); mesh(g, m);
    }
  };
  // tetto piano (terrazzo) con la scritta: facce in pianta, x0,z0 → x1,z1
  const flatRoof = (label, fx0, fz0, fx1, fz1, rects, y, area) => {
    const w = fx1 - fx0, d = fz1 - fz0;
    const m = hd.labelMaterial(label, w, d, { bg: (ctx, cw, ch) => { ctx.fillStyle = '#b7afa2'; ctx.fillRect(0, 0, cw, ch); ctx.fillStyle = 'rgba(0,0,0,0.07)'; const s = cw / w * 0.5; for (let x = 0; x < cw; x += s) ctx.fillRect(x, 0, 1.5, ch); for (let z = 0; z < ch; z += s) ctx.fillRect(0, z, cw, 1.5); }, normal: null, rough: 0.9, area });
    m.map.wrapS = m.map.wrapT = THREE.ClampToEdgeWrapping;
    return mesh(roofGB(rects.map(([a, b, c, e]) => [[a, y, b], [a, y, e], [c, y, e], [c, y, b]]), fx0, fz0, fx1, fz1), m);
  };
  const pinnacle = (x, y, z, s, col) => { // guglietta: fusto ottagonale + punta
    const f = new THREE.CylinderGeometry(s * 0.5, s * 0.55, s * 1.6, 8); f.translate(0, s * 0.8, 0); tgeo(f, hd.mtx(x, y, z), col);
    const p = new THREE.ConeGeometry(s * 0.55, s * 1.5, 8); p.translate(0, s * 0.75, 0); tgeo(p, hd.mtx(x, y + s * 1.6, z), col);
  };
  const cross = (x, y, z, s, col, rotY) => {
    tgeo(new THREE.BoxGeometry(0.035, s, 0.035), hd.mtx(x, y + s / 2, z), col);
    tgeo(new THREE.BoxGeometry(0.035, 0.035, s * 0.6), hd.mtx(x, y + s * 0.7, z, 0, rotY || 0, 0), col);
  };
  const windowLights = ['#ffcf86', '#ffd9a0', null, '#ffc070', null];

  /* ============================ SACRO CUORE ============================ */
  hd.safe('Sacro Cuore', () => {
    const L = LMS.chiesa; if (!L) return;
    const b = L.b, X0 = b.x0 + 0.02, X1 = b.x1 + 0.98, Z0 = b.z0 + 0.02, Z1 = b.z1 + 0.98;
    killNear(X0 - 0.5, Z0 - 0.5, X1 + 0.5, Z1 + 0.5, o => o.geometry && o.geometry.type === 'BoxGeometry' && o.position.y > 1);
    const BRICK = '#d6c19c', JOINT = '#c2ab84', TRAV = '#efe6d2', BR = C(BRICK), TR = C(TRAV);
    const TW = Math.min(1.3, (Z1 - Z0) * 0.27), fz0 = Z0 + TW + 0.05;     // campanile a nord-ovest, facciata a ovest
    const HS = 2.15, HN = 2.75, HG = 3.95;                                 // fianchi, navata, punta del timpano
    const FW = Z1 - fz0, NW = FW * 0.5, nz0 = fz0 + (FW - NW) / 2, nz1 = nz0 + NW; // navata centrale
    const brick = (wu, hu, ppu) => { const p = painter(wu, hu, ppu || 120); p.fill(BRICK); p.blocks(0.05, 0.16, JOINT, 0.46); return p; };
    // ---------- facciata (lato ovest, guardando verso est: a sinistra il nord) ----------
    const pf = brick(FW, HG, 150), cu = FW / 2, a0 = (FW - NW) / 2;
    // colonnine binate che salgono ai lati della navata e agli spigoli
    for (const u of [a0, a0 + NW - 0.16, 0.02, FW - 0.18]) { pf.rect(u, 0, 0.07, u < 0.1 || u > FW - 0.2 ? HS : HN + 0.1, '#e3d4b6', 0.7); pf.rect(u + 0.09, 0, 0.07, u < 0.1 || u > FW - 0.2 ? HS : HN + 0.1, '#e3d4b6', 0.7); }
    // cornice ad archetti sotto i tetti
    pf.rect(0, HS - 0.1, FW, 0.08, TRAV, 0.72); pf.rect(a0, HN, NW, 0.1, TRAV, 0.72);
    // il grande arco col rosone
    pf.arch(cu - NW * 0.4, 1.45, NW * 0.8, 1.2, '#cdb790', 0.62); pf.arch(cu - NW * 0.34, 1.5, NW * 0.68, 1.1, BRICK, 0.55);
    pf.circle(cu, 2.1, NW * 0.22, TRAV, 0.75); pf.circle(cu, 2.1, NW * 0.18, '#2d3036', 0.3, '#ffcf86');
    { const g = pf.g; g.strokeStyle = TRAV; g.lineWidth = Math.max(1, pf.S * 0.018); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.beginPath(); g.moveTo(pf.X(cu), pf.Y(2.1)); g.lineTo(pf.X(cu + Math.cos(a) * NW * 0.18), pf.Y(2.1 + Math.sin(a) * NW * 0.18)); g.stroke(); } pf.circle(cu, 2.1, NW * 0.05, TRAV, 0.75); }
    // croci in rilievo nel timpano
    for (const [u, v, s] of [[cu, 3.25, 0.14], [cu - NW * 0.3, 2.9, 0.08], [cu + NW * 0.3, 2.9, 0.08]]) { pf.rect(u - s * 0.2, v - s, s * 0.4, s * 2, '#c4ad86', 0.66); pf.rect(u - s, v - s * 0.2, s * 2, s * 0.4, '#c4ad86', 0.66); }
    // portale ad arco con lo stipite lavorato e il portone di legno
    pf.arch(cu - 0.34, 0, 0.68, 1.22, TRAV, 0.74); pf.arch(cu - 0.25, 0, 0.5, 1.08, '#cdb790', 0.66);
    pf.rect(cu - 0.2, 0, 0.4, 0.82, '#6b4426', 0.45, '#5a3510'); pf.arch(cu - 0.2, 0.8, 0.4, 0.26, '#c9a94c', 0.5); // lunetta a mosaico
    pf.rect(cu - 0.006, 0, 0.012, 0.82, '#4a2e18', 0.4);
    // finestre gotiche bifore ai lati
    for (const u of [a0 / 2, FW - a0 / 2]) { pf.arch(u - 0.2, 0.55, 0.4, 0.95, '#e3d4b6', 0.7); pf.arch(u - 0.16, 0.58, 0.32, 0.88, '#2d3036', 0.3, '#ffcf86'); pf.rect(u - 0.006, 0.58, 0.012, 0.7, '#e3d4b6', 0.6); }
    pf.rect(0, 0, FW, 0.12, '#bfb6a6', 0.6); // zoccolo
    pf.grain(0.07);
    // sagoma: fianchi con gli spioventi, timpano centrale a punta
    pf.hole(g => {
      g.beginPath(); g.moveTo(0, 0); g.lineTo(pf.X(0), pf.Y(HS)); g.lineTo(pf.X(a0), pf.Y(HS + 0.45)); g.lineTo(pf.X(a0), pf.Y(HN + 0.1)); g.lineTo(pf.X(cu), pf.Y(HG)); g.lineTo(pf.X(a0 + NW), pf.Y(HN + 0.1)); g.lineTo(pf.X(a0 + NW), pf.Y(HS + 0.45)); g.lineTo(pf.X(FW), pf.Y(HS)); g.lineTo(pf.W, 0); g.closePath(); g.fill();
    });
    const gf = new hd.GB(); wall(gf, 'w', fz0, Z1, X0, 0, HG, [0, 0, 1, 1]); mesh(gf, pf.material({ night: 1.5, alpha: true }));
    // pinnacoli in cima alle colonne della navata, croce in punta
    for (const z of [nz0 + 0.08, nz1 - 0.08]) pinnacle(X0 + 0.06, HN + 0.1, z, 0.12, BR);
    cross(X0 + 0.04, HG, (nz0 + nz1) / 2, 0.42, C('#3a3a3a'));
    // ---------- fianchi e abside ----------
    const side = (len) => {
      const p = brick(len, HS); const n = Math.max(2, Math.round(len / 0.9));
      for (let k = 0; k < n; k++) { const u = (k + 0.5) * len / n; p.arch(u - 0.13, 0.6, 0.26, 0.95, '#e3d4b6', 0.7); p.arch(u - 0.1, 0.63, 0.2, 0.88, '#2d3036', 0.3, '#ffcf86'); }
      p.rect(0, HS - 0.1, len, 0.08, TRAV, 0.72); p.grain(0.07); return p.material({ night: 1.3 });
    };
    const len = X1 - X0;
    box4(X0, fz0, X1, Z1, 0, HS, { n: side(len), s: side(len), e: side(FW) });
    // cleristorio della navata, più alto
    const clere = (l) => { const p = brick(l, HN - HS + 0.02); const n = Math.max(2, Math.round(l / 0.8)); for (let k = 0; k < n; k++) p.circle((k + 0.5) * l / n, (HN - HS) / 2, 0.1, '#2d3036', 0.3, '#ffcf86'); p.grain(0.07); return p.material({ night: 1.2 }); };
    box4(X0 + 0.05, nz0, X1 - 0.05, nz1, HS - 0.02, HN, { n: clere(len - 0.1), s: clere(len - 0.1) });
    // tetti: navalata a capanna e spioventi dei fianchi (coppi), scritta sulla navata
    const yr = HN + NW * 0.42, zm = (nz0 + nz1) / 2, O = 0.06;
    labelRoof(b.label, b.x0, b.z0, b.x1 + 1, b.z1 + 1, [
      [[X0 + 0.02, HN, nz0 - O], [X0 + 0.02, yr, zm], [X1 + O, yr, zm], [X1 + O, HN, nz0 - O]],
      [[X0 + 0.02, yr, zm], [X0 + 0.02, HN, nz1 + O], [X1 + O, HN, nz1 + O], [X1 + O, yr, zm]],
      [[X0 + 0.02, HS, fz0 - O], [X0 + 0.02, HS + 0.45, nz0], [X1 + O, HS + 0.45, nz0], [X1 + O, HS, fz0 - O]],
      [[X0 + 0.02, HS + 0.45, nz1], [X0 + 0.02, HS, Z1 + O], [X1 + O, HS, Z1 + O], [X1 + O, HS + 0.45, nz1]]
    ], 'rgb(190,122,96)', [0.05, 0.25, 0.95, 0.8]);
    // ---------- campanile ----------
    const tx0 = X0 - 0.05, tx1 = tx0 + TW, tz0 = Z0, tz1 = Z0 + TW, SH = 5.0, tcx = (tx0 + tx1) / 2, tcz = (tz0 + tz1) / 2;
    const pt = brick(TW, SH, 110);
    for (const u of [0, TW - 0.12]) pt.rect(u, 0, 0.12, SH, TRAV, 0.72);             // spigoli in pietra bianca
    for (const v of [1.4, 3.25, SH - 0.12]) pt.rect(0, v, TW, 0.1, TRAV, 0.72);       // marcapiani
    pt.arch(TW / 2 - 0.07, 1.8, 0.14, 0.55, '#2d3036', 0.3, '#ffcf86');              // finestrella
    pt.rect(TW / 2 - 0.27, 2.55, 0.54, 0.54, TRAV, 0.74); pt.circle(TW / 2, 2.82, 0.21, '#f6f2ea', 0.76, '#fff3d0');
    { const g = pt.g; g.strokeStyle = '#222'; g.lineWidth = Math.max(1, pt.S * 0.02); g.beginPath(); g.moveTo(pt.X(TW / 2), pt.Y(2.82)); g.lineTo(pt.X(TW / 2), pt.Y(2.98)); g.moveTo(pt.X(TW / 2), pt.Y(2.82)); g.lineTo(pt.X(TW / 2 + 0.11), pt.Y(2.78)); g.stroke(); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.fillStyle = '#333'; g.fillRect(pt.X(TW / 2 + Math.cos(a) * 0.17) - 1, pt.Y(2.82 + Math.sin(a) * 0.17) - 1, 2, 2); } }
    pt.arch(TW / 2 - 0.26, 3.5, 0.52, 1.15, TRAV, 0.74); pt.arch(TW / 2 - 0.2, 3.55, 0.4, 1.05, '#1e1f22', 0.25);   // cella campanaria
    pt.circle(TW / 2, 3.95, 0.12, '#6d5a2c', 0.4); // la campana
    pt.grain(0.07);
    const tm = pt.material({ night: 1.1 });
    box4(tx0, tz0, tx1, tz1, 0, SH, { n: tm, s: tm, e: tm, w: tm });
    tbox(tx0 - 0.05, SH, tz0 - 0.05, tx1 + 0.05, SH + 0.12, tz1 + 0.05, TR);
    // tamburo bianco con gli archetti, quattro guglie agli angoli, cuspide verde e croce
    const dr = TW * 0.36, drum = new THREE.CylinderGeometry(dr, dr, 0.75, 8); drum.translate(0, 0.375, 0);
    tgeo(drum, hd.mtx(tcx, SH + 0.12, tcz, 0, Math.PI / 8, 0), TR);
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * Math.PI * 2; tbox(tcx + Math.cos(a) * dr - 0.04, SH + 0.3, tcz + Math.sin(a) * dr - 0.04, tcx + Math.cos(a) * dr + 0.04, SH + 0.7, tcz + Math.sin(a) * dr + 0.04, C('#2a2b2e')); }
    tgeo(new THREE.CylinderGeometry(dr * 1.12, dr * 1.12, 0.06, 8), hd.mtx(tcx, SH + 0.87, tcz, 0, Math.PI / 8, 0), TR);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pinnacle(tcx + dx * (TW / 2 - 0.1), SH + 0.12, tcz + dz * (TW / 2 - 0.1), 0.11, TR);
    const sp = new THREE.ConeGeometry(dr * 0.95, 1.1, 8); sp.translate(0, 0.55, 0); tgeo(sp, hd.mtx(tcx, SH + 0.9, tcz, 0, Math.PI / 8, 0), C('#8fc2a5'));
    cross(tcx, SH + 2.0, tcz, 0.32, C('#3a3a3a'), Math.PI / 2);
    // piazza: lampioni a doppio braccio e aiuole davanti alla facciata
    for (const z of [fz0 + 0.3, Z1 - 0.3]) tbox(X0 - 1.6, 0, z - 0.25, X0 - 0.5, 0.16, z + 0.25, C('#4f7d3e'));
  });

  /* ============================ PALAZZO DI CITTÀ ============================ */
  // dalla foto: piano terra e ultimo piano in travertino bianco, fascia centrale in mattoni rossi con le finestre
  // incorniciate; padiglioni d'angolo in mattoni con le lesene e i rilievi; torre in mattoni con gli spigoli in
  // travertino, il grande arco alla base, la finestra a tre luci, gli orologi senza quadrante e il belvedere bianco
  hd.safe('Comune', () => {
    const L = LMS.comune; if (!L) return;
    const b = L.b, X0 = b.x0 + 0.02, X1 = b.x1 + 0.98, Z0 = b.z0 + 0.02, Z1 = b.z1 + 0.98;
    const H = 3.0, WW = Math.min(2.8, (X1 - X0) * 0.32), SW = Math.min(2.6, (Z1 - Z0) * 0.34);   // ala sul corso (ovest) e ala sul fiume (sud)
    const wx1 = X0 + WW, sz0 = Z1 - SW;
    const BRICK = '#b04a33', JOINT = '#953c29', TRAV = '#ece6d8', TR = C(TRAV);
    const G0 = 0.95, B1 = 2.05;      // fine del piano terra in travertino, fine della fascia in mattoni
    const facade = (len, door) => {
      const p = painter(len, H, 120); p.fill(TRAV); p.blocks(0.24, 0.6, '#dcd4c3', 0.5);
      p.rect(0, G0, len, B1 - G0, BRICK, 0.5);
      p.rect(0, G0 - 0.05, len, 0.07, '#f6f2ea', 0.74); p.rect(0, B1, len, 0.08, '#f6f2ea', 0.74); p.rect(0, H - 0.24, len, 0.24, '#f6f2ea', 0.78);
      // padiglioni d'angolo in mattoni con le lesene bianche e i rilievi
      const pw = Math.min(0.9, len * 0.14);
      for (const a of [0, len - pw]) { p.rect(a, G0, pw, H - G0 - 0.24, BRICK, 0.5); for (const u of [a + 0.08, a + pw / 2 - 0.03, a + pw - 0.14]) p.rect(u, G0, 0.06, H - G0 - 0.24, TRAV, 0.7); for (const u of [a + 0.2, a + pw / 2 + 0.1]) p.rect(u, G0 + 0.9, 0.12, 0.5, '#e2dccd', 0.68); }
      const n = Math.max(3, Math.round((len - 2 * pw) / 0.42));
      for (let k = 0; k < n; k++) {
        const u = pw + (k + 0.5) * (len - 2 * pw) / n, big = door && Math.abs(u - len / 2) < (len - 2 * pw) / n * 0.8;
        if (big) { p.rect(u - 0.18, 0, 0.36, 0.8, '#4a3220', 0.35, '#ffcf86'); p.rect(u - 0.22, 0.8, 0.44, 0.06, '#f6f2ea', 0.74); }
        else p.rect(u - 0.09, 0.25, 0.18, 0.45, '#2d3036', 0.3, windowLights[k % 5]);
        p.rect(u - 0.12, 1.2, 0.24, 0.62, '#f6f2ea', 0.72); p.rect(u - 0.09, 1.24, 0.18, 0.54, '#2d3036', 0.3, windowLights[(k + 2) % 5]);
        p.rect(u - 0.08, 2.3, 0.16, 0.36, '#2d3036', 0.3, windowLights[(k + 4) % 5]);
      }
      p.grain(0.05); return p.material({ night: 1.6 });
    };
    // ala sul corso (facciata sulla piazza a ovest) e ala sul fiume (verso il lungofiume a sud)
    box4(X0, Z0, wx1, Z1, 0, H, { w: facade(Z1 - Z0, true), n: facade(WW, false), e: facade(sz0 - Z0, false) });
    box4(wx1, sz0, X1, Z1, 0, H, { s: facade(X1 - wx1, true), e: facade(SW, false), n: facade(X1 - wx1, false) });
    tbox(X0 - 0.06, H - 0.06, Z0 - 0.06, wx1 + 0.06, H + 0.12, Z1 + 0.06, TR); tbox(wx1, H - 0.06, sz0 - 0.06, X1 + 0.06, H + 0.12, Z1 + 0.06, TR);
    flatRoof(b.label, b.x0, b.z0, b.x1 + 1, b.z1 + 1, [[X0, Z0, wx1, sz0], [X0, sz0, X1, Z1]], H + 0.13, [0.3, 0.7, 0.95, 0.97]);
    // la Torre dell'Orologio all'angolo verso il ponte (sud-ovest)
    const TWr = 1.25, tx0 = X0 - 0.25, tz1 = Z1 + 0.25, tx1 = tx0 + TWr, tz0 = tz1 - TWr, TH = 6.6, tcx = (tx0 + tx1) / 2, tcz = (tz0 + tz1) / 2;
    const tower = () => {
      const pt = painter(TWr, TH, 110); pt.fill(BRICK); pt.blocks(0.05, 0.16, JOINT, 0.46);
      for (const u of [0, TWr - 0.17]) pt.rect(u, 0, 0.17, TH, TRAV, 0.72);           // spigoli in travertino
      pt.rect(0, 0, TWr, 1.75, TRAV, 0.66); for (let v = 0.25; v < 1.75; v += 0.25) pt.rect(0, v, TWr, 0.012, '#dcd4c3', 0.5);
      pt.arch(TWr / 2 - 0.3, 0, 0.6, 1.3, '#d9d2c2', 0.6); pt.arch(TWr / 2 - 0.25, 0, 0.5, 1.22, '#3a3530', 0.3, '#ffcf86');  // il grande arco
      pt.rect(TWr / 2 - 0.36, 1.45, 0.72, 0.22, '#e2dccd', 0.68); for (let k = 0; k < 4; k++) pt.rect(TWr / 2 - 0.3, 1.49 + k * 0.045, 0.6, 0.015, '#8a7a5a', 0.6); // la lapide
      pt.rect(TWr / 2 - 0.3, 3.0, 0.6, 1.3, '#f6f2ea', 0.74); for (let k = 0; k < 3; k++) pt.rect(TWr / 2 - 0.25 + k * 0.17, 3.05, 0.13, 1.2, '#2d3036', 0.3, '#ffcf86'); // finestra a tre luci
      const cy = 5.5, cr = 0.32; // orologio: solo tacche e lancette sul mattone
      { const g = pt.g; g.fillStyle = '#f6f2ea'; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, r0 = cr * (k % 3 ? 0.86 : 0.78); g.save(); g.translate(pt.X(TWr / 2 + Math.cos(a) * cr * 0.92), pt.Y(cy + Math.sin(a) * cr * 0.92)); g.rotate(-a); g.fillRect(-pt.S * (cr - r0) / 2, -pt.S * 0.012, pt.S * (cr - r0), pt.S * 0.024); g.restore(); }
        g.strokeStyle = '#f6f2ea'; g.lineWidth = Math.max(1, pt.S * 0.03); g.beginPath(); g.moveTo(pt.X(TWr / 2), pt.Y(cy)); g.lineTo(pt.X(TWr / 2), pt.Y(cy + cr * 0.75)); g.moveTo(pt.X(TWr / 2), pt.Y(cy)); g.lineTo(pt.X(TWr / 2 + cr * 0.5), pt.Y(cy - cr * 0.15)); g.stroke();
        pt.ge.fillStyle = '#5a4a30'; pt.ge.beginPath(); pt.ge.arc(pt.X(TWr / 2), pt.Y(cy), cr * pt.S, 0, 7); pt.ge.fill(); }
      pt.rect(0, TH - 0.14, TWr, 0.14, '#f6f2ea', 0.78);
      pt.grain(0.05); return pt.material({ night: 1.1 });
    };
    const tm = tower();
    box4(tx0, tz0, tx1, tz1, 0, TH, { n: tm, s: tm, e: tm, w: tm });
    tbox(tx0 - 0.07, TH, tz0 - 0.07, tx1 + 0.07, TH + 0.1, tz1 + 0.07, TR);                       // cornicione
    for (let k = 0; k <= 8; k++) { const t = k / 8; for (const [a, c] of [[tx0 - 0.05 + t * (TWr + 0.1), tz0 - 0.05], [tx0 - 0.05 + t * (TWr + 0.1), tz1 + 0.05]]) tbox(a - 0.015, TH + 0.1, c - 0.015, a + 0.015, TH + 0.3, c + 0.015, TR); for (const [a, c] of [[tx0 - 0.05, tz0 - 0.05 + t * (TWr + 0.1)], [tx1 + 0.05, tz0 - 0.05 + t * (TWr + 0.1)]]) tbox(a - 0.015, TH + 0.1, c - 0.015, a + 0.015, TH + 0.3, c + 0.015, TR); }
    tbox(tx0 - 0.06, TH + 0.3, tz0 - 0.06, tx1 + 0.06, TH + 0.34, tz0 - 0.03, TR); tbox(tx0 - 0.06, TH + 0.3, tz1 + 0.03, tx1 + 0.06, TH + 0.34, tz1 + 0.06, TR);
    tbox(tx0 - 0.06, TH + 0.3, tz0 - 0.06, tx0 - 0.03, TH + 0.34, tz1 + 0.06, TR); tbox(tx1 + 0.03, TH + 0.3, tz0 - 0.06, tx1 + 0.06, TH + 0.34, tz1 + 0.06, TR);   // balaustra
    // belvedere bianco con le arcate in cima
    const bw = TWr * 0.78, bx0 = tcx - bw / 2, bz0 = tcz - bw / 2, BH = 0.75;
    const pb = painter(bw, BH, 140); pb.fill('#f2ede2');
    for (let k = 0; k < 3; k++) pb.arch(0.08 + k * (bw - 0.16) / 3 + 0.03, 0.08, (bw - 0.16) / 3 - 0.06, 0.5, '#26272b', 0.25);
    pb.rect(0, BH - 0.1, bw, 0.1, '#faf7f0', 0.8); pb.grain(0.04);
    const bm = pb.material({ night: 0.6 });
    box4(bx0, bz0, bx0 + bw, bz0 + bw, TH + 0.1, TH + 0.1 + BH, { n: bm, s: bm, e: bm, w: bm });
    tbox(bx0 - 0.05, TH + 0.1 + BH, bz0 - 0.05, bx0 + bw + 0.05, TH + 0.18 + BH, bz0 + bw + 0.05, TR);
    const ft = TH + 0.18 + BH;                                                                     // asta e tricolore
    tgeo(new THREE.CylinderGeometry(0.012, 0.016, 1.1, 6), hd.mtx(tcx, ft + 0.55, tcz), C('#777'));
    for (let k = 0; k < 3; k++) tgeo(new THREE.PlaneGeometry(0.14, 0.28), hd.mtx(tcx + 0.08 + k * 0.14, ft + 0.92, tcz), C(['#1f8a4c', '#f4f4f0', '#c8323a'][k]));
    // pini marittimi intorno e nel cortile
    const rng = hd.rng(1935), crown = new THREE.SphereGeometry(0.5, 12, 6), trunk = new THREE.CylinderGeometry(0.035, 0.055, 1, 6);
    const pine = (x, z, s, lean) => {
      tgeo(trunk, hd.mtx(x, 0.55 * s, z, lean, rng() * 3, 0, s, 1.1 * s, s), C('#5a4330'));
      const tx = x + Math.sin(lean) * 0.5 * s;
      tgeo(crown, hd.mtx(tx, 1.15 * s, z, 0, rng() * 3, 0, 1.5 * s, 0.42 * s, 1.3 * s), C(rng() < 0.5 ? '#3d6a34' : '#47773a'));
    };
    tbox(wx1 + 0.1, 0, Z0 + 0.1, X1 - 0.1, 0.05, sz0 - 0.1, C('#5f8a45'));
    for (let k = 0; k < 6; k++) pine(wx1 + 0.7 + rng() * (X1 - wx1 - 1.4), Z0 + 0.7 + rng() * (sz0 - Z0 - 1.4), 1 + rng() * 0.4, (rng() - 0.5) * 0.4);
    for (let x = tx1 + 0.5; x < X1 - 0.3; x += 1.2) pine(x, Z1 + 0.22, 0.85 + rng() * 0.25, (rng() - 0.5) * 0.5); // sul marciapiede verso il fiume
  });

  /* ============================ LA VECCHIA STAZIONE (1863-1988) ============================ */
  // dalle cartoline: corpo centrale a tre piani color crema con gli spigoli bugnati, tre arcate al piano terra,
  // finestre col timpano, l'orologio sul tetto; dietro l'ala bassa ad arcate; sul binario la pensilina in ghisa
  hd.safe('Vecchia stazione', () => {
    const L = LMS.stazione; if (!L) return;
    const b = L.b, X0 = b.x0 + 0.02, X1 = b.x1 + 0.98, Z0 = b.z0 + 0.02, Z1 = b.z1 + 0.98, W = X1 - X0;
    const CREAM = '#eadfc2', RUST = '#dccfac', TRIM = '#f6f1e4', TR = C(TRIM);
    const H = 2.9, HW = 1.45, cz0 = Z1 - Math.min(3.6, (Z1 - Z0) * 0.45);   // corpo centrale a sud (sul piazzale), ala bassa dietro
    const front = (len, main) => {
      const p = painter(len, H, 130); p.fill(CREAM);
      for (const u of [0, len - 0.32]) for (let v = 0; v < H - 0.3; v += 0.18) p.rect(u + ((v / 0.18) % 2 ? 0.04 : 0), v, 0.28, 0.15, RUST, 0.66);   // spigoli bugnati
      p.rect(0, 0, len, 0.95, '#e2d6b6', 0.6); for (let v = 0.19; v < 0.95; v += 0.19) p.rect(0, v, len, 0.012, '#cfc09c', 0.5);
      p.rect(0, 0.95, len, 0.07, TRIM, 0.74); p.rect(0, 1.92, len, 0.06, TRIM, 0.72); p.rect(0, H - 0.22, len, 0.22, TRIM, 0.78);
      const n = 7, cw = (len - 0.64) / n;
      for (let k = 0; k < n; k++) {
        const u = 0.32 + (k + 0.5) * cw, mid = main && k >= 2 && k <= 4;
        if (mid) { p.arch(u - 0.22, 0.04, 0.44, 0.84, TRIM, 0.72); p.arch(u - 0.18, 0.04, 0.36, 0.78, '#2e4a3c', 0.35, '#ffcf86'); }
        else { p.rect(u - 0.12, 0.3, 0.24, 0.48, TRIM, 0.7); p.rect(u - 0.09, 0.33, 0.18, 0.42, '#2d3036', 0.3, k % 2 ? '#ffcf86' : null); }
        p.rect(u - 0.14, 1.12, 0.28, 0.66, TRIM, 0.72); p.rect(u - 0.1, 1.16, 0.2, 0.58, '#2d3036', 0.3, (k + 1) % 3 ? '#ffcf86' : null);
        { const g = p.g; g.fillStyle = TRIM; p.gh.fillStyle = gray(0.74); for (const ctx of [g, p.gh]) { ctx.beginPath(); ctx.moveTo(p.X(u - 0.17), p.Y(1.8)); ctx.lineTo(p.X(u + 0.17), p.Y(1.8)); ctx.lineTo(p.X(u), p.Y(1.9)); ctx.fill(); } }
        p.rect(u - 0.1, 2.12, 0.2, 0.42, TRIM, 0.7); p.rect(u - 0.07, 2.15, 0.14, 0.36, '#2d3036', 0.3, k % 2 ? null : '#ffcf86');
      }
      if (main) { p.rect(len / 2 - 0.9, 0.97, 1.8, 0.13, '#ffffff', 0.7); p.g.fillStyle = '#1f2a3a'; p.g.font = `bold ${Math.round(p.S * 0.1)}px serif`; p.g.textAlign = 'center'; p.g.textBaseline = 'middle'; p.g.fillText('PESCARA CENTRALE', p.X(len / 2), p.Y(1.035)); }
      p.grain(0.06); return p.material({ night: 1.7 });
    };
    const side = (len, hh, arches) => {
      const p = painter(len, hh, 120); p.fill(CREAM); p.rect(0, 0, len, 0.25, '#e2d6b6', 0.6); p.rect(0, hh - 0.16, len, 0.16, TRIM, 0.76);
      const n = Math.max(2, Math.round(len / 0.55));
      for (let k = 0; k < n; k++) { const u = (k + 0.5) * len / n; if (arches) { p.arch(u - 0.17, 0.08, 0.34, hh * 0.68, TRIM, 0.7); p.arch(u - 0.13, 0.1, 0.26, hh * 0.62, '#2d3036', 0.3, k % 2 ? '#ffcf86' : null); } else { p.rect(u - 0.1, 0.35, 0.2, 0.5, '#2d3036', 0.3, '#ffcf86'); if (hh > 2) { p.rect(u - 0.1, 1.15, 0.2, 0.6, '#2d3036', 0.3, k % 2 ? '#ffcf86' : null); p.rect(u - 0.08, 2.15, 0.16, 0.4, '#2d3036', 0.3); } } }
      p.grain(0.06); return p.material({ night: 1.4 });
    };
    // corpo centrale
    box4(X0, cz0, X1, Z1, 0, H, { s: front(W, true), n: side(W, H, false), e: side(Z1 - cz0, H, false), w: side(Z1 - cz0, H, false) });
    tbox(X0 - 0.06, H - 0.06, cz0 - 0.06, X1 + 0.06, H + 0.08, Z1 + 0.06, TR);
    labelRoof(b.label, b.x0, b.z0, b.x1 + 1, b.z1 + 1, hipFaces(X0 - 0.05, cz0 - 0.05, X1 + 0.05, Z1 + 0.05, H + 0.08, 0.5), 'rgb(184,118,92)', [0.1, 0.62, 0.9, 0.95]);
    // l'orologio sul tetto, in un'edicola col timpano
    const cx = (X0 + X1) / 2, ez = Z1 - 0.15, pe = painter(1.0, 0.75, 160); pe.fill(TRIM);
    pe.circle(0.5, 0.36, 0.2, '#f9f6ee', 0.8, '#fff3d0'); { const g = pe.g; g.strokeStyle = '#222'; g.lineWidth = Math.max(1, pe.S * 0.02); g.beginPath(); g.arc(pe.X(0.5), pe.Y(0.36), pe.S * 0.2, 0, 7); g.moveTo(pe.X(0.5), pe.Y(0.36)); g.lineTo(pe.X(0.5), pe.Y(0.5)); g.moveTo(pe.X(0.5), pe.Y(0.36)); g.lineTo(pe.X(0.6), pe.Y(0.33)); g.stroke(); }
    pe.hole(g => { g.beginPath(); g.moveTo(0, 0); g.lineTo(0, pe.Y(0.6)); g.lineTo(pe.X(0.5), pe.Y(0.75)); g.lineTo(pe.W, pe.Y(0.6)); g.lineTo(pe.W, 0); g.closePath(); g.fill(); });
    const ge = new hd.GB(); wall(ge, 's', cx - 0.5, cx + 0.5, ez, H + 0.08, H + 0.83, [0, 0, 1, 1]); wall(ge, 'n', cx - 0.5, cx + 0.5, ez - 0.25, H + 0.08, H + 0.83, [0, 0, 1, 1]); mesh(ge, pe.material({ night: 0.8, alpha: true }));
    tbox(cx - 0.5, H + 0.08, ez - 0.25, cx - 0.48, H + 0.7, ez, TR); tbox(cx + 0.48, H + 0.08, ez - 0.25, cx + 0.5, H + 0.7, ez, TR);
    // ala bassa dietro, ad arcate, con tetto piano e balaustra
    const wl = cz0 - Z0, wm = side(wl, HW, true);
    box4(X0 + 0.15, Z0, X1 - 0.15, cz0, 0, HW, { e: wm, w: wm, n: side(W - 0.3, HW, true) });
    tbox(X0 + 0.1, HW, Z0 - 0.04, X1 - 0.1, HW + 0.08, cz0, TR);
    for (let z = Z0 + 0.2; z < cz0; z += 0.3) for (const x of [X0 + 0.14, X1 - 0.14]) tbox(x - 0.02, HW + 0.08, z - 0.02, x + 0.02, HW + 0.26, z + 0.02, TR);
    // pensilina in ghisa sul primo binario (lato ovest), con la tabella del nome
    const px0 = X0 - 1.05, px1 = X0 - 0.05, py = 1.35, can = new THREE.Group(); can.userData.hd = 1;
    const ghisa = new THREE.MeshStandardMaterial({ color: 0x3d4a42, roughness: 0.6, metalness: 0.3 }), tetto = new THREE.MeshStandardMaterial({ color: 0x6f7a74, roughness: 0.7 });
    for (let z = Z0 + 0.3; z < Z1; z += 1.1) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, py, 8), ghisa); c.position.set(px0 + 0.25, py / 2, z); can.add(c); }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(px1 - px0 + 0.2, 0.05, Z1 - Z0 + 0.4), tetto); roof.position.set((px0 + px1) / 2, py + 0.05, (Z0 + Z1) / 2); roof.rotation.z = -0.08; can.add(roof);
    { const c = hd.canvas(512, 96), q = c.getContext('2d'); q.fillStyle = '#f4f1e8'; q.fillRect(0, 0, 512, 96); q.strokeStyle = '#1f2a3a'; q.lineWidth = 6; q.strokeRect(4, 4, 504, 88); q.fillStyle = '#1f2a3a'; q.font = 'bold 54px serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('PESCARA CENTRALE', 256, 50);
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.26), new THREE.MeshStandardMaterial({ map: hd.texture(c), side: THREE.DoubleSide, roughness: 0.7 })); sg.position.set(px0 + 0.25, py - 0.25, Z1 - 0.3); can.add(sg); }
    can.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); scene.add(can);
    // dal 1988 i treni passano sul viadotto: la pensilina sul vecchio binario non serve più
    addEventListener('dv-1988', () => { can.visible = false; });
    if (typeof window.__senzaBinari !== 'undefined' && window.__senzaBinari) can.visible = false;
  });

  /* ============================ PALAZZO DEL GOVERNO (PROVINCIA) ============================ */
  hd.safe('Provincia', () => {
    const L = LMS.provincia; if (!L) return;
    const b = L.b, X0 = b.x0 + 0.02, X1 = b.x1 + 0.98, Z0 = b.z0 + 0.02, Z1 = b.z1 + 0.98;
    const H = 3.3, TRAV = '#ebe3d1', TR = C(TRAV), TR2 = C('#d9cfb9');
    const facade = (len, main) => {
      const p = painter(len, H, 120); p.fill(TRAV); p.blocks(0.22, 0.5, '#d8cebb', 0.48);
      p.rect(0, 0, len, 0.8, '#ddd3be', 0.6); for (let v = 0.2; v < 0.8; v += 0.2) p.rect(0, v, len, 0.014, '#c6bba5', 0.45);
      p.rect(0, H - 0.25, len, 0.25, '#f2ece0', 0.76);
      const n = Math.max(3, Math.round(len / 0.45));
      for (let k = 0; k < n; k++) {
        const u = (k + 0.5) * len / n, mid = main && Math.abs(u - len / 2) < len * 0.22;
        if (mid) { p.rect(u - 0.12, 0.9, 0.24, 2.0, '#2d3036', 0.3, windowLights[k % 5]); if (Math.abs(u - len / 2) < len / n) p.rect(u - 0.2, 0, 0.4, 0.75, '#3b2a1e', 0.3, '#ffcf86'); else p.rect(u - 0.1, 0.18, 0.2, 0.5, '#2d3036', 0.3); continue; }
        p.rect(u - 0.09, 0.2, 0.18, 0.45, '#2d3036', 0.3, windowLights[(k + 1) % 5]);
        for (const v of [1.0, 1.75, 2.45]) p.rect(u - 0.1, v, 0.2, 0.5, '#2d3036', 0.3, windowLights[(k + Math.round(v * 2)) % 5]);
      }
      p.grain(0.05); return p.material({ night: 1.6 });
    };
    // la facciata principale guarda la piazza e il corso (est)
    box4(X0, Z0, X1, Z1, 0, H, { e: facade(Z1 - Z0, true), w: facade(Z1 - Z0, false), n: facade(X1 - X0, false), s: facade(X1 - X0, false) });
    tbox(X0 - 0.05, H - 0.08, Z0 - 0.05, X1 + 0.05, H + 0.1, Z1 + 0.05, TR);
    flatRoof(b.label, b.x0, b.z0, b.x1 + 1, b.z1 + 1, [[X0, Z0, X1, Z1]], H + 0.11, [0.06, 0.12, 0.94, 0.88]);
    // corpo centrale avanzato con i pilastri alti, il balcone e le statue in cima
    const cz0 = Z0 + (Z1 - Z0) * 0.3, cz1 = Z1 - (Z1 - Z0) * 0.3, xf = X1 + 0.32;
    for (let k = 0; k <= 4; k++) { const z = cz0 + k * (cz1 - cz0) / 4; tbox(X1 + 0.18, 0, z - 0.07, X1 + 0.32, 2.95, z + 0.07, TR); }
    tbox(X1, 2.95, cz0 - 0.12, xf + 0.04, 3.12, cz1 + 0.12, TR); tbox(X1, 3.12, cz0, xf, 3.55, cz1, TR2);   // trabeazione e attico
    tbox(X1, 1.0, cz0 + 0.2, xf - 0.04, 1.05, cz1 - 0.2, TR2);                                                // balcone
    const body = new THREE.CylinderGeometry(0.05, 0.07, 0.3, 8), head = new THREE.SphereGeometry(0.045, 8, 6);
    for (let k = 0; k < 5; k++) { const z = cz0 + 0.1 + k * (cz1 - cz0 - 0.2) / 4; tgeo(body, hd.mtx(xf - 0.12, 3.55 + 0.15, z), C('#e8e1d2')); tgeo(head, hd.mtx(xf - 0.12, 3.55 + 0.35, z), C('#e8e1d2')); }
    // bandiere: Italia e Provincia
    for (const [dz, cols] of [[-0.35, ['#1f8a4c', '#f4f4f0', '#c8323a']], [0.35, ['#2a62a8', '#f2d34a', '#2a62a8']]]) {
      const z = (cz0 + cz1) / 2 + dz; tgeo(new THREE.BoxGeometry(0.4, 0.02, 0.02), hd.mtx(xf + 0.15, 1.3, z, 0, 0, -0.4), C('#666'));
      for (let k = 0; k < 3; k++) tgeo(new THREE.PlaneGeometry(0.1, 0.32), hd.mtx(xf + 0.26 + k * 0.1, 1.2, z, 0, Math.PI / 2, 0), C(cols[k]));
    }
  });
});
