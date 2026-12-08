/* Spillerfigur: bevegelse, kollisjon (AABB mot blokker), animasjon */
(function () {
  'use strict';
  const TR = window.TR, World = TR.World, B = TR.B, D = TR.BLOCKS;
  const HW = 0.3, PH = 1.8;
  const P = TR.Player = { x: 128, y: 40, z: 128, vx: 0, vy: 0, vz: 0, facing: 0, onGround: false, inWater: false, inLava: false, mesh: null, swing: 0, stepDist: 0, moving: false, gliding: false, sprinting: false, lavaT: 0, coyote: 0, camBob: 0, lastBarrier: 0 };
  P.init = (scene) => { P.mesh = TR.M.player(); scene.add(P.mesh); P.parts = P.mesh.userData.p; };
  P.place = (x, y, z) => { P.x = x; P.y = y; P.z = z; P.vx = P.vy = P.vz = 0; };
  function collides(x, y, z) {
    const x0 = Math.floor(x - HW), x1 = Math.floor(x + HW - 1e-4), z0 = Math.floor(z - HW), z1 = Math.floor(z + HW - 1e-4), y0 = Math.floor(y), y1 = Math.floor(y + PH - 1e-4);
    for (let yy = y0; yy <= y1; yy++) for (let zz = z0; zz <= z1; zz++) for (let xx = x0; xx <= x1; xx++) if (World.solid(xx, yy, zz)) return true;
    if (World.isLocked(x - HW, z - HW) || World.isLocked(x + HW, z - HW) || World.isLocked(x - HW, z + HW) || World.isLocked(x + HW, z + HW)) { P.hitBarrier = true; return true; }
    if (x < 1 || z < 1 || x > World.W - 1 || z > World.W - 1) return true;
    return false;
  }
  P.collides = collides;
  P.blocksAt = (x, y, z) => { // blokk-AABB mot spiller (for plassering)
    return !(x + 1 <= P.x - HW || x >= P.x + HW || z + 1 <= P.z - HW || z >= P.z + HW || y + 1 <= P.y || y >= P.y + PH);
  };
  P.startSwing = () => { if (P.swing <= 0) P.swing = 0.01; };
  P.update = (dt, c) => {
    const G = TR.G, eq = G.equip;
    const sy = Math.sin(c.yaw), cy = Math.cos(c.yaw);
    const wx = -sy * c.mz + cy * c.mx, wz = -cy * c.mz - sy * c.mx;
    const inp = Math.hypot(c.mx, c.mz);
    const kraft = G.streak >= 5;
    P.inWater = World.get(Math.floor(P.x), Math.floor(P.y + 0.5), Math.floor(P.z)) === B.VANN;
    const feetB = World.get(Math.floor(P.x), Math.floor(P.y + 0.1), Math.floor(P.z)), midB = World.get(Math.floor(P.x), Math.floor(P.y + 0.9), Math.floor(P.z));
    P.inLava = feetB === B.LAVA || midB === B.LAVA;
    P.sprinting = !!c.sprint && inp > 0.1;
    let speed = 4.2 * (P.sprinting ? 1.6 : 1) * (eq.boots ? 1.25 : 1) * (kraft ? 1.15 : 1);
    if (P.inWater) speed *= 0.6; if (P.inLava) speed *= 0.4;
    P.gliding = !P.onGround && eq.glider && c.jumpHeld && P.vy < -0.5 && !P.inWater;
    if (P.gliding) speed *= 1.35;
    const acc = Math.min(1, dt * (P.onGround ? 14 : 4.5));
    P.vx += (wx * speed - P.vx) * acc; P.vz += (wz * speed - P.vz) * acc;
    // hopp
    if (P.onGround) P.coyote = 0.12; else P.coyote -= dt;
    if (c.jump && P.coyote > 0 && !P.inWater) { const h = eq.jumpBoots ? 3.5 : 1.3; P.vy = Math.sqrt(2 * 26 * h); P.onGround = false; P.coyote = 0; TR.emit('jump'); }
    else if (c.jumpHeld && P.inWater) P.vy = Math.min(P.vy + 40 * dt, 4);
    // tyngdekraft
    if (P.inWater) { P.vy -= 12 * dt; P.vy = Math.max(P.vy, -3); P.vy *= (1 - dt * 1.5); }
    else if (P.inLava) { P.vy -= 8 * dt; P.vy = Math.max(P.vy, -2); }
    else P.vy -= 26 * dt;
    if (P.gliding) P.vy = Math.max(P.vy, -2.1);
    if (P.vy < -40) P.vy = -40;
    // horisontal bevegelse i små steg
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(P.vx), Math.abs(P.vz)) * dt / 0.2));
    const sdt = dt / steps; P.hitBarrier = false; const ox = P.x, oz = P.z;
    for (let s = 0; s < steps; s++) {
      let nx = P.x + P.vx * sdt;
      if (collides(nx, P.y, P.z)) { if (P.onGround && !collides(nx, P.y + 1.01, P.z) && Math.abs(P.vx) > 0.5) { P.y = Math.floor(P.y) + 1.001; P.x = nx; } else { P.vx = 0; } } else P.x = nx;
      let nz = P.z + P.vz * sdt;
      if (collides(P.x, P.y, nz)) { if (P.onGround && !collides(P.x, P.y + 1.01, nz) && Math.abs(P.vz) > 0.5) { P.y = Math.floor(P.y) + 1.001; P.z = nz; } else { P.vz = 0; } } else P.z = nz;
    }
    if (P.hitBarrier && performance.now() - P.lastBarrier > 4000) { P.lastBarrier = performance.now(); TR.emit('barrier', World.sectorAt(P.x + P.vx * 0.3, P.z + P.vz * 0.3)); }
    // vertikal
    const vsteps = Math.max(1, Math.ceil(Math.abs(P.vy) * dt / 0.3)); const vdt = dt / vsteps; const wasGround = P.onGround; P.onGround = false;
    for (let s = 0; s < vsteps; s++) {
      const ny = P.y + P.vy * vdt;
      if (collides(P.x, ny, P.z)) {
        if (P.vy < 0) { P.y = Math.floor(ny) + 1; P.onGround = true; if (P.vy < -12 && !wasGround) TR.emit('land', -P.vy); }
        else { P.y = Math.floor(ny + PH) - PH - 0.001; }
        P.vy = 0; break;
      } else P.y = ny;
    }
    if (P.y < -10) { P.y = 60; }
    // lava
    if (P.inLava) { P.lavaT -= dt; if (P.lavaT <= 0) { P.lavaT = 0.8; TR.emit('lava'); P.vy = 7; } }
    // fottrinn
    const hs = Math.hypot(P.x - ox, P.z - oz); P.moving = hs / dt > 0.8;
    if (P.onGround && P.moving) { P.stepDist += hs; if (P.stepDist > (P.sprinting ? 1.6 : 2.2)) { P.stepDist = 0; const b = World.get(Math.floor(P.x), Math.floor(P.y - 0.2), Math.floor(P.z)); TR.emit('step', b); } }
    if (P.inWater && P.moving) { P.stepDist += hs; if (P.stepDist > 2) { P.stepDist = 0; TR.emit('step', B.VANN); } }
    // modell
    const m = P.mesh, pt = P.parts;
    if (inp > 0.1) { const tgt = Math.atan2(wx, wz); let d = tgt - P.facing; d = Math.atan2(Math.sin(d), Math.cos(d)); P.facing += d * Math.min(1, dt * 14); }
    m.position.set(P.x, P.y, P.z); m.rotation.y = P.facing;
    P.camBob += hs * 2.6; const sw = P.moving ? Math.sin(P.camBob * 1.4) * (P.sprinting ? 0.95 : 0.7) : 0;
    pt.legL.rotation.x = sw; pt.legR.rotation.x = -sw; pt.armL.rotation.x = -sw * 0.8; pt.armR.rotation.x = sw * 0.8;
    pt.head.rotation.y *= 0.9;
    if (P.swing > 0) { P.swing += dt * 3.4; const t = P.swing; if (t >= 1) P.swing = 0; else { pt.armR.rotation.x = -2.6 + Math.sin(t * Math.PI) * 2.8 * (t < 0.5 ? 1 : 1) - t * 0.2; pt.armR.rotation.z = -0.3 * Math.sin(t * Math.PI); } } else pt.armR.rotation.z = 0;
    pt.sword.rotation.x = P.swing > 0 ? 2.6 : 1.3;
    if (!P.onGround && !P.inWater) { pt.legL.rotation.x = 0.5; pt.legR.rotation.x = -0.4; if (!P.swing) { pt.armL.rotation.x = -1.2; pt.armR.rotation.x = -1.2; } }
    pt.glider.visible = P.gliding; pt.shield.visible = !!eq.shield; pt.boots.forEach(b => b.visible = !!eq.boots || !!eq.jumpBoots);
    pt.aura.visible = kraft; if (kraft) { pt.aura.children[0].position.y = 0.3 + Math.sin(performance.now() * 0.004) * 0.15; pt.aura.rotation.y += dt * 2; pt.aura.children[1].position.y = 0.8 + Math.cos(performance.now() * 0.004) * 0.15; }
    const glowing = G.streak >= 3; pt.blade.material.emissive.setRGB(glowing ? 0.2 + 0.2 * Math.sin(performance.now() * 0.01) : 0, glowing ? 0.9 : 0, glowing ? 1 : 0);
    pt.blade.material.color.setHex([0xb8c4cc, 0xd8e4ee, 0xe8d8a0, 0xa0f0ff, 0xffd870][Math.min(4, (eq.sword || 1) - 1)]);
    P.fall = !P.onGround;
  };
  P.eye = () => ({ x: P.x, y: P.y + 1.6, z: P.z });
})();
