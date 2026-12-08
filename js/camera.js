/* Tredjepersonskamera med kollisjon, filmatiske baner og risting */
(function () {
  'use strict';
  const TR = window.TR, World = TR.World;
  const Cam = TR.Cam = { cam: null, yaw: 0, pitch: 0.35, dist: 5.2, cur: 5.2, mode: 'follow', shake: 0, t: 0, fov: 70, fly: null, orbit: { a: 0, r: 7, h: 2.4, speed: 0.12 }, focus: new THREE.Vector3(), title: { a: 0 } };
  const T = new THREE.Vector3(), pos = new THREE.Vector3();
  Cam.init = (aspect) => { Cam.cam = new THREE.PerspectiveCamera(70, aspect, 0.1, 700); Cam.cam.rotation.order = 'YXZ'; };
  Cam.addShake = (a) => { Cam.shake = Math.min(1.2, Cam.shake + a); };
  Cam.flyTo = (o) => { Cam.fly = Object.assign({ t: 0, dur: 3 }, o); Cam.mode = 'fly'; };
  Cam.startOrbit = (focus, r, h, speed) => { Cam.mode = 'orbit'; Cam.focus.copy(focus); Cam.orbit.r = r || 7; Cam.orbit.h = h || 2.4; Cam.orbit.speed = speed == null ? 0.12 : speed; Cam.orbit.a = Cam.yaw + Math.PI; };
  Cam.follow = () => { Cam.mode = 'follow'; Cam.fly = null; };
  Cam.look = (dx, dy, dt, sens) => {
    Cam.yaw -= dx * 0.0026 * sens; Cam.pitch += dy * 0.0024 * sens;
    Cam.yaw += TR.Input.turn() * dt * 2.2; Cam.pitch += TR.Input.pitchKeys() * dt * 1.3;
    Cam.pitch = TR.clamp(Cam.pitch, -0.55, 1.35);
  };
  const ease = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  Cam.update = (dt, P) => {
    Cam.t += dt; const cam = Cam.cam;
    let tf = 70;
    if (Cam.mode === 'follow') {
      T.set(P.x, P.y + 1.55, P.z);
      const cp = Math.cos(Cam.pitch), sp = Math.sin(Cam.pitch);
      const dx = -Math.sin(Cam.yaw) * cp, dy = -sp, dz = -Math.cos(Cam.yaw) * cp;
      let want = Cam.dist; const hit = World.raycast(T.x, T.y, T.z, -dx, -dy, -dz, want + 0.4);
      if (hit) want = Math.max(0.7, hit.dist - 0.35);
      if (want < Cam.cur) Cam.cur = want; else Cam.cur += (want - Cam.cur) * Math.min(1, dt * 3);
      pos.set(T.x - dx * Cam.cur, T.y - dy * Cam.cur, T.z - dz * Cam.cur);
      cam.position.copy(pos); cam.lookAt(T.x + dx * 4 * 0.0, T.y + 0.1, T.z);
      cam.lookAt(T.x, T.y + 0.1, T.z);
      if (P.sprinting) tf = 76;
    } else if (Cam.mode === 'orbit') {
      Cam.orbit.a += Cam.orbit.speed * dt; const o = Cam.orbit;
      pos.set(Cam.focus.x + Math.sin(o.a) * o.r, Cam.focus.y + o.h, Cam.focus.z + Math.cos(o.a) * o.r);
      const hit = World.raycast(Cam.focus.x, Cam.focus.y, Cam.focus.z, pos.x - Cam.focus.x, pos.y - Cam.focus.y, pos.z - Cam.focus.z, 1);
      if (hit) { const k = Math.max(0.2, hit.dist - 0.1) / Math.hypot(pos.x - Cam.focus.x, pos.y - Cam.focus.y, pos.z - Cam.focus.z); pos.set(Cam.focus.x + (pos.x - Cam.focus.x) * k, Cam.focus.y + (pos.y - Cam.focus.y) * k, Cam.focus.z + (pos.z - Cam.focus.z) * k); }
      cam.position.lerp(pos, Math.min(1, dt * 3)); cam.lookAt(Cam.focus);
    } else if (Cam.mode === 'fly' && Cam.fly) {
      const f = Cam.fly; f.t += dt; const k = ease(Math.min(1, f.t / f.dur));
      cam.position.set(TR.lerp(f.from.x, f.to.x, k), TR.lerp(f.from.y, f.to.y, k), TR.lerp(f.from.z, f.to.z, k));
      const l = f.lookTo || f.lookFrom, lf = f.lookFrom;
      cam.lookAt(TR.lerp(lf.x, l.x, k), TR.lerp(lf.y, l.y, k), TR.lerp(lf.z, l.z, k));
      if (f.t >= f.dur) { const cb = f.onDone; Cam.fly = null; if (cb) cb(); }
    } else if (Cam.mode === 'title') {
      Cam.title.a += dt * 0.05; const a = Cam.title.a, c = World.C;
      cam.position.set(c + Math.cos(a) * 62, 50 + Math.sin(a * 2) * 6, c + Math.sin(a) * 62); cam.lookAt(c + Math.cos(a + 0.6) * 15, 22, c + Math.sin(a + 0.6) * 15);
    }
    if (Cam.shake > 0.01) { const s = Cam.shake * 0.35; cam.position.x += (Math.random() - 0.5) * s; cam.position.y += (Math.random() - 0.5) * s; cam.position.z += (Math.random() - 0.5) * s; Cam.shake *= Math.pow(0.02, dt); }
    if (Math.abs(cam.fov - tf) > 0.1) { cam.fov += (tf - cam.fov) * Math.min(1, dt * 6); cam.updateProjectionMatrix(); }
  };
  Cam.dirXZ = () => ({ x: -Math.sin(Cam.yaw), z: -Math.cos(Cam.yaw) });
  Cam.aimDir = () => { const cp = Math.cos(Cam.pitch); return { x: -Math.sin(Cam.yaw) * cp, y: -Math.sin(Cam.pitch), z: -Math.cos(Cam.yaw) * cp }; };
})();
