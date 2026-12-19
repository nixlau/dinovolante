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
    // la rampa parte dall'inizio della stradina dell'imbocco (se c'è) e sale verso il punto d'ingresso
    { const [sx, sz] = ASSE_VIADOTTO[0]; let e = sx; while (e - sx < 4 && typeof T === 'function' && T(e + 1, sz) === 'R' && T(e + 2, sz) === 'R') e++; if (e > sx) P.unshift([e + 0.5, sz + 0.5]); }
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
});
