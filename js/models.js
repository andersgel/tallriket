/* Blokkaktige modeller (originale skapninger, figurer og rekvisitter) */
(function () {
  'use strict';
  const TR = window.TR;
  const M = TR.M = {};
  const geoC = {}, matC = {};
  const bg = (w, h, d) => { const k = w + '_' + h + '_' + d; return geoC[k] || (geoC[k] = new THREE.BoxGeometry(w, h, d)); };
  const mat = (c, o) => { o = o || {}; const k = c + (o.basic ? 'b' : 'l') + (o.op || 1) + (o.em || ''); return matC[k] || (matC[k] = o.basic ? new THREE.MeshBasicMaterial({ color: c, transparent: o.op != null && o.op < 1, opacity: o.op == null ? 1 : o.op, fog: true }) : new THREE.MeshLambertMaterial({ color: c, emissive: o.em || 0x000000, transparent: o.op != null && o.op < 1, opacity: o.op == null ? 1 : o.op })); };
  M.mat = mat;
  // boks med valgfri pivot (oppe) - plasseres på (x,y,z) midt
  const box = M.box = (w, h, d, c, x, y, z, o) => { const m = new THREE.Mesh(bg(w, h, d), mat(c, o)); m.position.set(x || 0, y || 0, z || 0); return m; };
  const pivot = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const add = (g, w, h, d, c, x, y, z, o) => { const m = box(w, h, d, c, x, y, z, o); g.add(m); return m; };
  M.label = (text, color, scale) => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
    g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.75)'; g.strokeText(text, 128, 34); g.fillStyle = color || '#fff'; g.fillText(text, 128, 34);
    const t = new THREE.CanvasTexture(c); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
    s.scale.set(2 * (scale || 1), 0.5 * (scale || 1), 1); return s;
  };
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  M.glow = (color, size, op) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op == null ? 0.8 : op, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.set(size, size, 1); return s; };

  // ---------- spiller ----------
  M.player = () => {
    const g = new THREE.Group(), P = g.userData.p = {};
    add(g, 0.5, 0.7, 0.3, 0x2fa6a0, 0, 1.0, 0);               // tunika
    add(g, 0.52, 0.12, 0.32, 0x7a4a22, 0, 0.7, 0);            // belte
    add(g, 0.5, 0.1, 0.1, 0xd94a4a, 0, 1.28, 0.12);           // skjerf
    add(g, 0.3, 0.55, 0.08, 0xd94a4a, 0, 1.0, -0.19);         // kappe
    const head = P.head = pivot(g, 0, 1.45, 0);
    add(head, 0.46, 0.46, 0.46, 0xf2c9a0, 0, 0.23, 0);
    add(head, 0.5, 0.18, 0.5, 0x2a7f78, 0, 0.5, 0);             // hette
    add(head, 0.5, 0.3, 0.1, 0x2a7f78, 0, 0.3, -0.22);
    add(head, 0.08, 0.08, 0.04, 0x222222, -0.11, 0.25, 0.235); add(head, 0.08, 0.08, 0.04, 0x222222, 0.11, 0.25, 0.235);
    add(head, 0.1, 0.1, 0.1, 0x66f0ff, 0, 0.62, 0.15, { basic: true });
    P.armL = pivot(g, -0.36, 1.32, 0); add(P.armL, 0.2, 0.62, 0.2, 0x2fa6a0, 0, -0.28, 0); add(P.armL, 0.2, 0.14, 0.2, 0xf2c9a0, 0, -0.62, 0);
    P.armR = pivot(g, 0.36, 1.32, 0); add(P.armR, 0.2, 0.62, 0.2, 0x2fa6a0, 0, -0.28, 0); add(P.armR, 0.2, 0.14, 0.2, 0xf2c9a0, 0, -0.62, 0);
    const sw = P.sword = pivot(P.armR, 0, -0.62, 0.0); sw.rotation.x = 1.3;
    add(sw, 0.08, 0.14, 0.08, 0x7a4a22, 0, 0, 0); add(sw, 0.26, 0.05, 0.08, 0xd4aa40, 0, 0.08, 0);
    P.blade = add(sw, 0.07, 0.7, 0.14, 0xd8e4ee, 0, 0.45, 0, { em: 0x000000 }); P.blade.material = P.blade.material.clone();
    P.legL = pivot(g, -0.13, 0.65, 0); add(P.legL, 0.22, 0.65, 0.24, 0x4a4f7a, 0, -0.33, 0); add(P.legL, 0.24, 0.12, 0.3, 0x5a3a20, 0, -0.62, 0.03);
    P.legR = pivot(g, 0.13, 0.65, 0); add(P.legR, 0.22, 0.65, 0.24, 0x4a4f7a, 0, -0.33, 0); add(P.legR, 0.24, 0.12, 0.3, 0x5a3a20, 0, -0.62, 0.03);
    P.shield = add(g, 0.06, 0.5, 0.4, 0x4a8fe0, -0.5, 1.0, 0.05); P.shield.visible = false;
    P.glider = pivot(g, 0, 1.3, -0.3); add(P.glider, 1.8, 0.04, 0.8, 0xe86a3a, 0, 0.3, -0.2); P.glider.visible = false;
    P.boots = [add(P.legL, 0.26, 0.14, 0.32, 0xf0c030, 0, -0.55, 0.03), add(P.legR, 0.26, 0.14, 0.32, 0xf0c030, 0, -0.55, 0.03)]; P.boots.forEach(b => b.visible = false);
    P.aura = new THREE.Group(); g.add(P.aura); P.aura.visible = false;
    for (let i = 0; i < 2; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.7 + i * 0.2, 0.03, 6, 24), new THREE.MeshBasicMaterial({ color: i ? 0xffd34a : 0xff7ad8, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false })); r.rotation.x = Math.PI / 2; r.position.y = 0.3 + i * 0.5; P.aura.add(r); }
    P.aura.add(M.glow(0xffd34a, 3.2, 0.5)).position.y = 1;
    return g;
  };
  // ---------- Pixel ----------
  M.pixel = () => {
    const g = new THREE.Group();
    add(g, 0.2, 0.2, 0.2, 0xffffff, 0, 0, 0, { basic: true }); add(g, 0.34, 0.34, 0.34, 0x66e6ff, 0, 0, 0, { basic: true, op: 0.55 });
    add(g, 0.05, 0.07, 0.02, 0x103050, -0.06, 0.02, 0.172, { basic: true }); add(g, 0.05, 0.07, 0.02, 0x103050, 0.06, 0.02, 0.172, { basic: true }); add(g, 0.1, 0.025, 0.02, 0x103050, 0, -0.07, 0.172, { basic: true });
    g.add(M.glow(0x66e6ff, 1.6, 0.65)); return g;
  };
  // ---------- blobbfigurer (stemmemøte) ----------
  M.blob = (color, name) => {
    // liten rund sveve-robot: kuleformet kropp, rund skjerm med pikselansikt, to antenner, stumpe armer, thrusterring (ingen bein)
    const g = new THREE.Group(); const dark = new THREE.Color(color).multiplyScalar(0.78).getHex(); const tip = new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.55).getHex();
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.1, 14), mat(0x4a4e5a)); ring.position.y = 0.3; g.add(ring);
    const rg = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.04, 14), new THREE.MeshBasicMaterial({ color: 0x66f0ff })); rg.position.y = 0.23; g.add(rg);
    const fl = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.14, 8), new THREE.MeshBasicMaterial({ color: 0x66f0ff, transparent: true, opacity: 0.6 })); fl.position.y = 0.14; g.add(fl);
    const hv = new THREE.Group(); hv.position.y = 0.95; g.add(hv); g.userData.hover = hv;
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), mat(color)); body.scale.set(1, 0.95, 1); hv.add(body);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.502, 0.502, 0.17, 18, 1, true), new THREE.MeshLambertMaterial({ color: 0x3d4458, side: THREE.DoubleSide })); belt.position.y = -0.15; hv.add(belt);
    add(hv, 0.1, 0.02, 0.03, 0xffe150, 0, -0.15, 0.512, { basic: true }); add(hv, 0.02, 0.1, 0.03, 0xffe150, 0, -0.15, 0.512, { basic: true });
    const bz = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.07, 16), mat(0x3a3e4a)); bz.rotation.x = Math.PI / 2; bz.position.set(0, 0.2, 0.42); hv.add(bz);
    const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.05, 16), new THREE.MeshBasicMaterial({ color: 0x0a3a4a })); sc.rotation.x = Math.PI / 2; sc.position.set(0, 0.2, 0.46); hv.add(sc);
    add(hv, 0.06, 0.1, 0.02, 0x7ff8ff, -0.08, 0.24, 0.49, { basic: true }); add(hv, 0.06, 0.1, 0.02, 0x7ff8ff, 0.08, 0.24, 0.49, { basic: true });
    add(hv, 0.06, 0.03, 0.02, 0x7ff8ff, -0.08, 0.12, 0.49, { basic: true }); add(hv, 0.06, 0.03, 0.02, 0x7ff8ff, 0.08, 0.12, 0.49, { basic: true }); add(hv, 0.1, 0.03, 0.02, 0x7ff8ff, 0, 0.09, 0.49, { basic: true });
    g.userData.ant = [-1, 1].map(sg => {
      const a = new THREE.Group(); a.position.set(sg * 0.2, 0.42, 0); a.rotation.z = -sg * 0.38; hv.add(a);
      add(a, 0.03, 0.34, 0.03, 0x2a2a2a, 0, 0.17, 0); const t = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshBasicMaterial({ color: sg < 0 ? tip : 0x66f0ff })); t.position.y = 0.38; a.add(t); return a;
    });
    for (const sg of [-1, 1]) add(hv, 0.14, 0.22, 0.16, dark, sg * 0.56, -0.05, 0);
    if (name) { const l = M.label(name, '#fff', 0.9); l.position.y = 2.0; g.add(l); }
    return g;
  };
  // ---------- stemmebord ----------
  M.table = () => {
    const g = new THREE.Group(); const top = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.14, 16), mat(0x8a8f9c)); top.position.y = 0.8; g.add(top);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 0.8, 10), mat(0x575c68)); leg.position.y = 0.4; g.add(leg);
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.16, 14), new THREE.MeshBasicMaterial({ color: 0xff3030 })); btn.position.y = 0.96; g.add(btn);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 6, 16), mat(0xffd34a, { em: 0x554400 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.88; g.add(ring);
    g.userData.btn = btn; g.userData.glow = M.glow(0xff4040, 2.2, 0.5); g.userData.glow.position.y = 1.2; g.add(g.userData.glow); return g;
  };
  M.chest = () => {
    const g = new THREE.Group();
    add(g, 0.9, 0.45, 0.6, 0x8a5a2a, 0, 0.225, 0); add(g, 0.94, 0.08, 0.64, 0xd4aa40, 0, 0.1, 0); add(g, 0.94, 0.08, 0.64, 0xd4aa40, 0, 0.4, 0);
    const lid = pivot(g, 0, 0.45, -0.3); add(lid, 0.9, 0.22, 0.6, 0x9a6a30, 0, 0.11, 0.3); add(lid, 0.94, 0.06, 0.64, 0xd4aa40, 0, 0.12, 0.3); add(lid, 0.12, 0.16, 0.05, 0xffe27a, 0, 0.02, 0.62, { basic: true });
    g.userData.lid = lid; g.userData.glow = M.glow(0xffe27a, 1.8, 0.45); g.userData.glow.position.y = 0.6; g.add(g.userData.glow); return g;
  };
  M.lore = () => {
    const g = new THREE.Group(); add(g, 1.1, 0.25, 0.7, 0x6d7078, 0, 0.12, 0); add(g, 0.85, 1.7, 0.4, 0x8a8e96, 0, 1.0, 0);
    for (let i = 0; i < 5; i++) add(g, 0.1 + (i % 2) * 0.15, 0.06, 0.02, 0x66f0ff, (i % 2 ? 0.1 : -0.1), 0.6 + i * 0.28, 0.21, { basic: true });
    g.userData.glow = M.glow(0x66f0ff, 2.2, 0.35); g.userData.glow.position.y = 1.2; g.add(g.userData.glow); return g;
  };
  M.rune = () => {
    const g = new THREE.Group(); add(g, 0.5, 0.08, 0.38, 0x5a3a8a, 0, 0, 0); add(g, 0.44, 0.1, 0.32, 0xf2e6c0, 0, 0.01, 0); add(g, 0.06, 0.12, 0.2, 0x66f0ff, 0, 0.03, 0, { basic: true }); add(g, 0.2, 0.12, 0.06, 0x66f0ff, 0, 0.03, 0, { basic: true });
    g.add(M.glow(0xb28aff, 1.4, 0.6)); return g;
  };
  M.crystal = (color, size) => {
    const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.5 * size), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92 })); m.scale.set(0.7, 1.3, 0.7); g.add(m);
    const w = new THREE.Mesh(new THREE.OctahedronGeometry(0.5 * size * 1.01), new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.35 })); w.scale.copy(m.scale); g.add(w);
    g.userData.glow = M.glow(color, size * 3.5, 0.6); g.add(g.userData.glow); g.userData.core = m; return g;
  };
  M.shards = () => { const g = new THREE.Group(); for (let i = 0; i < 4; i++) { const m = box(0.12, 0.22, 0.12, 0x5a5f68, (i - 1.5) * 0.14, 0.1 + (i % 2) * 0.04, ((i * 7) % 3 - 1) * 0.1); m.rotation.set(i, i * 2, i * 0.7); g.add(m); } return g; };
  M.npc = (tunic, skin, hair, hat) => {
    const g = new THREE.Group(), P = g.userData.p = {};
    add(g, 0.52, 0.72, 0.32, tunic, 0, 1.0, 0); add(g, 0.54, 0.1, 0.34, 0x5a3a20, 0, 0.68, 0);
    const head = P.head = pivot(g, 0, 1.4, 0); add(head, 0.46, 0.46, 0.46, skin, 0, 0.23, 0); add(head, 0.5, 0.16, 0.5, hair, 0, 0.5, 0); add(head, 0.5, 0.3, 0.1, hair, 0, 0.3, -0.22);
    add(head, 0.07, 0.07, 0.04, 0x222222, -0.11, 0.25, 0.235); add(head, 0.07, 0.07, 0.04, 0x222222, 0.11, 0.25, 0.235);
    if (hat === 1) { add(head, 0.7, 0.06, 0.7, 0xc8a060, 0, 0.58, 0); add(head, 0.4, 0.2, 0.4, 0xc8a060, 0, 0.7, 0); }
    if (hat === 2) { add(head, 0.52, 0.2, 0.52, 0xd24a4a, 0, 0.6, 0); }
    if (hat === 3) { add(head, 0.3, 0.1, 0.1, 0xffffff, 0, 0.02, 0.24); }
    P.armL = pivot(g, -0.37, 1.32, 0); add(P.armL, 0.2, 0.66, 0.2, tunic, 0, -0.3, 0); P.armR = pivot(g, 0.37, 1.32, 0); add(P.armR, 0.2, 0.66, 0.2, tunic, 0, -0.3, 0);
    P.legL = pivot(g, -0.13, 0.65, 0); add(P.legL, 0.22, 0.65, 0.24, 0x4a3a2a, 0, -0.33, 0); P.legR = pivot(g, 0.13, 0.65, 0); add(P.legR, 0.22, 0.65, 0.24, 0x4a3a2a, 0, -0.33, 0);
    const mark = M.label('!', '#ffd34a', 0.7); mark.position.y = 2.3; g.add(mark); g.userData.mark = mark;
    return g;
  };

  // ---------- mobs ----------
  // returnerer {g, h, r, anim(t,dt,moving), color, name}
  M.mob = (type) => {
    const g = new THREE.Group(); const o = { g, h: 1.2, r: 0.5, name: '', color: 0x88cc44, parts: {} }; const P = o.parts;
    const eyes = (grp, y, z, dx, c) => { add(grp, 0.12, 0.14, 0.05, c || 0x111111, -dx, y, z, { basic: true }); add(grp, 0.12, 0.14, 0.05, c || 0x111111, dx, y, z, { basic: true }); };
    switch (type) {
      case 'slime': case 'sjoslim': {
        const c = type === 'slime' ? 0x6fd24a : 0x4ab0e8; o.color = c; o.name = type === 'slime' ? 'Slim' : 'Sjøslim'; o.h = 0.9; o.r = 0.5;
        P.body = add(g, 0.9, 0.8, 0.9, c, 0, 0.4, 0, { op: 0.82 }); add(g, 0.45, 0.4, 0.45, type === 'slime' ? 0x3a8a2a : 0x2a70b0, 0, 0.35, 0); eyes(g, 0.5, 0.46, 0.2, 0x111111);
        add(g, 0.2, 0.06, 0.04, 0x111111, 0, 0.3, 0.46, { basic: true });
        o.anim = (t, dt, mv) => { const s = 1 + Math.sin(t * (mv ? 7 : 2.5)) * (mv ? 0.14 : 0.05); P.body.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); P.body.position.y = 0.4 * s; }; break;
      }
      case 'bein': {
        o.color = 0xe8e4d0; o.name = 'Beinkneker'; o.h = 1.9; o.r = 0.4;
        P.legL = pivot(g, -0.14, 0.8, 0); add(P.legL, 0.14, 0.8, 0.14, 0xe8e4d0, 0, -0.4, 0); P.legR = pivot(g, 0.14, 0.8, 0); add(P.legR, 0.14, 0.8, 0.14, 0xe8e4d0, 0, -0.4, 0);
        add(g, 0.4, 0.6, 0.22, 0xd8d4c0, 0, 1.1, 0); for (let i = 0; i < 3; i++) add(g, 0.44, 0.05, 0.26, 0x8a8678, 0, 0.95 + i * 0.15, 0);
        P.head = pivot(g, 0, 1.4, 0); add(P.head, 0.42, 0.4, 0.42, 0xeeeadb, 0, 0.2, 0); eyes(P.head, 0.22, 0.215, 0.1, 0x201010); add(P.head, 0.2, 0.05, 0.04, 0x201010, 0, 0.06, 0.215, { basic: true });
        P.armL = pivot(g, -0.28, 1.35, 0); add(P.armL, 0.12, 0.7, 0.12, 0xe8e4d0, 0, -0.33, 0); P.armR = pivot(g, 0.28, 1.35, 0); add(P.armR, 0.12, 0.7, 0.12, 0xe8e4d0, 0, -0.33, 0);
        P.armL.rotation.x = P.armR.rotation.x = -1.2;
        o.anim = (t, dt, mv) => { const s = mv ? Math.sin(t * 8) * 0.7 : 0; P.legL.rotation.x = s; P.legR.rotation.x = -s; P.head.rotation.z = Math.sin(t * 1.3) * 0.08; }; break;
      }
      case 'krabbe': {
        o.color = 0xe0503a; o.name = 'Strandkrabbe'; o.h = 0.8; o.r = 0.6;
        P.body = add(g, 1.0, 0.4, 0.7, 0xe0503a, 0, 0.4, 0); add(g, 0.8, 0.1, 0.5, 0xf08a6a, 0, 0.62, 0);
        for (const s of [-1, 1]) { add(g, 0.06, 0.25, 0.06, 0x111111, s * 0.25, 0.75, 0.3, { basic: true }); add(g, 0.1, 0.1, 0.1, 0xffffff, s * 0.25, 0.9, 0.3, { basic: true }); add(g, 0.05, 0.05, 0.05, 0x111111, s * 0.25, 0.9, 0.36, { basic: true }); }
        P.clawL = pivot(g, -0.6, 0.45, 0.3); add(P.clawL, 0.35, 0.28, 0.3, 0xc03a2a, 0, 0, 0.15); add(P.clawL, 0.1, 0.1, 0.25, 0xf08a6a, 0.1, 0, 0.4); P.clawR = pivot(g, 0.6, 0.45, 0.3); add(P.clawR, 0.35, 0.28, 0.3, 0xc03a2a, 0, 0, 0.15); add(P.clawR, 0.1, 0.1, 0.25, 0xf08a6a, -0.1, 0, 0.4);
        P.legs = []; for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const l = pivot(g, s * 0.5, 0.35, -0.2 + i * 0.2); add(l, 0.3, 0.06, 0.06, 0xc03a2a, s * 0.15, -0.1, 0); P.legs.push(l); }
        o.anim = (t, dt, mv) => { P.clawL.rotation.y = Math.sin(t * 4) * 0.3; P.clawR.rotation.y = -Math.sin(t * 4 + 1) * 0.3; P.legs.forEach((l, i) => l.rotation.z = (mv ? Math.sin(t * 14 + i) * 0.4 : 0)); }; break;
      }
      case 'isand': {
        o.color = 0x9fe8ff; o.name = 'Isånd'; o.h = 1.4; o.r = 0.5; o.float = 0.5;
        P.core = add(g, 0.5, 0.7, 0.5, 0xd8f8ff, 0, 0.9, 0, { basic: true, op: 0.9 }); P.core.rotation.y = 0.7;
        P.shell = add(g, 0.8, 1.0, 0.8, 0x7fd0ff, 0, 0.9, 0, { basic: true, op: 0.35 });
        eyes(g, 1.0, 0.41, 0.14, 0x1a5a90); P.orbs = []; for (let i = 0; i < 4; i++) { const m = add(g, 0.14, 0.14, 0.14, 0xffffff, 0, 0, 0, { basic: true }); P.orbs.push(m); }
        g.add(M.glow(0x9fe8ff, 2.2, 0.5)).position.y = 0.9;
        o.anim = (t) => { P.core.rotation.y = t; P.shell.rotation.y = -t * 0.6; P.orbs.forEach((m, i) => { const a = t * 1.6 + i * 1.57; m.position.set(Math.cos(a) * 0.7, 0.9 + Math.sin(a * 2) * 0.2, Math.sin(a) * 0.7); }); }; break;
      }
      case 'golem': {
        o.color = 0xd0a860; o.name = 'Sandgolem'; o.h = 2.0; o.r = 0.7;
        add(g, 1.0, 1.1, 0.7, 0xd0a860, 0, 1.15, 0); add(g, 1.04, 0.2, 0.74, 0xb08a48, 0, 0.7, 0);
        P.head = pivot(g, 0, 1.7, 0); add(P.head, 0.6, 0.5, 0.55, 0xdcb870, 0, 0.25, 0); eyes(P.head, 0.28, 0.28, 0.14, 0xffb02a); add(P.head, 0.7, 0.1, 0.65, 0xb08a48, 0, 0.55, 0);
        P.armL = pivot(g, -0.7, 1.7, 0); add(P.armL, 0.4, 1.0, 0.4, 0xc09850, 0, -0.5, 0); P.armR = pivot(g, 0.7, 1.7, 0); add(P.armR, 0.4, 1.0, 0.4, 0xc09850, 0, -0.5, 0);
        P.legL = pivot(g, -0.3, 0.7, 0); add(P.legL, 0.4, 0.7, 0.4, 0xb08a48, 0, -0.35, 0); P.legR = pivot(g, 0.3, 0.7, 0); add(P.legR, 0.4, 0.7, 0.4, 0xb08a48, 0, -0.35, 0);
        o.anim = (t, dt, mv) => { const s = mv ? Math.sin(t * 4) * 0.5 : 0; P.legL.rotation.x = s; P.legR.rotation.x = -s; P.armL.rotation.x = -s * 0.6; P.armR.rotation.x = s * 0.6; }; break;
      }
      case 'spore': {
        o.color = 0xb05acb; o.name = 'Sporevesen'; o.h = 1.3; o.r = 0.5;
        add(g, 0.36, 0.6, 0.36, 0xece3cf, 0, 0.5, 0); P.cap = pivot(g, 0, 0.8, 0); add(P.cap, 1.1, 0.3, 1.1, 0xa23fc9, 0, 0.15, 0); add(P.cap, 0.7, 0.25, 0.7, 0xb85ae0, 0, 0.4, 0);
        add(P.cap, 0.18, 0.06, 0.18, 0x7ff0ff, 0.3, 0.46, 0.1, { basic: true }); add(P.cap, 0.18, 0.06, 0.18, 0x7ff0ff, -0.2, 0.42, -0.2, { basic: true }); add(P.cap, 0.18, 0.06, 0.18, 0x7ff0ff, 0, 0.56, 0, { basic: true });
        eyes(g, 0.6, 0.19, 0.1, 0x111111); P.legL = pivot(g, -0.12, 0.25, 0); add(P.legL, 0.14, 0.25, 0.14, 0xd8cdb4, 0, -0.12, 0); P.legR = pivot(g, 0.12, 0.25, 0); add(P.legR, 0.14, 0.25, 0.14, 0xd8cdb4, 0, -0.12, 0);
        g.add(M.glow(0xb86aff, 1.8, 0.35)).position.y = 1;
        o.anim = (t, dt, mv) => { P.cap.rotation.z = Math.sin(t * 3) * 0.12; P.cap.rotation.x = Math.cos(t * 2.3) * 0.1; const s = mv ? Math.sin(t * 9) * 0.6 : 0; P.legL.rotation.x = s; P.legR.rotation.x = -s; }; break;
      }
      case 'stein': {
        o.color = 0x8a8f99; o.name = 'Steinknurr'; o.h = 1.5; o.r = 0.6;
        add(g, 0.9, 0.9, 0.7, 0x80858f, 0, 0.8, 0); add(g, 0.5, 0.5, 0.5, 0x5a7a50, 0.3, 1.25, -0.1); add(g, 0.2, 0.2, 0.04, 0x5affd0, 0, 0.9, 0.36, { basic: true });
        P.head = pivot(g, 0, 1.3, 0); add(P.head, 0.5, 0.4, 0.45, 0x9a9fa8, 0, 0.2, 0); eyes(P.head, 0.22, 0.23, 0.12, 0x5affd0);
        P.armL = pivot(g, -0.6, 1.1, 0); add(P.armL, 0.3, 0.8, 0.3, 0x707580, 0, -0.35, 0); P.armR = pivot(g, 0.6, 1.1, 0); add(P.armR, 0.3, 0.8, 0.3, 0x707580, 0, -0.35, 0);
        P.legL = pivot(g, -0.25, 0.4, 0); add(P.legL, 0.32, 0.4, 0.32, 0x606570, 0, -0.2, 0); P.legR = pivot(g, 0.25, 0.4, 0); add(P.legR, 0.32, 0.4, 0.32, 0x606570, 0, -0.2, 0);
        o.anim = (t, dt, mv) => { const s = mv ? Math.sin(t * 5) * 0.6 : 0; P.legL.rotation.x = s; P.legR.rotation.x = -s; P.armL.rotation.x = -s; P.armR.rotation.x = s; }; break;
      }
      default: { // lavaimp
        o.color = 0xe0501c; o.name = 'Lavaimp'; o.h = 1.3; o.r = 0.45;
        add(g, 0.5, 0.6, 0.35, 0xa02a10, 0, 0.75, 0); add(g, 0.3, 0.2, 0.05, 0xff9a2a, 0, 0.8, 0.19, { basic: true });
        P.head = pivot(g, 0, 1.1, 0); add(P.head, 0.5, 0.45, 0.45, 0xc03a14, 0, 0.22, 0); eyes(P.head, 0.25, 0.23, 0.12, 0xffe04a); add(P.head, 0.08, 0.25, 0.08, 0x2a1010, -0.2, 0.55, 0); add(P.head, 0.08, 0.25, 0.08, 0x2a1010, 0.2, 0.55, 0);
        P.wingL = pivot(g, -0.2, 0.95, -0.2); add(P.wingL, 0.6, 0.5, 0.04, 0x601808, -0.3, 0.1, 0); P.wingR = pivot(g, 0.2, 0.95, -0.2); add(P.wingR, 0.6, 0.5, 0.04, 0x601808, 0.3, 0.1, 0);
        P.legL = pivot(g, -0.12, 0.45, 0); add(P.legL, 0.16, 0.45, 0.16, 0x802010, 0, -0.22, 0); P.legR = pivot(g, 0.12, 0.45, 0); add(P.legR, 0.16, 0.45, 0.16, 0x802010, 0, -0.22, 0);
        g.add(M.glow(0xff7a22, 1.8, 0.4)).position.y = 0.8;
        o.anim = (t, dt, mv) => { P.wingL.rotation.y = Math.sin(t * 12) * 0.5; P.wingR.rotation.y = -Math.sin(t * 12) * 0.5; const s = mv ? Math.sin(t * 10) * 0.7 : 0; P.legL.rotation.x = s; P.legR.rotation.x = -s; }; break;
      }
    }
    return o;
  };
  M.MOB_BY_BIOME = [['slime'], ['bein'], ['krabbe', 'sjoslim'], ['isand'], ['golem'], ['spore'], ['stein'], ['imp']];

  // ---------- voktere ----------
  M.BOSS = [
    { name: 'Slimkongen', title: 'Vokteren på Sletta', crystal: 0x6fe04a },
    { name: 'Gammeleika', title: 'Vokteren i Skogen', crystal: 0x2fd070 },
    { name: 'Klokrabben', title: 'Vokteren på Stranden', crystal: 0xffc84a },
    { name: 'Frostjuren', title: 'Vokteren i Isfjellet', crystal: 0x8fe8ff },
    { name: 'Sandfaraoen', title: 'Vokteren i Ørkenen', crystal: 0xffa030 },
    { name: 'Soppmoren', title: 'Vokteren i Soppskogen', crystal: 0xd070ff },
    { name: 'Steinkjempen', title: 'Vokteren i Fjellene', crystal: 0xb0b8c8 },
    { name: 'Lavaherren', title: 'Vokteren i Lavalandet', crystal: 0xff6a2a },
    { name: 'Feilregneren', title: 'Skyggen bak alle feil', crystal: 0xff3050 }
  ];
  M.boss = (k) => {
    const g = new THREE.Group(), P = {}, o = { g, parts: P, h: 4, r: 2, scale: 1 };
    const eye = (par, x, y, z, c, s) => add(par, s || 0.25, s || 0.25, 0.1, c, x, y, z, { basic: true });
    switch (k) {
      case 0: { // slimkonge
        P.body = pivot(g, 0, 0, 0); add(P.body, 3.4, 2.8, 3.4, 0x6fd24a, 0, 1.4, 0, { op: 0.85 }); add(P.body, 1.6, 1.4, 1.6, 0x3a8a2a, 0, 1.2, 0); eye(P.body, -0.7, 1.9, 1.71, 0x111111, 0.5); eye(P.body, 0.7, 1.9, 1.71, 0x111111, 0.5); add(P.body, 1.2, 0.2, 0.1, 0x111111, 0, 1.2, 1.71, { basic: true });
        const cr = pivot(P.body, 0, 2.8, 0); add(cr, 2.2, 0.4, 2.2, 0xffd23a, 0, 0.2, 0, { basic: true }); for (let i = 0; i < 4; i++) add(cr, 0.4, 0.6, 0.4, 0xffd23a, -0.9 + i * 0.6, 0.65, 0, { basic: true }); add(cr, 0.3, 0.3, 0.3, 0xff3a5a, 0, 0.45, 1.05, { basic: true });
        o.h = 3.5; o.r = 2; break;
      }
      case 1: { // treant
        P.body = pivot(g, 0, 0, 0); add(P.body, 1.8, 4.0, 1.8, 0x6e4a26, 0, 2.5, 0); add(P.body, 2.0, 0.3, 2.0, 0x55391c, 0, 1.5, 0);
        for (const s of [-1, 1]) { add(P.body, 0.9, 1.0, 0.9, 0x55391c, s * 0.8, 0.5, 0.4); }
        P.head = pivot(P.body, 0, 3.6, 0); eye(P.head, -0.45, 0.3, 0.91, 0xffa020, 0.35); eye(P.head, 0.45, 0.3, 0.91, 0xffa020, 0.35); add(P.head, 0.9, 0.2, 0.1, 0x2a1a0a, 0, -0.2, 0.91, { basic: true });
        for (let i = 0; i < 7; i++) add(P.body, 2 + (i % 3), 1.4, 2 + ((i + 1) % 3), i % 2 ? 0x4a9a3a : 0x2f7d2a, Math.sin(i * 2) * 1.3, 4.9 + (i % 3) * 0.5, Math.cos(i * 2) * 1.3);
        P.armL = pivot(P.body, -1.1, 3.4, 0); add(P.armL, 0.5, 2.6, 0.5, 0x6e4a26, -0.4, -1.0, 0); add(P.armL, 1.0, 0.8, 1.0, 0x4a9a3a, -0.4, -2.4, 0);
        P.armR = pivot(P.body, 1.1, 3.4, 0); add(P.armR, 0.5, 2.6, 0.5, 0x6e4a26, 0.4, -1.0, 0); add(P.armR, 1.0, 0.8, 1.0, 0x4a9a3a, 0.4, -2.4, 0);
        o.h = 6.5; o.r = 1.8; break;
      }
      case 2: { // krabbe
        P.body = pivot(g, 0, 0, 0); add(P.body, 4.2, 1.5, 3.2, 0xe0503a, 0, 1.4, 0); add(P.body, 3.4, 0.3, 2.6, 0xf08a6a, 0, 2.25, 0);
        for (const s of [-1, 1]) { add(P.body, 0.2, 1.0, 0.2, 0x111111, s * 1.0, 2.7, 1.2, { basic: true }); add(P.body, 0.5, 0.5, 0.5, 0xffffff, s * 1.0, 3.3, 1.2, { basic: true }); add(P.body, 0.25, 0.25, 0.2, 0x111111, s * 1.0, 3.3, 1.5, { basic: true }); }
        P.armL = pivot(P.body, -2.4, 1.6, 1.0); add(P.armL, 1.6, 1.2, 1.4, 0xc03a2a, 0, 0, 0.7); add(P.armL, 0.5, 0.5, 1.0, 0xf08a6a, 0.4, 0, 1.8);
        P.armR = pivot(P.body, 2.4, 1.6, 1.0); add(P.armR, 1.6, 1.2, 1.4, 0xc03a2a, 0, 0, 0.7); add(P.armR, 0.5, 0.5, 1.0, 0xf08a6a, -0.4, 0, 1.8);
        for (let i = 0; i < 3; i++) for (const s of [-1, 1]) add(P.body, 1.6, 0.25, 0.25, 0xc03a2a, s * 2.7, 0.6, -0.8 + i * 0.8);
        o.h = 3.5; o.r = 2.4; break;
      }
      case 3: { // frostjuren
        P.body = pivot(g, 0, 0, 0); add(P.body, 2.6, 3.0, 1.8, 0xcfeeff, 0, 3.0, 0); add(P.body, 2.0, 1.2, 1.4, 0x8fd8ff, 0, 1.6, 0);
        P.head = pivot(P.body, 0, 4.9, 0); add(P.head, 1.6, 1.4, 1.5, 0xe8f8ff, 0, 0.7, 0); eye(P.head, -0.4, 0.8, 0.76, 0x2a90ff, 0.3); eye(P.head, 0.4, 0.8, 0.76, 0x2a90ff, 0.3);
        for (let i = 0; i < 5; i++) add(P.head, 0.3, 0.9 + (i % 2) * 0.5, 0.3, 0x8fe0ff, -0.7 + i * 0.35, 1.7 + (i % 2) * 0.2, 0, { basic: true, op: 0.85 });
        P.armL = pivot(P.body, -1.7, 4.2, 0); add(P.armL, 0.9, 3.0, 0.9, 0xb8e4ff, 0, -1.4, 0); add(P.armL, 1.2, 0.9, 1.2, 0xe8f8ff, 0, -3.0, 0);
        P.armR = pivot(P.body, 1.7, 4.2, 0); add(P.armR, 0.9, 3.0, 0.9, 0xb8e4ff, 0, -1.4, 0); add(P.armR, 1.2, 0.9, 1.2, 0xe8f8ff, 0, -3.0, 0);
        o.h = 6.5; o.r = 1.8; break;
      }
      case 4: { // faraoen
        P.body = pivot(g, 0, 0, 0); add(P.body, 2.2, 3.2, 1.4, 0xd8b050, 0, 2.2, 0); for (let i = 0; i < 4; i++) add(P.body, 2.3, 0.2, 1.5, 0x2a6aa0, 0, 1.2 + i * 0.7, 0, { basic: false });
        P.head = pivot(P.body, 0, 4.0, 0); add(P.head, 1.3, 1.3, 1.2, 0xe8c070, 0, 0.6, 0); eye(P.head, -0.3, 0.7, 0.61, 0x40e0ff, 0.28); eye(P.head, 0.3, 0.7, 0.61, 0x40e0ff, 0.28);
        add(P.head, 1.9, 0.5, 1.5, 0x2a6aa0, 0, 1.4, 0); add(P.head, 0.5, 1.5, 1.3, 0xffd23a, 0, 1.2, 0, { basic: true }); add(P.head, 0.4, 1.2, 0.3, 0x2a6aa0, 0, 0.0, -0.8);
        P.armL = pivot(P.body, -1.5, 3.5, 0); add(P.armL, 0.7, 2.4, 0.7, 0xd8b050, 0, -1.0, 0);
        P.armR = pivot(P.body, 1.5, 3.5, 0); add(P.armR, 0.7, 2.4, 0.7, 0xd8b050, 0, -1.0, 0); add(P.armR, 0.2, 4, 0.2, 0x8a5a2a, 0.3, -2, 0.6); add(P.armR, 0.7, 0.7, 0.7, 0x40e0ff, 0.3, 0.2, 0.6, { basic: true });
        o.h = 6; o.r = 1.6; o.float = 0.6; break;
      }
      case 5: { // soppmor
        P.body = pivot(g, 0, 0, 0); add(P.body, 1.4, 3.2, 1.4, 0xece3cf, 0, 1.6, 0); P.head = pivot(P.body, 0, 3.2, 0);
        add(P.head, 5.6, 0.9, 5.6, 0xa23fc9, 0, 0.45, 0); add(P.head, 4.0, 0.9, 4.0, 0xb85ae0, 0, 1.3, 0); add(P.head, 2.2, 0.6, 2.2, 0xc880ee, 0, 1.95, 0);
        for (let i = 0; i < 6; i++) add(P.head, 0.7, 0.2, 0.7, 0x7ff0ff, Math.cos(i * 1.05) * 2.0, 0.95 + (i % 2) * 0.5, Math.sin(i * 1.05) * 2.0, { basic: true });
        eye(P.body, -0.35, 2.4, 0.71, 0x111111, 0.3); eye(P.body, 0.35, 2.4, 0.71, 0x111111, 0.3); add(P.body, 0.6, 0.12, 0.1, 0x111111, 0, 1.9, 0.71, { basic: true });
        P.armL = pivot(P.body, -0.8, 2.2, 0); add(P.armL, 0.4, 1.6, 0.4, 0xd8cdb4, -0.2, -0.6, 0); P.armR = pivot(P.body, 0.8, 2.2, 0); add(P.armR, 0.4, 1.6, 0.4, 0xd8cdb4, 0.2, -0.6, 0);
        g.add(M.glow(0xb86aff, 9, 0.3)).position.y = 3;
        o.h = 6; o.r = 2.2; break;
      }
      case 6: { // steinkjempen
        P.body = pivot(g, 0, 0, 0); add(P.body, 3.0, 3.0, 2.0, 0x80858f, 0, 3.0, 0); add(P.body, 1.0, 1.0, 0.1, 0x5affd0, 0, 3.2, 1.05, { basic: true }); add(P.body, 0.3, 1.8, 0.1, 0x5affd0, 0.9, 3.0, 1.05, { basic: true }); add(P.body, 3.4, 0.7, 2.3, 0x5a7a50, 0, 4.7, 0);
        add(P.body, 1.1, 1.6, 1.1, 0x606570, -0.8, 0.8, 0); add(P.body, 1.1, 1.6, 1.1, 0x606570, 0.8, 0.8, 0);
        P.head = pivot(P.body, 0, 4.9, 0); add(P.head, 1.5, 1.2, 1.3, 0x9a9fa8, 0, 0.6, 0); eye(P.head, -0.38, 0.7, 0.66, 0x5affd0, 0.3); eye(P.head, 0.38, 0.7, 0.66, 0x5affd0, 0.3);
        P.armL = pivot(P.body, -2.0, 4.2, 0); add(P.armL, 1.1, 3.2, 1.1, 0x707580, 0, -1.4, 0); add(P.armL, 1.5, 1.3, 1.5, 0x80858f, 0, -3.3, 0);
        P.armR = pivot(P.body, 2.0, 4.2, 0); add(P.armR, 1.1, 3.2, 1.1, 0x707580, 0, -1.4, 0); add(P.armR, 1.5, 1.3, 1.5, 0x80858f, 0, -3.3, 0);
        o.h = 6.5; o.r = 2; break;
      }
      case 7: { // lavaherren
        P.body = pivot(g, 0, 0, 0); add(P.body, 2.6, 3.2, 1.8, 0x2a1a20, 0, 3.0, 0); for (let i = 0; i < 6; i++) add(P.body, 0.2, 1.2, 0.1, 0xff8a2a, -0.9 + (i % 3) * 0.9, 2.6 + Math.floor(i / 3) * 1.0, 0.95, { basic: true });
        add(P.body, 1.0, 1.8, 1.0, 0x3a2028, -0.7, 0.9, 0); add(P.body, 1.0, 1.8, 1.0, 0x3a2028, 0.7, 0.9, 0);
        P.head = pivot(P.body, 0, 4.8, 0); add(P.head, 1.6, 1.4, 1.4, 0x4a2a30, 0, 0.7, 0); eye(P.head, -0.4, 0.8, 0.71, 0xffe04a, 0.3); eye(P.head, 0.4, 0.8, 0.71, 0xffe04a, 0.3);
        for (const s of [-1, 1]) { add(P.head, 0.4, 1.4, 0.4, 0x1a0e12, s * 0.8, 1.7, 0); add(P.head, 0.35, 0.8, 0.35, 0x1a0e12, s * 1.05, 2.5, 0); }
        add(P.head, 1.6, 0.6, 0.2, 0xff6a1a, 0, 1.6, 0, { basic: true });
        P.armL = pivot(P.body, -1.7, 4.2, 0); add(P.armL, 0.9, 3.0, 0.9, 0x3a2028, 0, -1.4, 0); add(P.armL, 1.2, 1.2, 1.2, 0xff6a1a, 0, -3.1, 0, { basic: true });
        P.armR = pivot(P.body, 1.7, 4.2, 0); add(P.armR, 0.9, 3.0, 0.9, 0x3a2028, 0, -1.4, 0); add(P.armR, 1.2, 1.2, 1.2, 0xff6a1a, 0, -3.1, 0, { basic: true });
        g.add(M.glow(0xff7a22, 8, 0.35)).position.y = 3;
        o.h = 7; o.r = 1.8; break;
      }
      default: { // Feilregneren
        P.body = pivot(g, 0, 0, 0); add(P.body, 2.2, 3.4, 1.4, 0x1a1030, 0, 3.0, 0); add(P.body, 2.8, 2.4, 0.4, 0x2a1850, 0, 2.6, -0.8); for (let i = 0; i < 6; i++) add(P.body, 0.5, 1.2 + (i % 3) * 0.4, 0.2, 0x3a1a60, -1.2 + i * 0.48, 0.9 - (i % 2) * 0.3, 0.0);
        P.head = pivot(P.body, 0, 4.9, 0); add(P.head, 1.8, 1.8, 1.7, 0x120a24, 0, 0.9, 0); add(P.head, 2.1, 0.5, 2.0, 0x1a1030, 0, 1.9, 0); add(P.head, 1.2, 0.5, 0.1, 0x000000, 0, 0.9, 0.86); eye(P.head, -0.4, 0.95, 0.9, 0xff2040, 0.3); eye(P.head, 0.4, 0.95, 0.9, 0xff2040, 0.3);
        P.armL = pivot(P.body, -1.5, 4.3, 0); add(P.armL, 0.6, 2.8, 0.6, 0x1a1030, 0, -1.2, 0); P.armR = pivot(P.body, 1.5, 4.3, 0); add(P.armR, 0.6, 2.8, 0.6, 0x1a1030, 0, -1.2, 0);
        P.sym = []; ['≠', '?', '÷', '×', '−', '%'].forEach((s, i) => { const l = M.label(s, '#ff4060', 1.4); l.userData.i = i; g.add(l); P.sym.push(l); });
        g.add(M.glow(0xff2050, 9, 0.25)).position.y = 3.5;
        o.h = 7; o.r = 2; o.float = 0.8; break;
      }
    }
    o.anim = (t, st) => {
      const amp = st && st.attack ? 1 : 0;
      P.body.position.y = (o.float ? o.float + Math.sin(t * 1.5) * 0.35 : Math.sin(t * 2) * 0.05) + (k === 0 ? 0 : 0);
      if (k === 0) { const s = 1 + Math.sin(t * 2.5) * 0.06; P.body.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s)); }
      if (P.armL) { P.armL.rotation.z = Math.sin(t * 1.4) * 0.12 + 0.1; P.armR.rotation.z = -Math.sin(t * 1.4 + 1) * 0.12 - 0.1; P.armL.rotation.x = P.armR.rotation.x = (st && st.attack) ? -1.8 * Math.sin(Math.min(1, st.attack) * Math.PI) : Math.sin(t * 1.1) * 0.08; }
      if (P.head) P.head.rotation.y = Math.sin(t * 0.8) * 0.2;
      if (P.sym) P.sym.forEach((l, i) => { const a = t * 0.9 + i * 1.05; l.position.set(Math.cos(a) * 3.5, 3 + Math.sin(a * 1.7) * 1.2 + (o.float || 0), Math.sin(a) * 3.5); });
    };
    g.traverse(m => { if (m.isMesh && m.material.emissive) { /* flash støtte */ } });
    return o;
  };
  // blink ved treff: klon materialer en gang
  M.flash = (g, amt) => {
    if (!g.userData._fl) { g.userData._fl = []; g.traverse(m => { if (m.isMesh && m.material && m.material.emissive) { m.material = m.material.clone(); g.userData._fl.push(m.material); } }); }
    for (const mm of g.userData._fl) mm.emissive.setRGB(amt, amt * 0.15, amt * 0.15);
  };
})();
