/* Dino Volante HD — luce e resa: il sole che gira davvero durante la giornata (ombre lunghe al
   tramonto), la luna, il cielo, i riflessi, i lampioni accesi, i fari della Seicentina,
   bloom, toni cinematografici, vignettatura e grana da pellicola. Qualità: tasto F9. */
HDX.safe('resa', () => {
  const hd = HDX, cfg = hd.cfg;
  hd.safe('geometrie unite', () => { const r = hd.flushChunks(); hd.buildStats = Object.assign(hd.buildStats || {}, r); });
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  /* ---------- cielo ---------- */
  const skyU = { uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGnd: { value: new THREE.Color() }, uSun: { value: V3(0, 1, 0) }, uSunC: { value: new THREE.Color() }, uGlow: { value: 1 } };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `uniform vec3 uZen, uHor, uGnd, uSun, uSunC; uniform float uGlow; varying vec3 vD;
      void main(){ vec3 d = normalize( vD ); float y = d.y;
        vec3 c = y > 0.0 ? mix( uHor, uZen, pow( y, 0.55 ) ) : mix( uHor, uGnd, pow( min( 1.0, -y * 4.0 ), 0.6 ) );
        float s = max( dot( d, normalize( uSun ) ), 0.0 );
        c += uSunC * ( pow( s, 900.0 ) * 40.0 + pow( s, 40.0 ) * 0.6 * uGlow + pow( s, 6.0 ) * 0.18 * uGlow );
        gl_FragColor = linearToOutputTexel( vec4( c, 1.0 ) ); }`
  });
  const skyGeo = new THREE.SphereGeometry(1, 32, 16);
  const sky = new THREE.Mesh(skyGeo, skyMat); sky.scale.setScalar(200); sky.frustumCulled = false; sky.renderOrder = -10; sky.userData.hd = 1; scene.add(sky);
  const skyScene = new THREE.Scene(), skyEnv = new THREE.Mesh(skyGeo, skyMat); skyEnv.scale.setScalar(50); skyScene.add(skyEnv);
  const pmrem = new THREE.PMREMGenerator(renderer);
  let envRT = null, envKey = '';
  const updateEnv = key => { if (key === envKey) return; envKey = key; hd.safe('cielo riflesso', () => { const rt = pmrem.fromScene(skyScene, 0.03); scene.environment = rt.texture; if (envRT) envRT.dispose(); envRT = rt; }); };
  scene.fog = new THREE.Fog(0x9fb4c8, 70, 260);

  cam.near = 0.4; cam.updateProjectionMatrix();

  /* ---------- sole, luna, cielo: tutto dall'ora del gioco ---------- */
  renderer.shadowMap.enabled = true;
  sun.castShadow = true;
  sun.shadow.mapSize.set(cfg.shadow, cfg.shadow);
  sun.shadow.bias = -0.00025; sun.shadow.normalBias = 0.025;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 260;
  scene.add(sun.target);
  amb.intensity = 0;
  const C = h => new THREE.Color(h).convertSRGBToLinear();
  const K = { dayZen: C('#3f7fcf'), dayHor: C('#b9d6ec'), goldZen: C('#3a5a9a'), goldHor: C('#f6b27a'), duskZen: C('#1c2550'), duskHor: C('#a8566a'), nightZen: C('#05070f'), nightHor: C('#141c33'), gnd: C('#3a3a38'),
    sunDay: C('#fff4e6'), sunGold: C('#ffb066'), sunLow: C('#ff7a3a'), moon: C('#9db4ff'), hemiDay: C('#cfe2ff'), hemiGold: C('#ffd2b0'), hemiNight: C('#3a4a80'), grDay: C('#8a7a62'), grNight: C('#151520') };
  const lerpC = (a, b, k, out) => out.copy(a).lerp(b, Math.max(0, Math.min(1, k)));
  const tmp = new THREE.Color(), tmp2 = new THREE.Color();
  const sunDir = V3(0, 1, 0), lightDir = V3(0, 1, 0), ldC = V3(0, 1, 0); let ldInit = false;
  const RISE = 5.6, SET = 20.75, DEG = Math.PI / 180;
  hd.time = h => {
    const t = (h - RISE) / (SET - RISE), el = (t >= -0.15 && t <= 1.15) ? Math.sin(Math.PI * t) * 69 * DEG : -0.6, az = (58 + 244 * Math.max(-0.1, Math.min(1.1, t))) * DEG;
    sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
    const day = hd.smooth(-4 * DEG, 10 * DEG, el), gold = 1 - hd.smooth(5 * DEG, 40 * DEG, el), night = 1 - hd.smooth(-7 * DEG, 3 * DEG, el);
    hd.day = day; hd.night = night; hd.dusk = gold * day; hd.el = el;
    // cielo
    lerpC(K.dayZen, K.goldZen, gold, skyU.uZen.value); lerpC(K.dayHor, K.goldHor, gold, skyU.uHor.value);
    skyU.uZen.value.lerp(K.duskZen, hd.smooth(0.2, 0.7, night)); skyU.uHor.value.lerp(K.duskHor, hd.smooth(0.15, 0.6, night) * (1 - hd.smooth(0.6, 1, night)));
    skyU.uZen.value.lerp(K.nightZen, hd.smooth(0.6, 1, night)); skyU.uHor.value.lerp(K.nightHor, hd.smooth(0.6, 1, night));
    skyU.uGnd.value.copy(K.gnd).multiplyScalar(0.3 + 0.7 * day);
    skyU.uSun.value.copy(sunDir); lerpC(K.sunDay, K.sunLow, gold, skyU.uSunC.value).multiplyScalar(day * 1.2); skyU.uGlow.value = 0.5 + gold;
    scene.fog.color.copy(skyU.uHor.value);
    // sole o luna
    if (night < 0.98) {
      // la luce delle ombre si sposta a scatti di mezzo grado: se seguisse il sole fotogramma per fotogramma i bordi delle ombre tremolerebbero
      ldC.copy(sunDir); if (ldC.y < 0.06) { ldC.y = 0.06; ldC.normalize(); }
      if (ldC.dot(lightDir) < 0.99996 || !ldInit) { lightDir.copy(ldC); ldInit = true; }
      lerpC(K.sunDay, K.sunGold, hd.smooth(0.3, 1, gold), sun.color); sun.color.lerp(K.sunLow, hd.smooth(0.75, 1, gold));
      sun.intensity = 2.5 * day * (1 - 0.3 * gold) + 0.25 * night;
      if (night > 0.5) { sun.color.lerp(K.moon, (night - 0.5) * 2); }
    } else { lightDir.set(0.35, 0.8, 0.45).normalize(); ldInit = false; sun.color.copy(K.moon); sun.intensity = 0.32; }
    lerpC(K.hemiDay, K.hemiGold, gold, hemi.color); hemi.color.lerp(K.hemiNight, night);
    lerpC(K.grDay, K.grNight, night, hemi.groundColor);
    hemi.intensity = 0.16 + 0.08 * day + 0.12 * night; amb.intensity = 0;
    hd.exposure = 0.9 + night * 0.35;
    return Math.round(h * 2);
  };

  /* ---------- luci vere dei lampioni più vicini ---------- */
  const pool = [];
  for (let i = 0; i < cfg.lamps; i++) { const l = new THREE.PointLight(0xffc88a, 0, 5.5, 2); l.userData.hd = 1; scene.add(l); pool.push(l); }
  const spot = new THREE.SpotLight(0xfff0d0, 0, 14, 0.55, 0.6, 1.6); spot.userData.hd = 1; scene.add(spot); scene.add(spot.target);
  const near = [];

  /* ---------- post-produzione ---------- */
  const caps = renderer.capabilities, ext = renderer.extensions;
  const hdr = hd.gl2 && ext.has && (ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float'));
  const FinalShader = {
    uniforms: { tDiffuse: { value: null }, uExposure: { value: 1 }, uTime: { value: 0 }, uGrain: { value: 0.035 }, uVig: { value: 1 }, uTilt: { value: 0 }, uHdr: { value: hdr ? 1 : 0 }, uSat: { value: 1.16 }, uWarm: { value: 1 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uLift: { value: new THREE.Vector3() }, uRes: { value: new THREE.Vector2(1, 1) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uExposure, uTime, uGrain, uVig, uTilt, uHdr, uSat, uWarm; uniform vec3 uTint, uLift; uniform vec2 uRes; varying vec2 vUv;
      vec3 aces( vec3 x ){ return clamp( ( x * ( 2.51 * x + 0.03 ) ) / ( x * ( 2.43 * x + 0.59 ) + 0.14 ), 0.0, 1.0 ); }
      vec3 srgb( vec3 c ){ return mix( c * 12.92, 1.055 * pow( c, vec3( 1.0 / 2.4 ) ) - 0.055, step( vec3( 0.0031308 ), c ) ); }
      void main(){
        vec2 uv = vUv; vec3 col;
        float tb = uTilt * smoothstep( 0.3, 0.5, abs( uv.y - 0.5 ) ) * 0.7;
        if ( tb > 0.01 ) {
          vec3 acc = vec3( 0.0 ); float ws = 0.0;
          for ( int i = -3; i <= 3; i++ ) for ( int j = -1; j <= 1; j++ ) { vec2 o = vec2( float( j ) * 1.3, float( i ) ) * tb * 2.4 / uRes; float w = 1.0 - abs( float( i ) ) / 4.5; acc += texture2D( tDiffuse, uv + o ).rgb * w; ws += w; }
          col = acc / ws;
        } else col = texture2D( tDiffuse, uv ).rgb;
        vec2 d = uv - 0.5; float r2 = dot( d, d );
        col.r = mix( col.r, texture2D( tDiffuse, uv - d * 0.0035 ).r, 0.6 );
        col.b = mix( col.b, texture2D( tDiffuse, uv + d * 0.0035 ).b, 0.6 );
        col *= uExposure;
        if ( uHdr > 0.5 ) col = aces( col );
        float l = dot( col, vec3( 0.2126, 0.7152, 0.0722 ) );
        col = mix( vec3( l ), col, uSat );
        col *= vec3( 1.0 + uWarm * 0.05, 1.0 + uWarm * 0.012, 1.0 - uWarm * 0.05 ) * uTint;
        col += uLift * ( 1.0 - col );
        col = srgb( clamp( col, 0.0, 1.0 ) );
        col = mix( col, col * col * ( 3.0 - 2.0 * col ), 0.18 );
        col *= mix( 1.0, 1.0 - r2 * 1.25, uVig );
        float n = fract( sin( dot( uv * uRes + fract( uTime * 7.31 ) * 113.0, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
        col += ( n - 0.5 ) * uGrain;
        gl_FragColor = vec4( col, 1.0 );
      }`
  };
  let composer = null, bloom = null, finalPass = null, fxaa = null;
  const FXAA = {
    uniforms: { tDiffuse: { value: null }, uPx: { value: new THREE.Vector2(1, 1) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uPx; varying vec2 vUv;
      float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
      void main(){
        vec3 m = texture2D(tDiffuse, vUv).rgb;
        float lM = lum(m), lNW = lum(texture2D(tDiffuse, vUv + vec2(-1.0, -1.0) * uPx).rgb), lNE = lum(texture2D(tDiffuse, vUv + vec2(1.0, -1.0) * uPx).rgb),
              lSW = lum(texture2D(tDiffuse, vUv + vec2(-1.0, 1.0) * uPx).rgb), lSE = lum(texture2D(tDiffuse, vUv + vec2(1.0, 1.0) * uPx).rgb);
        float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE))), lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
        if (lMax - lMin < max(0.0312, lMax * 0.125)) { gl_FragColor = vec4(m, 1.0); return; }
        vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), (lNW + lSW) - (lNE + lSE));
        float red = max((lNW + lNE + lSW + lSE) * 0.03125, 1.0 / 128.0), rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + red);
        dir = clamp(dir * rcp, vec2(-8.0), vec2(8.0)) * uPx;
        vec3 a = 0.5 * (texture2D(tDiffuse, vUv + dir * (1.0 / 3.0 - 0.5)).rgb + texture2D(tDiffuse, vUv + dir * (2.0 / 3.0 - 0.5)).rgb);
        vec3 b = a * 0.5 + 0.25 * (texture2D(tDiffuse, vUv - dir * 0.5).rgb + texture2D(tDiffuse, vUv + dir * 0.5).rgb);
        float lB = lum(b); gl_FragColor = vec4((lB < lMin || lB > lMax) ? a : b, 1.0);
      }`
  };
  const size = () => [window.innerWidth, window.innerHeight];
  const buildComposer = () => {
    if (!THREE.EffectComposer || !hd.gl2) { composer = null; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputEncoding = THREE.sRGBEncoding; return; }
    const [w, h] = size(), pr = renderer.getPixelRatio();
    const opts = { format: THREE.RGBAFormat, type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType, encoding: THREE.LinearEncoding };
    let rt;
    if (cfg.msaa && THREE.WebGLMultisampleRenderTarget) { rt = new THREE.WebGLMultisampleRenderTarget(w * pr, h * pr, opts); rt.samples = cfg.msaa; }
    else rt = new THREE.WebGLRenderTarget(w * pr, h * pr, opts);
    // profondità a 24 bit (quella di base dei render target è a 16: suolo, acqua e tetti si mescolerebbero)
    rt.depthTexture = new THREE.DepthTexture(w * pr, h * pr); rt.depthTexture.type = THREE.UnsignedIntType;
    if (composer) composer.renderTarget1.dispose(), composer.renderTarget2.dispose();
    composer = new THREE.EffectComposer(renderer, rt);
    composer.setPixelRatio(pr); composer.setSize(w, h);
    composer.addPass(new THREE.RenderPass(scene, cam));
    if (cfg.bloom > 0 && THREE.UnrealBloomPass) {
      bloom = new THREE.UnrealBloomPass(new THREE.Vector2(w * pr, h * pr), 0.5, 0.55, hdr ? 1.0 : 0.82);
      if (hdr) for (const t of [bloom.renderTargetBright, ...bloom.renderTargetsHorizontal, ...bloom.renderTargetsVertical]) t.texture.type = THREE.HalfFloatType;
      composer.addPass(bloom);
    } else bloom = null;
    finalPass = new THREE.ShaderPass(FinalShader); finalPass.renderToScreen = true; composer.addPass(finalPass);
    // senza MSAA i bordi sottili (cornici, ringhiere, finestre) sfarfallano: FXAA sull'immagine finale
    if (!cfg.msaa || !THREE.WebGLMultisampleRenderTarget) { finalPass.renderToScreen = false; fxaa = new THREE.ShaderPass(FXAA); fxaa.uniforms.uPx.value.set(1 / (w * pr), 1 / (h * pr)); fxaa.renderToScreen = true; composer.addPass(fxaa); } else fxaa = null;
    renderer.toneMapping = hdr ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
    hd.composer = composer;
  };
  buildComposer();
  addEventListener('resize', () => { renderer.setPixelRatio(hd.pixelRatio()); if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(...size()); if (fxaa) { const [w, h] = size(), pr = renderer.getPixelRatio(); fxaa.uniforms.uPx.value.set(1 / (w * pr), 1 / (h * pr)); } } });

  /* ---------- quale parte di mondo si vede: centro delle ombre ---------- */
  const ray = V3(0, 0, 0), focus = V3(0, 0, 0);
  const groundFocus = () => {
    cam.getWorldDirection(ray);
    if (ray.y < -0.05) { const k = -cam.position.y / ray.y; focus.set(cam.position.x + ray.x * Math.min(k, 40), 0, cam.position.z + ray.z * Math.min(k, 40)); }
    else focus.set(cam.position.x + ray.x * 20, 0, cam.position.z + ray.z * 20);
    return focus;
  };
  const lsR = V3(), lsU = V3(), up0 = V3(0, 1, 0), tgt = V3();
  const placeShadow = () => {
    const f = groundFocus(), topDown = ray.y < -0.9;
    const halfH = Math.max(6, cam.position.y) * Math.tan(cam.fov * DEG / 2), r = topDown ? Math.hypot(halfH * cam.aspect, halfH) + 4 : 34;
    const S = sun.shadow.camera; S.left = -r; S.right = r; S.top = r; S.bottom = -r; S.updateProjectionMatrix();
    // allinea al texel della mappa d'ombra, così le ombre non tremolano quando ci si muove
    lsR.crossVectors(up0, lightDir); if (lsR.lengthSq() < 1e-6) lsR.set(1, 0, 0); lsR.normalize(); lsU.crossVectors(lightDir, lsR).normalize();
    const texel = (2 * r) / sun.shadow.mapSize.x, a = Math.round(f.dot(lsR) / texel) * texel, b = Math.round(f.dot(lsU) / texel) * texel, c = f.dot(lightDir);
    tgt.copy(lsR).multiplyScalar(a).addScaledVector(lsU, b).addScaledVector(lightDir, c);
    sun.target.position.copy(tgt); sun.position.copy(tgt).addScaledVector(lightDir, 120);
    sun.target.updateMatrixWorld(); return f;
  };

  /* ---------- controllo dei materiali che il gioco crea strada facendo ---------- */
  const scan = () => {
    scene.traverse(o => {
      if (!o.isMesh || o.userData.hdSeen) return; o.userData.hdSeen = 1;
      if (o.userData.hd || o === ground || o === hd.water || o === outer) return;
      const ms = (Array.isArray(o.material) ? o.material : [o.material]).filter(Boolean);
      if (!ms.length || !ms.every(m => m.userData.hdLin)) return; // solo i materiali creati dal gioco
      let basic = false, transp = false;
      for (const m of ms) { if (m.isMeshBasicMaterial || m.isShaderMaterial) basic = true; if (m.transparent && !(m.alphaTest > 0)) transp = true; }
      o.receiveShadow = !basic; o.castShadow = !basic && !transp;
    });
  };
  scan();

  /* ---------- la resa di ogni fotogramma ---------- */
  const origRender = renderer.render.bind(renderer);
  let mute = false;
  renderer.render = (s, c) => { if (!mute) origRender(s, c); };
  const fade = (x, a, b) => hd.smooth(a, b, x);
  const _render = render;
  render = function (dt) {
    hd.dt = dt || 0.016; hd.t += hd.dt; hd.frame++;
    applyScale();
    mute = true; try { _render(dt); } finally { mute = false; }
    if (!CINE && !hd.dbgCam) hd.safe('telecamera', () => camHD(hd.dt));
    let upSave = null;
    if (hd.dbgCam) { upSave = cam.up.clone(); cam.up.set(0, 1, 0); cam.position.fromArray(hd.dbgCam[0]); cam.lookAt(hd.dbgCam[1][0], hd.dbgCam[1][1], hd.dbgCam[1][2]); }
    hd.safe('fotogramma', hdFrame);
    if (upSave) cam.up.copy(upSave);
  };
  /* ---------- telecamera: in macchina guarda avanti, e una leggera inclinazione mostra le facciate ---------- */
  const lead = { x: 0, z: 0 };
  hd.tilt = 0.2;
  function camHD(dt) {
    let lx = 0, lz = 0;
    if (S && S.inCar) { const l = Math.max(-2, Math.min(5.5, car.spd * 0.28)); lx = -Math.sin(S.car.ang) * l; lz = -Math.cos(S.car.ang) * l; }
    const k = Math.min(1, dt * 2.6); lead.x += (lx - lead.x) * k; lead.z += (lz - lead.z) * k;
    // su telefono e tablet la camera scende un po': omino e macchina più grandi, meno città (schermo piccolo)
    const small = Math.min(innerWidth, innerHeight), zoom = hd.D.touch ? (small < 600 ? 0.8 : small < 900 ? 0.88 : 0.94) : 1;
    const tx = cam.position.x + lead.x, tz = cam.position.z + lead.z, hgt = cam.position.y * zoom;
    cam.position.set(tx, hgt, tz + hgt * hd.tilt); cam.lookAt(tx, 0, tz);
  }

  /* ---------- Dino (o la sua macchina) dietro un palazzo: si vede la sagoma ---------- */
  const silMat = new hd._Bas({ color: new THREE.Color(0x1fc7bf), transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false });
  const addSil = g => { if (!g || g.userData.hdSil) return; g.userData.hdSil = 1; const list = []; g.traverse(o => { if (o.isMesh && o.material !== hd.blobMat && o.material !== hd.beamMat) list.push(o); }); for (const o of list) { const s2 = new THREE.Mesh(o.geometry, silMat); s2.renderOrder = 999; s2.userData.hd = 1; o.add(s2); } };
  const occluded = (x, z, y0) => {
    const bid = hd.world && hd.world.bid, bht = hd.world && hd.world.bht; if (!bid) return false;
    const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z;
    for (let i = 1; i <= 24; i++) { const t = i / 24, px = x + (cx - x) * t, py = y0 + (cy - y0) * t, pz = z + (cz - z) * t, tx = Math.floor(px), tz = Math.floor(pz); if (tx < 0 || tz < 0 || tx >= W || tz >= H) continue; const k = tz * W + tx; if (bid[k] >= 0 && bht[k] + 0.3 > py) return true; }
    return false;
  };
  let silA = 0;
  function silhouette(dt) {
    if (!S || CINE) { silMat.opacity = 0; return; }
    const g = S.inCar ? myCar : dino; addSil(g);
    const occ = occluded(g.position.x, g.position.z, S.inCar ? 0.35 : 0.6);
    silA += ((occ ? 0.55 : 0) - silA) * Math.min(1, dt * 8); silMat.opacity = silA; silMat.visible = silA > 0.01;
  }

  /* ---------- contatore FPS e chiamate di disegno (tasto P, o dal menu FREGHETE) ---------- */
  const perfEl = document.createElement('div');
  perfEl.style.cssText = 'pointer-events:none;position:fixed;left:calc(env(safe-area-inset-left) + 8px);top:calc(env(safe-area-inset-top) + 56px);z-index:60;background:#14112be0;color:#1fc7bf;border:1px solid #1fc7bf;font:12px/1.35 monospace;padding:5px 8px;border-radius:6px;pointer-events:none;display:none;white-space:pre';
  document.body.appendChild(perfEl);
  let perfOn = false, pf = 0, pT = 0, pMin = 999, lastInfo = { calls: 0, triangles: 0 };
  try { perfOn = localStorage.getItem('dv-hd-perf') === '1'; } catch (e) {}
  perfEl.style.display = perfOn ? 'block' : 'none';
  hd.togglePerf = () => { perfOn = !perfOn; perfEl.style.display = perfOn ? 'block' : 'none'; try { localStorage.setItem('dv-hd-perf', perfOn ? '1' : '0'); } catch (e) {} };
  renderer.info.autoReset = false;
  const perfTick = () => {
    const inf = renderer.info.render; lastInfo = { calls: inf.calls, triangles: inf.triangles }; hd.lastInfo = lastInfo;
    if (!perfOn) return;
    pf++; pT += hd.dt; pMin = Math.min(pMin, 1 / Math.max(1e-3, hd.dt));
    if (pT >= 0.5) {
      const pr = renderer.getPixelRatio(), cv = renderer.domElement;
      perfEl.textContent = `FPS ${Math.round(pf / pT)}  (min ${Math.round(pMin)})\ndraw ${lastInfo.calls}  tri ${(lastInfo.triangles / 1e6).toFixed(2)}M\n${hd.q.toUpperCase()}  ${cv.width}x${cv.height} @${pr.toFixed(2)}${hd.resScale < 1 ? '  (dinamica ' + Math.round(hd.resScale * 100) + '%)' : ''}\n${(hd.D.gpu || '').replace(/^ANGLE \(|\)$/g, '').slice(0, 60)}`;
      pf = 0; pT = 0; pMin = 999;
    }
  };
  addEventListener('keydown', e => { if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === 'p' || e.key === 'P' || e.key === 'F10') { if (e.key === 'F10') e.preventDefault(); hd.togglePerf(); } });
  hd.safe('menu FREGHETE', () => {
    const _ti = testItems;
    testItems = function () {
      const items = _ti();
      items.unshift(
        { t: 'HD · CONTATORE FPS', s: 'Mostra o nasconde FPS e chiamate di disegno', a: ACT, go: () => { hd.togglePerf(); try { toastMsg('Contatore FPS ' + (perfOn ? 'acceso' : 'spento')); } catch (e) {} } },
        { t: 'HD · QUALITÀ GRAFICA', s: 'Ultra → Alta → Media (ora: ' + hd.q.toUpperCase() + ')', a: ACT, go: () => { const Q = ['ultra', 'alta', 'media'], q = Q[(Q.indexOf(hd.q) + 1) % 3]; hd.setQuality(q, true); try { toastMsg('Grafica ' + q.toUpperCase()); } catch (e) {} } }
      );
      return items;
    };
  });

  /* ---------- atmosfera per epoca ---------- */
  const ERA = { 1: { warm: 1, sat: 1.16, tint: [1, 1, 1], lift: [0, 0, 0] }, 2: { warm: -0.35, sat: 1.0, tint: [0.97, 1.0, 1.04], lift: [0.0, 0.004, 0.012] }, 3: { warm: 0.35, sat: 1.24, tint: [1.03, 0.96, 1.06], lift: [0.012, 0.0, 0.02] } };

  /* ---------- particelle: fumo dello scarico, fumo delle gomme, scintille, sabbia col maestrale ---------- */
  const NP = 400, pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3), pSz = new Float32Array(NP), pA = new Float32Array(NP), pV = new Float32Array(NP * 3), pL = new Float32Array(NP), pML = new Float32Array(NP), pK = new Uint8Array(NP);
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('aCol', new THREE.BufferAttribute(pCol, 3)); pGeo.setAttribute('aSize', new THREE.BufferAttribute(pSz, 1)); pGeo.setAttribute('aA', new THREE.BufferAttribute(pA, 1));
  const pMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uScale: { value: 400 } },
    vertexShader: 'attribute vec3 aCol; attribute float aSize, aA; varying vec3 vC; varying float vA; uniform float uScale; void main(){ vC = aCol; vA = aA; vec4 mv = modelViewMatrix * vec4( position, 1.0 ); gl_PointSize = aSize * uScale / max( 0.5, -mv.z ); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying vec3 vC; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot( d, d ) * 4.0; if ( r > 1.0 ) discard; gl_FragColor = vec4( vC, vA * ( 1.0 - r ) ); }'
  });
  const parts = new THREE.Points(pGeo, pMat); parts.frustumCulled = false; parts.renderOrder = 5; parts.userData.hd = 1; scene.add(parts);
  let pNext = 0;
  const spawn = (x, y, z, vx, vy, vz, r, g, b, size, life, kind) => { const i = pNext; pNext = (pNext + 1) % NP; pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z; pV[i * 3] = vx; pV[i * 3 + 1] = vy; pV[i * 3 + 2] = vz; pCol[i * 3] = r; pCol[i * 3 + 1] = g; pCol[i * 3 + 2] = b; pSz[i] = size; pL[i] = life; pML[i] = life; pK[i] = kind; };
  let exT = 0, tyT = 0, sandT = 0, lastSpd = 0;
  function particles(dt) {
    const quality = hd.q !== 'media';
    if (S && S.inCar && quality) {
      const a = S.car.ang, fx = -Math.sin(a), fz = -Math.cos(a), sp = Math.abs(car.spd), rx = S.car.x - fx * 0.9, rz = S.car.z - fz * 0.9;
      if (sp > 1.2 && (exT -= dt) <= 0) {
        exT = S.auto === 'ferrari' ? 0.09 : 0.05;
        const blk = S.guasto ? 1 : 0, g0 = S.auto === 'ferrari' ? 0.75 : blk ? 0.06 : 0.42;
        spawn(rx + fz * 0.2, 0.2, rz - fx * 0.2, -fx * 0.4 + (Math.random() - 0.5) * 0.3, 0.35 + Math.random() * 0.2, -fz * 0.4 + (Math.random() - 0.5) * 0.3, g0, g0, g0 * 1.02, blk ? 0.5 : 0.32, blk ? 1.4 : 0.8, 0);
      }
      if (Math.abs(car.lat) > 2.2 && sp > 3 && (tyT -= dt) <= 0) {
        tyT = 0.03;
        for (const sx of [-1, 1]) spawn(rx + fz * 0.35 * sx, 0.08, rz - fx * 0.35 * sx, (Math.random() - 0.5) * 0.6, 0.25, (Math.random() - 0.5) * 0.6, 0.8, 0.8, 0.82, 0.55, 1.1, 0);
      }
      const dv = (sp - lastSpd) / Math.max(dt, 1e-3);
      if (lastSpd > 3.5 && dv < -40) for (let i = 0; i < 18; i++) spawn(S.car.x + fx * 0.8, 0.3, S.car.z + fz * 0.8, (Math.random() - 0.5) * 6 + fx * 2, 1.5 + Math.random() * 2.5, (Math.random() - 0.5) * 6 + fz * 2, 4, 2.4, 0.6, 0.12, 0.35 + Math.random() * 0.25, 1);
      lastSpd = sp;
    } else lastSpd = 0;
    // maestrale: sabbia portata dal vento dal mare (atti in Pescara)
    const windy = S && S.maestrale === S.day && ACT !== 2;
    if (hd.windU) hd.windU.uWind.value += ((windy ? 2.4 : 1) - hd.windU.uWind.value) * Math.min(1, dt);
    if (windy && quality && hd.focus && (sandT -= dt) <= 0) { sandT = 0.02; const f = hd.focus; spawn(f.x + 18 + Math.random() * 6, 0.1 + Math.random() * 1.2, f.z + (Math.random() - 0.5) * 30, -9 - Math.random() * 5, (Math.random() - 0.3) * 0.6, (Math.random() - 0.5) * 1.2, 0.9, 0.78, 0.52, 0.09, 3, 2); }
    for (let i = 0; i < NP; i++) {
      if (pL[i] <= 0) { pA[i] = 0; continue; }
      pL[i] -= dt; const t = 1 - pL[i] / pML[i], k = pK[i];
      if (k === 1) pV[i * 3 + 1] -= 9 * dt; else { pV[i * 3] *= 1 - dt * 0.8; pV[i * 3 + 2] *= 1 - dt * 0.8; }
      pPos[i * 3] += pV[i * 3] * dt; pPos[i * 3 + 1] += pV[i * 3 + 1] * dt; pPos[i * 3 + 2] += pV[i * 3 + 2] * dt;
      if (k === 0) { pSz[i] *= 1 + dt * 1.6; pA[i] = (1 - t) * 0.45; } else if (k === 1) pA[i] = 1 - t; else pA[i] = Math.sin(t * Math.PI) * 0.5;
      if (pL[i] <= 0) pA[i] = 0;
    }
    for (const n of ['position', 'aCol', 'aSize', 'aA']) pGeo.attributes[n].needsUpdate = true;
    pMat.uniforms.uScale.value = renderer.domElement.height * 0.5 / Math.tan(cam.fov * DEG / 2);
  }

  /* ---------- luci dei freni della macchina di Dino ---------- */
  let brakeMat = null, brakeCar = null, prevSpd = 0;
  function brakes(dt) {
    if (!myCar || !myCar.userData.hdCar) return;
    if (brakeCar !== myCar) { brakeCar = myCar; brakeMat = hd.carMats.tail.clone(); myCar.traverse(o => { if (o.isMesh && o.material === hd.carMats.tail) o.material = brakeMat; }); }
    const sp = Math.abs(car.spd), braking = S && S.inCar && sp > 0.4 && sp < prevSpd - 0.02; prevSpd = sp;
    brakeMat.emissiveIntensity = hd.night * 2 + (braking ? 3.5 : 0);
  }

  let envTimer = 0;
  function hdFrame() {
    renderer.info.reset();
    const m = S ? Math.floor(S.min) % 1440 : 19 * 60 + 30, h = m / 60 + (S ? (S.min % 1) / 60 : 0);
    const key = hd.time(h), night = hd.night;
    if ((envTimer -= hd.dt) <= 0 || Math.abs(key - Number(envKey)) > 0) { envTimer = 3; updateEnv(String(key)); }
    sky.position.copy(cam.position);
    const f0 = placeShadow(); hd.focus = f0;
    hd.charScale = 1 + 0.22 * hd.smooth(0.8, 0.95, -ray.y);
    silhouette(hd.dt); particles(hd.dt); brakes(hd.dt);
    // luci della città
    const hh = ((h % 24) + 24) % 24, late = hh < 5 ? hh + 24 : hh;
    const winLit = fade(late, 18.6, 20.8) * (0.62 - 0.38 * fade(late, 23.5, 26));
    if (hd.facadeU) { hd.facadeU.uWin.value = winLit; hd.facadeU.uShop.value = (late >= 18 && late < 22.5) ? 1 : 0; hd.facadeU.uNightE.value = night * 1.7; }
    if (hd.labelMats) for (const lm of hd.labelMats) lm.emissiveIntensity = lm.userData.neon ? night * (1.5 + Math.sin(hd.t * 3 + lm.id) * 0.08) : 0;
    if (hd.lampBulb) hd.lampBulb.emissiveIntensity = night * 3.2;
    if (lampMat) lampMat.emissiveIntensity = night * 3.2;
    if (hd.poolMat) hd.poolMat.opacity = night * 0.26;
    if (hd.carMats) { hd.carMats.head.emissiveIntensity = 0.15 + night * 3; hd.carMats.tail.emissiveIntensity = night * 2; }
    if (hd.beamMat) hd.beamMat.opacity = night * 0.32;
    if (hd.waterU) hd.waterU.uTime.value = hd.t;
    if (hd.windU) hd.windU.uTime.value = hd.t;
    // lampioni veri vicino alla camera
    if (pool.length && hd.lampPos) {
      const f = focus; near.length = 0;
      if (night > 0.05) for (const p of hd.lampPos) { const d = (p[0] - f.x) ** 2 + (p[2] - f.z) ** 2; if (d < 600) near.push([d, p]); }
      near.sort((a, b) => a[0] - b[0]);
      pool.forEach((l, i) => { const n = near[i]; if (n) { l.position.set(n[1][0], n[1][1] - 0.1, n[1][2]); l.intensity = night * 0.9 * (1 - hd.smooth(300, 600, n[0])); } else l.intensity = 0; });
    }
    // fari della macchina di Dino
    if (S && S.inCar && night > 0.1) {
      const a = S.car.ang, fx = -Math.sin(a), fz = -Math.cos(a);
      spot.position.set(S.car.x + fx * 0.8, 0.45, S.car.z + fz * 0.8); spot.target.position.set(S.car.x + fx * 6, 0, S.car.z + fz * 6); spot.target.updateMatrixWorld(); spot.intensity = night * 4;
    } else spot.intensity = 0;
    if (hd.frame % 30 === 1) scan();
    for (const fn of hd.ticks) fn();
    // disegno
    if (composer) {
      finalPass.uniforms.uExposure.value = hdr ? hd.exposure : 1; renderer.toneMappingExposure = hdr ? 1 : hd.exposure; finalPass.uniforms.uTime.value = hd.t;
      finalPass.uniforms.uGrain.value = cfg.grain ? 0.03 : 0; finalPass.uniforms.uTilt.value = cfg.tilt && S && !CINE ? 1 : 0;
      finalPass.uniforms.uRes.value.set(renderer.domElement.width, renderer.domElement.height);
      const era = ERA[ACT] || ERA[1], fu = finalPass.uniforms; fu.uWarm.value = era.warm; fu.uSat.value = era.sat; fu.uTint.value.fromArray(era.tint); fu.uLift.value.fromArray(era.lift);
      if (bloom) { bloom.strength = 0.14 + night * 0.34; bloom.radius = 0.32; bloom.threshold = hdr ? 3.2 - night * 2.1 : 0.85; }
      composer.render(hd.dt);
    } else { renderer.toneMappingExposure = hd.exposure; origRender(scene, cam); }
    perfTick();
    perf();
  }

  /* ---------- qualità: F9 per cambiare, e riduzione automatica se va a scatti ---------- */
  const NAMES = { ultra: 'ULTRA', alta: 'ALTA', media: 'MEDIA' }, ORDER = ['ultra', 'alta', 'media'];
  const say = t => { try { toastMsg(t); } catch (e) {} };
  const applyQ = (q, save) => {
    hd.q = q; Object.assign(cfg, hd.PRESETS[q]); hd.resScale = 1;
    if (save) { try { localStorage.setItem(hd.D.KEY, q); } catch (e) {} hd.D.manual = true; }
    renderer.setPixelRatio(hd.pixelRatio());
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    sun.shadow.mapSize.set(cfg.shadow, cfg.shadow);
    buildComposer();
    updateBtn();
  };
  hd.setQuality = applyQ;
  addEventListener('keydown', e => { if (e.key === 'F9') { e.preventDefault(); const q = ORDER[(ORDER.indexOf(hd.q) + 1) % 3]; applyQ(q, true); say('Grafica ' + NAMES[q] + ' · F9 per cambiare'); } });
  // bottone sulla schermata del titolo
  let btn = null;
  const updateBtn = () => { if (btn) btn.textContent = 'GRAFICA ' + NAMES[hd.q]; };
  hd.safe('bottone qualità', () => {
    const t = document.getElementById('title'); if (!t) return;
    btn = document.createElement('button');
    btn.style.cssText = 'position:absolute;right:calc(env(safe-area-inset-right) + 12px);top:calc(env(safe-area-inset-top) + 12px);z-index:5;font:700 13px "Pixelify Sans",monospace;padding:6px 10px;border:3px solid #1d1b26;border-radius:8px;background:#1fc7bf;color:#1d1b26;box-shadow:0 3px 0 #0008;cursor:pointer;pointer-events:auto';
    btn.onclick = e => { e.stopPropagation(); const q = ORDER[(ORDER.indexOf(hd.q) + 1) % 3]; applyQ(q, true); };
    if (getComputedStyle(t).position === 'static') t.style.position = 'fixed';
    t.appendChild(btn); updateBtn();
  });
  let pt = 0, pn = 0, ps = 0, downs = 0;
  // risoluzione dinamica, per qualsiasi PC: prima di toccare la qualità si abbassa (o rialza) la risoluzione
  // per restare sopra i 30 fps. Funziona anche se la qualità l'ha scelta il giocatore.
  let rt0 = 0, rn = 0;
  // il cambio di risoluzione si applica all'inizio del fotogramma dopo, prima di disegnare:
  // ridimensionare la tela svuota l'immagine, e farlo dopo il disegno mostrerebbe un fotogramma nero
  let pendingScale = 0;
  const setScale = k => { pendingScale = k; };
  const applyScale = () => { if (!pendingScale) return; hd.resScale = pendingScale; pendingScale = 0; renderer.setPixelRatio(hd.pixelRatio()); renderer.setSize(window.innerWidth, window.innerHeight, false); dispatchEvent(new Event('resize')); };
  function dynRes() {
    if (!hd.dynRes) return;
    const dt = hd.dt; if (document.hidden || dt <= 0 || dt >= 0.2) return; rt0 += dt; rn++;
    if (rt0 < 3) return;
    const fps = rn / rt0; rt0 = 0; rn = 0;
    if (fps < 30 && hd.resScale > 0.56) setScale(Math.max(0.55, hd.resScale * (fps < 20 ? 0.8 : 0.88)));
    else if (fps > 52 && hd.resScale < 1) setScale(Math.min(1, hd.resScale * 1.1));
  }
  function perf() {
    dynRes();
    if (hd.D.manual || downs >= 2 || document.hidden) return;
    const dt = hd.dt; if (dt <= 0 || dt >= 0.099) return; pt += dt; pn++;
    if (pt < 6) return;
    const fps = pn / pt; pt = 0; pn = 0; ps++;
    if (hd.resScale > 0.6) return; // c'è ancora margine con la risoluzione
    if (ps >= 2 && fps < 27 && hd.q !== 'media') { downs++; const q = ORDER[ORDER.indexOf(hd.q) + 1]; applyQ(q, false); say('Grafica ' + NAMES[q] + ' per andare più fluido · F9 per cambiare'); }
  }
  hd.ready = true;
  // impostazioni per il menu del gioco base: il pannello Impostazioni mostra queste voci se window.__hd.settings esiste
  hd.dynRes = true; try { hd.dynRes = localStorage.getItem('dv-hd-dyn') !== '0'; } catch (e) {}
  const QN = { ultra: 'Ultra', alta: 'Alta', media: 'Media' };
  const settings = [
    { id: 'grafica', label: 'Grafica', options: ['Ultra', 'Alta', 'Media'], get: () => QN[hd.q], set: v => { const q = Object.keys(QN).find(k => QN[k] === v); if (q) hd.setQuality(q, true); } },
    { id: 'risdin', label: 'Risoluzione automatica', options: ['Sì', 'No'], get: () => (hd.dynRes ? 'Sì' : 'No'), set: v => { hd.dynRes = v === 'Sì'; try { localStorage.setItem('dv-hd-dyn', hd.dynRes ? '1' : '0'); } catch (e) {} if (!hd.dynRes) setScale(1); } }
  ];
  window.__hd = { settings, HDX: hd, stats: () => ({ q: hd.q, errors: hd.errors.slice(), build: hd.buildStats, calls: hd.lastInfo && hd.lastInfo.calls, tris: hd.lastInfo && hd.lastInfo.triangles, geos: renderer.info.memory.geometries, tex: renderer.info.memory.textures, lamps: (hd.lampPos || []).length, hdr, gl2: hd.gl2 }) };
});
