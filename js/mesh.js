/* Chunk-mesher (flatesammenslåing med skjulte flater fjernet), shadere, barrierer */
(function () {
  'use strict';
  const TR = window.TR, B = TR.B, D = TR.BLOCKS, World = TR.World;
  const W = World.W, H = World.H, CS = 16, NC = W / CS;
  const V3 = (r, g, b) => new THREE.Vector3(r, g, b);
  const U = TR.U = {
    uDay: { value: V3(1, 1, 1) }, uFogColor: { value: V3(0.6, 0.75, 0.9) }, uFogNear: { value: 60 }, uFogFar: { value: 100 },
    uSat: { value: 0.6 }, uTime: { value: 0 }, uPlayer: { value: V3(0, 0, 0) }, uLantern: { value: 0 }, uMap: { value: null }
  };
  const COMMON_F = `uniform vec3 uDay; uniform vec3 uFogColor; uniform float uFogNear, uFogFar, uSat, uTime;
  vec3 satur(vec3 c){ float g=dot(c,vec3(.3,.59,.11)); return mix(vec3(g),c,uSat); }
  vec3 fogit(vec3 c,float d){ float f=clamp((d-uFogNear)/(uFogFar-uFogNear),0.,1.); return mix(c,uFogColor,f); }`;
  TR.makeMaterials = () => {
    U.uMap.value = TR.makeTexture();
    const terrain = new THREE.ShaderMaterial({
      uniforms: U,
      vertexShader: `attribute vec3 aCol; attribute float aLight; varying vec2 vUv; varying vec3 vCol; varying float vLight; varying vec3 vWorld; varying float vDepth;
      void main(){ vUv=uv; vCol=aCol; vLight=aLight; vWorld=position; vec4 mv=modelViewMatrix*vec4(position,1.); vDepth=-mv.z; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: COMMON_F + `uniform sampler2D uMap; uniform vec3 uPlayer; uniform float uLantern; varying vec2 vUv; varying vec3 vCol; varying float vLight; varying vec3 vWorld; varying float vDepth;
      void main(){ vec4 t=texture2D(uMap,vUv); if(t.a<0.5) discard;
        float lan = uLantern>0. ? max(0.,1.-distance(vWorld,uPlayer)/uLantern) : 0.;
        float L = max(vLight, lan*lan*1.1);
        vec3 c = t.rgb*vCol*(uDay + vec3(1.,.78,.5)*L);
        c = satur(c); c = fogit(c, vDepth); gl_FragColor=vec4(c,1.); }`
    });
    const water = new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false,
      vertexShader: `varying vec3 vWorld; varying float vDepth; uniform float uTime;
      void main(){ vec3 p=position; if(fract(p.y)>0.5) p.y+=sin(p.x*1.3+uTime*1.6)*0.04+cos(p.z*1.1+uTime*1.3)*0.04; vWorld=p; vec4 mv=modelViewMatrix*vec4(p,1.); vDepth=-mv.z; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: COMMON_F + `varying vec3 vWorld; varying float vDepth;
      void main(){ float t=uTime; vec2 p=vWorld.xz;
        float w = sin(p.x*1.7+t*1.2)*sin(p.y*1.9-t*0.9) + sin((p.x+p.y)*0.9+t*0.7);
        vec3 c = mix(vec3(.10,.38,.72), vec3(.30,.72,.95), 0.5+0.25*w);
        float sp = smoothstep(1.55,1.9,w); c += vec3(sp*0.5);
        c *= max(uDay,vec3(.3));
        c = satur(c); c = fogit(c, vDepth); gl_FragColor=vec4(c,0.72); }`
    });
    const lava = new THREE.ShaderMaterial({
      uniforms: U,
      vertexShader: `varying vec3 vWorld; varying float vDepth; uniform float uTime;
      void main(){ vec3 p=position; vWorld=p; vec4 mv=modelViewMatrix*vec4(p,1.); vDepth=-mv.z; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: COMMON_F + `varying vec3 vWorld; varying float vDepth;
      void main(){ float t=uTime*0.4; vec2 p=vWorld.xz*0.5;
        float a = sin(p.x*2.+t+sin(p.y*1.7-t))+sin(p.y*2.3-t*1.3+sin(p.x*1.1+t))+sin((p.x+p.y)*1.5+t*0.8);
        vec3 c = mix(vec3(.75,.18,.02), vec3(1.,.8,.2), smoothstep(-.5,2.2,a));
        c = satur(c); c = fogit(c, vDepth); gl_FragColor=vec4(c,1.); }`
    });
    TR.mats = { terrain, water, lava };
    return TR.mats;
  };

  // ---- scratch ----
  const CAP = 150000;
  const sp = new Float32Array(CAP * 3), su = new Float32Array(CAP * 2), sc = new Float32Array(CAP * 3), sl = new Float32Array(CAP), si = new Uint32Array(CAP * 6 / 4 * 1.0 + 6);
  const wp = new Float32Array(40000 * 3), wi = new Uint32Array(40000 * 2), lp = new Float32Array(40000 * 3), li = new Uint32Array(40000 * 2);
  let nv = 0, ni = 0, wnv = 0, wni = 0, lnv = 0, lni = 0;
  const FACES = [
    { n: [0, 1, 0], c: [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]], sh: 1.0, t: 0 },
    { n: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], sh: 0.5, t: 2 },
    { n: [1, 0, 0], c: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], sh: 0.8, t: 1 },
    { n: [-1, 0, 0], c: [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]], sh: 0.8, t: 1 },
    { n: [0, 0, 1], c: [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]], sh: 0.68, t: 1 },
    { n: [0, 0, -1], c: [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]], sh: 0.68, t: 1 }
  ];
  const AOV = [0.5, 0.68, 0.84, 1];
  const UVQ = [[0, 0], [0, 1], [1, 1], [1, 0]];
  const uvCache = {}; const tuv = (n) => uvCache[n] || (uvCache[n] = TR.tileUV(n));
  const get = World.get;
  const occ = (x, y, z) => { const d = D[get(x, y, z)]; return d.opaque && d.solid; };
  let srcs = [];
  function lightAt(px, py, pz) {
    let L = 0; for (let i = 0; i < srcs.length; i++) { const s = srcs[i]; const dx = px - s.x - 0.5, dy = py - s.y - 0.5, dz = pz - s.z - 0.5; const d = Math.sqrt(dx * dx + dy * dy + dz * dz); const l = s.L * (1 - d / 7); if (l > L) L = l; }
    return L < 0 ? 0 : L;
  }
  const tintA = [1, 1, 1];
  function addQuad(x, y, z, f, tile, tint, selfLight, aoOn) {
    const F = FACES[f]; const uv = tuv(tile); const base = nv;
    const ax = F.n[0] ? 0 : F.n[1] ? 1 : 2; const t1 = ax === 0 ? 1 : 0, t2 = ax === 2 ? 1 : 2;
    const ao = [0, 0, 0, 0];
    for (let k = 0; k < 4; k++) {
      const c = F.c[k]; const px = x + c[0], py = y + c[1], pz = z + c[2];
      let a = 3;
      if (aoOn) {
        const bx = x + F.n[0], by = y + F.n[1], bz = z + F.n[2]; const s1 = c[t1] ? 1 : -1, s2 = c[t2] ? 1 : -1;
        const p1 = [bx, by, bz], p2 = [bx, by, bz], p3 = [bx, by, bz]; p1[t1] += s1; p2[t2] += s2; p3[t1] += s1; p3[t2] += s2;
        const o1 = occ(p1[0], p1[1], p1[2]) ? 1 : 0, o2 = occ(p2[0], p2[1], p2[2]) ? 1 : 0, o3 = occ(p3[0], p3[1], p3[2]) ? 1 : 0;
        a = (o1 && o2) ? 0 : 3 - (o1 + o2 + o3);
      }
      ao[k] = a;
      const v = nv++;
      sp[v * 3] = px; sp[v * 3 + 1] = py; sp[v * 3 + 2] = pz;
      su[v * 2] = UVQ[k][0] ? uv[2] : uv[0]; su[v * 2 + 1] = UVQ[k][1] ? uv[3] : uv[1];
      const sh = F.sh * AOV[a];
      sc[v * 3] = sh * tint[0]; sc[v * 3 + 1] = sh * tint[1]; sc[v * 3 + 2] = sh * tint[2];
      sl[v] = srcs.length ? Math.max(selfLight, lightAt(px + F.n[0] * 0.5, py + F.n[1] * 0.5, pz + F.n[2] * 0.5)) : selfLight;
    }
    if (ao[0] + ao[2] > ao[1] + ao[3]) { si[ni++] = base + 1; si[ni++] = base + 2; si[ni++] = base + 3; si[ni++] = base + 1; si[ni++] = base + 3; si[ni++] = base; }
    else { si[ni++] = base; si[ni++] = base + 1; si[ni++] = base + 2; si[ni++] = base; si[ni++] = base + 2; si[ni++] = base + 3; }
  }
  function addCross(x, y, z, tile, tint, light) {
    const uv = tuv(tile);
    const quads = [[[0.1, 0, 0.1], [0.1, 1, 0.1], [0.9, 1, 0.9], [0.9, 0, 0.9]], [[0.9, 0, 0.1], [0.9, 1, 0.1], [0.1, 1, 0.9], [0.1, 0, 0.9]]];
    for (const q of quads) for (let side = 0; side < 2; side++) {
      const base = nv;
      for (let k = 0; k < 4; k++) {
        const c = q[k], v = nv++;
        sp[v * 3] = x + c[0]; sp[v * 3 + 1] = y + c[1]; sp[v * 3 + 2] = z + c[2];
        su[v * 2] = UVQ[k][0] ? uv[2] : uv[0]; su[v * 2 + 1] = UVQ[k][1] ? uv[3] : uv[1];
        const s = 0.85 + c[1] * 0.15; sc[v * 3] = s * tint[0]; sc[v * 3 + 1] = s * tint[1]; sc[v * 3 + 2] = s * tint[2];
        sl[v] = srcs.length ? Math.max(light, lightAt(x + 0.5, y + 0.5, z + 0.5)) : light;
      }
      if (side === 0) { si[ni++] = base; si[ni++] = base + 1; si[ni++] = base + 2; si[ni++] = base; si[ni++] = base + 2; si[ni++] = base + 3; }
      else { si[ni++] = base; si[ni++] = base + 2; si[ni++] = base + 1; si[ni++] = base; si[ni++] = base + 3; si[ni++] = base + 2; }
    }
  }
  function fluidQuad(pArr, iArr, isWater, x, y, z, f, topH) {
    const F = FACES[f]; const base = isWater ? wnv : lnv;
    for (let k = 0; k < 4; k++) {
      const c = F.c[k]; const v = isWater ? wnv++ : lnv++;
      pArr[v * 3] = x + c[0]; pArr[v * 3 + 1] = y + (c[1] ? topH : 0); pArr[v * 3 + 2] = z + c[2];
    }
    if (isWater) { wi[wni++] = base; wi[wni++] = base + 1; wi[wni++] = base + 2; wi[wni++] = base; wi[wni++] = base + 2; wi[wni++] = base + 3; }
    else { li[lni++] = base; li[lni++] = base + 1; li[lni++] = base + 2; li[lni++] = base; li[lni++] = base + 2; li[lni++] = base + 3; }
  }
  function mkGeo(P, I, n, ni2, extra) {
    if (!n) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P.slice(0, n * 3), 3));
    if (extra) { g.setAttribute('uv', new THREE.BufferAttribute(extra.u.slice(0, n * 2), 2)); g.setAttribute('aCol', new THREE.BufferAttribute(extra.c.slice(0, n * 3), 3)); g.setAttribute('aLight', new THREE.BufferAttribute(extra.l.slice(0, n), 1)); }
    g.setIndex(new THREE.BufferAttribute(I.slice(0, ni2), 1));
    g.computeBoundingSphere(); return g;
  }
  function buildChunk(cx, cz) {
    const x0 = cx * CS, z0 = cz * CS; let ymax = 1;
    for (let z = z0; z < z0 + CS; z++) for (let x = x0; x < x0 + CS; x++) { const m = World.colMax[z * W + x]; if (m > ymax) ymax = m; }
    ymax = Math.min(H - 1, ymax + 1);
    srcs = World.sources.filter(s => s.x >= x0 - 7 && s.x < x0 + CS + 7 && s.z >= z0 - 7 && s.z < z0 + CS + 7 && s.y <= ymax + 7);
    nv = ni = wnv = wni = lnv = lni = 0;
    const data = World.data;
    for (let y = 1; y <= ymax; y++) for (let z = z0; z < z0 + CS; z++) for (let x = x0; x < x0 + CS; x++) {
      const id = data[(y * W + z) * W + x]; if (!id) continue; const d = D[id];
      if (nv > CAP - 400 || wnv > 39000 || lnv > 39000) continue;
      if (d.cross) { let t = tintA; if (d.tint) t = World.tintAt(x, z); addCross(x, y, z, d.faces[1], t, d.light); continue; }
      if (d.fluid) {
        const above = get(x, y + 1, z);
        const isW = id === B.VANN;
        const P = isW ? wp : lp;
        if (above !== id) fluidQuad(P, null, isW, x, y, z, 0, isW ? 0.88 : 0.85);
        for (let f = 2; f < 6; f++) { const n = FACES[f].n; const nb = get(x + n[0], y, z + n[2]); if (nb === 0 || (D[nb].cross)) fluidQuad(P, null, isW, x, y, z, f, isW ? (above === id ? 1 : 0.88) : 0.85); }
        continue;
      }
      for (let f = 0; f < 6; f++) {
        const n = FACES[f].n; const nb = get(x + n[0], y + n[1], z + n[2]);
        const nd = D[nb]; if (nd.opaque && nd.solid) continue;
        let tint = tintA;
        if (d.tint && (f === 0 || id === B.BLADER)) tint = World.tintAt(x, z);
        else if (d.tint) { const t = World.tintAt(x, z); tint = [(t[0] + 1) / 2, (t[1] + 1) / 2, (t[2] + 1) / 2]; }
        addQuad(x, y, z, f, d.faces[FACES[f].t], tint, d.light, true);
      }
    }
    const res = { opaque: mkGeo(sp, si, nv, ni, { u: su, c: sc, l: sl }), water: mkGeo(wp, wi, wnv, wni), lava: mkGeo(lp, li, lnv, lni) };
    return res;
  }

  // ---- chunk-håndterer ----
  const chunks = new Map();
  const Chunks = TR.Chunks = { group: new THREE.Group(), dirty: new Set(), viewChunks: 4, count: 0 };
  function key(cx, cz) { return cz * NC + cx; }
  function makeChunk(cx, cz) {
    const g = buildChunk(cx, cz); const grp = new THREE.Group(); const ch = { cx, cz, grp, meshes: [] };
    if (g.opaque) { const m = new THREE.Mesh(g.opaque, TR.mats.terrain); m.frustumCulled = true; grp.add(m); ch.meshes.push(m); }
    if (g.lava) { const m = new THREE.Mesh(g.lava, TR.mats.lava); grp.add(m); ch.meshes.push(m); }
    if (g.water) { const m = new THREE.Mesh(g.water, TR.mats.water); m.renderOrder = 2; grp.add(m); ch.meshes.push(m); }
    Chunks.group.add(grp); return ch;
  }
  function disposeChunk(ch) { Chunks.group.remove(ch.grp); for (const m of ch.meshes) m.geometry.dispose(); }
  Chunks.rebuild = (cx, cz) => {
    const k = key(cx, cz); const old = chunks.get(k); if (!old) return;
    disposeChunk(old); chunks.set(k, makeChunk(cx, cz));
  };
  TR.on('blockchange', (e) => {
    const cx = Math.floor(e.x / CS), cz = Math.floor(e.z / CS); Chunks.dirty.add(key(cx, cz));
    const lx = e.x - cx * CS, lz = e.z - cz * CS;
    if (lx === 0 && cx > 0) Chunks.dirty.add(key(cx - 1, cz)); if (lx === CS - 1 && cx < NC - 1) Chunks.dirty.add(key(cx + 1, cz));
    if (lz === 0 && cz > 0) Chunks.dirty.add(key(cx, cz - 1)); if (lz === CS - 1 && cz < NC - 1) Chunks.dirty.add(key(cx, cz + 1));
    if (e.id === B.LYKT || e.old === B.LYKT) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const a = cx + dx, b = cz + dz; if (a >= 0 && b >= 0 && a < NC && b < NC) Chunks.dirty.add(key(a, b)); }
  });
  Chunks.update = (px, pz, budgetMs) => {
    const t0 = performance.now(); const pcx = Math.floor(px / CS), pcz = Math.floor(pz / CS), R = Chunks.viewChunks;
    for (const k of Chunks.dirty) { const cx = k % NC, cz = Math.floor(k / NC); if (chunks.has(k)) Chunks.rebuild(cx, cz); }
    Chunks.dirty.clear();
    const need = [];
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
      const cx = pcx + dx, cz = pcz + dz; if (cx < 0 || cz < 0 || cx >= NC || cz >= NC) continue;
      if (dx * dx + dz * dz > (R + 0.5) * (R + 0.5)) continue;
      if (!chunks.has(key(cx, cz))) need.push([dx * dx + dz * dz, cx, cz]);
    }
    need.sort((a, b) => a[0] - b[0]);
    for (const n of need) { chunks.set(key(n[1], n[2]), makeChunk(n[1], n[2])); if (performance.now() - t0 > budgetMs) break; }
    for (const [k, ch] of chunks) { if (Math.abs(ch.cx - pcx) > R + 1 || Math.abs(ch.cz - pcz) > R + 1) { disposeChunk(ch); chunks.delete(k); } }
    Chunks.count = chunks.size; return need.length;
  };
  Chunks.buildAround = (px, pz, R) => { const old = Chunks.viewChunks; Chunks.viewChunks = R; Chunks.update(px, pz, 1e9); Chunks.viewChunks = old; };
  Chunks.clear = () => { for (const [k, ch] of chunks) disposeChunk(ch); chunks.clear(); };

  // ---- krystallbarrierer ----
  TR.buildBarriers = (scene) => {
    const PI4 = Math.PI / 4; const grp = new THREE.Group(); const walls = [];
    const mat = (colHex) => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uCol: { value: new THREE.Color(colHex) } },
      vertexShader: `attribute float aAlong; varying float vA; varying vec3 vW; void main(){ vA=aAlong; vW=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float uTime; uniform vec3 uCol; varying float vA; varying vec3 vW;
      void main(){ float u=vA*0.35, v=vW.y*0.35; float d=abs(fract(u+v)-.5)+abs(fract(u-v)-.5); float line=smoothstep(.12,.0,abs(d-.5));
        float dist=distance(vW.xz,cameraPosition.xz); float fade=1.-smoothstep(10.,48.,dist);
        float pulse=.65+.35*sin(uTime*1.5+vA*.2+vW.y*.1);
        float a=(.07+.55*line)*fade*pulse*(1.-smoothstep(40.,64.,vW.y)*.5); gl_FragColor=vec4(uCol*1.3,a); }`
    });
    for (let k = 0; k < 8; k++) {
      const col = TR.BIOMES[k].color; const lines = [];
      const b0 = k * PI4, b1 = (k + 1) * PI4;
      const rad = (b) => { const pts = []; for (let r = 30; r <= 128; r += 3) { const a = World.angleFor(b, r); pts.push([World.C + 0.5 + r * Math.cos(a), World.C + 0.5 + r * Math.sin(a)]); } return pts; };
      const arc = []; for (let i = 0; i <= 16; i++) { const a = World.angleFor(b0 + (b1 - b0) * i / 16, 30); arc.push([World.C + 0.5 + 30 * Math.cos(a), World.C + 0.5 + 30 * Math.sin(a)]); }
      lines.push(rad(b0), rad(b1), arc);
      const pos = [], al = [], idx = []; let along = 0;
      for (const pts of lines) {
        for (let i = 0; i < pts.length; i++) {
          if (i > 0) along += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
          pos.push(pts[i][0], 6, pts[i][1], pts[i][0], 64, pts[i][1]); al.push(along, along);
          if (i > 0) { const b = (pos.length / 3) - 4; idx.push(b, b + 1, b + 3, b, b + 3, b + 2); }
        }
        along += 40;
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aAlong', new THREE.Float32BufferAttribute(al, 1)); g.setIndex(idx);
      const m = new THREE.Mesh(g, mat(col)); m.renderOrder = 3; m.frustumCulled = false; grp.add(m); walls.push(m);
    }
    scene.add(grp);
    TR.updateBarriers = () => { for (let k = 0; k < 8; k++) walls[k].visible = World.locked[k]; };
    TR.barrierMeshes = walls; TR.updateBarriers();
    return grp;
  };
})();
