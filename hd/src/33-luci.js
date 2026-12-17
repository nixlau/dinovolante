/* Dino Volante HD — lampioni lungo i marciapiedi, con la pozza di luce calda sull'asfalto. */
HDX.safe('lampioni', () => {
  const hd = HDX;
  const road = t => t === 'R';
  const lamps = [], taken = new Set();
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    if (G[z][x] !== 'W' && G[z][x] !== 'P') continue;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!road(T(x + dx, z + dz))) continue;
      const key = Math.floor(x / 4) + ',' + Math.floor(z / 4) + ',' + dx + ',' + dz;
      if (taken.has(key) || hd.hash(x * 3 + dx, z * 5 + dz) > 0.5) continue;
      taken.add(key); lamps.push([x + 0.5 + dx * 0.36, z + 0.5 + dz * 0.36, dx, dz]); break;
    }
  }
  const pos = [];
  if (lamps.length) {
    const poleGeo = (() => { const gb = new hd.GB(); gb.box(-0.022, 0, -0.022, 0.022, 1.32, 0.022, [1, 1, 1]); gb.box(-0.032, 0, -0.032, 0.032, 0.12, 0.032, [1, 1, 1]); gb.box(-0.012, 1.27, 0, 0.012, 1.3, 0.34, [1, 1, 1]); return gb.geometry(); })();
    const headGeo = (() => { const g = new THREE.CylinderGeometry(0.035, 0.085, 0.07, 12); g.translate(0, 1.22, 0.34); return g; })();
    const bulbGeo = (() => { const g = new THREE.SphereGeometry(0.045, 10, 6); g.translate(0, 1.18, 0.34); return g; })();
    const poleMat = new THREE.MeshStandardMaterial({ color: hd.col('#2f3a33'), roughness: 0.45, metalness: 0.7 });
    hd.lampBulb = new THREE.MeshStandardMaterial({ color: hd.col('#fff3d0'), emissive: hd.col('#ffd08a'), emissiveIntensity: 0, roughness: 0.3 });
    const pc = hd.col('#2f3a33');
    hd.kindMat.bulb = hd.lampBulb; hd.kindOpt.bulb = { cast: false };
    for (const [x, z, dx, dz] of lamps) { const m = hd.mtx(x, 0, z, 0, Math.atan2(dx, dz), 0); const gm = hd.chunkGB('metal', x, z); gm.add(poleGeo, m, pc); gm.add(headGeo, m, pc); hd.chunkGB('bulb', x, z).add(bulbGeo, m, [1, 1, 1]); }
    lamps.forEach(([x, z, dx, dz]) => pos.push([x + dx * 0.34, 1.18, z + dz * 0.34]));
  }
  // anche i lampioni del Corso e le lampadine del parco fatti dal gioco
  scene.traverse(o => { if (o.isMesh && o.material === lampMat) { o.updateMatrixWorld(); const p = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld); pos.push([p.x, p.y, p.z]); } });
  hd.lampPos = pos;

  // pozze di luce sul suolo
  const c = hd.canvas(128, 128), x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,214,150,1)'); gr.addColorStop(0.25, 'rgba(255,190,120,0.55)'); gr.addColorStop(0.6, 'rgba(255,170,100,0.16)'); gr.addColorStop(1, 'rgba(255,160,90,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  hd.poolMat = new hd._Bas({ map: hd.texture(c, { repeat: false }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, toneMapped: false });
  if (pos.length) {
    const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
    hd.inst(scene, geo, hd.poolMat, pos, it => [it[0], it[2]], ([px, py, pz], p, e, s) => { const k = 2.6 + py * 0.8; p.set(px, 0.03, pz); s.set(k, 1, k); }, { cast: false, recv: false, order: 3 });
  }
});
