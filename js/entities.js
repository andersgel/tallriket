/* Entiteter: partikler, plukkbare ting, mobs, Pixel, flytende tekst */
(function () {
  'use strict';
  const TR = window.TR, World = TR.World, B = TR.B, D = TR.BLOCKS;
  const Ent = TR.Ent = { mobs: [], pickups: [], maxMobs: 7, spawnT: 0, time: 0 };
  let scene;
  // ---------- voxelpartikler ----------
  const MAXP = 700; let inst, parts = [], dummy = new THREE.Object3D(), pcol = new THREE.Color();
  Ent.init = (sc) => {
    scene = sc;
    inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), MAXP);
    inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage); inst.frustumCulled = false; inst.count = 0; inst.setColorAt(0, pcol.set(0xffffff)); scene.add(inst);
    for (let i = 0; i < MAXP; i++) parts.push({ life: 0 });
    Ent.pixel = new Pixel();
  };
  Ent.burst = (x, y, z, color, n, speed, size, life, grav, up) => {
    let k = 0; const c = new THREE.Color(color);
    for (const p of parts) {
      if (p.life > 0) continue; if (k++ >= n) break;
      const a = Math.random() * 6.283, e = Math.random() * 1.2 - 0.2, s = speed * (0.3 + Math.random() * 0.9);
      p.x = x + (Math.random() - 0.5) * 0.4; p.y = y + (Math.random() - 0.5) * 0.4; p.z = z + (Math.random() - 0.5) * 0.4;
      p.vx = Math.cos(a) * Math.cos(e) * s; p.vz = Math.sin(a) * Math.cos(e) * s; p.vy = Math.sin(e) * s + (up || 0);
      p.size = size * (0.5 + Math.random() * 0.8); p.life = p.max = life * (0.6 + Math.random() * 0.6); p.g = grav == null ? 14 : grav;
      p.r = c.r * (0.8 + Math.random() * 0.4); p.gc = c.g * (0.8 + Math.random() * 0.4); p.b = c.b * (0.8 + Math.random() * 0.4); p.rot = Math.random() * 6;
    }
  };
  Ent.blockBurst = (x, y, z, id, n) => { const col = TR.blockColor(id); Ent.burst(x + 0.5, y + 0.5, z + 0.5, col, n || 10, 3.2, 0.14, 0.8, 14); };
  function updateParts(dt) {
    let n = 0;
    for (const p of parts) {
      if (p.life <= 0) continue;
      p.life -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.g > 0 && World.solid(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z))) { p.y = Math.floor(p.y) + 1.02; p.vy *= -0.3; p.vx *= 0.6; p.vz *= 0.6; }
      const s = p.size * Math.min(1, p.life / p.max * 2);
      dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(p.rot + p.life * 3, p.rot, 0); dummy.scale.set(s, s, s); dummy.updateMatrix();
      inst.setMatrixAt(n, dummy.matrix); pcol.setRGB(p.r, p.gc, p.b); inst.setColorAt(n, pcol); n++;
    }
    inst.count = n; inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  }
  // ---------- flytende tekst ----------
  const floats = [];
  Ent.floatText = (x, y, z, text, cls) => { const e = TR.el('div', 'dmg ' + (cls || ''), text); TR.$('fx').appendChild(e); floats.push({ e, x, y, z, t: 0 }); };
  const tv = new THREE.Vector3();
  function updateFloats(dt, cam) {
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i]; f.t += dt; f.y += dt * 1.2; tv.set(f.x, f.y, f.z).project(cam);
      if (f.t > 1.3 || tv.z > 1) { f.e.remove(); floats.splice(i, 1); continue; }
      f.e.style.left = ((tv.x * 0.5 + 0.5) * innerWidth) + 'px'; f.e.style.top = ((-tv.y * 0.5 + 0.5) * innerHeight) + 'px'; f.e.style.opacity = Math.min(1, 2.2 - f.t * 1.5);
    }
  }
  // ---------- plukkbare ting ----------
  const gemGeo = new THREE.OctahedronGeometry(0.17), gemMat = new THREE.MeshBasicMaterial({ color: 0x66f0ff });
  Ent.drop = (x, y, z, type, item, amount, burst) => {
    let mesh;
    if (type === 'gem') { mesh = new THREE.Mesh(gemGeo, gemMat); mesh.scale.set(0.8, 1.3, 0.8); }
    else if (type === 'heart') { mesh = new THREE.Group(); mesh.add(TR.M.box(0.16, 0.16, 0.12, 0xff3a5a, -0.08, 0.05, 0, { basic: true }), TR.M.box(0.16, 0.16, 0.12, 0xff3a5a, 0.08, 0.05, 0, { basic: true }), TR.M.box(0.2, 0.14, 0.12, 0xff3a5a, 0, -0.06, 0, { basic: true })); }
    else { mesh = TR.M.box(0.28, 0.28, 0.28, parseInt((new THREE.Color(item === 'jern' ? '#d8d0c8' : item === 'tallstein' ? '#35e6b4' : (TR.ITEM_BLOCK[item] ? TR.blockColor(TR.ITEM_BLOCK[item]) : '#888'))).getHex()), 0, 0, 0, { basic: true }); }
    mesh.position.set(x, y, z); scene.add(mesh);
    const a = Math.random() * 6.28, s = burst ? 2 + Math.random() * 2 : 0.5;
    Ent.pickups.push({ mesh, type, item, amount: amount || 1, x, y, z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: burst ? 4 + Math.random() * 3 : 2, age: 0, ground: false });
  };
  function updatePickups(dt, P) {
    for (let i = Ent.pickups.length - 1; i >= 0; i--) {
      const p = Ent.pickups[i]; p.age += dt;
      const dx = P.x - p.x, dy = P.y + 0.9 - p.y, dz = P.z - p.z, d = Math.hypot(dx, dy, dz);
      if (p.age > 0.6 && d < 3.2) { const k = Math.min(1, dt * 9); p.x += dx * k; p.y += dy * k; p.z += dz * k; p.ground = false; p.vy = 0; p.vx = p.vz = 0; }
      else {
        p.vy -= 16 * dt; p.x += p.vx * dt; p.z += p.vz * dt; const ny = p.y + p.vy * dt;
        const gy = World.topSolid(p.x, p.z, p.y + 0.5) + 1.25;
        if (ny < gy) { p.y = gy; p.vy = 0; p.vx *= 0.8; p.vz *= 0.8; p.ground = true; } else p.y = ny;
        if (p.ground) p.y = gy + Math.sin(Ent.time * 3 + i) * 0.08;
      }
      p.mesh.position.set(p.x, p.y, p.z); p.mesh.rotation.y += dt * 2.5;
      if (d < 0.9 && p.age > 0.35) { TR.Game.collect(p); scene.remove(p.mesh); Ent.pickups.splice(i, 1); }
      else if (p.age > 120) { scene.remove(p.mesh); Ent.pickups.splice(i, 1); }
    }
  }
  // ---------- mobs ----------
  function groundAt(x, z, y) { const gy = World.topSolid(x, z, y + 2.5); return gy + 1; }
  function walkable(x, z) {
    const gy = World.topSolid(x, z, 63); const b = World.get(Math.floor(x), gy + 1, Math.floor(z)); const t = World.get(Math.floor(x), gy, Math.floor(z));
    if (World.sectorAt(x, z) < 0) return false;
    for (const c of World.camps) if (Math.abs(c.x - x) < 11 && Math.abs(c.z - z) < 11) return false;
    for (const c of World.arenas) if (Math.abs(c.x - x) < 16 && Math.abs(c.z - z) < 16) return false;
    return !D[b].fluid && !D[t].fluid && !World.isLocked(x, z) && !D[b].solid;
  }
  Ent.spawnMob = (type, x, z, k) => {
    const def = TR.M.mob(type); const gy = World.topSolid(x, z, 63) + 1;
    const mob = { type, def, g: def.g, x, y: gy, z, k, yaw: Math.random() * 6.28, speed: 1.1 + Math.random() * 0.5, wt: 0, wdir: Math.random() * 6.28, t: Math.random() * 10, cool: 0, moving: false, dead: false, shrink: 0 };
    mob.g.position.set(x, gy, z); scene.add(mob.g); Ent.mobs.push(mob); return mob;
  };
  Ent.removeMob = (m) => { scene.remove(m.g); const i = Ent.mobs.indexOf(m); if (i >= 0) Ent.mobs.splice(i, 1); };
  Ent.clearMobs = () => { for (const m of Ent.mobs.slice()) Ent.removeMob(m); };
  function trySpawn(P) {
    const G = TR.G; const maxN = Ent.maxMobs + (TR.Env.night > 0.5 ? 2 : 0);
    if (Ent.mobs.length >= maxN) return;
    for (let t = 0; t < 8; t++) {
      const a = Math.random() * 6.283, r = 16 + Math.random() * 16; const x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
      if (x < 4 || z < 4 || x > World.W - 4 || z > World.W - 4) continue;
      const k = World.sectorAt(x, z); if (k < 0 || World.locked[k]) continue;
      let near = false; for (const c of World.camps) if (Math.hypot(c.x - x, c.z - z) < 14) near = true; for (const c of World.arenas) if (Math.hypot(c.x - x, c.z - z) < 17) near = true;
      if (near || !walkable(x, z)) continue;
      const gy = World.topSolid(x, z, 63); if (gy + 1 < World.SEA) continue;
      const types = TR.M.MOB_BY_BIOME[k]; Ent.spawnMob(types[Math.floor(Math.random() * types.length)], x, z, k); return;
    }
  }
  Ent.update = (dt, P, active) => {
    Ent.time += dt; updateParts(dt); updatePickups(dt, P); Ent.pixel.update(dt, P);
    if (!active) { for (const m of Ent.mobs) m.def.anim && m.def.anim(Ent.time + m.t, dt, false); return; }
    Ent.spawnT -= dt; if (Ent.spawnT <= 0) { Ent.spawnT = 1.6; trySpawn(P); }
    for (let i = Ent.mobs.length - 1; i >= 0; i--) {
      const m = Ent.mobs[i], dx = P.x - m.x, dz = P.z - m.z, d = Math.hypot(dx, dz);
      if (d > 48 || World.isLocked(m.x, m.z)) { Ent.removeMob(m); continue; }
      m.cool -= dt; m.t += dt;
      const aggressive = d < 13 && m.cool <= 0 && Math.abs(P.y - m.y) < 4;
      let ang = m.yaw, sp = 0;
      if (aggressive) { ang = Math.atan2(dx, dz); sp = m.speed * 1.9; m.yaw += Math.atan2(Math.sin(ang - m.yaw), Math.cos(ang - m.yaw)) * Math.min(1, dt * 6); }
      else { m.wt -= dt; if (m.wt <= 0) { m.wt = 1.5 + Math.random() * 3; m.idle = Math.random() < 0.35; m.wdir = m.yaw + (Math.random() - 0.5) * 2.4; } if (!m.idle) { m.yaw += Math.atan2(Math.sin(m.wdir - m.yaw), Math.cos(m.wdir - m.yaw)) * Math.min(1, dt * 3); sp = m.speed * 0.6; } }
      m.moving = sp > 0.1;
      if (m.moving) {
        const nx = m.x + Math.sin(m.yaw) * sp * dt, nz = m.z + Math.cos(m.yaw) * sp * dt;
        const gy = groundAt(nx, nz, m.y);
        if (gy - m.y <= 1.1 && walkable(nx, nz)) { m.x = nx; m.z = nz; } else { m.wt = 0; m.yaw += 1.5; }
      }
      const gy = groundAt(m.x, m.z, m.y); m.y += (gy - m.y) * Math.min(1, dt * 10);
      const fl = m.def.float ? m.def.float + Math.sin(m.t * 2) * 0.15 : 0;
      m.g.position.set(m.x, m.y + fl, m.z); m.g.rotation.y = m.yaw;
      m.def.anim && m.def.anim(m.t, dt, m.moving);
      if (m.flash > 0) { m.flash -= dt; TR.M.flash(m.g, Math.max(0, m.flash * 2)); }
      if (d < m.def.r + 0.45 && Math.abs(P.y - m.y) < 1.6 && m.cool <= 0 && TR.Game.canEncounter()) TR.Game.encounter(m);
    }
  };
  Ent.mobInCone = (P, yaw, range) => {
    let best = null, bd = 1e9; const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    for (const m of Ent.mobs) { const dx = m.x - P.x, dz = m.z - P.z, d = Math.hypot(dx, dz) - m.def.r; if (d > range || Math.abs(m.y - P.y) > 2.5) continue; const dot = (dx * fx + dz * fz) / (Math.hypot(dx, dz) || 1); if (dot > 0.3 && d < bd) { bd = d; best = m; } }
    return best;
  };
  // ---------- Pixel ----------
  function Pixel() {
    this.g = TR.M.pixel(); scene.add(this.g); this.t = 0; this.p = new THREE.Vector3(128, 30, 128);
  }
  Pixel.prototype.update = function (dt, P) {
    this.t += dt; const cy = TR.Cam.yaw;
    const rx = Math.cos(cy), rz = -Math.sin(cy), fx = -Math.sin(cy), fz = -Math.cos(cy);
    const tx = P.x + rx * 1.0 - fx * 0.4, tz = P.z + rz * 1.0 - fz * 0.4, ty = P.y + 2.2 + Math.sin(this.t * 2.2) * 0.18;
    if (this.fixed) { this.p.lerp(this.fixed, Math.min(1, dt * 3)); } else { const k = Math.min(1, dt * 3.2); this.p.x += (tx - this.p.x) * k; this.p.y += (ty - this.p.y) * k; this.p.z += (tz - this.p.z) * k; }
    this.g.position.copy(this.p); this.g.rotation.y = Math.atan2(P.x - this.p.x, P.z - this.p.z) * 0.6 + Math.sin(this.t) * 0.2; this.g.rotation.x = Math.sin(this.t * 1.7) * 0.1;
    if (Math.random() < dt * 8) Ent.burst(this.p.x, this.p.y - 0.15, this.p.z, 0x8ef4ff, 1, 0.4, 0.05, 0.6, -0.5);
  };
  Ent.tick = (dt, cam) => updateFloats(dt, cam);
})();
