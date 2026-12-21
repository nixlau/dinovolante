/* Dino Volante HD — palazzi: facciate dipinte a mano (finestre, persiane, tapparelle, vetrine,
   portoni, zoccolo in travertino), cornicioni, balconi in ferro battuto, tende da sole,
   tetti a padiglione in coppi e terrazzi con cisterne, antenne, comignoli e panni stesi.
   Sostituisce i palazzi a scatola del gioco, usando la stessa pianta (BUILD). */
HDX.safe('palazzi', () => {
  const hd = HDX, A = hd.cfg.atlas;
  const CW = Math.round(256 * A), CH = Math.round(192 * A), NC = 8, NR = 8, AW = CW * NC, AH = CH * NR;

  /* ---------- mappe: quale palazzo sta su ogni casella ---------- */
  const bid = new Int32Array(W * H).fill(-1), bht = new Float32Array(W * H);
  BUILD.forEach((b, i) => { for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) if (x >= 0 && z >= 0 && x < W && z < H) { bid[z * W + x] = i; bht[z * W + x] = b.fl * FL; } });
  hd.world = { bid, bht };
  hd.demZone = ACT === 3 ? { x0: -9, x1: 3.0, z0: 35.9, z1: 42.1 } : null;
  const tileAt = (x, z) => T(x, z);
  const street = t => t === 'W' || t === 'R' || t === 'X' || t === 'P' || t === 'B';

  /* ---------- rumore veloce in piastrella 256x256 ---------- */
  const NT = new Float32Array(256 * 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) NT[y * 256 + x] = hd.fbm(x / 32, y / 32, 8, 4);
  hd.NT = NT;
  const nt = (x, y) => NT[((y & 255) << 8) | (x & 255)];

  /* ---------- atlante delle facciate ---------- */
  const cc = hd.canvas(AW, AH), hc = hd.canvas(AW, AH), rc = hd.canvas(AW, AH), ec = hd.canvas(AW, AH);
  const g = cc.getContext('2d'), gh = hc.getContext('2d'), gr = rc.getContext('2d'), ge = ec.getContext('2d');
  const gray = v => { v = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${v},${v},${v})`; };
  // R = occlusione, G = ruvidezza, B = intonaco da colorare
  const rgh = (ao, r, m) => `rgb(${Math.round(ao * 255)},${Math.round(r * 255)},${Math.round(m * 255)})`;
  g.fillStyle = '#d3d3d3'; g.fillRect(0, 0, AW, AH);
  gh.fillStyle = gray(0.5); gh.fillRect(0, 0, AW, AH);
  gr.fillStyle = rgh(1, 0.93, 1); gr.fillRect(0, 0, AW, AH);
  ge.fillStyle = '#000'; ge.fillRect(0, 0, AW, AH);
  const R = (x, y, w, h, col, ht, ro, ao, mk, em) => {
    if (col) { g.fillStyle = col; g.fillRect(x, y, w, h); }
    if (ht != null) { gh.fillStyle = gray(ht); gh.fillRect(x, y, w, h); }
    if (ro != null) { gr.fillStyle = rgh(ao == null ? 1 : ao, ro, mk || 0); gr.fillRect(x, y, w, h); }
    if (em) { ge.fillStyle = em; ge.fillRect(x, y, w, h); }
  };
  const SHUT = [['#3f6e47', '#2b4c31'], ['#6f4c2f', '#4b3220'], ['#d9cdb4', '#b8ac92'], ['#627885', '#46575f']];
  const SIGN = ['#7a1f2b', '#1f3a5f', '#2e5e3e', '#8a5a12', '#4a2a5a', '#202020', '#a33a2a', '#235a5a'];
  const LIGHT = ['#ffcf86', '#ffd9a0', '#ffc773', '#b9cdfa', '#ffd08f', '#ffbf7a', '#ffe0b0', '#ffc98c'];
  const stoneBase = (ox, oy, y0) => {
    const y = oy + y0 * CH, h = CH - y0 * CH;
    R(ox, y, CW, h, '#cbbd9d', 0.6, 0.72, 1, 0);
    const rows = Math.max(2, Math.round(h / (CH * 0.13)));
    for (let r = 0; r < rows; r++) {
      const yy = y + r * h / rows, off = (r % 2) * CW * 0.25;
      R(ox, yy, CW, Math.max(1, CH * 0.008), '#a69878', 0.42, 0.9, 0.75, 0);
      for (let k = -1; k < 3; k++) { const xx = ox + off + k * CW * 0.5; if (xx > ox && xx < ox + CW) R(xx, yy, Math.max(1, CW * 0.006), h / rows, '#a69878', 0.42, 0.9, 0.75, 0); }
    }
  };
  const slats = (x, y, w, h, c0, c1, shut, leak) => {
    R(x, y, w, h, c0, 0.64, 0.55, 1, 0);
    const n = Math.max(3, Math.round(h / (CH * 0.03)));
    for (let i = 0; i < n; i++) {
      const yy = y + (i + 0.6) * h / n;
      g.fillStyle = c1; g.fillRect(x, yy, w, Math.max(1, h / n * 0.32));
      gh.fillStyle = gray(0.56); gh.fillRect(x, yy, w, Math.max(1, h / n * 0.32));
      if (leak) { ge.fillStyle = 'rgba(255,200,120,0.35)'; ge.fillRect(x + w * 0.1, yy, w * 0.8, Math.max(1, h / n * 0.18)); }
    }
    R(x, y, w, Math.max(1, CW * 0.012), c1, 0.7); R(x, y + h - Math.max(1, CW * 0.012), w, Math.max(1, CW * 0.012), c1, 0.7);
    if (shut) { R(x + w * 0.5 - 1, y, 2, h, c1, 0.5); }
  };
  const glass = (x, y, w, h, li, curtain) => {
    const gg = g.createLinearGradient(x, y, x + w * 0.3, y + h);
    gg.addColorStop(0, '#5d7286'); gg.addColorStop(0.45, '#26323f'); gg.addColorStop(1, '#141b22');
    g.fillStyle = gg; g.fillRect(x, y, w, h);
    gh.fillStyle = gray(0.24); gh.fillRect(x, y, w, h);
    gr.fillStyle = rgh(0.6, 0.07, 0); gr.fillRect(x, y, w, h);
    const eg = ge.createLinearGradient(x, y, x, y + h); eg.addColorStop(0, li); eg.addColorStop(1, '#8a5a28'); ge.fillStyle = eg; ge.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(255,255,255,0.10)'; g.beginPath(); g.moveTo(x + w * 0.15, y); g.lineTo(x + w * 0.4, y); g.lineTo(x + w * 0.05, y + h); g.lineTo(x - w * 0.2 < x ? x : x, y + h); g.closePath(); g.fill();
    if (curtain) {
      const cw = w * 0.38, cx = curtain > 0 ? x : x + w - cw;
      g.fillStyle = '#d8cfbd'; g.fillRect(cx, y, cw, h);
      for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(cx + i * cw / 4, y, Math.max(1, cw / 14), h); }
      ge.fillStyle = '#c98a4a'; ge.fillRect(cx, y, cw, h);
      gr.fillStyle = rgh(0.8, 0.9, 0); gr.fillRect(cx, y, cw, h);
    }
  };
  const frame = (x, y, w, h, t, col) => { R(x - t, y - t, w + 2 * t, t, col, 0.66, 0.6, 1, 0); R(x - t, y + h, w + 2 * t, t, col, 0.66, 0.6, 1, 0); R(x - t, y, t, h, col, 0.66, 0.6, 1, 0); R(x + w, y, t, h, col, 0.66, 0.6, 1, 0); };
  const streak = (x, y, w, h) => { const sg = g.createLinearGradient(0, y, 0, y + h); sg.addColorStop(0, 'rgba(40,30,20,0.18)'); sg.addColorStop(1, 'rgba(40,30,20,0)'); g.fillStyle = sg; g.fillRect(x, y, w, h); };
  const band = (ox, oy) => { R(ox, oy + CH * 0.93, CW, CH * 0.07, '#e2e2e2', 0.64, 0.85, 1, 1); R(ox, oy + CH * 0.93, CW, Math.max(1, CH * 0.01), '#9a9a9a', 0.52, 0.9, 0.8, 1); };

  for (let col = 0; col < NC; col++) for (let row = 0; row < NR; row++) {
    const fam = col >> 1, v = col & 1, ox = col * CW, oy = row * CH;
    const X = f => ox + f * CW, Y = f => oy + f * CH, Wd = f => f * CW, Hd = f => f * CH;
    const [s0, s1] = SHUT[fam], li = LIGHT[(col + row * 3) % 8], fcol = v ? '#e9e1cd' : '#dcd3c0';
    const ft = Math.max(2, CW * 0.028);
    if (row <= 3) {
      band(ox, oy);
      const door = row === 3, wx = door ? 0.31 : 0.335, ww = door ? 0.38 : 0.33, wy = door ? 0.1 : 0.2, wy2 = door ? 0.93 : 0.8;
      if (v) { R(X(wx - 0.07), Y(wy - 0.12), Wd(ww + 0.14), Hd(0.045), '#e8e0cc', 0.74, 0.6, 1, 0); R(X(wx - 0.07), Y(wy - 0.075), Wd(ww + 0.14), Math.max(1, Hd(0.012)), '#7d776c', 0.4, 0.9, 0.7, 0); }
      frame(X(wx), Y(wy), Wd(ww), Hd(wy2 - wy), ft, fcol);
      if (!door) { R(X(wx - 0.06), Y(wy2) + ft, Wd(ww + 0.12), Hd(0.045), '#e6dfcf', 0.78, 0.62, 1, 0); streak(X(wx - 0.04), Y(wy2) + ft + Hd(0.045), Wd(ww + 0.08), Hd(0.12)); }
      const gx = X(wx), gy = Y(wy), gw = Wd(ww), ghh = Hd(wy2 - wy);
      glass(gx, gy, gw, ghh, li, row === 0 ? (v ? 1 : -1) : 0);
      // telaio
      R(gx + gw / 2 - ft * 0.4, gy, ft * 0.8, ghh, '#efe9dc', 0.5, 0.45, 0.9, 0, '#000');
      R(gx, gy + ghh * (door ? 0.62 : 0.4), gw, ft * 0.7, '#efe9dc', 0.5, 0.45, 0.9, 0, '#000');
      if (door) R(gx, gy + ghh * 0.62, gw, ghh * 0.38, '#cfc6b4', 0.45, 0.55, 0.85, 0, '#000');
      if (ACT === 2) { // Monaco: finestre a battente senza persiane, cornice in stucco chiaro e cimasa
        const sf = Math.max(2, ft * 1.4);
        R(gx - sf, gy - sf, gw + sf * 2, sf, '#efe8d8', 0.7, 0.6, 1, 0); R(gx - sf, gy, sf, ghh, '#efe8d8', 0.66, 0.6, 1, 0); R(gx + gw, gy, sf, ghh, '#efe8d8', 0.66, 0.6, 1, 0);
        if (!door && (row & 1)) R(gx - sf * 2, gy - sf * 2.6, gw + sf * 4, sf * 1.1, '#f2ecdf', 0.78, 0.6, 1, 0);
        R(gx + gw * 0.25 - ft * 0.3, gy, ft * 0.6, ghh, '#f4efe4', 0.5, 0.45, 0.9, 0, '#000'); R(gx + gw * 0.75 - ft * 0.3, gy, ft * 0.6, ghh, '#f4efe4', 0.5, 0.45, 0.9, 0, '#000');
      } else if (fam === 2) { // tapparelle
        R(gx - ft, gy - ft * 2.2, gw + ft * 2, ft * 1.6, '#cfc5ad', 0.7, 0.6, 1, 0);
        const down = row === 1 ? 0.97 : row === 2 ? 0.6 : 0.06;
        slats(gx, gy, gw, ghh * down, '#dad0b8', '#bdb398', false, row === 1);
      } else {
        const pw = gw / 2;
        if (row === 1) { slats(gx, gy, pw, ghh, s0, s1, true, true); slats(gx + pw, gy, pw, ghh, s0, s1, true, true); }
        else if (row === 2) { slats(gx, gy, pw, ghh, s0, s1, true, true); slats(gx + gw + ft, gy, pw * 0.92, ghh, s0, s1, false, false); }
        else { slats(gx - ft - pw * 0.92, gy, pw * 0.92, ghh, s0, s1, false, false); slats(gx + gw + ft, gy, pw * 0.92, ghh, s0, s1, false, false); }
      }
    } else if (row === 4) { // vetrina con insegna
      stoneBase(ox, oy, 0.86);
      const sc = SIGN[col];
      R(X(0.05), Y(0.07), Wd(0.9), Hd(0.17), sc, 0.68, 0.45, 1, 0);
      g.fillStyle = '#efe3c2'; ge.fillStyle = col % 3 === 0 ? '#ff5a9a' : col % 3 === 1 ? '#5ff0e6' : '#ffd27a';
      const n = 4 + (col % 3);
      for (let i = 0; i < n; i++) { const lx = X(0.12) + i * Wd(0.76) / n, lw = Wd(0.76) / n * 0.62; g.fillRect(lx, Y(0.11), lw, Hd(0.09)); ge.fillRect(lx, Y(0.11), lw, Hd(0.09)); }
      R(X(0.04), Y(0.28), Wd(0.92), Hd(0.58), '#2e241c', 0.62, 0.5, 1, 0);
      const gx = X(0.07), gy = Y(0.31), gw = Wd(0.86), ghh = Hd(0.55);
      glass(gx, gy, gw, ghh, '#ffe2b0', 0);
      const goods = ['#c0392b', '#f1c40f', '#ecf0f1', '#2980b9', '#8e44ad', '#d35400'];
      for (let i = 0; i < 7; i++) { g.fillStyle = goods[(i + col) % 6]; const bx = gx + Wd(0.05) + i * gw / 7.5; g.fillRect(bx, gy + ghh * 0.62, gw / 11, ghh * 0.32); ge.fillStyle = 'rgba(255,230,190,0.9)'; ge.fillRect(bx, gy + ghh * 0.62, gw / 11, ghh * 0.32); }
      R(X(0.42), gy, Wd(0.16), ghh, null, null, null);
      frame(X(0.42), gy + ghh * 0.05, Wd(0.16), ghh * 0.95, Math.max(1, ft * 0.6), '#3a2c20');
      R(gx + gw / 3, gy, ft * 0.6, ghh, '#3a2c20', 0.55, 0.5); R(gx + gw * 2 / 3, gy, ft * 0.6, ghh, '#3a2c20', 0.55, 0.5);
    } else if (row === 5) { // portone
      stoneBase(ox, oy, 0.6);
      const dx = X(0.32), dy = Y(0.16), dw = Wd(0.36), dh = Hd(0.84);
      R(dx - Wd(0.05), dy - Hd(0.06), dw + Wd(0.1), dh + Hd(0.06), '#d9ceb2', 0.72, 0.68, 1, 0);
      if (v) { g.fillStyle = '#d9ceb2'; g.beginPath(); g.arc(dx + dw / 2, dy, dw / 2 + Wd(0.05), Math.PI, 0); g.fill(); gh.fillStyle = gray(0.72); gh.beginPath(); gh.arc(dx + dw / 2, dy, dw / 2 + Wd(0.05), Math.PI, 0); gh.fill(); }
      R(dx, dy, dw, dh, '#5b3a22', 0.4, 0.62, 0.75, 0);
      const th = dh * 0.22; glass(dx + 2, dy + 2, dw - 4, th - 4, '#ffcf86', 0);
      for (let i = 1; i < 4; i++) R(dx + i * dw / 4, dy, Math.max(1, ft * 0.5), th, '#222', 0.6, 0.4, 0.9, 0, '#000');
      for (const sx of [0, 1]) for (const sy of [0, 1]) { const px = dx + dw * (0.08 + sx * 0.5), py = dy + th + dh * (0.06 + sy * 0.36), pw = dw * 0.34, ph = dh * 0.3; R(px, py, pw, ph, '#4a2f1b', 0.34, 0.66, 0.7, 0); R(px + 2, py + 2, pw - 4, ph - 4, '#634026', 0.38, 0.6, 0.85, 0); }
      R(dx + dw / 2 - 1, dy + th, 2, dh - th, '#2e1d10', 0.3);
      R(dx + dw * 0.44, dy + dh * 0.6, Math.max(2, Wd(0.02)), Math.max(2, Wd(0.02)), '#c9a54a', 0.7, 0.25, 1, 0);
      R(dx + dw * 0.54, dy + dh * 0.6, Math.max(2, Wd(0.02)), Math.max(2, Wd(0.02)), '#c9a54a', 0.7, 0.25, 1, 0);
    } else if (row === 6) { // finestra con inferriata
      stoneBase(ox, oy, 0.66);
      const wx = X(0.34), wy = Y(0.2), ww = Wd(0.32), wh = Hd(0.4);
      frame(wx, wy, ww, wh, ft, fcol);
      glass(wx, wy, ww, wh, li, v ? 1 : 0);
      R(wx - Wd(0.05), wy + wh + ft, ww + Wd(0.1), Hd(0.04), '#e6dfcf', 0.78, 0.62, 1, 0);
      for (let i = 1; i < 6; i++) R(wx + i * ww / 6 - 1, wy - ft, Math.max(2, Wd(0.012)), wh + ft * 2, '#262626', 0.82, 0.4, 0.9, 0, '#000');
      for (const fy of [0.3, 0.72]) R(wx - ft, wy + wh * fy, ww + ft * 2, Math.max(2, Hd(0.014)), '#262626', 0.82, 0.4, 0.9, 0, '#000');
    } else { // muro cieco
      band(ox, oy);
      if (v) { R(X(0.07), oy, Wd(0.045), CH, '#7f8c80', 0.82, 0.35, 1, 0); for (const fy of [0.2, 0.7]) R(X(0.06), Y(fy), Wd(0.065), Hd(0.025), '#5d665e', 0.86, 0.4, 1, 0); streak(X(0.04), oy, Wd(0.1), CH); }
      else { R(X(0.45), Y(0.4), Wd(0.1), Hd(0.08), '#9c9284', 0.4, 0.8, 0.8, 0); for (let i = 0; i < 4; i++) R(X(0.455), Y(0.41) + i * Hd(0.018), Wd(0.09), 1, '#5b544a', 0.3); }
    }
  }
  // grana dell'intonaco, sporco e umidità di risalita, poi la mappa delle normali
  {
    const cd = g.getImageData(0, 0, AW, AH), hdat = gh.getImageData(0, 0, AW, AH), rd = gr.getImageData(0, 0, AW, AH).data, c = cd.data, hh = hdat.data;
    for (let y = 0; y < AH; y++) {
      const fy = (y % CH) / CH, row = Math.floor(y / CH), damp = row >= 4 ? hd.smooth(0.55, 1, fy) * 0.16 : 0;
      for (let x = 0; x < AW; x++) {
        const i = (y * AW + x) * 4, m = rd[i + 2] / 255, n1 = nt(x * 2, y * 2), n2 = nt(x >> 1, y >> 1), n3 = nt(x * 7 + 31, y * 7 + 17);
        const k = m > 0.5 ? (0.9 + 0.12 * n1 + 0.08 * n2 - damp) : (0.95 + 0.07 * n3);
        c[i] = Math.min(255, c[i] * k); c[i + 1] = Math.min(255, c[i + 1] * k); c[i + 2] = Math.min(255, c[i + 2] * k);
        if (m > 0.5) hh[i] = Math.max(0, Math.min(255, hh[i] + (n3 - 0.5) * 18 + (n1 - 0.5) * 10));
      }
    }
    g.putImageData(cd, 0, 0); gh.putImageData(hdat, 0, 0);
  }
  const nc = hd.normalCanvas(hd.heightOf(hc), AW, AH, 5 * A, false);
  const tFac = hd.texture(cc), tN = hd.texture(nc, { linear: true }), tR = hd.texture(rc, { linear: true }), tE = hd.texture(ec);
  hd.facadeCanvas = cc;

  const U = { uWin: { value: 0 }, uShop: { value: 0 }, uNightE: { value: 0 } };
  hd.facadeU = U;
  const facMat = new THREE.MeshStandardMaterial({ map: tFac, normalMap: tN, roughnessMap: tR, emissiveMap: tE, emissive: new THREE.Color(1, 1, 1), emissiveIntensity: 1, roughness: 1, metalness: 0, vertexColors: true });
  hd.patch(facMat, sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aHd;\nvarying float vHd;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHd = aHd;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHd;\nuniform float uWin, uShop, uNightE;')
      .replace('#include <color_fragment>', `
        vec4 hdRM = texture2D( roughnessMap, vUv );
        #ifdef USE_COLOR
        diffuseColor.rgb *= mix( vec3( 1.0 ), vColor * 1.22, hdRM.b );
        #endif
        diffuseColor.rgb *= mix( 0.55, 1.0, hdRM.r );`)
      .replace('#include <emissivemap_fragment>', `
        vec4 emissiveColor = texture2D( emissiveMap, vUv );
        emissiveColor.rgb = emissiveMapTexelToLinear( emissiveColor ).rgb;
        float hdShop = step( 1.5, vHd ), hdR = fract( vHd );
        float hdLit = mix( step( hdR, uWin ), uShop, hdShop );
        totalEmissiveRadiance *= emissiveColor.rgb * hdLit * uNightE * ( 0.7 + 0.6 * hdR );`);
  }, 'hd-facade');

  /* ---------- tegole (coppi) e terrazzi ---------- */
  const tileTex = (() => {
    const S = Math.round(512 * A), c = hd.canvas(S, S), x = c.getContext('2d'), hc2 = hd.canvas(S, S), xh = hc2.getContext('2d');
    x.fillStyle = '#a4553a'; x.fillRect(0, 0, S, S); xh.fillStyle = gray(0.3); xh.fillRect(0, 0, S, S);
    const cols = 8, rows = 4, cw = S / cols, rh = S / rows;
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const off = (r % 2) * cw * 0.5, x0 = k * cw + off, y0 = r * rh, h = hd.hash(k, r);
      for (const dx of [0, -S]) {
        const gg = x.createLinearGradient(x0 + dx, 0, x0 + dx + cw, 0);
        const base = [[176, 86, 58], [160, 74, 50], [188, 100, 66], [150, 80, 60], [170, 92, 70]][Math.floor(h * 5)];
        const sh = (m) => `rgb(${base[0] * m | 0},${base[1] * m | 0},${base[2] * m | 0})`;
        gg.addColorStop(0, sh(0.55)); gg.addColorStop(0.3, sh(1.05)); gg.addColorStop(0.55, sh(1.12)); gg.addColorStop(1, sh(0.6));
        x.fillStyle = gg; x.fillRect(x0 + dx + 1, y0, cw - 2, rh * 1.04);
        const hg = xh.createLinearGradient(x0 + dx, 0, x0 + dx + cw, 0); hg.addColorStop(0, gray(0.25)); hg.addColorStop(0.5, gray(0.95)); hg.addColorStop(1, gray(0.25));
        xh.fillStyle = hg; xh.fillRect(x0 + dx + 1, y0, cw - 2, rh * 1.04);
        x.fillStyle = 'rgba(30,15,8,0.35)'; x.fillRect(x0 + dx + 1, y0 + rh * 0.96, cw - 2, rh * 0.08);
        xh.fillStyle = gray(0.15); xh.fillRect(x0 + dx + 1, y0 + rh * 0.97, cw - 2, rh * 0.05);
      }
    }
    const id = x.getImageData(0, 0, S, S), d = id.data;
    for (let y = 0; y < S; y++) for (let xx = 0; xx < S; xx++) { const i = (y * S + xx) * 4, n = nt(xx * 3, y * 3), m = nt(xx >> 1, y >> 1), k = 0.85 + 0.25 * n; const moss = Math.max(0, m - 0.62) * 1.6; d[i] = d[i] * k * (1 - moss * 0.5); d[i + 1] = d[i + 1] * k * (1 - moss * 0.1); d[i + 2] = d[i + 2] * k * (1 - moss * 0.6); }
    x.putImageData(id, 0, 0);
    return { map: hd.texture(c), normal: hd.texture(hd.normalCanvas(hd.heightOf(hc2), S, S, 4, true), { linear: true }) };
  })();
  const terrTex = (() => {
    const S = Math.round(512 * A), c = hd.canvas(S, S), x = c.getContext('2d'), hc2 = hd.canvas(S, S), xh = hc2.getContext('2d');
    x.fillStyle = '#d8d2c6'; x.fillRect(0, 0, S, S); xh.fillStyle = gray(0.6); xh.fillRect(0, 0, S, S);
    const n = 6, s = S / n;
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) { const h = hd.hash(k + 9, r + 3), v = 0.86 + 0.16 * h; x.fillStyle = `rgb(${216 * v | 0},${210 * v | 0},${198 * v | 0})`; x.fillRect(k * s + 1, r * s + 1, s - 2, s - 2); }
    x.fillStyle = '#9d978c'; for (let i = 0; i <= n; i++) { x.fillRect(i * s - 1, 0, 2, S); x.fillRect(0, i * s - 1, S, 2); }
    xh.fillStyle = gray(0.35); for (let i = 0; i <= n; i++) { xh.fillRect(i * s - 1, 0, 2, S); xh.fillRect(0, i * s - 1, S, 2); }
    const id = x.getImageData(0, 0, S, S), d = id.data;
    for (let y = 0; y < S; y++) for (let xx = 0; xx < S; xx++) { const i = (y * S + xx) * 4, k = 0.88 + 0.2 * nt(xx * 2, y * 2) - Math.max(0, nt(xx >> 2, y >> 2) - 0.6) * 0.5; d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; }
    x.putImageData(id, 0, 0);
    return { map: hd.texture(c), normal: hd.texture(hd.normalCanvas(hd.heightOf(hc2), S, S, 2, true), { linear: true }) };
  })();
  const roofMat = new THREE.MeshStandardMaterial({ map: tileTex.map, normalMap: tileTex.normal, roughness: 0.78, metalness: 0, vertexColors: true });
  if (ACT === 2) roofMat.color.setRGB(0.78, 0.6, 0.56);
  const terrMat = new THREE.MeshStandardMaterial({ map: terrTex.map, normalMap: terrTex.normal, roughness: 0.88, metalness: 0, vertexColors: true });
  const trimMat = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, vertexColors: true });

  /* ---------- geometria ---------- */
  const PAL_M = ['#e6cf96', '#d4a95e', '#a9b597', '#e9c97a', '#d49b82', '#b9bfc2']; // Monaco: crema, ocra, grigio salvia, giallo Schönbrunn, salmone spento, grigio
  const PALL = (ACT === 2 ? PAL_M.map(c => [c]) : PAL).map(([w]) => new THREE.Color(w).convertSRGBToLinear());
  const gbs = (x, z) => ({ fac: hd.chunkGB('fac', x, z), trim: hd.chunkGB('trim', x, z), roof: hd.chunkGB('roof', x, z), terr: hd.chunkGB('terr', x, z) });
  let fac, trim, roof, terr; // blocco corrente
  const inset = 1 / AW * 2, insetV = 1 / AH * 2;
  const cellUV = (col, row) => [col / NC + inset, 1 - (row + 1) / NR + insetV, (col + 1) / NC - inset, 1 - row / NR - insetV];
  const BAL = [], AWN = [], DET = { tank: [], chim: [], ant: [], cloth: [], pot: [], torr: [] };
  const labeled = [];
  const LM = new Set(ACT === 2 ? ['frauenkirche', 'hofbrau', 'oper'] : ['cetteo', 'pomponi', 'orum', 'chiesa', 'comune', 'provincia', 'baretto', 'stazione']);
  hd.landmarks = [];
  const lin = (r, gg, b) => new THREE.Color(r, gg, b);
  const tintOf = (b, i) => { const c = PALL[b.col % PALL.length].clone(), r = hd.rng(i * 31 + 7); const k = 0.9 + r() * 0.16; c.multiplyScalar(k); c.r *= 0.97 + r() * 0.06; c.b *= 0.96 + r() * 0.06; return c; };

  const sides = b => { // segmenti di muro: [ax,az,bx,bz, nx,nz, outX,outZ]
    const out = [], x0 = b.x0 + 0.02, x1 = b.x1 + 0.98, z0 = b.z0 + 0.02, z1 = b.z1 + 0.98;
    for (let x = b.x0; x <= b.x1; x++) {
      out.push([Math.max(x, x0), z1, Math.min(x + 1, x1), z1, 0, 1, x, b.z1 + 1]);
      out.push([Math.min(x + 1, x1), z0, Math.max(x, x0), z0, 0, -1, x, b.z0 - 1]);
    }
    for (let z = b.z0; z <= b.z1; z++) {
      out.push([x1, Math.min(z + 1, z1), x1, Math.max(z, z0), 1, 0, b.x1 + 1, z]);
      out.push([x0, Math.max(z, z0), x0, Math.min(z + 1, z1), -1, 0, b.x0 - 1, z]);
    }
    return out;
  };

  // sotto il viadotto dell'Asse Attrezzato (atto 3) niente palazzi comuni: resta un lotto libero
  const asseP = (ACT === 3 && typeof ASSE_VIADOTTO !== 'undefined' && Array.isArray(ASSE_VIADOTTO)) ? ASSE_VIADOTTO.map(([x, z]) => [x + 0.5, z + 0.5]) : null;
  const nearAsse = b => {
    if (!asseP) return false;
    for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) {
      const px = x + 0.5, pz = z + 0.5;
      for (let k = 0; k < asseP.length - 1; k++) {
        const [ax, az] = asseP[k], [bx, bz] = asseP[k + 1], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
        if (Math.hypot(px - ax - dx * t, pz - az - dz * t) < 1.25) return true;
      }
    }
    return false;
  };
  // i lotti liberi si decidono prima: così i palazzi accanto disegnano la parete che dà sul lotto, e la sagoma
  // di Dino (o della macchina) non scatta per palazzi che non ci sono più
  // lotti dell'Asse + lotti già demoliti dal gioco (es. slargo 1988 caricando un salvataggio)
  hd.asseLotti = BUILD.filter(b => !b.id && (nearAsse(b) || b.gone));
  const lotti = new Set(hd.asseLotti);
  for (const b of hd.asseLotti) for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) if (x >= 0 && z >= 0 && x < W && z < H) { bid[z * W + x] = -1; bht[z * W + x] = 0; }
  const build1 = (b, i) => {
    if (b.id === 'stadio') return;
    if (lotti.has(b)) return;
    if (b.id && LM.has(b.id)) { hd.landmarks.push({ b, i, tc: (() => { const t = tintOf(b, i); return [t.r, t.g, t.b]; })() }); return; }
    ({ fac, trim, roof, terr } = gbs((b.x0 + b.x1 + 1) / 2, (b.z0 + b.z1 + 1) / 2));
    const r = hd.rng(i * 7919 + 13), w = b.x1 - b.x0 + 1, d = b.z1 - b.z0 + 1, h = b.fl * FL, tint = tintOf(b, i), tc = [tint.r, tint.g, tint.b];
    const fam = Math.floor(r() * 4), vv = r() < 0.5 ? 1 : 0, col = fam * 2 + vv;
    const balCols = new Map();
    for (const [ax, az, bx, bz, nx, nz, ox, oz] of sides(b)) {
      const ot = tileAt(ox, oz), oi = (ox >= 0 && oz >= 0 && ox < W && oz < H) ? oz * W + ox : -1;
      const hn = (oi >= 0 && bid[oi] >= 0 && bid[oi] !== i) ? bht[oi] : 0;
      if (hn >= h - 0.01) continue;
      const seg = Math.abs(bx - ax) + Math.abs(bz - az); if (seg < 0.05) continue;
      const key = ax * 1000 + az, bayR = hd.hash(Math.round(ax * 10) + i, Math.round(az * 10) + 77);
      let balc = balCols.get(key); if (balc === undefined) { balc = bayR < 0.28 && b.fl > 1; balCols.set(key, balc); }
      for (let f = 0; f < b.fl; f++) {
        const y0 = f * FL, y1 = (f + 1) * FL; if (y1 <= hn + 0.01) continue;
        let row, ex = hd.hash(i * 13 + f, Math.round((ax + az) * 7)) * 0.999;
        if (f === 0) {
          if (street(ot)) { const q = hd.hash(Math.round(ax * 3) + i, Math.round(az * 3)); row = q < 0.42 ? 4 : q < 0.68 ? 5 : 6; if (row === 4) ex += 2; }
          else row = bayR < 0.5 ? 6 : 7;
        } else if (balc) row = 3;
        else { const q = hd.hash(Math.round(ax * 5) + f * 31, Math.round(az * 5) + i); row = q < 0.5 ? 0 : q < 0.78 ? 2 : 1; }
        if (seg < 0.55) row = f === 0 && street(ot) ? 6 : 7;
        const c0 = (row >= 4 && row <= 6) ? ((col + Math.floor(bayR * 3)) % NC) : col;
        const uv = cellUV(c0, row);
        if (seg < 0.97) uv[2] = uv[0] + (uv[2] - uv[0]) * seg;
        fac.quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], [nx, 0, nz], uv, tc, ex);
        if (row === 3 && seg > 0.9) BAL.push([(ax + bx) / 2 + nx * 0.1, y0 + 0.015, (az + bz) / 2 + nz * 0.1, Math.atan2(nx, nz)]);
        if (row === 4 && seg > 0.9) AWN.push([(ax + bx) / 2 + nx * 0.02, FL * 0.66, (az + bz) / 2 + nz * 0.02, Math.atan2(nx, nz), Math.floor(bayR * 5)]);
      }
    }
    // cornicione
    const x0 = b.x0 + 0.02, x1 = b.x1 + 0.98, z0 = b.z0 + 0.02, z1 = b.z1 + 0.98, o = 0.045, ct = [tc[0] * 1.08, tc[1] * 1.08, tc[2] * 1.08];
    trim.box(x0 - o, h - 0.07, z0 - o, x1 + o, h - 0.005, z1 + o, ct);
    if (b.fl > 1) trim.box(x0 - 0.018, FL - 0.03, z0 - 0.018, x1 + 0.018, FL, z1 + 0.018, [0.62, 0.58, 0.5]);
    // tetto
    const pitched = !b.label && ((b.fl <= 2 ? 0.72 : b.fl <= 4 ? 0.48 : 0.25) * (w * d > 20 ? 0.45 : 1) * (ACT === 2 ? 1.7 : 1)) > r();
    if (pitched) hipRoof(x0 - 0.06, z0 - 0.06, x1 + 0.06, z1 + 0.06, h - 0.005, r, i);
    else terrace(b, i, x0, z0, x1, z1, h, tc, r);
  };
  BUILD.forEach((b, i) => build1(b, i));
  hd.builtLots = new Set(BUILD.filter(b => !lotti.has(b)));

  function hipRoof(X0, Z0, X1, Z1, y, r, i) {
    const Wd = X1 - X0, Dd = Z1 - Z0, rh = Math.min(ACT === 2 ? 2.1 : 99, Math.min(Wd, Dd) * (0.26 + r() * 0.08) * (ACT === 2 ? 1.9 : 1)), yr = y + rh, Zm = (Z0 + Z1) / 2, Xm = (X0 + X1) / 2;
    const tv = 0.9 + r() * 0.2, tc = [tv, tv * (0.94 + r() * 0.08), tv * (0.9 + r() * 0.12)];
    const face = (pts) => { // poligono convesso su un piano inclinato: uv = (lungo la gronda, su per la falda)
      const a = pts[0], b = pts[1], ex = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], el = Math.hypot(ex[0], ex[2]) || 1, e = [ex[0] / el, 0, ex[2] / el];
      const p2 = pts[2], v = [p2[0] - a[0], p2[1] - a[1], p2[2] - a[2]];
      const n = [e[1] * v[2] - e[2] * v[1], e[2] * v[0] - e[0] * v[2], e[0] * v[1] - e[1] * v[0]], nl = Math.hypot(...n); n[0] /= nl; n[1] /= nl; n[2] /= nl;
      const up = [n[1] * e[2] - n[2] * e[1], n[2] * e[0] - n[0] * e[2], n[0] * e[1] - n[1] * e[0]];
      const uvOf = p => { const q = [p[0] - a[0], p[1] - a[1], p[2] - a[2]]; return [q[0] * e[0] + q[2] * e[2], q[0] * up[0] + q[1] * up[1] + q[2] * up[2]]; };
      for (let k = 1; k < pts.length - 1; k++) roof.tri(pts[0], pts[k], pts[k + 1], n, uvOf(pts[0]), uvOf(pts[k]), uvOf(pts[k + 1]), tc);
    };
    if (Wd >= Dd) {
      const ra = [X0 + Dd / 2, yr, Zm], rb = [X1 - Dd / 2, yr, Zm];
      face([[X0, y, Z1], [X1, y, Z1], rb, ra]); face([[X1, y, Z0], [X0, y, Z0], ra, rb]);
      face([[X1, y, Z1], [X1, y, Z0], rb]); face([[X0, y, Z0], [X0, y, Z1], ra]);
      if (rb[0] - ra[0] > 0.05) trim.box(ra[0], yr - 0.01, Zm - 0.035, rb[0], yr + 0.035, Zm + 0.035, [0.5, 0.24, 0.16]);
    } else {
      const ra = [Xm, yr, Z0 + Wd / 2], rb = [Xm, yr, Z1 - Wd / 2];
      face([[X1, y, Z1], [X1, y, Z0], ra, rb]); face([[X0, y, Z0], [X0, y, Z1], rb, ra]);
      face([[X1, y, Z0], [X0, y, Z0], ra]); face([[X0, y, Z1], [X1, y, Z1], rb]);
      if (rb[2] - ra[2] > 0.05) trim.box(Xm - 0.035, yr - 0.01, ra[2], Xm + 0.035, yr + 0.035, rb[2], [0.5, 0.24, 0.16]);
    }
    const nch = 1 + Math.floor(r() * 2);
    for (let k = 0; k < nch; k++) { const cx = Wd >= Dd ? H_(X0 + Dd / 2, X1 - Dd / 2, r()) : Xm + (r() - 0.5) * Wd * 0.3, cz = Wd >= Dd ? Zm + (r() - 0.5) * Dd * 0.3 : H_(Z0 + Wd / 2, Z1 - Wd / 2, r()); DET.chim.push([cx, yr - 0.05, cz, r() * 0.4]); }
    if (r() < 0.35) DET.ant.push([Xm + (r() - 0.5) * Wd * 0.3, yr - 0.02, Zm + (r() - 0.5) * Dd * 0.3, r() * 6.28]);
  }
  function H_(a, b, t) { return a + (b - a) * t; }

  function terrace(b, i, x0, z0, x1, z1, h, tc, r) {
    const pt = 0.045, ph = 0.1, ct = [tc[0] * 1.05, tc[1] * 1.05, tc[2] * 1.05], cop = [0.78, 0.74, 0.66];
    // parapetto
    trim.box(x0 - 0.01, h, z0 - 0.01, x1 + 0.01, h + ph, z0 + pt, ct); trim.box(x0 - 0.01, h, z1 - pt, x1 + 0.01, h + ph, z1 + 0.01, ct);
    trim.box(x0 - 0.01, h, z0 + pt, x0 + pt, h + ph, z1 - pt, ct); trim.box(x1 - pt, h, z0 + pt, x1 + 0.01, h + ph, z1 - pt, ct);
    for (const [a, bq, c, d] of [[x0 - 0.02, z0 - 0.02, x1 + 0.02, z0 + pt + 0.01], [x0 - 0.02, z1 - pt - 0.01, x1 + 0.02, z1 + 0.02], [x0 - 0.02, z0, x0 + pt + 0.01, z1], [x1 - pt - 0.01, z0, x1 + 0.02, z1]]) trim.box(a, h + ph, bq, c, h + ph + 0.015, d, cop);
    if (b.label) { labeled.push({ b, i, x0: x0 + pt, z0: z0 + pt, x1: x1 - pt, z1: z1 - pt, y: h + 0.006 }); return; }
    const kind = r(), tt = kind < 0.45 ? [0.86, 0.52, 0.4] : kind < 0.8 ? [0.7, 0.7, 0.68] : [0.88, 0.84, 0.74];
    const ix0 = x0 + pt, iz0 = z0 + pt, ix1 = x1 - pt, iz1 = z1 - pt;
    terr.quad([ix0, h + 0.004, iz1], [ix1, h + 0.004, iz1], [ix1, h + 0.004, iz0], [ix0, h + 0.004, iz0], [0, 1, 0], [ix0, -iz1, ix1, -iz0], tt);
    // oggetti sul terrazzo
    const W2 = ix1 - ix0, D2 = iz1 - iz0, area = W2 * D2, used = [];
    const place = (rad) => { for (let k = 0; k < 8; k++) { const px = ix0 + rad + r() * Math.max(0.01, W2 - 2 * rad), pz = iz0 + rad + r() * Math.max(0.01, D2 - 2 * rad); if (used.every(([ux, uz, ur]) => Math.hypot(ux - px, uz - pz) > ur + rad)) { used.push([px, pz, rad]); return [px, pz]; } } return null; };
    if (area > 1.2 && r() < 0.7) { const p = place(0.32); if (p) DET.torr.push([p[0], h, p[1], Math.floor(r() * 4) * Math.PI / 2, tc]); }
    const nt2 = Math.min(3, Math.floor(area / 1.5) + (r() < 0.6 ? 1 : 0)); for (let k = 0; k < (ACT === 2 ? 0 : nt2); k++) { const p = place(0.16); if (p) DET.tank.push([p[0], h, p[1], r()]); }
    const nc = 1 + Math.floor(r() * 3); for (let k = 0; k < nc; k++) { const p = place(0.08); if (p) DET.chim.push([p[0], h, p[1], r() * 0.4]); }
    if (r() < 0.75) { const p = place(0.1); if (p) DET.ant.push([p[0], h, p[1], r() * 6.28]); }
    if (ACT !== 2 && area > 0.8 && r() < 0.6) { const p = place(0.3); if (p) { const ang = r() < 0.5 ? 0 : Math.PI / 2, n = 4 + Math.floor(r() * 4); DET.cloth.push([p[0], h, p[1], ang, n, Math.floor(r() * 1e6)]); } }
    const np = Math.floor(r() * 4); for (let k = 0; k < np; k++) { const p = place(0.07); if (p) DET.pot.push([p[0], h, p[1], r()]); }
  }

  // torrini scala: scatole sul terrazzo, col colore del palazzo
  for (const [x, y, z, a, tc] of DET.torr) {
    ({ trim } = gbs(x, z));
    const sx = 0.26, sz = 0.2, hh = 0.38, c = Math.cos(a), s = Math.sin(a);
    const pts = [[-sx, -sz], [sx, -sz], [sx, sz], [-sx, sz]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c]);
    const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]);
    trim.box(Math.min(...xs), y, Math.min(...zs), Math.max(...xs), y + hh, Math.max(...zs), [tc[0] * 1.02, tc[1] * 1.02, tc[2] * 1.02]);
    trim.box(Math.min(...xs) - 0.03, y + hh, Math.min(...zs) - 0.03, Math.max(...xs) + 0.03, y + hh + 0.03, Math.max(...zs) + 0.03, [0.6, 0.58, 0.55]);
  }

  /* ---------- mesh dei palazzi: unite per quartiere (le crea hd.flushChunks) ---------- */
  Object.assign(hd.kindMat, { fac: facMat, trim: trimMat, roof: roofMat, terr: terrMat });
  hd.buildStats = { bal: BAL.length, awn: AWN.length };

  /* ---------- balconi, tende, oggetti sui tetti: dentro le geometrie unite del quartiere ---------- */
  const Mx = hd.mtx, C = h => hd.col(h);
  const railTex = (() => {
    const c = hd.canvas(256, 64), x = c.getContext('2d');
    x.clearRect(0, 0, 256, 64); x.fillStyle = '#1e1f1c';
    x.fillRect(0, 2, 256, 6); x.fillRect(0, 56, 256, 4);
    for (let i = 0; i < 256; i += 16) x.fillRect(i + 6, 6, 4, 52);
    x.lineWidth = 3; x.strokeStyle = '#1e1f1c'; for (let i = 0; i < 256; i += 32) { x.beginPath(); x.arc(i + 16, 32, 10, 0, 7); x.stroke(); }
    return hd.texture(c);
  })();
  const balSlab = new THREE.BoxGeometry(0.66, 0.035, 0.22);
  const railGeo = (() => {
    const gb = new hd.GB(); const hgt = 0.15, w = 0.33, dd = 0.11;
    gb.quad([-w, 0, dd], [w, 0, dd], [w, hgt, dd], [-w, hgt, dd], [0, 0, 1], [0, 0, 2.6, 1]);
    gb.quad([w, 0, dd], [w, 0, -dd], [w, hgt, -dd], [w, hgt, dd], [1, 0, 0], [0, 0, 0.9, 1]);
    gb.quad([-w, 0, -dd], [-w, 0, dd], [-w, hgt, dd], [-w, hgt, -dd], [-1, 0, 0], [0, 0, 0.9, 1]);
    return gb.geometry();
  })();
  hd.kindMat.rail = new THREE.MeshStandardMaterial({ map: railTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.45, metalness: 0.6, vertexColors: true });
  const slabC = C('#d9d1bf');
  // tende da sole: un atlante con 5 righe di strisce colorate
  const AWC = ['#c0392b', '#1f7a4d', '#1f4e8c', '#d9822b', '#7b2d5e'];
  const awnTex = (() => { const c = hd.canvas(64, 40), x = c.getContext('2d'); AWC.forEach((cc0, k) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f1ece0' : cc0; x.fillRect(i * 8, k * 8, 8, 8); } }); const t = hd.texture(c); t.wrapT = THREE.ClampToEdgeWrapping; return t; })();
  hd.kindMat.awn = new THREE.MeshStandardMaterial({ map: awnTex, roughness: 0.9, side: THREE.DoubleSide, vertexColors: true });
  const awnGeo = (() => { const gb = new hd.GB(), w = 0.4, dd = 0.34, drop = 0.13, fl = 0.06; gb.quad([-w, -drop, dd], [w, -drop, dd], [w, 0, 0], [-w, 0, 0], [0, 0.93, 0.36], [0, 0, 5, 1]); gb.quad([-w, -drop - fl, dd], [w, -drop - fl, dd], [w, -drop, dd], [-w, -drop, dd], [0, 0, 1], [0, 0, 5, 1]); return gb.geometry(); })();
  // cisterne, comignoli, vasi e piante (nel "trim"), antenne e fili per i panni (metallo), panni (stoffa)
  const tankGeo = (() => { const a = new THREE.CylinderGeometry(0.11, 0.11, 0.2, 14); a.translate(0, 0.14, 0); return a; })();
  const chimGeo = (() => { const gb = new hd.GB(); gb.box(-0.05, 0, -0.05, 0.05, 0.2, 0.05, [1, 1, 1]); gb.box(-0.075, 0.2, -0.075, 0.075, 0.225, 0.075, [1, 1, 1]); return gb.geometry(); })();
  const chimC = C('#b8a48c');
  hd.kindMat.metal = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.7, vertexColors: true });
  const antGeo = (() => { const gb = new hd.GB(); gb.box(-0.008, 0, -0.008, 0.008, 0.62, 0.008, [1, 1, 1]); for (const [yy, l] of [[0.5, 0.26], [0.56, 0.2], [0.44, 0.3], [0.38, 0.22]]) gb.box(-0.006, yy, -l / 2, 0.006, yy + 0.008, l / 2, [1, 1, 1]); gb.box(-0.1, 0.6, -0.006, 0.1, 0.608, 0.006, [1, 1, 1]); return gb.geometry(); })();
  const antC = C('#8f9396');
  const lineGeo = (() => { const gb = new hd.GB(); for (const zz of [-0.25, 0.25]) gb.box(-0.007, 0, zz - 0.007, 0.007, 0.28, zz + 0.007, [1, 1, 1]); gb.box(-0.003, 0.272, -0.25, 0.003, 0.276, 0.25, [1, 1, 1]); return gb.geometry(); })();
  const clothGeo = (() => { const g2 = new THREE.PlaneGeometry(0.09, 0.11); g2.translate(0, -0.055, 0); return g2; })();
  const clothCols = ['#f4f1ea', '#f4f1ea', '#d9534f', '#5bc0de', '#f0ad4e', '#ffffff', '#9b59b6', '#7fb069', '#e8d9b5'].map(C);
  hd.kindMat.cloth = new THREE.MeshStandardMaterial({ roughness: 0.95, side: THREE.DoubleSide, vertexColors: true });
  hd.kindOpt.cloth = { cast: true };
  const lineC = C('#777777');
  const potGeo = (() => { const a = new THREE.CylinderGeometry(0.035, 0.028, 0.05, 8); a.translate(0, 0.025, 0); return a; })();
  const plantGeo = (() => { const a = new THREE.IcosahedronGeometry(0.06, 0); a.translate(0, 0.08, 0); return a; })();
  const potC = C('#a0522d');

  // balconi, tende e oggetti sui tetti: svuota le liste (così si può richiamare per i palazzi costruiti dopo)
  const emitDet = () => {
  for (const [x, y, z, a] of BAL.splice(0)) {
    hd.chunkGB('trim', x, z).add(balSlab, Mx(x, y, z, 0, a, 0), slabC);
    hd.chunkGB('rail', x, z).add(railGeo, Mx(x, y + 0.017, z, 0, a, 0), [1, 1, 1]);
  }
  for (const [x, y, z, a, k] of AWN.splice(0)) {
    if (hd.hash(Math.round(x * 10), Math.round(z * 10)) >= 0.75) continue;
    const vv = 1 - (k + 0.5) / 5;
    hd.chunkGB('awn', x, z).add(awnGeo, Mx(x, y, z, 0, a, 0), [1, 1, 1], (u) => [u, vv]);
  }
  for (const [x, y, z, q] of DET.tank.splice(0)) hd.chunkGB('trim', x, z).add(tankGeo, Mx(x, y, z, 0, 0, 0, 1 + q * 0.4, 1 + q * 0.3, 1 + q * 0.4), C(q < 0.4 ? '#a8a69e' : q < 0.7 ? '#8b6a4f' : '#d8d6cf'));
  for (const [x, y, z, q] of DET.chim.splice(0)) hd.chunkGB('trim', x, z).add(chimGeo, Mx(x, y, z, 0, q, 0), chimC);
  for (const [x, y, z, q] of DET.ant.splice(0)) hd.chunkGB('metal', x, z).add(antGeo, Mx(x, y, z, 0, q, 0), antC);
  for (const [x, y, z, ang, n, seed] of DET.cloth.splice(0)) {
    const rr2 = hd.rng(seed), L = 0.5, c = Math.cos(ang), s2 = Math.sin(ang);
    hd.chunkGB('metal', x, z).add(lineGeo, Mx(x, y, z, 0, Math.PI / 2 - ang, 0), lineC);
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n - 0.5, sz = 0.7 + rr2() * 0.6; hd.chunkGB('cloth', x, z).add(clothGeo, Mx(x + c * t * L, y + 0.27, z + s2 * t * L, 0, -ang + (rr2() - 0.5) * 0.2, 0, sz, sz, 1), clothCols[Math.floor(rr2() * clothCols.length)]); }
  }
  for (const [x, y, z, q] of DET.pot.splice(0)) { const g3 = hd.chunkGB('trim', x, z); g3.add(potGeo, Mx(x, y, z), potC); g3.add(plantGeo, Mx(x, y, z, 0, 0, 0, 0.8 + q * 0.6), C(q < 0.3 ? '#d6457a' : q < 0.5 ? '#e74c3c' : '#3f7d3a')); }
  };
  emitDet();

  /* ---------- tetti con il nome (luoghi del gioco): terrazzo con la scritta, che di notte si accende ---------- */
  const NEON = ['#ff4f8b', '#1fc7bf', '#ffb347'];
  hd.labelMats = [];
  // materiale con la scritta del luogo (di notte si accende come un'insegna al neon).
  // bg(ctx, larghezza, altezza) dipinge il fondo; area = [u0, v0, u1, v1] è la parte del tetto dove va la scritta
  let nLab = 0;
  hd.labelMaterial = (label, w, d, o) => {
    o = o || {};
    const ppu = Math.round(112 * A), cw = Math.min(2048, Math.max(64, Math.round(w * ppu))), ch = Math.min(2048, Math.max(64, Math.round(d * ppu)));
    const c = hd.canvas(cw, ch), e = hd.canvas(cw, ch), [u0, v0, u1, v1] = o.area || [0, 0, 1, 1];
    const draw = () => {
      const x = c.getContext('2d'), xe = e.getContext('2d');
      if (o.bg) o.bg(x, cw, ch); else {
        x.drawImage(terrTex.map.image, 0, 0, cw, ch);
        x.fillStyle = 'rgba(110,40,28,0.78)'; x.fillRect(0, 0, cw, ch);
        x.fillStyle = 'rgba(128,52,38,0.9)'; x.fillRect(cw * 0.04, ch * 0.04, cw * 0.92, ch * 0.92);
      }
      xe.fillStyle = '#000'; xe.fillRect(0, 0, cw, ch);
      const aw = cw * (u1 - u0), ah = ch * (v1 - v0), ax = cw * (u0 + u1) / 2, ay = ch * (v0 + v1) / 2;
      const words = label.split(' '), cand = [[label]]; if (words.length > 1) { const hh = Math.ceil(words.length / 2); cand.push([words.slice(0, hh).join(' '), words.slice(hh).join(' ')]); }
      let best = null; for (const lines of cand) { x.font = '100px Bungee, sans-serif'; const mw = Math.max(...lines.map(l => x.measureText(l).width)); const fs = Math.min(ah * 0.8 / lines.length / 1.15, 100 * aw * 0.84 / mw); if (!best || fs > best.fs) best = { lines, fs }; }
      for (const ctx of [x, xe]) { ctx.font = `${best.fs}px Bungee, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; }
      const lh = best.fs * 1.1, y0 = ay - (best.lines.length - 1) * lh / 2;
      best.lines.forEach((l, j) => {
        x.fillStyle = 'rgba(40,12,6,0.55)'; x.fillText(l, ax + best.fs * 0.05, y0 + j * lh + best.fs * 0.06);
        x.fillStyle = o.ink || '#fff3c9'; x.fillText(l, ax, y0 + j * lh);
        xe.shadowColor = '#fff'; xe.shadowBlur = best.fs * 0.25; xe.fillStyle = '#fff'; xe.fillText(l, ax, y0 + j * lh); xe.shadowBlur = 0;
      });
    };
    draw();
    const tm = hd.texture(c, { repeat: false }), te = hd.texture(e, { repeat: false });
    const m = new THREE.MeshStandardMaterial({ map: tm, emissiveMap: te, emissive: hd.col(NEON[nLab++ % 3]), emissiveIntensity: 0, roughness: o.rough || 0.8, normalMap: o.normal === undefined ? terrTex.normal : o.normal, side: o.side || THREE.FrontSide });
    // di sera si accendono al neon solo le insegne dei locali (come nel gioco base); gli altri nomi restano spenti
    m.userData.neon = /BAR CORSO|CINEMA SUPERIOR|BARETTO/.test(String(label).toUpperCase());
    hd.labelMats.push(m);
    document.fonts && document.fonts.ready.then(() => { draw(); tm.needsUpdate = true; te.needsUpdate = true; });
    return m;
  };
  hd.tileTex = tileTex; hd.terrTex = terrTex; hd.trimMat = trimMat; hd.roofMat = roofMat;
  hd.facade = { mat: facMat, cellUV, NC, NR };
  labeled.forEach(({ b, x0, z0, x1, z1, y }) => {
    const w = x1 - x0, d = z1 - z0, m = hd.labelMaterial(b.label, w, d);
    const geo = new THREE.PlaneGeometry(w, d); geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, m); mesh.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); mesh.receiveShadow = true; mesh.userData.hd = 1; scene.add(mesh);
  });

  /* ---------- 1988 (atto 3): case di Portanuova sui vecchi binari ----------
     il gioco le aggiunge a BUILD (portanuova:1) e le disegna a scatola in CASE_PORTANUOVA: qui si rifanno in stile HD */
  hd.buildNew = (list) => {
    const nuovi = (list || []).filter(b => b && !hd.builtLots.has(b) && !b.gone && BUILD.includes(b));
    if (!nuovi.length) return 0;
    for (const b of nuovi) { const i = BUILD.indexOf(b); for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) if (x >= 0 && z >= 0 && x < W && z < H) { bid[z * W + x] = i; bht[z * W + x] = b.fl * FL; } }
    for (const b of nuovi) { build1(b, BUILD.indexOf(b)); hd.builtLots.add(b); }
    emitDet(); hd.flushChunks();
    return nuovi.length;
  };
  const nascondiCase = () => { if (typeof CASE_PORTANUOVA !== 'undefined' && CASE_PORTANUOVA) CASE_PORTANUOVA.visible = false; };
  if (ACT === 3) {
    nascondiCase();
    addEventListener('dv-1988', e => {
      const d = e.detail || {};
      hd.safe('Portanuova HD', () => { hd.buildNew(d.nuove && d.nuove.length ? d.nuove : BUILD.filter(b => b.portanuova)); nascondiCase(); });
    });
  }

  /* ---------- via i palazzi a scatola del gioco ---------- */
  const roofTex = new Set(ROOFS.map(r => r[2])), kill = [];
  scene.traverse(o => {
    if (!o.isMesh || o.userData.hd) return;
    const u = o.userData; if (u.mercato || u.asta || u.oktoberfest || u.villa || u.lungofiume || u.seraLuci) return; // oggetti delle missioni e della sera: li gestisce il gioco
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    if (ms.some(m => SIDE.includes(m) || TOPM.includes(m) || (m && m.map && roofTex.has(m.map)))) kill.push(o);
  });
  for (const o of kill) { o.parent.remove(o); o.geometry.dispose(); }
  hd.buildStats.removed = kill.length;
  if (ACT === 2 && typeof BANCHI !== 'undefined') hd.missioni = { BANCHI, PALCO_ASTA, WIESN };
});
