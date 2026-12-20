/* Dino Volante HD — Pescara anni '80 (atto 3): le cose nuove della città, disegnate solo se il gioco base le prevede.
   Il gioco base (atto3.html) espone questi dati, tutti in coordinate della mappa già convertite:
     - ASSE_VIADOTTO = [[x,z], [x,z], ...]  percorso del viadotto dell'Asse Attrezzato, dall'imbocco (a terra) verso il bordo;
     - POI.asse                              l'imbocco: cartelli verdi A14 / A25 / Chieti;
     - POI.villa                             l'uscita sud verso Francavilla: cartello e lampioni della statale;
     - POMPONI_PARCHEGGIO = [x0,z0,x1,z1]    dove c'era il Teatro Pomponi: strisce e macchine parcheggiate;
     - SPECIAL 'baretto'                     il Baretto in Pineta (chiosco con veranda e insegna al neon).
   Se uno di questi non c'è, quella parte semplicemente non si disegna. */
HDX.safe('Pescara anni 80', () => {
  const hd = HDX; if (ACT !== 3) return;
  const L = hd.lmk || {}, C = L.C || (h => hd.col(h));
  const g = (x, z) => hd.chunkGB('trim', x, z);
  const nrm = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
  const rgb = c => (c.isColor ? [c.r, c.g, c.b] : c);

  /* ============================ ASSE ATTREZZATO ============================ */
  hd.safe('Asse Attrezzato', () => {
    if (typeof ASSE_VIADOTTO === 'undefined' || !Array.isArray(ASSE_VIADOTTO) || ASSE_VIADOTTO.length < 2) return;
    { const k = []; scene.traverse(o => { if (o.userData && (o.userData.asse || o.userData.asseBase)) k.push(o); }); for (const o of k) o.parent.remove(o); }
    const P = ASSE_VIADOTTO.map(([x, z]) => [x + 0.5, z + 0.5]);
    // la rampa parte dall'imbocco e sale verso ovest: la stradina resta libera, la macchina si ferma ai piedi della rampa
    const HD_ = 1.75, RAMP = 2.4, WD = 0.85, TH = 0.28;          // altezza dell'impalcato, lunghezza della rampa, mezza larghezza, spessore
    const CONC = rgb(C('#b9b4aa')), CONC2 = rgb(C('#a39e94')), ASPH = rgb(C('#3b3d41')), LINE = rgb(C('#e9e6dc')), RAIL = rgb(C('#9aa3a8'));
    // campiona il percorso ogni 0.5
    const pts = []; let s = 0;
    for (let i = 0; i < P.length - 1; i++) {
      const [ax, az] = P[i], [bx, bz] = P[i + 1], l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(l / 0.5));
      for (let k = 0; k < n; k++) pts.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n, s + l * k / n]);
      s += l;
    }
    pts.push([P[P.length - 1][0], P[P.length - 1][1], s]);
    const free = (x, z) => { const t = (typeof T === 'function') ? T(Math.floor(x), Math.floor(z)) : 'K'; return !'RPWXTBQ'.includes(t); };
    const hAt = d => HD_ * Math.min(1, Math.max(0, d / RAMP)) ** 0.9;
    const side = (i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [-dz / l, dx / l]; };
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az, sa] = pts[i], [bx, bz, sb] = pts[i + 1], [nax, naz] = side(i), [nbx, nbz] = side(i + 1);
      const ya = hAt(sa) + 0.06, yb = hAt(sb) + 0.06, G = g((ax + bx) / 2, (az + bz) / 2);
      const A = s0 => [ax + nax * s0, az + naz * s0], B = s0 => [bx + nbx * s0, bz + nbz * s0];
      const [l0, l1, r0, r1] = [A(-WD), B(-WD), A(WD), B(WD)];
      const up = nrm(0, 1, 0);
      G.quad([l0[0], ya, l0[1]], [r0[0], ya, r0[1]], [r1[0], yb, r1[1]], [l1[0], yb, l1[1]], up, [0, 0, 1, 1], ASPH);   // carreggiata
      if (i % 3 === 0) { const [c0, c1] = [A(-0.03), B(-0.03)], [d0, d1] = [A(0.03), B(0.03)]; G.quad([c0[0], ya + 0.005, c0[1]], [d0[0], ya + 0.005, d0[1]], [d1[0], yb + 0.005, d1[1]], [c1[0], yb + 0.005, c1[1]], up, [0, 0, 1, 1], LINE); }
      if (ya > 0.3) { // fianchi e intradosso dell'impalcato
        G.quad([l1[0], yb - TH, l1[1]], [l0[0], ya - TH, l0[1]], [l0[0], ya, l0[1]], [l1[0], yb, l1[1]], nrm(-nax, 0, -naz), [0, 0, 1, 1], CONC);
        G.quad([r0[0], ya - TH, r0[1]], [r1[0], yb - TH, r1[1]], [r1[0], yb, r1[1]], [r0[0], ya, r0[1]], nrm(nax, 0, naz), [0, 0, 1, 1], CONC);
        G.quad([l0[0], ya - TH, l0[1]], [l1[0], yb - TH, l1[1]], [r1[0], yb - TH, r1[1]], [r0[0], ya - TH, r0[1]], nrm(0, -1, 0), [0, 0, 1, 1], CONC2);
      } else if (free((ax + bx) / 2, (az + bz) / 2)) { // rampa: muri di sostegno fino a terra, ma mai sopra strade e marciapiedi
        G.quad([l1[0], 0, l1[1]], [l0[0], 0, l0[1]], [l0[0], ya, l0[1]], [l1[0], yb, l1[1]], nrm(-nax, 0, -naz), [0, 0, 1, 1], CONC);
        G.quad([r0[0], 0, r0[1]], [r1[0], 0, r1[1]], [r1[0], yb, r1[1]], [r0[0], ya, r0[1]], nrm(nax, 0, naz), [0, 0, 1, 1], CONC);
      }
      // new jersey in cemento e guard-rail ai bordi
      for (const sg of [-1, 1]) {
        const [p0, p1] = [A(sg * (WD - 0.04)), B(sg * (WD - 0.04))];
        G.quad([p0[0], ya + 0.16, p0[1]], [p1[0], yb + 0.16, p1[1]], [p1[0], yb, p1[1]], [p0[0], ya, p0[1]], nrm(-sg * nax, 0, -sg * naz), [0, 0, 1, 1], CONC);
        G.quad([p0[0], ya + 0.16, p0[1]], [p1[0], yb + 0.16, p1[1]], [p1[0], yb + 0.2, p1[1]], [p0[0], ya + 0.2, p0[1]], nrm(sg * nax, 0, sg * naz), [0, 0, 1, 1], RAIL);
      }
    }
    // piloni a T ogni ~2.4 dopo la rampa
    const pil = new THREE.BoxGeometry(0.42, 1, 0.42), cap = new THREE.BoxGeometry(2 * WD + 0.2, 0.18, 0.5);
    for (let i = 0; i < pts.length; i += 5) {
      const [x, z, d] = pts[i], y = hAt(d); if (y < HD_ * 0.85) continue;
      if (!free(x - 0.3, z - 0.3) || !free(x + 0.3, z + 0.3) || !free(x - 0.3, z + 0.3) || !free(x + 0.3, z - 0.3)) { if (i + 1 < pts.length && free(pts[i + 1][0], pts[i + 1][1])) { i -= 4; } continue; } // il pilone non sta mai in strada: provo la posizione dopo
      const [nx, nz] = side(i), ang = Math.atan2(nx, nz) + Math.PI / 2;
      g(x, z).add(pil, hd.mtx(x, (y - 0.3) / 2, z, 0, ang, 0, 1, y - 0.3, 1), CONC2);
      g(x, z).add(cap, hd.mtx(x, y - 0.3, z, 0, ang + Math.PI / 2, 0), CONC);
    }
    // pali della luce sull'impalcato (lampade al sodio)
    const pole = new THREE.CylinderGeometry(0.025, 0.03, 1.1, 6), head = new THREE.BoxGeometry(0.28, 0.05, 0.09);
    for (let i = 4; i < pts.length; i += 8) {
      const [x, z, d] = pts[i], y = hAt(d) + 0.06, [nx, nz] = side(i), sg = (i / 8) % 2 ? 1 : -1, px = x + nx * sg * (WD - 0.05), pz = z + nz * sg * (WD - 0.05);
      g(px, pz).add(pole, hd.mtx(px, y + 0.55, pz), C('#6c7277'));
      hd.chunkGB('bulb', px, pz).add(head, hd.mtx(px - nx * sg * 0.12, y + 1.1, pz - nz * sg * 0.12, 0, Math.atan2(nx, nz), 0), [1, 0.62, 0.25]);
    }
    // cartelli verdi all'imbocco
    if (typeof POI !== 'undefined' && POI.asse) {
      const [x, z] = [POI.asse.x + 0.5, POI.asse.z + 0.5];
      const c = hd.canvas(512, 256), q = c.getContext('2d');
      q.fillStyle = '#1b7a46'; q.fillRect(0, 0, 512, 256); q.strokeStyle = '#fff'; q.lineWidth = 10; q.strokeRect(10, 10, 492, 236);
      q.fillStyle = '#fff'; q.font = 'bold 54px sans-serif'; q.textBaseline = 'middle';
      q.fillText('ASSE ATTREZZATO', 36, 62);
      q.font = 'bold 40px sans-serif'; q.fillText('A14  Bologna · Bari', 36, 136); q.fillText('A25  Roma  ·  Chieti', 36, 196);
      const m = new THREE.MeshStandardMaterial({ map: hd.texture(c), roughness: 0.6, emissive: new THREE.Color(1, 1, 1), emissiveMap: hd.texture(c), emissiveIntensity: 0 });
      hd.onTick(() => { m.emissiveIntensity = hd.night * 0.25; });
      m.side = THREE.DoubleSide; const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.65), m); sign.position.set(x, 1.55, z); sign.userData.hd = 1;
      const [a, b] = [P[0], P[1]]; sign.rotation.y = Math.atan2(a[0] - b[0], a[1] - b[1]); scene.add(sign);
      for (const dx of [-0.6, 0.6]) { const px = x + Math.cos(sign.rotation.y) * dx, pz = z - Math.sin(sign.rotation.y) * dx; g(px, pz).add(pole, hd.mtx(px, 0.62, pz, 0, 0, 0, 1, 1.15, 1), C('#6c7277')); }
    }
  });

  hd.safe('Lotti sotto l\'Asse', () => {
    for (const b of hd.asseLotti || []) { const G = g((b.x0 + b.x1 + 1) / 2, (b.z0 + b.z1 + 1) / 2); G.quad([b.x0 + 0.05, 0.02, b.z0 + 0.05], [b.x0 + 0.05, 0.02, b.z1 + 0.95], [b.x1 + 0.95, 0.02, b.z1 + 0.95], [b.x1 + 0.95, 0.02, b.z0 + 0.05], [0, 1, 0], [0, 0, 1, 1], rgb(C('#8f8a80'))); }
  });

  /* ============================ PORTO CANALE E MARINA DI PESCARA ============================ */
  hd.safe('Porto canale', () => {
    if (typeof PORTO_BARCHE === 'undefined' && typeof MARINA_BARCHE === 'undefined') return;
    { const k = []; scene.traverse(o => { if (o.userData && o.userData.porto) k.push(o); }); for (const o of k) if (o.parent) o.parent.remove(o); } // via le barchette semplici del gioco base
    const rng = hd.rng(1988), up = [0, 1, 0];
    // banchine: bitte sul bordo dell'acqua, cassette del pesce, reti
    const bitta = new THREE.CylinderGeometry(0.045, 0.06, 0.16, 8), cassa = new THREE.BoxGeometry(0.2, 0.08, 0.14), rete = new THREE.SphereGeometry(0.2, 8, 5);
    const isW = (x, z) => typeof T === 'function' && 'VS'.includes(T(Math.floor(x), Math.floor(z)));
    for (const [x0, z0, x1, z1] of (typeof PORTO_BANCHINE !== 'undefined' ? PORTO_BANCHINE : [])) {
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
        const G = g(x + 0.5, z + 0.5);
        for (const [dx, dz] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) if (isW(x + dx, z + dz)) {
          const bx = x + 0.5 + dx * 0.42, bz = z + 0.5 + dz * 0.42;
          if ((x + z) % 2 === 0) G.add(bitta, hd.mtx(bx, 0.1, bz), C('#2d2f33'));
          G.quad([x + (dx > 0 ? 0.92 : dx < 0 ? 0 : 0), 0.035, z + (dz > 0 ? 0.92 : 0)], [x + (dx > 0 ? 0.92 : dx < 0 ? 0 : 0), 0.035, z + (dz > 0 ? 1 : dz < 0 ? 0.08 : 1)], [x + (dx < 0 ? 0.08 : 1), 0.035, z + (dz > 0 ? 1 : dz < 0 ? 0.08 : 1)], [x + (dx < 0 ? 0.08 : 1), 0.035, z + (dz > 0 ? 0.92 : 0)], up, [0, 0, 1, 1], rgb(C('#e6c84a'))); // bordo giallo
        }
        if (rng() < 0.35) { const cx = x + 0.3 + rng() * 0.4, cz = z + 0.3 + rng() * 0.4; for (let k = 0; k < 2 + Math.floor(rng() * 3); k++) G.add(cassa, hd.mtx(cx, 0.06 + k * 0.08, cz, 0, rng() * 0.3, 0), C(['#3a7cc0', '#e9e4d6', '#d9443a'][k % 3])); }
        if (rng() < 0.25) G.add(rete, hd.mtx(x + 0.3 + rng() * 0.4, 0.05, z + 0.3 + rng() * 0.4, 0, 0, 0, 1, 0.35, 1), C(rng() < 0.5 ? '#2f7d6b' : '#c0503a'));
      }
    }
    // pontili della marina: tavolato di legno e pali
    const palo = new THREE.CylinderGeometry(0.035, 0.035, 0.4, 6);
    for (const [x0, z0, x1, z1] of (typeof MARINA_PONTILI !== 'undefined' ? MARINA_PONTILI : [])) {
      const G = g((x0 + x1 + 1) / 2, (z0 + z1 + 1) / 2), X0 = x0 + 0.18, X1 = x1 + 0.82, Z0 = z0, Z1 = z1 + 1;
      for (let z = Z0; z < Z1 - 0.01; z += 0.12) G.quad([X0, 0.07, z], [X0, 0.07, z + 0.1], [X1, 0.07, z + 0.1], [X1, 0.07, z], up, [0, 0, 1, 1], rgb(C((Math.round(z * 8) % 2) ? '#a77a4c' : '#9a6e42')));
      for (let z = Z0 + 0.2; z < Z1; z += 0.6) for (const x of [X0, X1]) G.add(palo, hd.mtx(x, 0.02, z), C('#6b4a2c'));
    }
    // barche: ogni barca è un gruppo a sé, così ondeggia
    const boats = [], boatMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide });
    const mk = (x, z, a, tipo) => {
      const gb = new hd.GB({ color: true }), r = hd.rng(Math.round(x * 31 + z * 17));
      const L = tipo === 'pesca' ? 1.05 : tipo === 'vela' ? 0.95 : 0.8, B = tipo === 'pesca' ? 0.36 : 0.3, Hh = 0.16;
      const hull = tipo === 'pesca' ? (r() < 0.5 ? '#2e5f9e' : '#f0ece2') : '#f4f2ee', stripe = tipo === 'pesca' ? '#c0392b' : tipo === 'vela' ? '#1e4f8a' : '#2a8fb0';
      // scafo: fondo stretto, prua a punta
      const P = [[-L / 2, -B / 2], [L * 0.22, -B / 2], [L / 2, 0], [L * 0.22, B / 2], [-L / 2, B / 2]];
      const top = P.map(([u, v]) => [u, Hh, v]), bot = P.map(([u, v]) => [u * 0.9, 0, v * 0.55]);
      for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length, n = [P[i][1] + P[j][1], 0, -(P[i][0] + P[j][0])]; gb.quad(bot[i], bot[j], top[j], top[i], (() => { const ex = top[j][0] - top[i][0], ez = top[j][2] - top[i][2]; const l = Math.hypot(ex, ez) || 1; return [ez / l, 0, -ex / l]; })(), [0, 0, 1, 1], rgb(C(hull))); void n; }
      gb.tri(top[0], top[1], top[4], up, [0, 0], [1, 0], [0, 1], rgb(C(tipo === 'pesca' ? '#8a6a46' : '#d8cbb0'))); gb.tri(top[1], top[3], top[4], up, [0, 0], [1, 0], [0, 1], rgb(C(tipo === 'pesca' ? '#8a6a46' : '#d8cbb0'))); gb.tri(top[1], top[2], top[3], up, [0, 0], [1, 0], [0, 1], rgb(C(tipo === 'pesca' ? '#8a6a46' : '#d8cbb0')));
      gb.box(-L / 2 + 0.02, Hh - 0.04, -B / 2 - 0.005, L * 0.22, Hh - 0.01, B / 2 + 0.005, rgb(C(stripe)));
      if (tipo === 'pesca') {
        gb.box(-L * 0.32, Hh, -B * 0.32, -L * 0.05, Hh + 0.2, B * 0.32, rgb(C('#f2efe6')));      // timoniera
        gb.box(-L * 0.33, Hh + 0.2, -B * 0.35, -L * 0.04, Hh + 0.23, B * 0.35, rgb(C('#c0392b')));
        gb.box(-L * 0.3, Hh + 0.1, -B * 0.33, -L * 0.07, Hh + 0.16, -B * 0.31, rgb(C('#2b3440')));
        gb.add(new THREE.CylinderGeometry(0.012, 0.015, 0.7, 5), hd.mtx(L * 0.12, Hh + 0.35, 0), rgb(C('#5a4a3a')));   // albero
        gb.add(new THREE.CylinderGeometry(0.008, 0.008, 0.6, 4), hd.mtx(L * 0.12, Hh + 0.45, 0, 0, 0, 1.1), rgb(C('#5a4a3a'))); // picco
        gb.add(new THREE.SphereGeometry(0.12, 6, 4), hd.mtx(L * 0.25, Hh + 0.03, 0, 0, 0, 0, 1.2, 0.4, 1), rgb(C('#2f7d6b'))); // reti
      } else if (tipo === 'vela') {
        gb.box(-L * 0.3, Hh, -B * 0.25, L * 0.05, Hh + 0.08, B * 0.25, rgb(C('#f4f2ee')));
        gb.add(new THREE.CylinderGeometry(0.01, 0.012, 1.7, 5), hd.mtx(L * 0.05, Hh + 0.85, 0), rgb(C('#cfd3d6')));     // albero
        gb.add(new THREE.CylinderGeometry(0.035, 0.035, L * 0.6, 6), hd.mtx(-L * 0.2, Hh + 0.2, 0, 0, 0, Math.PI / 2), rgb(C(r() < 0.5 ? '#1e4f8a' : '#f2efe6'))); // vela avvolta sul boma
      } else {
        gb.box(-L * 0.2, Hh, -B * 0.32, L * 0.12, Hh + 0.09, B * 0.32, rgb(C('#f4f2ee')));
        gb.box(L * 0.05, Hh + 0.04, -B * 0.3, L * 0.14, Hh + 0.12, B * 0.3, rgb(C('#2b3440')));       // parabrezza
      }
      const m = new THREE.Mesh(gb.geometry(), boatMat);
      m.castShadow = true; m.receiveShadow = true; m.userData.hd = 1; m.position.set(x, 0.0, z); m.rotation.y = -a; scene.add(m);
      boats.push({ m, ph: r() * 6.28, y0: 0.0 });
    };
    for (const b of (typeof PORTO_BARCHE !== 'undefined' ? PORTO_BARCHE : [])) mk(b[0], b[1], b[2], 'pesca');
    for (const b of (typeof MARINA_BARCHE !== 'undefined' ? MARINA_BARCHE : [])) mk(b[0], b[1], b[2], b[3] ? 'vela' : 'motoscafo');
    hd.onTick(() => { const t = hd.t; for (const b of boats) { b.m.position.y = b.y0 + Math.sin(t * 1.3 + b.ph) * 0.02; b.m.rotation.x = Math.sin(t * 1.1 + b.ph) * 0.03; b.m.rotation.z = Math.cos(t * 0.9 + b.ph) * 0.025; } });
  });

  /* ============================ 1988: FERROVIA SUL VIADOTTO E PESCARA CENTRALE NUOVA ============================ */
  // il gioco base accende VIADOTTO_FS e NUOVA_STAZIONE (userData.fs=1) da gennaio 1988 e manda l'evento 'dv-1988':
  // la HD aggiunge la linea aerea, i lampioni sul piazzale, le vetrate a montanti e le luci della sera
  hd.safe('Stazione 1988', () => {
    if (typeof VIADOTTO_FS === 'undefined' || typeof NUOVA_STAZIONE === 'undefined') return;
    const extra = new THREE.Group(); extra.visible = false; extra.userData.hd = 1; scene.add(extra);
    const M = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.6 }, o || {}));
    const ferro = M(0x5b6066, { metalness: 0.6, roughness: 0.4 }), filo = M(0x222222), cem = M(0xc9c3b8);
    const xv = VIADOTTO_FS.position.x, zc = (typeof FS_Z !== 'undefined' ? FS_Z : 38) + 0.5;
    // pali della linea aerea a portale, ogni 3 unità, e i fili
    const L0 = -60, L1 = H + 60;
    const palo = new THREE.BoxGeometry(0.08, 1.3, 0.08), trave = new THREE.BoxGeometry(2.3, 0.07, 0.07);
    for (let z = L0 + 1.5; z < L1; z += 3) {
      for (const dx of [-1.05, 1.05]) { const m = new THREE.Mesh(palo, ferro); m.position.set(xv + dx, 3.15, z); extra.add(m); }
      const t = new THREE.Mesh(trave, ferro); t.position.set(xv, 3.78, z); extra.add(t);
    }
    for (const dx of [-0.42, 0.42]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.015, L1 - L0), filo); w.position.set(xv + dx, 3.62, (L0 + L1) / 2); extra.add(w); }
    // vetrate dell'atrio: montanti e traversi scuri sul vetro, luce calda dentro la sera
    const mont = new THREE.BoxGeometry(0.05, 3, 0.05), trav = new THREE.BoxGeometry(0.05, 0.05, 12);
    for (let dz = -5.8; dz <= 5.8; dz += 0.8) { const m = new THREE.Mesh(mont, ferro); m.position.set(-5.4 + 2.62, 1.5, zc + dz); extra.add(m); }
    for (const y of [0.9, 1.9, 2.8]) { const m = new THREE.Mesh(trav, ferro); m.position.set(-5.4 + 2.62, y, zc); extra.add(m); }
    const glow = new THREE.Mesh(new THREE.BoxGeometry(4.9, 2.7, 11.6), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0 })); glow.position.set(-5.4, 1.4, zc); extra.add(glow);
    // piazzale davanti alla stazione: lampioni alti
    const pl = new THREE.CylinderGeometry(0.04, 0.05, 2.2, 6), lamp = new THREE.SphereGeometry(0.12, 8, 6), lmat = new THREE.MeshStandardMaterial({ color: 0xfff1d0, emissive: 0xffc070, emissiveIntensity: 0 });
    for (let dz = -6; dz <= 6; dz += 4) { const p = new THREE.Mesh(pl, ferro); p.position.set(1.2, 1.1, zc + dz); extra.add(p); const l = new THREE.Mesh(lamp, lmat); l.position.set(1.2, 2.25, zc + dz); extra.add(l); }
    // la scritta sul tetto: nella base è un materiale che brilla di notte e taglia le lettere ai lati
    NUOVA_STAZIONE.traverse(o => {
      if (!o.isMesh || !o.material || !o.material.isMeshBasicMaterial || !o.material.map) return;
      const c = hd.canvas(1024, 256), q = c.getContext('2d');
      q.fillStyle = '#d9d4ca'; q.fillRect(0, 0, 1024, 256);
      q.fillStyle = '#1d3f8a'; q.textAlign = 'center'; q.textBaseline = 'middle';
      let f = 120; do { q.font = `bold ${f}px sans-serif`; f -= 4; } while (q.measureText('PESCARA CENTRALE').width > 940 && f > 40);
      q.fillText('PESCARA CENTRALE', 512, 132);
      o.material = new THREE.MeshStandardMaterial({ map: hd.texture(c), roughness: 0.85 });
    });
    extra.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    hd.onTick(() => {
      extra.visible = VIADOTTO_FS.visible;
      if (!extra.visible) return;
      lmat.emissiveIntensity = hd.night * 3; glow.material.opacity = hd.night * 0.35;
    });
    addEventListener('dv-1988', () => { extra.visible = true; });
  });

  /* ============================ USCITA PER FRANCAVILLA ============================ */
  hd.safe('Francavilla', () => {
    if (typeof POI === 'undefined' || !POI.villa) return;
    const x = POI.villa.x + 0.5, z = POI.villa.z + 0.5;
    const c = hd.canvas(512, 192), q = c.getContext('2d');
    q.fillStyle = '#1f4fa0'; q.fillRect(0, 0, 512, 192); q.strokeStyle = '#fff'; q.lineWidth = 9; q.strokeRect(9, 9, 494, 174);
    q.fillStyle = '#fff'; q.font = 'bold 50px sans-serif'; q.textBaseline = 'middle'; q.fillText('Francavilla al Mare', 34, 70);
    q.font = 'bold 36px sans-serif'; q.fillText('SS 16 Adriatica   ↓   3 km', 34, 135);
    const m = new THREE.MeshStandardMaterial({ map: hd.texture(c), roughness: 0.6 });
    m.side = THREE.DoubleSide; const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.45), m); sign.position.set(x + 0.9, 1.45, z); sign.rotation.y = Math.PI; sign.userData.hd = 1; scene.add(sign); // guarda verso la città: lo legge chi va verso sud
    const pole = new THREE.CylinderGeometry(0.025, 0.03, 1.25, 6);
    for (const dx of [-0.5, 0.5]) g(x + 0.9 + dx, z).add(pole, hd.mtx(x + 0.9 + dx, 0.62, z), C('#6c7277'));
  });

  /* ============================ EX TEATRO POMPONI: IL PARCHEGGIO ============================ */
  hd.safe('Parcheggio Pomponi', () => {
    if (typeof POMPONI_PARCHEGGIO === 'undefined' || !Array.isArray(POMPONI_PARCHEGGIO)) return;
    const [x0, z0, x1, z1] = POMPONI_PARCHEGGIO, X0 = x0 + 0.05, X1 = x1 + 0.95, Z0 = z0 + 0.05, Z1 = z1 + 0.95;
    const G = g((X0 + X1) / 2, (Z0 + Z1) / 2), up = [0, 1, 0];
    G.quad([X0, 0.025, Z0], [X0, 0.025, Z1], [X1, 0.025, Z1], [X1, 0.025, Z0], up, [0, 0, 1, 1], rgb(C('#45474b')));
    const rng = hd.rng(1963), cols = ['#c0392b', '#f1f1ec', '#2c3e50', '#d4ac0d', '#7f8c8d', '#1e5aa8', '#8e2c2c', '#e5e0cf'];
    const body = new THREE.BoxGeometry(0.42, 0.2, 0.82), cab = new THREE.BoxGeometry(0.38, 0.15, 0.45), wheel = new THREE.CylinderGeometry(0.075, 0.075, 0.42, 8);
    for (let x = X0 + 0.3; x < X1 - 0.2; x += 0.6) {
      for (const [zz, dir] of [[Z0 + 0.55, 1], [Z1 - 0.55, -1]]) {
        G.quad([x - 0.3, 0.03, zz - 0.45], [x - 0.3, 0.03, zz + 0.45], [x - 0.27, 0.03, zz + 0.45], [x - 0.27, 0.03, zz - 0.45], up, [0, 0, 1, 1], rgb(C('#e9e6dc')));
        if (rng() < 0.3) continue;
        if (typeof POI !== 'undefined' && POI.parcheggio && Math.abs(x - POI.parcheggio.x - 0.5) < 0.6 && Math.abs(zz - POI.parcheggio.z - 0.5) < 0.8) continue;
        const col = C(cols[Math.floor(rng() * cols.length)]);
        G.add(body, hd.mtx(x, 0.17, zz), col); G.add(cab, hd.mtx(x, 0.34, zz - dir * 0.06), C('#24303a'));
        G.add(wheel, hd.mtx(x, 0.075, zz - 0.26, 0, 0, Math.PI / 2), C('#18191b')); G.add(wheel, hd.mtx(x, 0.075, zz + 0.26, 0, 0, Math.PI / 2), C('#18191b'));
      }
    }
  });

  /* ============================ IL BARETTO IN PINETA ============================ */
  hd.safe('Baretto', () => {
    const lm = (L.LMS || {}).baretto; if (!lm) return;
    const b = lm.b, X0 = b.x0 + 0.1, X1 = b.x1 + 0.9, Z0 = b.z0 + 0.1, Z1 = b.z1 + 0.9, H = 0.95;
    const WOOD = C('#8a5a34'), WOOD2 = C('#6e4527'), WHITE = C('#f1ece0');
    // chiosco in legno con il bancone, tettoia a falda e pedana
    L.tbox(X0, 0, Z0, X1, 0.08, Z1, C('#9b6b42'));
    const kx1 = X0 + (X1 - X0) * 0.55;
    L.tbox(X0 + 0.05, 0.08, Z0 + 0.05, kx1, H, Z1 - 0.05, WHITE);
    for (let z = Z0 + 0.15; z < Z1 - 0.1; z += 0.18) L.tbox(X0 + 0.04, 0.08, z, X0 + 0.07, H, z + 0.1, WOOD);
    L.tbox(kx1 - 0.05, 0.08, Z0 + 0.25, kx1 + 0.12, 0.5, Z1 - 0.25, WOOD2);                   // bancone
    const t = g((X0 + X1) / 2, (Z0 + Z1) / 2);
    for (const z of [Z0 - 0.05, Z1 + 0.05]) L.tbox(X1 + 0.08, 0.08, z - 0.03, X1 + 0.14, H + 0.06, z + 0.03, WOOD);
    // tavolini e sedie sulla pedana, ombrelloni
    const rng = hd.rng(1986), tab = new THREE.CylinderGeometry(0.14, 0.14, 0.03, 10), leg = new THREE.CylinderGeometry(0.015, 0.015, 0.3, 5), umb = new THREE.ConeGeometry(0.42, 0.18, 8);
    for (let k = 0; k < 4; k++) {
      const x = kx1 + 0.35 + rng() * (X1 - kx1 - 0.5), z = Z0 + 0.3 + rng() * (Z1 - Z0 - 0.6);
      t.add(tab, hd.mtx(x, 0.38, z), WHITE); t.add(leg, hd.mtx(x, 0.23, z), C('#888'));
      if (k % 2 === 0) { t.add(new THREE.CylinderGeometry(0.012, 0.012, 0.8, 5), hd.mtx(x, 0.5, z), C('#ddd')); t.add(umb, hd.mtx(x, 0.95, z), C(k ? '#e84a7f' : '#3cc7c0')); }
    }
    // insegna al neon rosa "IL BARETTO" (si accende la sera)
    const c = hd.canvas(512, 128), q = c.getContext('2d'); q.fillStyle = '#16131f'; q.fillRect(0, 0, 512, 128);
    q.font = 'italic bold 78px sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.shadowColor = '#ff4fa3'; q.shadowBlur = 24; q.fillStyle = '#ff8cc6'; q.fillText('Il Baretto', 256, 66);
    const m = new THREE.MeshStandardMaterial({ map: hd.texture(c), emissive: new THREE.Color(1, 1, 1), emissiveMap: hd.texture(c), emissiveIntensity: 0.3, roughness: 0.5 });
    hd.onTick(() => { m.emissiveIntensity = 0.3 + hd.night * 2.6; });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.27), m); sign.userData.hd = 1;
    sign.position.set(X0 + (kx1 - X0) / 2, H + 0.42, Z1 + 0.02); scene.add(sign);
    if (L.labelRoof) L.labelRoof(b.label, b.x0, b.z0, b.x1 + 1, b.z1 + 1, [[[X0 - 0.1, H + 0.36, Z0 - 0.1], [X0 - 0.1, H + 0.36, Z1 + 0.1], [X1 + 0.15, H + 0.06, Z1 + 0.1], [X1 + 0.15, H + 0.06, Z0 - 0.1]]], 'rgb(60,120,150)', [0.05, 0.15, 0.95, 0.85]);
  });

  /* ============================ LUNGOFIUME (ringhiere e lampioni del gioco base, rifatti) ============================ */
  // il gioco base mette in LUNGOFIUME_RIVE (userData.lungofiume) ringhiere a scatola grigie e 10 lampioni lampMat:
  // qui ringhiere in ghisa verniciata (montanti con pomolo, corrimano, colonnine fitte) e pali in ghisa sotto i globi
  hd.safe('Lungofiume', () => {
    if (typeof LUNGOFIUME_RIVE === 'undefined' || !LUNGOFIUME_RIVE) return;
    const IRON = C('#33403b'), IRON2 = C('#2a332f'), segs = [], poles = [];
    LUNGOFIUME_RIVE.traverse(o => {
      if (!o.isMesh || o.material === lampMat) return;
      const pa = o.geometry && o.geometry.parameters; if (!pa) { o.visible = false; return; }
      if (Math.abs(pa.width - 0.05) < 1e-3 && Math.abs(pa.height - 0.05) < 1e-3 && pa.depth > 0.05 && Math.abs(o.position.y - 0.5) < 0.01) {
        const l = pa.depth, dx = Math.sin(o.rotation.y) * l / 2, dz = Math.cos(o.rotation.y) * l / 2;
        segs.push([o.position.x - dx, o.position.z - dz, o.position.x + dx, o.position.z + dz]);
      } else if (Math.abs(pa.height - 1.15) < 1e-3) poles.push([o.position.x, o.position.z]);
      o.visible = false;
    });
    const M = hd.chunkGB, post = new THREE.BoxGeometry(0.045, 0.52, 0.045), knob = new THREE.SphereGeometry(0.035, 8, 6), bal = new THREE.BoxGeometry(0.016, 0.38, 0.016);
    post.translate(0, 0.26, 0); bal.translate(0, 0.25, 0);
    for (const [xa, za, xb, zb] of segs) {
      const l = Math.hypot(xb - xa, zb - za); if (l < 0.02) continue;
      const ry = Math.atan2(xb - xa, zb - za), cx = (xa + xb) / 2, cz = (za + zb) / 2;
      const rail = (y, t, h, col) => M('metal', cx, cz).add(new THREE.BoxGeometry(t, h, l), hd.mtx(cx, y, cz, 0, ry, 0), col);
      rail(0.54, 0.06, 0.03, IRON); rail(0.45, 0.03, 0.02, IRON2); rail(0.07, 0.03, 0.02, IRON2);
      const n = Math.max(1, Math.round(l / 1.5));
      for (let k = 0; k <= n; k++) { const x = xa + (xb - xa) * k / n, z = za + (zb - za) * k / n; M('metal', x, z).add(post, hd.mtx(x, 0, z, 0, ry, 0), IRON); M('metal', x, z).add(knob, hd.mtx(x, 0.57, z), IRON); }
      const nb = Math.max(2, Math.round(l / 0.12));
      for (let k = 1; k < nb; k++) { const x = xa + (xb - xa) * k / nb, z = za + (zb - za) * k / nb; M('metal', x, z).add(bal, hd.mtx(x, 0.06, z, 0, ry, 0), IRON2); }
    }
    // pali dei lampioni: basamento in ghisa, fusto rastremato, collarino sotto il globo
    const base = new THREE.CylinderGeometry(0.07, 0.09, 0.22, 10); base.translate(0, 0.11, 0);
    const shaft = new THREE.CylinderGeometry(0.025, 0.04, 0.85, 8); shaft.translate(0, 0.22 + 0.425, 0);
    const ring = new THREE.CylinderGeometry(0.06, 0.035, 0.06, 10); ring.translate(0, 1.07, 0);
    for (const [x, z] of poles) for (const geo of [base, shaft, ring]) M('metal', x, z).add(geo, hd.mtx(x, 0, z), IRON);
    hd.lungofiume = { segs: segs.length, poles: poles.length };
  });
});
