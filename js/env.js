/* Himmel, dag/natt, lys, vær- og biompartikler */
(function () {
  'use strict';
  const TR = window.TR, U = TR.U;
  const Env = TR.Env = { dayTime: 0.12, night: 0, restored: 0, period: 480, biome: -1, fogMul: 1, ember: 0 };
  const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  let scene, sky, sun, moon, stars, ambient, dir, hemi, clouds = [], pts, ptsGeo, ptsMat, pPos, pPh, pVel;
  const NP = 280, BX = 26, BY = 14;
  function disc(draw, size) { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); const t = new THREE.CanvasTexture(c); return t; }
  const CFG = [
    { c: 0xfff3a0, s: 0.16, vy: 0.25, vx: 0.2, add: true, op: 0.8 },
    { c: 0xd6ff5a, s: 0.22, vy: 0.1, vx: 0.2, add: true, op: 0.95, night: true },
    { c: 0xffffff, s: 0.12, vy: 0.15, vx: 0.4, add: true, op: 0.7 },
    { c: 0xffffff, s: 0.18, vy: -2.4, vx: 0.8, add: false, op: 0.95 },
    { c: 0xe6c27a, s: 0.14, vy: 0.1, vx: 3.2, add: false, op: 0.55 },
    { c: 0x9ffcff, s: 0.2, vy: 0.55, vx: 0.2, add: true, op: 0.95 },
    { c: 0xffffff, s: 0.9, vy: 0.05, vx: 1.2, add: false, op: 0.18 },
    { c: 0xff7a22, s: 0.17, vy: 1.7, vx: 0.4, add: true, op: 1 }
  ];
  Env.init = (sc) => {
    scene = sc;
    scene.fog = new THREE.Fog(0x9bc4ee, 40, 100);
    ambient = new THREE.AmbientLight(0xffffff, 0.6); scene.add(ambient);
    hemi = new THREE.HemisphereLight(0xbfdfff, 0x6a5a40, 0.45); scene.add(hemi);
    dir = new THREE.DirectionalLight(0xffffff, 0.8); scene.add(dir); scene.add(dir.target);
    sky = new THREE.Mesh(new THREE.SphereGeometry(420, 24, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uTop: { value: new THREE.Vector3(0.2, 0.5, 0.9) }, uHor: { value: new THREE.Vector3(0.7, 0.85, 1) } },
      vertexShader: 'varying float vY; void main(){ vY=normalize(position).y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform vec3 uTop,uHor; varying float vY; void main(){ float t=pow(clamp(vY,0.,1.),0.55); gl_FragColor=vec4(mix(uHor,uTop,t),1.); }'
    }));
    sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
    const sunTex = disc((g, s) => { const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(0.25, '#fff6c0'); gr.addColorStop(0.5, 'rgba(255,220,120,.35)'); gr.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = gr; g.fillRect(0, 0, s, s); }, 128);
    const moonTex = disc((g, s) => { const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, 'rgba(220,235,255,.5)'); gr.addColorStop(0.4, 'rgba(180,205,255,.25)'); gr.addColorStop(1, 'rgba(150,180,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, s, s); g.fillStyle = '#e8f0ff'; g.beginPath(); g.arc(s / 2, s / 2, s * 0.17, 0, 7); g.fill(); g.fillStyle = 'rgba(150,170,210,.5)'; g.beginPath(); g.arc(s * 0.46, s * 0.46, s * 0.04, 0, 7); g.arc(s * 0.55, s * 0.55, s * 0.03, 0, 7); g.fill(); }, 128);
    const bm = (tex, sz) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); m.renderOrder = -9; m.frustumCulled = false; scene.add(m); return m; };
    sun = bm(sunTex, 140); moon = bm(moonTex, 90);
    const sg = new THREE.BufferGeometry(), sp = new Float32Array(900 * 3), r = TR.mulberry(5);
    for (let i = 0; i < 900; i++) { const a = r() * 6.283, y = r() * 0.95 + 0.03, rr = Math.sqrt(1 - y * y); sp[i * 3] = Math.cos(a) * rr * 400; sp[i * 3 + 1] = y * 400; sp[i * 3 + 2] = Math.sin(a) * rr * 400; }
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false })); stars.renderOrder = -9; stars.frustumCulled = false; scene.add(stars);
    const cm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, fog: false });
    for (let i = 0; i < 16; i++) { const g = new THREE.Group(); const n = 3 + (i % 4); for (let k = 0; k < n; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(10 + r() * 14, 3, 8 + r() * 10), cm); b.position.set(k * 9 - n * 4, r() * 1.5, r() * 6); g.add(b); } g.position.set(r() * 500 - 250, 88 + r() * 10, r() * 500 - 250); g.userData.sp = 1 + r() * 1.5; scene.add(g); clouds.push(g); }
    Env.cloudMat = cm;
    // partikler
    ptsGeo = new THREE.BufferGeometry(); pPos = new Float32Array(NP * 3); pPh = new Float32Array(NP); pVel = new Float32Array(NP);
    for (let i = 0; i < NP; i++) { pPos[i * 3] = (Math.random() - 0.5) * BX * 2; pPos[i * 3 + 1] = Math.random() * BY; pPos[i * 3 + 2] = (Math.random() - 0.5) * BX * 2; pPh[i] = Math.random() * 6.28; pVel[i] = 0.6 + Math.random() * 0.8; }
    ptsGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NP * 3), 3));
    const tex = disc((g, s) => { const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, s, s); }, 32);
    ptsMat = new THREE.PointsMaterial({ map: tex, size: 0.2, transparent: true, depthWrite: false, sizeAttenuation: true, blending: THREE.AdditiveBlending });
    pts = new THREE.Points(ptsGeo, ptsMat); pts.frustumCulled = false; scene.add(pts);
  };
  const DAY = { zen: [0.22, 0.52, 0.92], hor: [0.66, 0.83, 0.97] }, NIGHT = { zen: [0.02, 0.03, 0.13], hor: [0.07, 0.09, 0.22] }, DUSK = [1, 0.52, 0.3];
  Env.update = (dt, cam, playerPos, run) => {
    if (run) Env.dayTime = (Env.dayTime + dt / Env.period) % 1;
    const a = Env.dayTime * Math.PI * 2, se = Math.sin(a);
    const d = TR.smooth(-0.12, 0.28, se); Env.day = d; Env.night = 1 - d;
    const dusk = Math.max(0, 1 - Math.abs(se) / 0.28) * 0.9;
    let zen = mixc(NIGHT.zen, DAY.zen, d), hor = mixc(NIGHT.hor, DAY.hor, d);
    hor = mixc(hor, DUSK, dusk * 0.8); zen = mixc(zen, [0.45, 0.3, 0.55], dusk * 0.3);
    const bi = Env.biome; let bt = null;
    if (bi === 3) bt = [0.8, 0.92, 1]; else if (bi === 7) bt = [1, 0.5, 0.35]; else if (bi === 5) bt = [0.8, 0.6, 1]; else if (bi === 4) bt = [1, 0.85, 0.6];
    Env._bt = Env._bt || [1, 1, 1]; const tgt = bt || [1, 1, 1]; for (let i = 0; i < 3; i++) Env._bt[i] += (tgt[i] - Env._bt[i]) * Math.min(1, dt * 0.8);
    hor = [hor[0] * Env._bt[0], hor[1] * Env._bt[1], hor[2] * Env._bt[2]];
    const sat = 0.55 + 0.45 * Env.restored / 8; U.uSat.value = sat;
    const g = (c) => { const gr = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; return [gr + (c[0] - gr) * (0.6 + 0.4 * sat), gr + (c[1] - gr) * (0.6 + 0.4 * sat), gr + (c[2] - gr) * (0.6 + 0.4 * sat)]; };
    zen = g(zen); hor = g(hor);
    sky.material.uniforms.uTop.value.set(zen[0], zen[1], zen[2]); sky.material.uniforms.uHor.value.set(hor[0], hor[1], hor[2]);
    U.uFogColor.value.set(hor[0], hor[1], hor[2]); scene.fog.color.setRGB(hor[0], hor[1], hor[2]);
    const nm = 0.3 + 0.02 * Env.restored; let dc = mixc([nm * 0.85, nm * 0.95, nm * 1.5], [1, 1, 1], d); dc = mixc(dc, [1.1, 0.8, 0.65], dusk * 0.5 * (1 - d * 0.3));
    U.uDay.value.set(dc[0], dc[1], dc[2]);
    ambient.intensity = 0.62 + 0.25 * d; ambient.color.setRGB(dc[0], dc[1], Math.min(1.2, dc[2] * 1.05));
    hemi.intensity = 0.45 + 0.2 * d; hemi.color.setRGB(0.6 + 0.3 * d, 0.7 + 0.25 * d, 1);
    dir.intensity = 0.2 + 0.75 * d; dir.color.setRGB(1, 0.9 - dusk * 0.35, 0.8 - dusk * 0.4 + d * 0.15);
    const sdx = Math.cos(a), sdy = se, sdz = 0.3, ln = Math.hypot(sdx, sdy, sdz);
    const sy = Math.max(0.25, Math.abs(sdy));
    dir.position.set(playerPos.x + (sdx / ln) * 60, playerPos.y + (sy / ln) * 60 + 5, playerPos.z + (sdz / ln) * 60); dir.target.position.copy(playerPos);
    const R = 360;
    sun.position.set(cam.x + sdx / ln * R, cam.y + sdy / ln * R, cam.z + sdz / ln * R); sun.lookAt(cam); sun.visible = sdy > -0.2; sun.material.opacity = TR.clamp(sdy * 4 + 0.7, 0, 1);
    moon.position.set(cam.x - sdx / ln * R, cam.y - sdy / ln * R, cam.z - sdz / ln * R); moon.lookAt(cam); moon.visible = sdy < 0.2; moon.material.opacity = TR.clamp(-sdy * 3 + 0.7, 0, 1);
    sky.position.copy(cam); stars.position.copy(cam); stars.material.opacity = TR.clamp(Env.night * 1.2 - 0.1, 0, 1) * (0.7 + 0.3 * Math.sin(performance.now() * 0.002));
    Env.cloudMat.color.setRGB(0.55 + 0.45 * d, 0.55 + 0.45 * d, 0.65 + 0.35 * d); Env.cloudMat.opacity = 0.5 + 0.35 * d;
    for (const c of clouds) { c.position.x += c.userData.sp * dt; if (c.position.x > cam.x + 300) c.position.x -= 600; if (c.position.x < cam.x - 300) c.position.x += 600; if (c.position.z > cam.z + 300) c.position.z -= 600; if (c.position.z < cam.z - 300) c.position.z += 600; }
    // partikler
    const cfg = CFG[bi < 0 ? 0 : bi]; const attr = ptsGeo.attributes.position, arr = attr.array, now = performance.now() * 0.001;
    ptsMat.color.setHex(cfg.c); ptsMat.size = cfg.s * (bi === 6 ? 1 : 1); ptsMat.blending = cfg.add ? THREE.AdditiveBlending : THREE.NormalBlending;
    ptsMat.opacity = cfg.op * (cfg.night ? 0.25 + 0.75 * Env.night : 1); ptsMat.needsUpdate = false;
    for (let i = 0; i < NP; i++) {
      let x = pPos[i * 3], y = pPos[i * 3 + 1], z = pPos[i * 3 + 2];
      const ph = pPh[i];
      x += (cfg.vx * (bi === 4 ? 1 : Math.sin(now * 0.7 + ph) * 0.6)) * dt; z += Math.cos(now * 0.6 + ph) * cfg.vx * 0.4 * dt; y += cfg.vy * pVel[i] * dt;
      if (cfg.vy > 0 && bi === 1) y += Math.sin(now * 2 + ph) * 0.3 * dt;
      if (x > BX) x -= 2 * BX; if (x < -BX) x += 2 * BX; if (z > BX) z -= 2 * BX; if (z < -BX) z += 2 * BX;
      if (y > BY) y -= BY; if (y < 0) y += BY;
      pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z;
      arr[i * 3] = playerPos.x + x; arr[i * 3 + 1] = playerPos.y - 3 + y; arr[i * 3 + 2] = playerPos.z + z;
    }
    attr.needsUpdate = true;
  };
  Env.setView = (chunks) => {
    const dist = chunks * 16; Env.fogFar = dist - 6; Env.fogNear = dist * 0.35;
    U.uFogNear.value = Env.fogNear; U.uFogFar.value = Env.fogFar; scene.fog.near = Env.fogNear; scene.fog.far = Env.fogFar;
  };
})();
