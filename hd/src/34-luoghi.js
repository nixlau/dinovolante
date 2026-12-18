/* Dino Volante HD — luoghi simbolo fatti su misura (atti 1 e 3, Pescara), dalle foto:
   - Cattedrale di San Cetteo: tutta in travertino bianco, rosone, tre portali, campanile a sinistra
     con la cella campanaria, il tamburo ottagonale e la cuspide verde di rame;
   - Aurum (nel gioco "ORUM"): corpo centrale con doppia loggia a cinque archi, balaustra e oculi,
     ali in mattoni gialli con finestre incorniciate, tetti a padiglione grigi con la gronda larga;
   - Teatro Pomponi: palazzo con l'angolo arrotondato, lesene, balcone centrale e balcone curvo
     sull'angolo, tetto a padiglione e il dehors del caffè coi tavolini.
   La scritta del luogo resta sul tetto (dipinta sulle tegole), come nel gioco. */
HDX.safe('luoghi simbolo', () => {
  const hd = HDX, A = hd.cfg.atlas, LMS = {};
  for (const lm of hd.landmarks || []) LMS[lm.b.id] = lm;
  const gray = v => { v = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${v},${v},${v})`; };
  const C = h => hd.col(h);
  const emisMats = [];
  hd.onTick(() => { const n = hd.night; for (const [m, k, k0] of emisMats) m.emissiveIntensity = (k0 || 0) + n * k; });

  /* ---------- pittore di facciate: colore, rilievo (→ normali) e luci della notte ---------- */
  const painter = (wu, hu, ppu, opt) => {
    opt = opt || {};
    const W = Math.max(16, Math.round(wu * ppu * A)), Hh = Math.max(16, Math.round(hu * ppu * A));
    const c = hd.canvas(W, Hh), h = hd.canvas(W, Hh), e = hd.canvas(W, Hh);
    const g = c.getContext('2d'), gh = h.getContext('2d'), ge = e.getContext('2d');
    gh.fillStyle = gray(0.5); gh.fillRect(0, 0, W, Hh); ge.fillStyle = '#000'; ge.fillRect(0, 0, W, Hh);
    const S = W / wu, X = u => u * S, Y = v => Hh - v * Hh / hu;
    const each = (col, ht, em, fn) => { for (const [ctx, st] of [[g, col], [gh, ht == null ? null : gray(ht)], [ge, em]]) { if (!st) continue; ctx.fillStyle = st; fn(ctx); } };
    const P = {
      W, H: Hh, g, gh, ge, X, Y, S,
      fill(col) { g.fillStyle = col; g.fillRect(0, 0, W, Hh); },
      rect(u, v, w, hh, col, ht, em) { each(col, ht, em, ctx => ctx.fillRect(X(u), Y(v + hh), w * S, hh * Hh / hu)); },
      arch(u, v, w, hh, col, ht, em) { // rettangolo con l'arco a tutto sesto in cima
        const r = w / 2; each(col, ht, em, ctx => { ctx.beginPath(); ctx.moveTo(X(u), Y(v)); ctx.lineTo(X(u), Y(v + hh - r)); ctx.arc(X(u + r), Y(v + hh - r), r * S, Math.PI, 0); ctx.lineTo(X(u + w), Y(v)); ctx.closePath(); ctx.fill(); });
      },
      circle(u, v, r, col, ht, em) { each(col, ht, em, ctx => { ctx.beginPath(); ctx.arc(X(u), Y(v), r * S, 0, 7); ctx.fill(); }); },
      hole(fn) { g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; fn(g); g.restore(); },
      blocks(rowH, colW, joint, ht) { // conci di pietra o mattoni
        g.fillStyle = joint; gh.fillStyle = gray(ht);
        for (let v = 0, r = 0; v < hu; v += rowH, r++) { g.fillRect(0, Y(v), W, Math.max(1, S * 0.012)); gh.fillRect(0, Y(v), W, Math.max(1, S * 0.012)); const off = (r % 2) * colW / 2; for (let u = -off; u < wu; u += colW) { g.fillRect(X(u), Y(v + rowH), Math.max(1, S * 0.01), rowH * S); gh.fillRect(X(u), Y(v + rowH), Math.max(1, S * 0.01), rowH * S); } }
      },
      grain(k) { const d = g.getImageData(0, 0, W, Hh), p = d.data, NT = hd.NT; for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, n = 1 + (NT[((y * 3) & 255) * 256 + ((x * 3) & 255)] - 0.5) * k + (NT[((y >> 1) & 255) * 256 + ((x >> 1) & 255)] - 0.5) * k * 0.6; p[i] *= n; p[i + 1] *= n; p[i + 2] *= n; } g.putImageData(d, 0, 0); },
      material(o) {
        o = o || {};
        const map = hd.texture(c, { repeat: !!o.repeat }), normal = hd.texture(hd.normalCanvas(hd.heightOf(h), W, Hh, 4 * A, !!o.repeat), { linear: true, repeat: !!o.repeat }), em = hd.texture(e, { repeat: !!o.repeat });
        const m = new THREE.MeshStandardMaterial({ map, normalMap: normal, emissiveMap: em, emissive: new THREE.Color(1, 1, 1), emissiveIntensity: 0, roughness: o.rough || 0.85, metalness: 0, alphaTest: o.alpha ? 0.5 : 0, side: o.alpha ? THREE.DoubleSide : THREE.FrontSide });
        emisMats.push([m, o.night == null ? 1.6 : o.night, o.day || 0]);
        return m;
      }
    };
    return P;
  };
  const wall = (gb, side, a0, a1, c, y0, y1, uv) => { // a0 < a1 lungo il muro, c = coordinata fissa
    if (side === 's') gb.quad([a0, y0, c], [a1, y0, c], [a1, y1, c], [a0, y1, c], [0, 0, 1], uv);
    else if (side === 'n') gb.quad([a1, y0, c], [a0, y0, c], [a0, y1, c], [a1, y1, c], [0, 0, -1], uv);
    else if (side === 'e') gb.quad([c, y0, a1], [c, y0, a0], [c, y1, a0], [c, y1, a1], [1, 0, 0], uv);
    else gb.quad([c, y0, a0], [c, y0, a1], [c, y1, a1], [c, y1, a0], [-1, 0, 0], uv);
  };
  const mesh = (gb, mat, cast) => { if (!gb.size) return null; const m = new THREE.Mesh(gb.geometry(), mat); m.castShadow = cast !== false; m.receiveShadow = true; m.userData.hd = 1; scene.add(m); return m; };
  const tbox = (x0, y0, z0, x1, y1, z1, col) => hd.chunkGB('trim', (x0 + x1) / 2, (z0 + z1) / 2).box(x0, y0, z0, x1, y1, z1, col.isColor ? [col.r, col.g, col.b] : col);
  const tgeo = (geo, m, col) => hd.chunkGB('trim', m.elements[12], m.elements[14]).add(geo, m, col);
  // tetto con la scritta proiettata dall'alto: facce poligonali, uv = posizione nella pianta
  const roofGB = (faces, fx0, fz0, fx1, fz1, gb) => {
    gb = gb || new hd.GB();
    const uv = p => [(p[0] - fx0) / (fx1 - fx0), 1 - (p[2] - fz0) / (fz1 - fz0)];
    for (const pts of faces) {
      const a = pts[0], b = pts[1], c = pts[2], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l);
      const flip = n[1] < 0; if (flip) n = n.map(x => -x);
      for (let k = 1; k < pts.length - 1; k++) { const p1 = flip ? pts[k + 1] : pts[k], p2 = flip ? pts[k] : pts[k + 1]; gb.tri(a, p1, p2, n, uv(a), uv(p1), uv(p2)); }
    }
    return gb;
  };
  const hipFaces = (X0, Z0, X1, Z1, y, rise) => {
    const W = X1 - X0, D = Z1 - Z0, yr = y + rise;
    if (W >= D) { const a = [X0 + D / 2, yr, (Z0 + Z1) / 2], b = [X1 - D / 2, yr, (Z0 + Z1) / 2]; return [[[X0, y, Z1], [X1, y, Z1], b, a], [[X1, y, Z0], [X0, y, Z0], a, b], [[X1, y, Z1], [X1, y, Z0], b], [[X0, y, Z0], [X0, y, Z1], a]]; }
    const a = [(X0 + X1) / 2, yr, Z0 + W / 2], b = [(X0 + X1) / 2, yr, Z1 - W / 2];
    return [[[X1, y, Z1], [X1, y, Z0], a, b], [[X0, y, Z0], [X0, y, Z1], b, a], [[X1, y, Z0], [X0, y, Z0], a], [[X0, y, Z1], [X1, y, Z1], b]];
  };
  // fondo per la scritta: tegole viste dall'alto (eventualmente scurite)
  const tilesBG = (tint) => (ctx, cw, ch, w) => {
    const img = hd.tileTex.map.image, k = cw / (w || 1) / img.width;
    ctx.save(); ctx.scale(k, k); ctx.fillStyle = ctx.createPattern(img, 'repeat'); ctx.fillRect(0, 0, cw / k, ch / k); ctx.restore();
    if (tint) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = tint; ctx.fillRect(0, 0, cw, ch); ctx.restore(); }
  };
  const labelRoof = (label, fx0, fz0, fx1, fz1, faces, tint, area) => {
    const w = fx1 - fx0, d = fz1 - fz0;
    const m = hd.labelMaterial(label, w, d, { bg: (ctx, cw, ch) => tilesBG(tint)(ctx, cw, ch, w), normal: null, rough: 0.75, area });
    m.map.wrapS = m.map.wrapT = THREE.ClampToEdgeWrapping;
    return mesh(roofGB(faces, fx0, fz0, fx1, fz1), m);
  };
  const killNear = (x0, z0, x1, z1, test) => { const k = []; scene.traverse(o => { if (o.isMesh && !o.userData.hd && o.position.x > x0 && o.position.x < x1 && o.position.z > z0 && o.position.z < z1 && test(o)) k.push(o); }); for (const o of k) o.parent.remove(o); };
  hd.lmk = { LMS, C, gray, painter, wall, mesh, tbox, tgeo, roofGB, hipFaces, labelRoof, killNear, tilesBG };

  /* ======================= CATTEDRALE DI SAN CETTEO ======================= */
  hd.safe('San Cetteo', () => {
    const L = LMS.cetteo; if (!L) return;
    const b = L.b, X0 = b.x0 + 0.02, X1 = b.x1 + 0.98, Z0 = b.z0 + 0.02, Z1 = b.z1 + 0.98;
    const TW = Math.max(0.98, (X1 - X0) * 0.27), tx1 = X0 + TW, tz0 = Z1 - TW, KT = TW / 0.98;           // campanile nell'angolo a sud-ovest
    const HN = 3.7, HF = 4.4, HA = 4.85;           // navata, facciata, attico
    const FW = X1 - tx1, FC = (tx1 + X1) / 2, AW = FW * 0.62;
    const TRAV = '#efeae0', JOINT = '#d9d2c3', ST = C('#f4f0e8'), ST2 = C('#e6e0d2');
    killNear(X0 - 0.5, Z0 - 0.5, X1 + 0.5, Z1 + 0.5, o => o.geometry && o.geometry.type === 'BoxGeometry' && o.position.y > 1); // la vecchia croce sul tetto
    const glassEm = (ctx, x, y, r) => { const gr = ctx.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, '#ffe7a0'); gr.addColorStop(0.35, '#ff5a7a'); gr.addColorStop(0.7, '#3a6dff'); gr.addColorStop(1, '#1b2a80'); return gr; };
    const stainedArch = (p, u, v, w, hh, frameCol) => {
      p.arch(u - 0.025, v - 0.02, w + 0.05, hh + 0.045, frameCol, 0.72);
      p.arch(u, v, w, hh, '#27303b', 0.28);
      p.ge.save(); const x = p.X(u + w / 2), y = p.Y(v + hh * 0.6); p.ge.fillStyle = glassEm(p.ge, x, y, hh * p.S * 0.7); p.ge.beginPath(); const r = w / 2; p.ge.moveTo(p.X(u), p.Y(v)); p.ge.lineTo(p.X(u), p.Y(v + hh - r)); p.ge.arc(p.X(u + r), p.Y(v + hh - r), r * p.S, Math.PI, 0); p.ge.lineTo(p.X(u + w), p.Y(v)); p.ge.closePath(); p.ge.fill(); p.ge.restore();
      p.rect(u + w / 2 - 0.006, v, 0.012, hh * 0.85, frameCol, 0.6);
    };
    // --- facciata a sud ---
    const pf = painter(FW, HF, 150);
    pf.fill(TRAV); pf.blocks(0.22, 0.48, JOINT, 0.46);
    for (const u of [0, FW - 0.12]) pf.rect(u, 0, 0.12, HF, '#f6f3ec', 0.64);
    pf.rect(0, 1.95, FW, 0.1, '#f7f4ee', 0.7); pf.rect(0, 1.93, FW, 0.02, '#cfc7b5', 0.42);
    pf.rect(0, HF - 0.16, FW, 0.16, '#f7f4ee', 0.72);
    // portale maggiore con lunetta dorata
    const pw = Math.min(0.9, FW * 0.26), pu = FW / 2 - pw / 2;
    pf.arch(pu - 0.07, 0, pw + 0.14, 1.36, '#e4ddce', 0.72);
    pf.arch(pu, 0, pw, 1.24, '#3f3428', 0.32);
    pf.arch(pu + 0.05, 0.86, pw - 0.1, 0.36, '#c7a24a', 0.45, '#ffcf86');
    for (const [du, dv] of [[0.06, 0.08], [0.3, 0.08], [0.06, 0.46], [0.3, 0.46]]) pf.rect(pu + du, dv, 0.2, 0.32, '#4d4032', 0.36);
    pf.rect(pu - 0.1, 1.38, pw + 0.2, 0.06, '#f7f4ee', 0.74);
    // rosone
    const rc = FW / 2, rv = 2.95, rr = Math.min(0.62, FW * 0.18);
    pf.circle(rc, rv, rr + 0.07, '#ebe5d8', 0.74); pf.circle(rc, rv, rr, '#202a36', 0.3);
    pf.ge.save(); pf.ge.fillStyle = glassEm(pf.ge, pf.X(rc), pf.Y(rv), rr * pf.S); pf.ge.beginPath(); pf.ge.arc(pf.X(rc), pf.Y(rv), rr * pf.S, 0, 7); pf.ge.fill(); pf.ge.restore();
    pf.g.strokeStyle = '#ebe5d8'; pf.gh.strokeStyle = gray(0.7); pf.ge.strokeStyle = '#000';
    for (const ctx of [pf.g, pf.gh, pf.ge]) { ctx.lineWidth = Math.max(2, pf.S * 0.025); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(pf.X(rc), pf.Y(rv)); ctx.lineTo(pf.X(rc + Math.cos(a) * rr), pf.Y(rv + Math.sin(a) * rr)); ctx.stroke(); } ctx.beginPath(); ctx.arc(pf.X(rc), pf.Y(rv), rr * pf.S * 0.35, 0, 7); ctx.stroke(); }
    // portali laterali con oculi
    for (const uc of [FW * 0.17, FW * 0.83]) {
      pf.arch(uc - 0.19, 0, 0.38, 0.86, '#e4ddce', 0.7); pf.arch(uc - 0.14, 0, 0.28, 0.78, '#3f3428', 0.32);
      pf.circle(uc, 1.55, 0.15, '#ebe5d8', 0.72); pf.circle(uc, 1.55, 0.11, '#202a36', 0.3, '#5f7cff');
    }
    pf.grain(0.08);
    const gf = new hd.GB(); wall(gf, 's', tx1, X1, Z1, 0, HF, [0, 0, 1, 1]);
    mesh(gf, pf.material({ night: 2.2 }));
    // attico con la scritta in bronzo
    const pa = painter(AW, HA - HF, 150);
    pa.fill(TRAV); pa.rect(0, 0, AW, 0.06, '#f7f4ee', 0.7); pa.rect(0.1, 0.13, AW - 0.2, 0.16, '#e9e3d6', 0.55);
    pa.g.fillStyle = '#7b6a48'; for (let k = 0; k < 12; k++) pa.g.fillRect(pa.X(0.16 + k * 0.092), pa.Y(0.27), pa.S * 0.05, pa.S * 0.12);
    pa.rect(0, HA - HF - 0.06, AW, 0.06, '#f7f4ee', 0.72); pa.grain(0.06);
    const ga = new hd.GB(); wall(ga, 's', FC - AW / 2, FC + AW / 2, Z1, HF, HA, [0, 0, 1, 1]);
    wall(ga, 'e', Z1 - 0.3, Z1, FC + AW / 2, HF, HA, [0, 0, 0.2, 1]); wall(ga, 'w', Z1 - 0.3, Z1, FC - AW / 2, HF, HA, [0, 0, 0.2, 1]);
    mesh(ga, pa.material({ night: 0 }));
    tbox(FC - AW / 2, HF, Z1 - 0.32, FC + AW / 2, HA, Z1 - 0.3, ST);
    // --- fianchi: gruppi di tre finestre ad arco (vetrate) ---
    const sideWall = (len, hgt, groups) => {
      const p = painter(len, hgt, 120);
      p.fill(TRAV); p.blocks(0.22, 0.48, JOINT, 0.46);
      p.rect(0, 1.95, len, 0.08, '#f7f4ee', 0.68); p.rect(0, hgt - 0.14, len, 0.14, '#f7f4ee', 0.7);
      for (let k = 0; k <= groups; k++) p.rect(k * len / groups - 0.05, 0, 0.1, hgt, '#f6f3ec', 0.62);
      for (let k = 0; k < groups; k++) {
        const cu = (k + 0.5) * len / groups;
        stainedArch(p, cu - 0.24, 2.3, 0.13, 0.75, '#ebe5d8'); stainedArch(p, cu - 0.065, 2.3, 0.13, 0.95, '#ebe5d8'); stainedArch(p, cu + 0.11, 2.3, 0.13, 0.75, '#ebe5d8');
        stainedArch(p, cu - 0.09, 0.95, 0.18, 0.6, '#ebe5d8');
      }
      p.grain(0.08); return p.material({ night: 1.6 });
    };
    const lenE = Z1 - Z0, lenW = tz0 - Z0;
    const ge1 = new hd.GB(); wall(ge1, 'e', Z0, tz0, X1, 0, HN, [0, 0, 1, 1]); mesh(ge1, sideWall(tz0 - Z0, HN, 3));
    const gw1 = new hd.GB(); wall(gw1, 'w', Z0, tz0, X0, 0, HN, [0, 0, 1, 1]); mesh(gw1, sideWall(lenW, HN, 3));
    const gn1 = new hd.GB(); wall(gn1, 'n', X0, X1, Z0, 0, HN, [0, 0, 1, 1]); mesh(gn1, sideWall(X1 - X0, HN, 2));
    // risvolto della facciata sul fianco est (la campata davanti è alta come la facciata)
    const pr = painter(TW, HF, 150); pr.fill(TRAV); pr.blocks(0.22, 0.48, JOINT, 0.46); pr.rect(0, 1.95, TW, 0.1, '#f7f4ee', 0.7); pr.rect(0, HF - 0.16, TW, 0.16, '#f7f4ee', 0.72); pr.rect(TW - 0.12, 0, 0.12, HF, '#f6f3ec', 0.64); stainedArch(pr, TW / 2 - 0.1, 2.4, 0.2, 1.0, '#ebe5d8'); pr.grain(0.08);
    const gr1 = new hd.GB(); wall(gr1, 'e', tz0, Z1, X1, 0, HF, [0, 0, 1, 1]); mesh(gr1, pr.material({ night: 1.6 }));
    // timpano nord (triangolo sotto il tetto)
    const xr = (X0 + X1) / 2, RISE = 0.75;
    tbox(X0 - 0.06, HN - 0.12, Z0 - 0.06, X1 + 0.06, HN, Z1 - 0.05, ST2);
    hd.chunkGB('trim', xr, Z0).tri([X1, HN, Z0], [X0, HN, Z0], [xr, HN + RISE, Z0], [0, 0, -1], [0, 0], [1, 0], [0.5, 1], [ST.r, ST.g, ST.b]);
    // lesene e cornici in rilievo sulla facciata
    for (const x of [tx1, X1 - 0.12]) tbox(x, 0, Z1 - 0.01, x + 0.12, HF, Z1 + 0.04, ST);
    tbox(tx1, 1.95, Z1 - 0.01, X1, 2.05, Z1 + 0.06, ST); tbox(tx1 - 0.02, HF - 0.16, Z1 - 0.01, X1 + 0.03, HF, Z1 + 0.08, ST);
    tbox(FC - AW / 2 - 0.02, HA - 0.06, Z1 - 0.33, FC + AW / 2 + 0.02, HA, Z1 + 0.05, ST);
    // tetto della navata con la scritta
    const fx0 = b.x0, fz0 = b.z0, fx1 = b.x1 + 1, fz1 = b.z1 + 1, O = 0.08;
    labelRoof(b.label, fx0, fz0, fx1, fz1, [
      [[X0 - O, HN, Z0 - O], [X0 - O, HN, Z1 - 0.3], [xr, HN + RISE, Z1 - 0.3], [xr, HN + RISE, Z0 - O]],
      [[X1 + O, HN, Z1 - 0.3], [X1 + O, HN, Z0 - O], [xr, HN + RISE, Z0 - O], [xr, HN + RISE, Z1 - 0.3]]
    ], 'rgb(214,198,180)');
    // --- campanile ---
    const SH = 5.25, BH = 1.0, tcx = X0 + TW / 2, tcz = Z1 - TW / 2;
    const ps = painter(TW, SH, 130);
    ps.fill(TRAV); ps.blocks(0.22, 0.48, JOINT, 0.46);
    for (const u of [0, TW - 0.1]) ps.rect(u, 0, 0.1, SH, '#f6f3ec', 0.64);
    for (const v of [1.95, HF - 0.16]) ps.rect(0, v, TW, 0.12, '#f7f4ee', 0.7);
    ps.arch(TW / 2 - 0.06, 3.0, 0.12, 0.42, '#27303b', 0.3, '#ffcf86'); ps.arch(TW / 2 - 0.06, 1.0, 0.12, 0.42, '#27303b', 0.3);
    ps.grain(0.08);
    const pb = painter(TW, BH, 130);
    pb.fill(TRAV); pb.rect(0, 0, TW, 0.08, '#f7f4ee', 0.7); pb.rect(0, BH - 0.1, TW, 0.1, '#f7f4ee', 0.72);
    for (const u of [TW * 0.14, TW * 0.53]) { pb.arch(u - 0.03, 0.1, TW * 0.31 + 0.06, 0.78, '#ebe5d8', 0.72); pb.arch(u, 0.12, TW * 0.31, 0.72, '#151515', 0.15, '#3a2a10'); }
    pb.rect(TW / 2 - 0.03, 0.1, 0.06, 0.7, '#ebe5d8', 0.7); pb.grain(0.06);
    const gs = new hd.GB(), gb2 = new hd.GB();
    const x0t = X0, x1t = tx1, z0t = tz0, z1t = Z1;
    for (const [side, a0, a1, c] of [['s', x0t, x1t, z1t], ['n', x0t, x1t, z0t], ['e', z0t, z1t, x1t], ['w', z0t, z1t, x0t]]) { wall(gs, side, a0, a1, c, 0, SH, [0, 0, 1, 1]); wall(gb2, side, a0, a1, c, SH, SH + BH, [0, 0, 1, 1]); }
    mesh(gs, ps.material({ night: 1.2 })); mesh(gb2, pb.material({ night: 0.6 }));
    tbox(x0t - 0.06, SH + BH, z0t - 0.06, x1t + 0.06, SH + BH + 0.12, z1t + 0.06, ST);
    tbox(x0t - 0.03, SH - 0.06, z0t - 0.03, x1t + 0.03, SH + 0.02, z1t + 0.03, ST);
    const oct = new THREE.CylinderGeometry(0.34 * KT, 0.37 * KT, 0.5 * KT, 8); oct.translate(0, 0.25, 0);
    tgeo(oct, hd.mtx(tcx, SH + BH + 0.12, tcz, 0, Math.PI / 8, 0), ST); const TOP = SH + BH + 0.12 + 0.5 * KT;
    const octRim = new THREE.CylinderGeometry(0.4 * KT, 0.4 * KT, 0.06, 8); tgeo(octRim, hd.mtx(tcx, TOP + 0.03, tcz, 0, Math.PI / 8, 0), ST);
    const SPH = 1.2 * KT, spire = new THREE.ConeGeometry(0.37 * KT, SPH, 8); spire.translate(0, SPH / 2, 0);
    tgeo(spire, hd.mtx(tcx, TOP + 0.06, tcz, 0, Math.PI / 8, 0), C('#5e9c80'));
    const T2 = TOP + 0.06 + SPH, ball = new THREE.SphereGeometry(0.06, 8, 6); tgeo(ball, hd.mtx(tcx, T2, tcz), C('#c9a54a'));
    tbox(tcx - 0.015, T2, tcz - 0.015, tcx + 0.015, T2 + 0.3, tcz + 0.015, C('#c9a54a'));
    tbox(tcx - 0.09, T2 + 0.18, tcz - 0.015, tcx + 0.09, T2 + 0.215, tcz + 0.015, C('#c9a54a'));
  });

  /* ======================= AURUM ("ORUM") ======================= */
  hd.safe('Aurum', () => {
    const L = LMS.orum; if (!L) return;
    const b = L.b, X0 = b.x0 + 0.02, X1 = b.x1 + 0.98, Z0 = b.z0 + 0.02, Z1 = b.z1 + 0.98;
    const W = X1 - X0, CW = Math.min(2.1, W * 0.36), cx0 = (X0 + X1) / 2 - CW / 2, cx1 = cx0 + CW;
    const H2 = 1.9, HAt = 2.36, ZW = Z1 - 0.38, LD = 0.42, ZB = Z1 - LD, ZV = Z1 - 1.65;
    const CREAM = '#ece4d4', STONE = C('#e8e0cf'), BRICK = '#c9a77a';
    // --- loggia: arcate a giorno su due piani (le aperture sono vuote davvero) ---
    const pl = painter(CW, H2, 160);
    pl.fill(CREAM);
    const n = 5, ow = CW * 0.13, pier = (CW - n * ow) / (n + 1);
    pl.rect(0, 0.86, CW, 0.12, '#f3ede2', 0.7); pl.rect(0, H2 - 0.1, CW, 0.1, '#f3ede2', 0.7);
    for (let k = 0; k < n; k++) { const u = pier + k * (ow + pier); pl.arch(u - 0.02, 0.03, ow + 0.04, 0.82, '#f5efe4', 0.68); pl.arch(u - 0.02, 1.0, ow + 0.04, 0.82, '#f5efe4', 0.68); }
    for (let k = 0; k <= n; k++) { const u = pier / 2 + k * (ow + pier) - 0.015; pl.rect(u - 0.012, 0, 0.03 + 0.024, 0.86, '#f7f2e8', 0.66); pl.rect(u - 0.012, 1.0, 0.054, 0.84, '#f7f2e8', 0.66); }
    pl.grain(0.06);
    pl.hole(ctx => { for (let k = 0; k < n; k++) { const u = pier + k * (ow + pier); for (const [v0, hh] of [[0.0, 0.8], [1.0, 0.78]]) { const r = ow / 2; ctx.beginPath(); ctx.moveTo(pl.X(u), pl.Y(v0)); ctx.lineTo(pl.X(u), pl.Y(v0 + hh - r)); ctx.arc(pl.X(u + r), pl.Y(v0 + hh - r), r * pl.S, Math.PI, 0); ctx.lineTo(pl.X(u + ow), pl.Y(v0)); ctx.closePath(); ctx.fill(); } } });
    const g1 = new hd.GB(); wall(g1, 's', cx0, cx1, Z1, 0, H2, [0, 0, 1, 1]); mesh(g1, pl.material({ alpha: true, night: 0 }));
    // fondo della loggia: porte e finestre illuminate la sera
    const pk = painter(CW, H2, 120);
    pk.fill('#e6d8c2');
    for (const [v0, hh] of [[0.05, 0.62], [1.05, 0.55]]) for (const uc of [0.2, 0.5, 0.8]) { pk.rect(CW * uc - 0.09, v0, 0.18, hh, '#2d2318', 0.3, '#ffcb7a'); pk.rect(CW * uc - 0.11, v0 + hh, 0.22, 0.05, '#efe7d8', 0.7); }
    for (const uc of [0.35, 0.65]) { pk.circle(CW * uc, 0.55, 0.035, '#fff1c8', 0.6, '#fff1c8'); pk.circle(CW * uc, 1.5, 0.035, '#fff1c8', 0.6, '#fff1c8'); }
    pk.rect(0, 0.93, CW, 0.05, '#d9ccb6', 0.6);
    const g2 = new hd.GB(); wall(g2, 's', cx0, cx1, ZB, 0, H2, [0, 0, 1, 1]); mesh(g2, pk.material({ night: 1.8 }));
    tbox(cx0, 0.9, ZB, cx1, 0.96, Z1 - 0.01, STONE); tbox(cx0, 0, ZB, cx1, 0.02, Z1, STONE);
    tbox(cx0 - 0.05, 0, ZB, cx0 + 0.02, H2, Z1, STONE); tbox(cx1 - 0.02, 0, ZB, cx1 + 0.05, H2, Z1, STONE);
    tbox(cx0, H2 - 0.04, ZB, cx1, H2, Z1, STONE);
    // balaustra del primo piano
    const pbz = painter(CW, 0.26, 200);
    pbz.fill('#f2ecdf'); pbz.rect(0, 0.21, CW, 0.05, '#f6f1e6', 0.72); pbz.rect(0, 0, CW, 0.04, '#f6f1e6', 0.7);
    pbz.hole(ctx => { const s = 0.06; for (let u = 0.02; u < CW - 0.03; u += s) { ctx.beginPath(); ctx.ellipse(pbz.X(u + s / 2), pbz.Y(0.125), s * pbz.S * 0.22, 0.07 * pbz.S, 0, 0, 7); ctx.fill(); ctx.fillRect(pbz.X(u + 0.004), pbz.Y(0.2), pbz.S * 0.012, pbz.S * 0.15); ctx.fillRect(pbz.X(u + s - 0.016), pbz.Y(0.2), pbz.S * 0.012, pbz.S * 0.15); } });
    const gbz = new hd.GB(); wall(gbz, 's', cx0, cx1, Z1 - 0.03, 0.96, 1.22, [0, 0, 1, 1]); mesh(gbz, pbz.material({ alpha: true, night: 0 }));
    // fascia con gli oculi sopra la loggia
    const po = painter(CW, HAt - H2, 160);
    po.fill(CREAM); po.rect(0, 0, CW, 0.05, '#f6f1e6', 0.72); po.rect(0, HAt - H2 - 0.05, CW, 0.05, '#f6f1e6', 0.72);
    for (let k = 0; k < n; k++) { const u = pier + k * (ow + pier) + ow / 2; po.circle(u, (HAt - H2) / 2, 0.075, '#e0d6c3', 0.72); po.circle(u, (HAt - H2) / 2, 0.055, '#26303a', 0.3, '#ffcf86'); }
    po.grain(0.05);
    const go = new hd.GB(); wall(go, 's', cx0, cx1, Z1, H2, HAt, [0, 0, 1, 1]); mesh(go, po.material({ night: 1.2 }));
    // pilastri d'angolo del corpo centrale
    for (const x of [cx0 - 0.08, cx1]) tbox(x, 0, Z1 - 0.02, x + 0.08, HAt, Z1 + 0.06, STONE);
    // --- muri in mattoni gialli (ali e resto del corpo centrale) ---
    const brickTile = (() => {
      const p = painter(1, 0.95, 160);
      p.fill(BRICK); p.blocks(0.045, 0.14, '#b59167', 0.42);
      p.rect(0, 0, 1, 0.08, '#d7cbb4', 0.6);
      p.rect(0.36, 0.22, 0.28, 0.52, '#e3d8c2', 0.72); p.rect(0.39, 0.25, 0.22, 0.46, '#2b3440', 0.28, '#ffcf86');
      p.rect(0.49, 0.25, 0.02, 0.46, '#e3d8c2', 0.6); p.rect(0.33, 0.74, 0.34, 0.05, '#e3d8c2', 0.74);
      p.rect(0, 0.9, 1, 0.05, '#d7cbb4', 0.66); p.grain(0.1);
      return p.material({ repeat: true, night: 1.3 });
    })();
    const gbk = new hd.GB();
    const bw = (side, a0, a1, c, y0, y1) => { const len = a1 - a0; wall(gbk, side, a0, a1, c, y0, y1, [0, y0 / 0.95, len, y1 / 0.95]); };
    for (const [wx0, wx1] of [[X0, cx0 - 0.08], [cx1 + 0.08, X1]]) {
      bw('s', wx0, wx1, ZW, 0, H2); bw('n', wx0, wx1, ZV, 0, H2);
      if (wx0 === X0) bw('w', ZV, ZW, X0, 0, H2); else bw('e', ZV, ZW, X1, 0, H2);
      tbox(wx0 - 0.1, H2, ZV - 0.1, wx1 + 0.1, H2 + 0.07, ZW + 0.1, STONE);
      for (const x of [wx0, wx1 - 0.07]) tbox(x, 0, ZW - 0.01, x + 0.07, H2, ZW + 0.03, C('#ddd2bd'));
    }
    bw('w', ZV, ZB, cx0 - 0.08, 0, HAt); bw('e', ZV, ZB, cx1 + 0.08, 0, HAt); bw('n', cx0 - 0.08, cx1 + 0.08, ZV, 0, HAt);
    mesh(gbk, brickTile);
    tbox(cx0 - 0.2, HAt, ZV - 0.12, cx1 + 0.2, HAt + 0.07, Z1 + 0.14, STONE);
    // tetti a padiglione grigi con la gronda larga, e la scritta
    const fx0 = b.x0, fz0 = b.z0, fx1 = b.x1 + 1, fz1 = b.z1 + 1;
    // --- dietro la villa: l'anello a ferro di cavallo attorno alla corte (come si vede dall'alto) ---
    const RC = (X1 - X0) / 2, RW = 0.72, RI = RC - RW, ccx = (X0 + X1) / 2, ccz = ZV, HR = 1.35, NSG = 28;
    const ringTile = (() => {
      const p = painter(1, 0.675, 160);
      p.fill(BRICK); p.blocks(0.045, 0.14, '#b59167', 0.42);
      p.arch(0.36, 0.1, 0.28, 0.48, '#e3d8c2', 0.72); p.arch(0.39, 0.12, 0.22, 0.43, '#2b3440', 0.28, '#ffcf86');
      p.rect(0, 0, 1, 0.05, '#d7cbb4', 0.6); p.grain(0.1);
      return p.material({ repeat: true, night: 1.1 });
    })();
    const gr = new hd.GB(), arcPt = (r, a) => [ccx + Math.cos(a) * r, ccz + Math.sin(a) * r];
    for (let k = 0; k < NSG; k++) {
      const a0 = Math.PI + k / NSG * Math.PI, a1 = Math.PI + (k + 1) / NSG * Math.PI, am = (a0 + a1) / 2;
      for (const [r, sgn] of [[RC, 1], [RI, -1]]) {
        const p0 = arcPt(r, a0), p1 = arcPt(r, a1), u0 = r * (a0 - Math.PI), u1 = r * (a1 - Math.PI);
        const n = [Math.cos(am) * sgn, 0, Math.sin(am) * sgn];
        for (const f of [0, 1]) { const y0 = f * HR / 2, y1 = (f + 1) * HR / 2;
          if (sgn > 0) gr.quad([p1[0], y0, p1[1]], [p0[0], y0, p0[1]], [p0[0], y1, p0[1]], [p1[0], y1, p1[1]], n, [u1, 0, u0, 1]);
          else gr.quad([p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [p1[0], y1, p1[1]], [p0[0], y1, p0[1]], n, [u0, 0, u1, 1]); }
      }
      // parapetto bianco sul bordo esterno
      const q0 = arcPt(RC - 0.02, a0), q1 = arcPt(RC - 0.02, a1);
      tbox(Math.min(q0[0], q1[0]) - 0.03, HR, Math.min(q0[1], q1[1]) - 0.03, Math.max(q0[0], q1[0]) + 0.03, HR + 0.16, Math.max(q0[1], q1[1]) + 0.03, C('#f3efe6'));
    }
    mesh(gr, ringTile);
    // corte lastricata
    const court = new THREE.CircleGeometry(RI, 24, Math.PI, Math.PI); court.rotateX(-Math.PI / 2);
    tgeo(court, hd.mtx(ccx, 0.02, ccz), C('#d8d0c0'));
    // tetti: ali e corpo centrale a padiglione, anello piano (terrazzo), con la scritta sulla villa
    const faces = [
      ...hipFaces(X0 - 0.1, ZV - 0.1, cx0 - 0.08 + 0.1, ZW + 0.1, H2 + 0.07, 0.36),
      ...hipFaces(cx1 + 0.08 - 0.1, ZV - 0.1, X1 + 0.1, ZW + 0.1, H2 + 0.07, 0.36),
      ...hipFaces(cx0 - 0.2, ZV - 0.12, cx1 + 0.2, Z1 + 0.14, HAt + 0.07, 0.42)
    ];
    for (let k = 0; k < NSG; k++) { const a0 = Math.PI + k / NSG * Math.PI, a1 = Math.PI + (k + 1) / NSG * Math.PI, o0 = arcPt(RC, a0), o1 = arcPt(RC, a1), i0 = arcPt(RI, a0), i1 = arcPt(RI, a1); faces.push([[o0[0], HR, o0[1]], [o1[0], HR, o1[1]], [i1[0], HR, i1[1]], [i0[0], HR, i0[1]]]); }
    const fz0b = b.z0, fz1b = b.z1 + 1, va = (ZV - fz0b) / (fz1b - fz0b);
    labelRoof(b.label, fx0, fz0b, fx1, fz1b, faces, 'rgb(150,120,112)', [0.06, va + 0.04, 0.94, 0.98]);
  });

  /* ======================= TEATRO POMPONI ======================= */
  hd.safe('Teatro Pomponi', () => {
    const L = LMS.pomponi; if (!L || !hd.facade) return;
    const b = L.b, X0 = b.x0 + 0.02, X1 = b.x1 + 0.98, Z0 = b.z0 + 0.02, Z1 = b.z1 + 0.98;
    const R = 0.78, cx = X0 + R, cz = Z1 - R, FLn = b.fl, Ht = FLn * FL, tc = L.tc;
    const F = hd.facade, fg = new hd.GB({ color: true, extra: true });
    const COL = 3; // persiane marroni, finestre con la cornicetta sopra
    const lighter = [tc[0] * 1.12, tc[1] * 1.12, tc[2] * 1.1];
    // una parete fatta a campate: rows(f, k, nBays) → riga dell'atlante
    const bays = (pts, rows, shop) => { // pts: estremi [x,z] del muro, normale verso fuori a destra del verso
      const [[ax, az], [bx, bz]] = pts, len = Math.hypot(bx - ax, bz - az), nb = Math.max(1, Math.round(len)), nx = (bz - az) / len, nz = -(bx - ax) / len;
      for (let k = 0; k < nb; k++) {
        const t0 = k / nb, t1 = (k + 1) / nb, p0 = [ax + (bx - ax) * t0, az + (bz - az) * t0], p1 = [ax + (bx - ax) * t1, az + (bz - az) * t1];
        for (let f = 0; f < FLn; f++) {
          const row = rows(f, k, nb), uv = F.cellUV(row >= 4 && row <= 6 ? (COL + k) % F.NC : COL, row);
          const ex = hd.hash(k * 7 + f, Math.round((ax + az) * 13)) * 0.999 + (row === 4 ? 2 : 0);
          fg.quad([p0[0], f * FL, p0[1]], [p1[0], f * FL, p1[1]], [p1[0], (f + 1) * FL, p1[1]], [p0[0], (f + 1) * FL, p0[1]], [nx, 0, nz], uv, tc, ex);
        }
        if (k > 0) { // lesena tra le campate
          const lx = p0[0] + nx * 0.012, lz = p0[1] + nz * 0.012, ux = (bx - ax) / len * 0.035, uz = (bz - az) / len * 0.035;
          tbox(Math.min(lx - ux, lx + ux + nx * 0.025), FL, Math.min(lz - uz, lz + uz + nz * 0.025), Math.max(lx - ux, lx + ux + nx * 0.025), Ht, Math.max(lz - uz, lz + uz + nz * 0.025), lighter);
        }
      }
      return nb;
    };
    // ovest (facciata principale, col balcone centrale), da nord a sud
    const balz = [];
    bays([[X0, Z0], [X0, cz]], (f, k, nb) => f === 0 ? (k === Math.floor(nb / 2) ? 5 : 4) : f === 1 && (k === 1 || k === 2) ? 3 : (f + k) % 3 === 2 ? 2 : 0, true);
    // angolo arrotondato: una finestra per piano, curvata
    const NS = 8;
    for (let s = 0; s < NS; s++) {
      const a0 = Math.PI - (s / NS) * Math.PI / 2, a1 = Math.PI - ((s + 1) / NS) * Math.PI / 2, am = (a0 + a1) / 2;
      const p0 = [cx + Math.cos(a0) * R, cz + Math.sin(a0) * R], p1 = [cx + Math.cos(a1) * R, cz + Math.sin(a1) * R];
      for (let f = 0; f < FLn; f++) {
        const row = f === 0 ? 4 : f === 1 ? 3 : 0, c = F.cellUV(row === 4 ? (COL + 1) % F.NC : COL, row);
        const uw = c[2] - c[0], uv = [c[0] + uw * s / NS, c[1], c[0] + uw * (s + 1) / NS, c[3]];
        fg.quad([p0[0], f * FL, p0[1]], [p1[0], f * FL, p1[1]], [p1[0], (f + 1) * FL, p1[1]], [p0[0], (f + 1) * FL, p0[1]], [Math.cos(am), 0, Math.sin(am)], uv, tc, row === 4 ? 2.5 : hd.hash(s, f) * 0.999);
      }
    }
    // sud, est (il caffè sul parco) e nord
    bays([[cx, Z1], [X1, Z1]], (f) => f === 0 ? 4 : f === 1 ? 2 : 0);
    bays([[X1, Z1], [X1, Z0]], (f, k) => f === 0 ? (k === 2 ? 5 : 4) : (f + k) % 2 ? 0 : 2);
    bays([[X1, Z0], [X0, Z0]], (f, k) => f === 0 ? 6 : 0);
    const fm = new THREE.Mesh(fg.geometry(), F.mat); fm.castShadow = true; fm.receiveShadow = true; fm.userData.hd = 1; scene.add(fm);
    // fasce marcapiano e cornicione, anche lungo la curva
    const ring = (y0, y1, out) => {
      tbox(X0 - out, y0, Z0 - out, X1 + out, y1, Z0 + 0.02, lighter); tbox(X1 - 0.02, y0, Z0, X1 + out, y1, Z1 + out, lighter);
      tbox(cx, y0, Z1 - 0.02, X1 + out, y1, Z1 + out, lighter); tbox(X0 - out, y0, Z0, X0 + 0.02, y1, cz, lighter);
      const seg = new THREE.CylinderGeometry(R + out, R + out, y1 - y0, 16, 1, false, -Math.PI / 2, Math.PI / 2); seg.translate(0, (y0 + y1) / 2, 0);
      tgeo(seg, hd.mtx(cx, 0, cz, 0, Math.PI, 0), lighter);
    };
    ring(FL - 0.03, FL + 0.03, 0.035); ring(Ht - 0.1, Ht, 0.07);
    // balconi con balaustra: centrale a ovest e curvo sull'angolo
    const pbal = painter(1, 0.2, 200);
    pbal.fill('#eee6d6'); pbal.rect(0, 0.16, 1, 0.04, '#f4eee2', 0.72); pbal.rect(0, 0, 1, 0.035, '#f4eee2', 0.7);
    pbal.hole(ctx => { for (let u = 0.02; u < 0.98; u += 0.07) { ctx.beginPath(); ctx.ellipse(pbal.X(u + 0.035), pbal.Y(0.1), 0.016 * pbal.S, 0.055 * pbal.S, 0, 0, 7); ctx.fill(); } });
    const balMat = pbal.material({ alpha: true, night: 0, repeat: true });
    const gbl = new hd.GB(), y0 = FL, D = 0.26;
    const zb0 = Z0 + (cz - Z0) * 0.25, zb1 = Z0 + (cz - Z0) * 0.75;
    tbox(X0 - D, y0 - 0.04, zb0, X0, y0, zb1, C('#e6ddcc'));
    gbl.quad([X0 - D, y0, zb0], [X0 - D, y0, zb1], [X0 - D, y0 + 0.2, zb1], [X0 - D, y0 + 0.2, zb0], [-1, 0, 0], [0, 0, zb1 - zb0, 1]);
    for (const zz of [zb0, zb1]) gbl.quad([X0, y0, zz], [X0 - D, y0, zz], [X0 - D, y0 + 0.2, zz], [X0, y0 + 0.2, zz], [0, 0, zz === zb0 ? -1 : 1], [0, 0, D, 1]);
    const NB = 10;
    for (let s = 0; s < NB; s++) {
      const a0 = Math.PI - (s / NB) * Math.PI / 2, a1 = Math.PI - ((s + 1) / NB) * Math.PI / 2, am = (a0 + a1) / 2, r2 = R + D;
      const p0 = [cx + Math.cos(a0) * r2, cz + Math.sin(a0) * r2], p1 = [cx + Math.cos(a1) * r2, cz + Math.sin(a1) * r2];
      gbl.quad([p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [p1[0], y0 + 0.2, p1[1]], [p0[0], y0 + 0.2, p0[1]], [Math.cos(am), 0, Math.sin(am)], [s * 0.15, 0, (s + 1) * 0.15, 1]);
    }
    const slab = new THREE.CylinderGeometry(R + D, R + D, 0.04, 20, 1, false, -Math.PI / 2, Math.PI / 2); slab.translate(0, y0 - 0.02, 0);
    tgeo(slab, hd.mtx(cx, 0, cz, 0, Math.PI, 0), C('#e6ddcc'));
    mesh(gbl, balMat);
    // tetto a padiglione con l'angolo arrotondato e la scritta
    const O = 0.08, ye = Ht + 0.02, rise = 0.6, ex0 = X0 - O, ex1 = X1 + O, ez0 = Z0 - O, ez1 = Z1 + O, w = ex1 - ex0, rz0 = ez0 + w / 2, rz1 = ez1 - w / 2, xm = (ex0 + ex1) / 2;
    const ra = [xm, ye + rise, rz0], rb = [xm, ye + rise, rz1], RO = R + O, ccx = cx, ccz = cz;
    const faces = [
      [[ex0, ye, ez0], [ex0, ye, ccz], rb, ra],
      [[ex1, ye, ez1], [ex1, ye, ez0], ra, rb],
      [[ex1, ye, ez0], [ex0, ye, ez0], ra],
      [[ccx, ye, ez1], [ex1, ye, ez1], rb]
    ];
    for (let s = 0; s < NS; s++) { const a0 = Math.PI - (s / NS) * Math.PI / 2, a1 = Math.PI - ((s + 1) / NS) * Math.PI / 2; faces.push([[ccx + Math.cos(a0) * RO, ye, ccz + Math.sin(a0) * RO], [ccx + Math.cos(a1) * RO, ye, ccz + Math.sin(a1) * RO], rb]); }
    labelRoof(b.label, b.x0, b.z0, b.x1 + 1, b.z1 + 1, faces, 'rgb(236,226,214)');
    // il dehors del caffè, sul lato del parco
    const tX = [X1 + 0.5, X1 + 1.2], tZ = [Z0 + 0.6, Z0 + 1.75, Z0 + 2.9, Z0 + 4.05];
    const top = new THREE.CylinderGeometry(0.13, 0.13, 0.02, 14), leg = new THREE.CylinderGeometry(0.015, 0.03, 0.28, 6), seat = new THREE.BoxGeometry(0.11, 0.02, 0.11), back = new THREE.BoxGeometry(0.11, 0.12, 0.015);
    const umb = new THREE.ConeGeometry(0.46, 0.16, 12), pole = new THREE.CylinderGeometry(0.012, 0.012, 0.7, 5);
    let k = 0;
    for (const x of tX) for (const z of tZ) {
      tgeo(top, hd.mtx(x, 0.29, z), C('#f2efe8')); tgeo(leg, hd.mtx(x, 0.14, z), C('#3a3a3a'));
      for (const [dx, dz, ry] of [[0.2, 0, -Math.PI / 2], [-0.2, 0, Math.PI / 2]]) { tgeo(seat, hd.mtx(x + dx, 0.18, z + dz, 0, ry, 0), C('#2f5d3a')); tgeo(back, hd.mtx(x + dx * 1.3, 0.25, z + dz, 0, ry + Math.PI / 2, 0), C('#2f5d3a')); tgeo(leg, hd.mtx(x + dx, 0.08, z + dz, 0, 0, 0, 0.6, 0.6, 0.6), C('#2a2a2a')); }
      if (k++ % 2 === 0) { tgeo(pole, hd.mtx(x, 0.35, z), C('#ddd8cc')); tgeo(umb, hd.mtx(x, 0.76, z), C(k % 4 === 1 ? '#f1ece0' : '#c0392b')); }
    }
    const planter = new THREE.BoxGeometry(0.16, 0.12, 0.5), hedge = new THREE.BoxGeometry(0.14, 0.12, 0.46);
    for (let z = Z0 + 0.3; z < Z1 - 0.2; z += 0.55) { tgeo(planter, hd.mtx(X1 + 1.62, 0.06, z), C('#a0522d')); tgeo(hedge, hd.mtx(X1 + 1.62, 0.17, z), C('#3f7d3a')); }
  });

  /* ======================= STADIO ADRIATICO ======================= */
  // 1961: tribuna coperta da un lato e gradinata dall'altro, curve basse.
  // Anni '80 (atto 3, gli anni di Galeone): spalti su tutti e quattro i lati, curve piene, torri dei fari.
  hd.safe('Stadio', () => {
    const b = BUILD.find(x => x.id === 'stadio'); if (!b) return; hd.stadium = b;
    const X0 = b.x0 + 0.02, X1 = b.x1 + 0.98, Z0 = b.z0 + 0.02, Z1 = b.z1 + 0.98, h0 = b.fl * FL, M = 1.1;
    const px0 = b.x0 + M, px1 = b.x1 + 1 - M, pz0 = b.z0 + M, pz1 = b.z1 + 1 - M;
    // via il blocco a strisce; il campo e le bandiere scendono a terra
    const inside = o => o.position.x > X0 - 0.5 && o.position.x < X1 + 0.5 && o.position.z > Z0 - 0.5 && o.position.z < Z1 + 0.5;
    const kill = [], lower = [];
    scene.traverse(o => { if (!o.isMesh || o.userData.hd || !inside(o)) return; const p = o.geometry && o.geometry.parameters; if (o.geometry.type === 'BoxGeometry' && p && p.width > 3 && p.depth > 3) kill.push(o); else lower.push(o); });
    for (const o of kill) o.parent.remove(o);
    for (const o of lower) o.position.y = Math.max(0.03, o.position.y - h0 + 0.01);
    const eighties = ACT === 3, rng = hd.rng(1987);
    const SEAT = [C('#f2f2f2'), C('#5dade2')], CROWD = ['#c0392b', '#f4f1ea', '#5dade2', '#2c3e50', '#f1c40f', '#ecf0f1', '#1f4e8c', '#e67e22'].map(C);
    const concrete = C('#bdb7ab'), crowdP = eighties ? 0.72 : 0.45;
    // una gradinata lungo un lato: da (ax,az) a (bx,bz) sul bordo del campo, verso fuori (ox,oz), fino a profondità D
    const stand = (ax, az, bx, bz, ox, oz, D, nSteps, rise) => {
      const len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len, sd = D / nSteps;
      for (let k = 0; k < nSteps; k++) {
        const y1 = (k + 1) * rise, d0 = k * sd, d1 = (k + 1) * sd;
        for (let t = 0; t < len - 1e-3; t += 0.5) {
          const t1 = Math.min(len, t + 0.5), pts = [[ax + ux * t + ox * d0, az + uz * t + oz * d0], [ax + ux * t1 + ox * d1, az + uz * t1 + oz * d1]];
          const col = rng() < crowdP ? CROWD[Math.floor(rng() * CROWD.length)] : SEAT[k % 2];
          tbox(Math.min(pts[0][0], pts[1][0]), 0, Math.min(pts[0][1], pts[1][1]), Math.max(pts[0][0], pts[1][0]), y1, Math.max(pts[0][1], pts[1][1]), col);
        }
      }
      // muro esterno
      const ex = ox * D, ez = oz * D;
      tbox(Math.min(ax + ex, bx + ex) - Math.abs(oz) * 0 - (ox < 0 ? 0.06 : 0), 0, Math.min(az + ez, bz + ez) - (oz < 0 ? 0.06 : 0), Math.max(ax + ex, bx + ex) + (ox > 0 ? 0.06 : 0), nSteps * rise + 0.12, Math.max(az + ez, bz + ez) + (oz > 0 ? 0.06 : 0), concrete);
    };
    const D = M - 0.04;
    if (eighties) {
      stand(px0, pz0, px0, pz1, -1, 0, D, 8, 0.2);      // tribuna ovest
      stand(px1, pz0, px1, pz1, 1, 0, D, 8, 0.2);       // tribuna est
      stand(px0 - D, pz0, px1 + D, pz0, 0, -1, D, 8, 0.2); // curva nord
      stand(px0 - D, pz1, px1 + D, pz1, 0, 1, D, 8, 0.2);  // curva sud
    } else {
      stand(px0, pz0, px0, pz1, -1, 0, D, 7, 0.17);     // tribuna
      stand(px1, pz0 + 0.8, px1, pz1 - 0.8, 1, 0, D, 4, 0.14); // gradinata
      stand(px0 + 0.6, pz0, px1 - 0.6, pz0, 0, -1, D * 0.6, 2, 0.12);
      stand(px0 + 0.6, pz1, px1 - 0.6, pz1, 0, 1, D * 0.6, 2, 0.12);
    }
    // copertura della tribuna centrale (a ovest), su pilastri
    const topY = eighties ? 8 * 0.2 : 7 * 0.17, rz0 = pz0 + (pz1 - pz0) * 0.25, rz1 = pz1 - (pz1 - pz0) * 0.25;
    tbox(X0 - 0.04, topY + 0.75, rz0, px0 + 0.25, topY + 0.8, rz1, C('#d9d4ca'));
    for (let z = rz0; z <= rz1 + 1e-3; z += (rz1 - rz0) / 4) tbox(X0 + 0.02, 0, z - 0.03, X0 + 0.08, topY + 0.76, z + 0.03, concrete);
    if (eighties) {
      // torri dei fari negli angoli
      const lampG = new THREE.BoxGeometry(0.7, 0.45, 0.08);
      for (const [x, z] of [[X0 - 0.2, Z0 - 0.2], [X1 + 0.2, Z0 - 0.2], [X0 - 0.2, Z1 + 0.2], [X1 + 0.2, Z1 + 0.2]]) {
        tbox(x - 0.05, 0, z - 0.05, x + 0.05, 4.6, z + 0.05, C('#8a8f94'));
        const a = Math.atan2((px0 + px1) / 2 - x, (pz0 + pz1) / 2 - z);
        hd.chunkGB('metal', x, z).add(lampG, hd.mtx(x, 4.75, z, -0.5, a, 0), C('#5a5f64'));
        hd.chunkGB('bulb', x, z).add(lampG, hd.mtx(x + Math.sin(a) * 0.05, 4.75, z + Math.cos(a) * 0.05, -0.5, a, 0, 0.92, 0.85, 1), [1, 1, 1]);
      }
    }
  });
});
