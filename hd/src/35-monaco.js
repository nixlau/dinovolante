/* Dino Volante HD — luoghi simbolo di Monaco (atto 2), fatti su misura:
   - Frauenkirche: mattoni rossi, due torri quadrate con le cupole verdi "a cipolla" (welsche Hauben),
     navata con contrafforti e finestre a sesto acuto, tetto altissimo;
   - Hofbräuhaus: facciata neorinascimentale color crema, archi al piano terra, frontone centrale a volute;
   - Nationaltheater: pronao con otto colonne, doppio frontone, scalinata.
   La scritta del luogo resta sul tetto, come nel gioco. */
HDX.safe('luoghi di Monaco', () => {
  const hd = HDX; if (ACT !== 2 || !hd.lmk) return;
  const { LMS, C, gray, painter, wall, mesh, tbox, tgeo, labelRoof, hipFaces } = hd.lmk;
  const rgb = c => [c.r, c.g, c.b];
  const nrm = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
  // finestra a sesto acuto (gotica)
  const lancet = (p, u, v, w, hh, col, ht, em) => {
    const r = w * 0.9;
    for (const [ctx, st] of [[p.g, col], [p.gh, ht == null ? null : gray(ht)], [p.ge, em]]) {
      if (!st) continue; ctx.fillStyle = st; ctx.beginPath();
      ctx.moveTo(p.X(u), p.Y(v)); ctx.lineTo(p.X(u), p.Y(v + hh - w * 0.6));
      ctx.quadraticCurveTo(p.X(u), p.Y(v + hh - w * 0.05), p.X(u + w / 2), p.Y(v + hh));
      ctx.quadraticCurveTo(p.X(u + w), p.Y(v + hh - w * 0.05), p.X(u + w), p.Y(v + hh - w * 0.6));
      ctx.lineTo(p.X(u + w), p.Y(v)); ctx.closePath(); ctx.fill();
    }
    void r;
  };
  const box4 = (x0, z0, x1, z1, y0, y1, mats) => { // mats: {s,n,e,w} → materiale (o null)
    for (const [side, a0, a1, c] of [['s', x0, x1, z1], ['n', x0, x1, z0], ['e', z0, z1, x1], ['w', z0, z1, x0]]) {
      const m = mats[side]; if (!m) continue; const g = new hd.GB(); wall(g, side, a0, a1, c, y0, y1, [0, 0, 1, 1]); mesh(g, m);
    }
  };

  /* ============================ FRAUENKIRCHE ============================ */
  hd.safe('Frauenkirche', () => {
    const L = LMS.frauenkirche; if (!L) return;
    const b = L.b, X0 = b.x0 + 0.02, X1 = b.x1 + 0.98, Z0 = b.z0 + 0.02, Z1 = b.z1 + 0.98;
    const W = X1 - X0, TW = Math.min(1.5, W * 0.37), tz0 = Z1 - TW;  // torri sul lato sud
    const HN = 3.9, RISE = Math.min(3.2, W * 0.78), SH = 7.3, OH = 0.9;  // navata, tetto, fusto e ottagono delle torri
    const BRICK = '#a2603f', JOINT = '#874b31', BR = C('#9a5a3b'), BR2 = C('#b8775a'), STONE = C('#d8cdb8');
    const brick = (wu, hu, ppu) => { const p = painter(wu, hu, ppu || 110); p.fill(BRICK); p.blocks(0.075, 0.2, JOINT, 0.44); return p; };
    // --- fianchi della navata: contrafforti dipinti e finestroni gotici ---
    const sideMat = (len, bays) => {
      const p = brick(len, HN);
      for (let k = 0; k < bays; k++) {
        const cu = (k + 0.5) * len / bays, ww = Math.min(0.34, len / bays * 0.42);
        lancet(p, cu - ww / 2 - 0.035, 0.75, ww + 0.07, 2.65, '#c99a7c', 0.68);
        lancet(p, cu - ww / 2, 0.8, ww, 2.55, '#2a3038', 0.3, '#ffcf86');
        p.rect(cu - 0.008, 0.8, 0.016, 2.2, '#c99a7c', 0.6);
        for (let t = 1; t < 5; t++) p.rect(cu - ww / 2, 0.8 + t * 0.48, ww, 0.012, '#5a5048', 0.4);
      }
      p.rect(0, HN - 0.12, len, 0.12, '#b8775a', 0.66); p.rect(0, 0, len, 0.22, '#9d8f7c', 0.55);
      p.grain(0.1); return p.material({ night: 1.4 });
    };
    const lenN = tz0 - Z0, bays = Math.max(3, Math.round(lenN / 0.95));
    box4(X0, Z0, X1, tz0, 0, HN, { e: sideMat(lenN, bays), w: sideMat(lenN, bays), n: sideMat(W, 3) });
    // contrafforti veri, in rilievo
    for (let k = 0; k <= bays; k++) {
      const z = Z0 + k * lenN / bays;
      for (const [xa, xb] of [[X0 - 0.14, X0], [X1, X1 + 0.14]]) { tbox(xa, 0, z - 0.07, xb, HN - 0.4, z + 0.07, BR); tbox(xa + 0.02, HN - 0.4, z - 0.06, xb - 0.02, HN - 0.15, z + 0.06, BR2); }
    }
    for (const x of [X0 + W / 3, X0 + 2 * W / 3]) { tbox(x - 0.07, 0, Z0 - 0.14, x + 0.07, HN - 0.4, Z0, BR); }
    tbox(X0 - 0.05, HN - 0.1, Z0 - 0.05, X1 + 0.05, HN, tz0, BR2);
    // tetto altissimo (falde lunghe + padiglione sul coro a nord) con la scritta
    const xr = (X0 + X1) / 2, O = 0.12, yr = HN + RISE, zr0 = Z0 + W * 0.42;
    labelRoof(b.label, b.x0, b.z0, b.x1 + 1, b.z1 + 1, [
      [[X0 - O, HN, Z0 - O], [X0 - O, HN, tz0], [xr, yr, tz0], [xr, yr, zr0]],
      [[X1 + O, HN, tz0], [X1 + O, HN, Z0 - O], [xr, yr, zr0], [xr, yr, tz0]],
      [[X1 + O, HN, Z0 - O], [X0 - O, HN, Z0 - O], [xr, yr, zr0]]
    ], 'rgb(178,112,96)', [0.08, 0.2, 0.92, 0.75]);
    // abbaini sul tetto (file di piccole finestre)
    for (let k = 1; k < 4; k++) for (const sd of [-1, 1]) {
      const z = zr0 + (tz0 - zr0) * k / 4, x = xr + sd * RISE * 0.0 + sd * (W / 2) * 0.45, y = HN + RISE * 0.55;
      tbox(x - 0.07, y - 0.05, z - 0.08, x + 0.07, y + 0.14, z + 0.08, C('#7d4636'));
    }
    // --- facciata tra le torri ---
    const FW = W - 2 * TW, pf = brick(FW, HN + RISE * 0.7);
    lancet(pf, FW / 2 - 0.34, 0, 0.68, 1.5, '#c9b9a0', 0.72); lancet(pf, FW / 2 - 0.26, 0, 0.52, 1.38, '#3d2d22', 0.3, '#5a3a18');
    lancet(pf, FW / 2 - 0.2, 1.9, 0.4, 1.9, '#c99a7c', 0.68); lancet(pf, FW / 2 - 0.16, 1.95, 0.32, 1.8, '#2a3038', 0.3, '#ffcf86');
    pf.grain(0.1);
    const gfw = new hd.GB(); wall(gfw, 's', X0 + TW, X1 - TW, Z1 - 0.12, 0, HN + RISE * 0.7, [0, 0, 1, 1]); mesh(gfw, pf.material({ night: 1.6 }));
    // timpano a punta tra le torri
    hd.chunkGB('trim', xr, Z1).tri([X0 + TW, HN + RISE * 0.7, Z1 - 0.12], [X1 - TW, HN + RISE * 0.7, Z1 - 0.12], [xr, yr, Z1 - 0.12], [0, 0, 1], [0, 0], [1, 0], [0.5, 1], rgb(BR));
    // --- le due torri ---
    const tower = (tx0, tx1) => {
      const tz1 = Z1, tw = tx1 - tx0, tcx = (tx0 + tx1) / 2, tcz = (tz0 + tz1) / 2;
      const p = brick(tw, SH, 90);
      // cornici marcapiano, finestrelle e la cella campanaria con bifore
      for (const v of [HN, HN + 1.3, SH - 1.55]) p.rect(0, v, tw, 0.08, '#b8775a', 0.66);
      for (const u of [0, tw - 0.1]) p.rect(u, 0, 0.1, SH, '#a86848', 0.62);
      for (const v of [1.6, 2.7, HN + 0.4]) lancet(p, tw / 2 - 0.07, v, 0.14, 0.5, '#2a3038', 0.3, v > 3 ? null : '#ffcf86');
      lancet(p, tw / 2 - 0.34, SH - 1.4, 0.26, 1.15, '#2a2a2a', 0.25); lancet(p, tw / 2 + 0.08, SH - 1.4, 0.26, 1.15, '#2a2a2a', 0.25);
      p.circle(tw / 2, HN + 0.85, 0.22, '#e8dcc0', 0.7); p.circle(tw / 2, HN + 0.85, 0.18, '#f4efe2', 0.72, '#fff0c8'); // quadrante dell'orologio
      p.g.strokeStyle = '#222'; p.g.lineWidth = Math.max(1, p.S * 0.02); p.g.beginPath(); p.g.moveTo(p.X(tw / 2), p.Y(HN + 0.85)); p.g.lineTo(p.X(tw / 2), p.Y(HN + 0.99)); p.g.moveTo(p.X(tw / 2), p.Y(HN + 0.85)); p.g.lineTo(p.X(tw / 2 + 0.09), p.Y(HN + 0.82)); p.g.stroke();
      p.grain(0.1);
      box4(tx0, tz0, tx1, tz1, 0, SH, { s: p.material({ night: 1.2 }), n: p.material({ night: 1.2 }), e: p.material({ night: 1.2 }), w: p.material({ night: 1.2 }) });
      tbox(tx0 - 0.04, SH - 0.05, tz0 - 0.04, tx1 + 0.04, SH + 0.06, tz1 + 0.04, BR2);
      // ottagono
      const R8 = tw * 0.5 / Math.cos(Math.PI / 8) * 0.92, oct = new THREE.CylinderGeometry(R8 * 0.97, R8, OH, 8); oct.translate(0, OH / 2, 0);
      tgeo(oct, hd.mtx(tcx, SH + 0.06, tcz, 0, Math.PI / 8, 0), BR);
      tgeo(new THREE.CylinderGeometry(R8 * 1.04, R8 * 1.04, 0.07, 8), hd.mtx(tcx, SH + 0.06 + OH, tcz, 0, Math.PI / 8, 0), BR2);
      // cupola a cipolla in rame verde, con la lanterna
      const k = R8, prof = [[0.98, 0], [1.08, 0.18], [1.1, 0.42], [1.0, 0.7], [0.8, 0.98], [0.52, 1.22], [0.3, 1.36], [0.2, 1.46], [0.17, 1.56], [0.22, 1.62], [0.17, 1.7], [0.08, 1.9], [0.0, 1.96]].map(([r, y]) => new THREE.Vector2(r * k, y * k));
      const dome = new THREE.LatheGeometry(prof, 20);
      tgeo(dome, hd.mtx(tcx, SH + 0.1 + OH, tcz), C('#5e9a7f'));
      tgeo(new THREE.SphereGeometry(0.05, 8, 6), hd.mtx(tcx, SH + 0.1 + OH + 1.96 * k, tcz), C('#c9a54a'));
      tgeo(new THREE.BoxGeometry(0.025, 0.4, 0.025), hd.mtx(tcx, SH + 0.1 + OH + 1.96 * k + 0.2, tcz), C('#c9a54a'));
    };
    tower(X0, X0 + TW); tower(X1 - TW, X1);
    // sagrato in pietra davanti
    tbox(X0 - 0.3, 0, Z1, X1 + 0.3, 0.05, Z1 + 0.35, STONE);
  });

  /* ============================ HOFBRÄUHAUS ============================ */
  hd.safe('Hofbräuhaus', () => {
    const L = LMS.hofbrau; if (!L) return;
    const b = L.b, X0 = b.x0 + 0.02, X1 = b.x1 + 0.98, Z0 = b.z0 + 0.02, Z1 = b.z1 + 0.98, W = X1 - X0, D = Z1 - Z0;
    const H = 3.1, FLh = H / 3, CREAM = '#ead8b0', TRIM = '#f6efde', ROOF = C('#c9c2b4');
    const facade = (len, main) => {
      const p = painter(len, H, 130); p.fill(CREAM);
      p.rect(0, 0, len, FLh, '#e3cfa2', 0.52); // zoccolo bugnato
      for (let v = 0.16; v < FLh; v += 0.16) p.rect(0, v, len, 0.012, '#cdb688', 0.42);
      p.rect(0, FLh - 0.06, len, 0.08, TRIM, 0.72); p.rect(0, 2 * FLh - 0.04, len, 0.06, TRIM, 0.7); p.rect(0, H - 0.14, len, 0.14, TRIM, 0.74);
      const n = Math.max(3, Math.round(len / 0.55)), cw = len / n;
      for (let k = 0; k < n; k++) {
        const cu = (k + 0.5) * cw, ww = cw * 0.5;
        // piano terra: archi (la sala della birra)
        const big = main && k === Math.floor(n / 2);
        p.arch(cu - ww / 2 - 0.05, 0.06, ww + 0.1, FLh * 0.86 + 0.04, TRIM, 0.72);
        p.arch(cu - ww / 2, 0.06, ww, FLh * 0.86, big ? '#4a3020' : '#2c3138', 0.3, big ? '#ffbf6a' : '#ffcf86');
        // piani superiori: finestre con timpanetti alternati
        for (const f of [1, 2]) {
          const y = f * FLh + 0.2, hh = FLh * 0.58, w2 = ww * 0.82;
          p.rect(cu - w2 / 2 - 0.04, y - 0.06, w2 + 0.08, hh + 0.1, TRIM, 0.7);
          p.rect(cu - w2 / 2, y, w2, hh, '#2c3138', 0.3, (k + f) % 3 ? '#ffcf86' : null);
          p.rect(cu - 0.006, y, 0.012, hh, '#f4efe4', 0.5); p.rect(cu - w2 / 2, y + hh * 0.62, w2, 0.012, '#f4efe4', 0.5);
          if (f === 1) { p.g.fillStyle = TRIM; p.gh.fillStyle = gray(0.74); for (const ctx of [p.g, p.gh]) { ctx.beginPath(); ctx.moveTo(p.X(cu - w2 / 2 - 0.07), p.Y(y + hh + 0.06)); ctx.lineTo(p.X(cu + w2 / 2 + 0.07), p.Y(y + hh + 0.06)); ctx.lineTo(p.X(cu), p.Y(y + hh + (k % 2 ? 0.2 : 0.12))); ctx.fill(); } }
        }
      }
      p.grain(0.07); return p.material({ night: 1.8 });
    };
    box4(X0, Z0, X1, Z1, 0, H, { s: facade(W, true), n: facade(W, false), e: facade(D, false), w: facade(D, false) });
    tbox(X0 - 0.05, H - 0.1, Z0 - 0.05, X1 + 0.05, H, Z1 + 0.05, C(TRIM));
    // tetto a padiglione con la scritta
    labelRoof(b.label, b.x0, b.z0, b.x1 + 1, b.z1 + 1, hipFaces(X0 - 0.08, Z0 - 0.08, X1 + 0.08, Z1 + 0.08, H, Math.min(W, D) * 0.42), 'rgb(176,104,88)', [0.12, 0.3, 0.88, 0.7]);
    // frontone centrale a volute sopra il portone (sud)
    const gw = Math.min(1.5, W * 0.38), cx = (X0 + X1) / 2, GH = 1.25;
    const pg = painter(gw, GH, 140); pg.fill(CREAM);
    pg.rect(0, 0, gw, 0.08, TRIM, 0.72);
    pg.arch(gw / 2 - 0.13, 0.2, 0.26, 0.5, TRIM, 0.72); pg.arch(gw / 2 - 0.1, 0.22, 0.2, 0.44, '#2c3138', 0.3, '#ffcf86');
    // stemma con la corona e "HB"
    pg.circle(gw / 2, 0.92, 0.13, '#2a5ea8', 0.7); pg.g.fillStyle = '#f2f2f2'; pg.g.font = `bold ${Math.round(pg.S * 0.13)}px sans-serif`; pg.g.textAlign = 'center'; pg.g.textBaseline = 'middle'; pg.g.fillText('HB', pg.X(gw / 2), pg.Y(0.92));
    pg.rect(gw / 2 - 0.07, 1.06, 0.14, 0.07, '#d4af37', 0.72);
    pg.hole(ctx => { // sagoma a volute: tolgo gli angoli in alto
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(pg.X(0.0), pg.Y(0.45)); ctx.quadraticCurveTo(pg.X(0.05), pg.Y(0.8), pg.X(gw * 0.3), pg.Y(0.85)); ctx.quadraticCurveTo(pg.X(gw * 0.34), pg.Y(1.2), pg.X(gw * 0.44), pg.Y(GH)); ctx.lineTo(0, 0); ctx.fill();
      ctx.beginPath(); ctx.moveTo(pg.W, 0); ctx.lineTo(pg.X(gw), pg.Y(0.45)); ctx.quadraticCurveTo(pg.X(gw - 0.05), pg.Y(0.8), pg.X(gw * 0.7), pg.Y(0.85)); ctx.quadraticCurveTo(pg.X(gw * 0.66), pg.Y(1.2), pg.X(gw * 0.56), pg.Y(GH)); ctx.lineTo(pg.W, 0); ctx.fill();
    });
    pg.grain(0.06);
    const gg = new hd.GB(); wall(gg, 's', cx - gw / 2, cx + gw / 2, Z1 + 0.01, H, H + GH, [0, 0, 1, 1]); wall(gg, 'n', cx - gw / 2, cx + gw / 2, Z1 - 0.12, H, H + GH, [0, 0, 1, 1]);
    mesh(gg, pg.material({ night: 1.6, alpha: true }));
    // bandiere bianco-azzurre e insegna, tavoli della birreria fuori
    for (const x of [X0 + 0.3, X1 - 0.3]) {
      tbox(x - 0.015, H * 0.55, Z1 + 0.02, x + 0.015, H * 0.55 + 0.03, Z1 + 0.5, C('#555'));
      const fl = new THREE.PlaneGeometry(0.3, 0.42); tgeo(fl, hd.mtx(x, H * 0.55 - 0.2, Z1 + 0.35, 0, Math.PI / 2, 0), C('#e9f2fa'));
      for (let k = 0; k < 3; k++) tbox(x - 0.004, H * 0.55 - 0.39 + k * 0.14, Z1 + 0.21 + k * 0.06, x + 0.004, H * 0.55 - 0.33 + k * 0.14, Z1 + 0.27 + k * 0.06, C('#3a86c8'));
    }
    for (let k = 0; k < 4; k++) {
      const x = X0 + 0.45 + k * (W - 0.9) / 3, z = Z1 + 0.55;
      tbox(x - 0.28, 0.17, z - 0.07, x + 0.28, 0.2, z + 0.07, C('#8a6a48'));
      for (const dz of [-0.16, 0.16]) tbox(x - 0.26, 0.1, z + dz - 0.03, x + 0.26, 0.12, z + dz + 0.03, C('#7a5a3a'));
      for (const dx of [-0.22, 0.22]) tbox(x + dx - 0.015, 0, z - 0.05, x + dx + 0.015, 0.17, z + 0.05, C('#5a4028'));
      for (let m = 0; m < 3; m++) tbox(x - 0.18 + m * 0.17, 0.2, z - 0.02, x - 0.15 + m * 0.17, 0.27, z + 0.01, C('#f2c14e')); // boccali da un litro
    }
    void ROOF;
  });

  /* ============================ NATIONALTHEATER ============================ */
  hd.safe('Nationaltheater', () => {
    const L = LMS.oper; if (!L) return;
    const b = L.b, X0 = b.x0 + 0.02, X1 = b.x1 + 0.98, Z0 = b.z0 + 0.02, Z1 = b.z1 + 0.98, W = X1 - X0;
    const PD = Math.min(1.1, (Z1 - Z0) * 0.28), zb = Z1 - PD;   // profondità del pronao
    const H = 3.6, STONE = '#ddd6c6', ST = C('#e6dfd0'), ST2 = C('#cfc6b3');
    const body = (len, front) => {
      const p = painter(len, H, 110); p.fill(STONE); p.blocks(0.3, 0.7, '#c8bfac', 0.46);
      p.rect(0, 1.1, len, 0.08, '#efe9dc', 0.7); p.rect(0, H - 0.25, len, 0.25, '#efe9dc', 0.74);
      const n = Math.max(3, Math.round(len / 0.6));
      for (let k = 0; k < n; k++) {
        const cu = (k + 0.5) * len / n;
        p.arch(cu - 0.12, 0.2, 0.24, 0.7, '#2c3138', 0.3, '#ffd39a');
        p.rect(cu - 0.14, 1.45, 0.28, 0.9, '#efe9dc', 0.7); p.rect(cu - 0.11, 1.5, 0.22, 0.8, '#2c3138', 0.3, front ? '#ffe2b0' : '#ffcf86');
        p.rect(cu - 0.1, 2.55, 0.2, 0.4, '#2c3138', 0.3);
      }
      p.grain(0.06); return p.material({ night: 1.7 });
    };
    box4(X0, Z0, X1, zb, 0, H, { s: body(W, true), n: body(W, false), e: body(zb - Z0, false), w: body(zb - Z0, false) });
    tbox(X0 - 0.05, H - 0.08, Z0 - 0.05, X1 + 0.05, H, zb + 0.05, ST);
    // tetto basso con la scritta
    labelRoof(b.label, b.x0, b.z0, b.x1 + 1, b.z1 + 1, hipFaces(X0 - 0.06, Z0 - 0.06, X1 + 0.06, zb + 0.06, H, 0.7), 'rgb(120,140,130)', [0.1, 0.06, 0.9, 0.62]);
    // scalinata e pronao con otto colonne corinzie
    const px0 = X0 + W * 0.08, px1 = X1 - W * 0.08, CH = 2.55, base = 0.36;
    for (let s = 0; s < 4; s++) tbox(px0 - 0.25 + s * 0.02, 0, zb, px1 + 0.25 - s * 0.02, base * (s + 1) / 4, Z1 + 0.1 - s * 0.12, s % 2 ? ST : ST2);
    const col = new THREE.CylinderGeometry(0.085, 0.1, CH, 14); col.translate(0, CH / 2, 0);
    const cap = new THREE.CylinderGeometry(0.14, 0.09, 0.16, 12);
    const zc = Z1 - 0.32;
    for (let k = 0; k < 8; k++) {
      const x = px0 + 0.1 + k * (px1 - px0 - 0.2) / 7;
      tgeo(col, hd.mtx(x, base, zc), ST); tgeo(cap, hd.mtx(x, base + CH + 0.08, zc), ST);
      tbox(x - 0.13, base, zc - 0.13, x + 0.13, base + 0.06, zc + 0.13, ST2);
    }
    const ye = base + CH + 0.16;
    tbox(px0 - 0.05, ye, zb, px1 + 0.05, ye + 0.32, Z1 - 0.12, ST);   // trabeazione
    tbox(px0 - 0.08, ye + 0.32, zb, px1 + 0.08, ye + 0.38, Z1 - 0.08, ST2);
    // frontone (triangolo) e il secondo frontone più alto dietro
    const tri = (x0, x1, y, rise, z, gbCol) => {
      const xm = (x0 + x1) / 2;
      hd.chunkGB('trim', xm, z).tri([x0, y, z], [x1, y, z], [xm, y + rise, z], [0, 0, 1], [0, 0], [1, 0], [0.5, 1], gbCol);
      const g = hd.chunkGB('roof', xm, z), zb2 = zb;
      g.quad([x0 - 0.04, y, zb2], [x0 - 0.04, y, z + 0.04], [xm, y + rise + 0.02, z + 0.04], [xm, y + rise + 0.02, zb2], nrm(-rise, xm - x0, 0), [0, 0, 1, 1], [0.62, 0.7, 0.66]);
      g.quad([x1 + 0.04, y, z + 0.04], [x1 + 0.04, y, zb2], [xm, y + rise + 0.02, zb2], [xm, y + rise + 0.02, z + 0.04], nrm(rise, x1 - xm, 0), [0, 0, 1, 1], [0.62, 0.7, 0.66]);
    };
    tri(px0 - 0.08, px1 + 0.08, ye + 0.38, 0.62, Z1 - 0.08, rgb(ST));
    // il secondo frontone sulla facciata del corpo
    hd.chunkGB('trim', (X0 + X1) / 2, zb).tri([X0 + W * 0.12, H, zb + 0.02], [X1 - W * 0.12, H, zb + 0.02], [(X0 + X1) / 2, H + 0.85, zb + 0.02], [0, 0, 1], [0, 0], [1, 0], [0.5, 1], rgb(ST));
    // fondo scuro del pronao
    const gp = new hd.GB(); wall(gp, 's', px0, px1, zb + 0.01, base, ye, [0, 0, 1, 1]);
    const pp = painter(px1 - px0, ye - base, 90); pp.fill('#cfc7b5');
    for (let k = 0; k < 3; k++) { const u = (px1 - px0) * (0.2 + k * 0.3); pp.rect(u - 0.18, 0, 0.36, 1.3, '#3e2c20', 0.3, '#ffdca0'); pp.rect(u - 0.18, 1.5, 0.36, 0.5, '#2c3138', 0.3, '#ffcf86'); }
    pp.grain(0.05); mesh(gp, pp.material({ night: 2 }));
  });
});
