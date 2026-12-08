/* Verden: data, terreng, biomer, strukturer */
(function () {
  'use strict';
  const TR = window.TR, B = TR.B, D = TR.BLOCKS;
  const W = 256, H = 64, SEA = 18, LAVAY = 19, C = 128, HUBR = 30;
  const PI4 = Math.PI / 4;
  const World = TR.World = { W, H, SEA, LAVAY, C, HUBR, data: null, ready: false, edits: new Map(), sources: [], F: null, locked: [true, true, true, true, true, true, true, true] };
  let N, seed = 1337;
  let secMap, colMax, pathMask, tintMap, zoneMask;
  World.idx = (x, y, z) => (y * W + z) * W + x;

  // ---------- sektorer ----------
  function warpAt(x, z, r) { return (N.n2(x * 0.02 + 50, z * 0.02 + 50) - 0.5) * 0.55 * TR.smooth(30, 70, r); }
  function angleFor(target, r) { let th = target; for (let i = 0; i < 6; i++) { const x = C + 0.5 + r * Math.cos(th), z = C + 0.5 + r * Math.sin(th); th = target - warpAt(x, z, r); } return th; }
  World.angleFor = (t, r) => angleFor(t, r);
  const TAU = Math.PI * 2;
  function rawSector(x, z, out) {
    const dx = x - C + 0.5, dz = z - C + 0.5, r = Math.sqrt(dx * dx + dz * dz);
    let a = Math.atan2(dz, dx) + warpAt(x, z, r); a = ((a % TAU) + TAU) % TAU;
    const k = a / PI4; const s = Math.floor(k) % 8; out.s = s; out.f = k - Math.floor(k); out.r = r; return out;
  }
  World.sectorAt = (x, z) => { x = Math.floor(x); z = Math.floor(z); if (x < 0 || z < 0 || x >= W || z >= W) return -1; return secMap ? secMap[z * W + x] : -1; };
  World.isLocked = (x, z) => { const s = World.sectorAt(x, z); return s >= 0 && World.locked[s]; };

  // ---------- høyder ----------
  const tmp = { s: 0, f: 0, r: 0 };
  function sectorH(k, x, z, r, lo, mid, hi, rg) {
    switch (k) {
      case 0: return 22 + (mid - 0.5) * 8 + (hi - 0.5) * 1.2;
      case 1: return 23 + (mid - 0.5) * 11 + (lo - 0.5) * 7;
      case 2: return 25 - (r - 30) * 0.105 + (hi - 0.5) * 1.5 + (mid - 0.5) * 3;
      case 3: return 24 + (mid - 0.5) * 11 + rg * 4;
      case 4: return 23 + rg * 9 + (hi - 0.5) * 1.5;
      case 5: return 23 + (mid - 0.5) * 9 + (lo - 0.5) * 7;
      case 6: return 26 + (r - 30) * 0.2 + rg * 18 * TR.smooth(30, 60, r) + (mid - 0.5) * 7;
      default: return 22 + (mid - 0.5) * 11 + rg * 4;
    }
  }
  const info = { h: 0, s: 0, ss: 0, wb: 0 };
  function colInfo(x, z) {
    rawSector(x, z, tmp);
    const r = tmp.r, k = tmp.s, f = tmp.f;
    const lo = N.fbm(x * 0.011, z * 0.011, 3), mid = N.fbm(x * 0.03 + 7, z * 0.03 + 7, 3), hi = N.n2(x * 0.12, z * 0.12), rg = N.ridge(x * 0.02 + 3, z * 0.02 + 3, 3);
    let other = k, wb = 0; const bw = 0.12;
    if (f < bw) { other = (k + 7) % 8; wb = 0.5 * (1 - f / bw); } else if (f > 1 - bw) { other = (k + 1) % 8; wb = 0.5 * (1 - (1 - f) / bw); }
    let h = sectorH(k, x, z, r, lo, mid, hi, rg);
    if (wb > 0) h = TR.lerp(h, sectorH(other, x, z, r, lo, mid, hi, rg), wb);
    info.h = h; info.s = k; info.ss = (wb > 0 && wb + (hi - 0.5) * 0.35 > 0.25) ? other : k; info.wb = wb; info.r = r;
    return info;
  }

  // ---------- skriv-hjelpere ----------
  function inb(x, y, z) { return x >= 0 && z >= 0 && y >= 0 && x < W && z < W && y < H; }
  function put(x, y, z, id) {
    if (!inb(x, y, z)) return;
    World.data[(y * W + z) * W + x] = id;
    if (id === B.LYKT || id === B.KRYSTALL) World.sources.push({ x, y, z, L: id === B.LYKT ? 1 : 1.1 });
  }
  function putIfAir(x, y, z, id) { if (inb(x, y, z) && World.data[(y * W + z) * W + x] === 0) put(x, y, z, id); }
  function getRaw(x, y, z) { return inb(x, y, z) ? World.data[(y * W + z) * W + x] : 0; }
  function topY(x, z) { for (let y = H - 1; y >= 0; y--) { const b = World.data[(y * W + z) * W + x]; if (b && D[b].solid) return y; } return 0; }
  function clearBox(x0, y0, z0, x1, y1, z1) { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (inb(x, y, z)) World.data[(y * W + z) * W + x] = 0; }

  // ---------- generering ----------
  World.generate = function (s) {
    seed = s || 1337; N = TR.Noise(seed);
    World.data = new Uint8Array(W * W * H); World.sources = [];
    secMap = new Int8Array(W * W); colMax = new Uint8Array(W * W); pathMask = new Uint8Array(W * W); zoneMask = new Uint8Array(W * W);
    const data = World.data;
    // soner (flate områder)
    const zones = [{ x: C, z: C, r: 23, h: 22, kind: 'hub' }];
    const camps = [], arenas = [];
    for (let k = 0; k < 8; k++) {
      const ca = angleFor((k + 0.5) * PI4, 50), aa = angleFor((k + 0.5) * PI4, 106);
      const cx = Math.round(C + 0.5 + 50 * Math.cos(ca)), cz = Math.round(C + 0.5 + 50 * Math.sin(ca));
      const ax = Math.round(C + 0.5 + 106 * Math.cos(aa)), az = Math.round(C + 0.5 + 106 * Math.sin(aa));
      const ch = Math.max(Math.round(colInfo(cx, cz).h), SEA + 3), ah = Math.max(Math.round(colInfo(ax, az).h), k === 7 ? LAVAY + 2 : SEA + 3);
      const camp = { k, x: cx, z: cz, y: ch }, arena = { k, x: ax, z: az, y: ah };
      camps.push(camp); arenas.push(arena);
      zones.push({ x: cx, z: cz, r: 9, h: ch, kind: 'camp' }, { x: ax, z: az, r: 14, h: ah, kind: 'arena' });
    }
    const hh = new Int16Array(W * W);
    const ssArr = new Int8Array(W * W);
    for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) {
      const ci = colInfo(x, z); let h = ci.h;
      for (const zn of zones) {
        const d = Math.hypot(x - zn.x, z - zn.z);
        if (d < zn.r + 7) { const t = TR.smooth(zn.r, zn.r + 7, d); h = TR.lerp(zn.h, h, t); if (d < zn.r + 3) zoneMask[z * W + x] = 1; }
      }
      const e = Math.min(x, z, W - 1 - x, W - 1 - z);
      if (e < 9) h = TR.lerp(h, 50 + N.n2(x * 0.3, z * 0.3) * 6, TR.smooth(9, 0, e));
      h = Math.max(2, Math.min(H - 8, Math.round(h)));
      hh[z * W + x] = h; ssArr[z * W + x] = ci.ss;
      secMap[z * W + x] = ci.r < HUBR ? -1 : ci.s;
    }
    // fyll kolonner
    for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) {
      const i = z * W + x, h = hh[i], s = ssArr[i], sl = secMap[i];
      const hubZone = Math.hypot(x - C, z - C) < 28;
      let top = B.GRESS, sub = B.JORD;
      const hr = TR.hash2(x, z, seed + 9);
      switch (s) {
        case 0: case 1: if (h <= SEA + 1) { top = sub = B.SAND; } break;
        case 2: if (h <= SEA + 3) { top = sub = B.SAND; } break;
        case 3: top = B.SNO; sub = B.JORD; break;
        case 4: top = B.SAND; sub = B.SAND; break;
        case 5: top = B.MYCEL; break;
        case 6: if (h >= 48) { top = B.SNO; sub = B.STEIN; } else if (h >= 35) { top = hr < 0.3 ? B.GRUS : B.STEIN; sub = B.STEIN; } else { top = B.GRESS; sub = B.JORD; } break;
        case 7: top = hr < 0.05 ? B.MAGMA : B.BASALT; sub = B.BASALT; break;
      }
      if (hubZone && sl === -1 && h <= 24) { top = B.GRESS; sub = B.JORD; }
      if (h < SEA) { if (s === 7) { top = sub = B.BASALT; } else if (s === 3) { top = sub = B.JORD; } else { top = sub = B.SAND; } }
      for (let y = 0; y <= h; y++) {
        let b;
        if (y === 0) b = B.GRUNN;
        else if (y === h) b = top;
        else if (y >= h - 3) b = (s === 4 && y < h - 2) ? B.SANDSTEIN : sub;
        else {
          b = B.STEIN;
          const r3 = TR.hash3(x, y, z, seed + 5);
          const rich = (s === 6 || s === 7 || s === 5) ? 2.2 : 1;
          if (r3 < 0.014 * rich) b = B.JERNMALM; else if (r3 > 1 - 0.004 * rich) b = B.TALLMALM;
          else if (s === 7 && r3 > 0.5 && r3 < 0.52) b = B.MAGMA;
        }
        data[(y * W + z) * W + x] = b;
      }
      if (h < SEA) {
        for (let y = h + 1; y < SEA; y++) data[(y * W + z) * W + x] = B.VANN;
        if (s === 3) data[((SEA - 1) * W + z) * W + x] = B.IS;
        if (s === 7) { for (let y = h + 1; y < SEA; y++) data[(y * W + z) * W + x] = 0; }
      }
      if (s === 7 && h < LAVAY + 1) {
        for (let y = h + 1; y <= LAVAY; y++) data[(y * W + z) * W + x] = B.LAVA;
        if (x % 3 === 0 && z % 3 === 0) World.sources.push({ x, y: LAVAY, z, L: 1 });
      }
    }
    // smoothing av tint (biom)
    const TINT = [[1, 1, 1], [1.0, 1.05, 0.88], [0.6, 0.85, 0.55], [1.05, 1.05, 0.7], [0.9, 1, 1], [1.15, 0.95, 0.5], [0.85, 0.7, 1.15], [0.85, 0.95, 0.8], [1.1, 0.7, 0.5]];
    tintMap = new Float32Array(W * W * 3);
    const tt = new Float32Array(W * W * 3);
    for (let i = 0; i < W * W; i++) { const t = TINT[secMap[i] < 0 ? 0 : secMap[i] + 1]; tt[i * 3] = t[0]; tt[i * 3 + 1] = t[1]; tt[i * 3 + 2] = t[2]; }
    const R = 4;
    const tmp2 = new Float32Array(W * W * 3);
    for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) { let a = 0, n = 0; for (let d = -R; d <= R; d++) { const xx = x + d; if (xx >= 0 && xx < W) { a += tt[(z * W + xx) * 3 + c]; n++; } } tmp2[(z * W + x) * 3 + c] = a / n; }
    for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++) { let a = 0, n = 0; for (let d = -R; d <= R; d++) { const zz = z + d; if (zz >= 0 && zz < W) { a += tmp2[(zz * W + x) * 3 + c]; n++; } } tintMap[(z * W + x) * 3 + c] = a / n; }

    // stier
    const pathY = (x, z, k) => Math.max(topY(x, z), k === 7 ? LAVAY + 1 : SEA);
    const makePath = (a0, r0, r1, k) => {
      for (let r = r0; r <= r1; r += 0.5) {
        const th = angleFor(a0, Math.max(r, 30)); const th2 = r < 30 ? a0 : th;
        const px = C + 0.5 + r * Math.cos(th2), pz = C + 0.5 + r * Math.sin(th2);
        for (let w = -1; w <= 1; w++) {
          const x = Math.floor(px - Math.sin(th2) * w * 0.7), z = Math.floor(pz + Math.cos(th2) * w * 0.7);
          if (x < 1 || z < 1 || x >= W - 1 || z >= W - 1) continue;
          if (Math.abs(w) === 1 && (Math.floor(r * 2) % 2)) continue;
          const sk = secMap[z * W + x]; const kk = sk < 0 ? k : sk;
          const y = pathY(x, z, kk); const t0 = topY(x, z);
          pathMask[z * W + x] = 1;
          clearBox(x, y + 1, z, x, y + 4, z);
          if (y > t0) put(x, y, z, B.PLANKER); else put(x, y, z, kk === 7 ? B.BASALT : B.GRUS);
          if (y > t0) for (let yy = Math.max(t0 + 1, y - 3); yy < y; yy++) if (getRaw(x, yy, z) === 0 || D[getRaw(x, yy, z)].fluid) put(x, yy, z, B.TRE);
        }
        // lykter langs stien
        if (Math.abs(r % 12) < 0.26 && r > 12) {
          const lx = Math.floor(px - Math.sin(th2) * 3), lz = Math.floor(pz + Math.cos(th2) * 3);
          if (lx > 1 && lz > 1 && lx < W - 2 && lz < W - 2) { const y = topY(lx, lz); if (y >= SEA) { clearBox(lx, y + 1, lz, lx, y + 4, lz); put(lx, y + 1, lz, B.TRE); put(lx, y + 2, lz, B.TRE); put(lx, y + 3, lz, B.LYKT); pathMask[lz * W + lx] = 1; } }
        }
      }
    };
    for (let k = 0; k < 8; k++) makePath((k + 0.5) * PI4, 6, 92, k);

    // trær, planter
    const tree = (x, z, kind, rnd) => {
      const y0 = topY(x, z) + 1; const hr = (n) => TR.hash3(x, z, n, seed + 77);
      if (kind === 'oak' || kind === 'bigoak') {
        const th = kind === 'bigoak' ? 6 + Math.floor(hr(1) * 5) : 4 + Math.floor(hr(1) * 2), cr = kind === 'bigoak' ? 3 : 2;
        for (let y = 0; y < th; y++) put(x, y0 + y, z, B.TRE);
        for (let dy = -2; dy <= 2; dy++) for (let dx = -cr; dx <= cr; dx++) for (let dz = -cr; dz <= cr; dz++) {
          const rr = cr + (dy <= 0 ? 0.3 : -0.8) - Math.abs(dy) * 0.45; if (dx * dx + dz * dz <= rr * rr + 0.5 && !(dx * dx + dz * dz > rr * rr - 0.3 && TR.hash3(x + dx, y0 + dy, z + dz, seed) < 0.3)) putIfAir(x + dx, y0 + th + dy, z + dz, B.BLADER);
        }
      } else if (kind === 'palm') {
        const th = 5 + Math.floor(hr(1) * 3);
        for (let y = 0; y < th; y++) put(x + (y > 3 ? 1 : 0), y0 + y, z, B.TRE);
        const tx = x + 1, ty = y0 + th;
        putIfAir(tx, ty, z, B.PALME); for (let i = 1; i <= 3; i++) { const dy = i > 1 ? -1 : 0; putIfAir(tx + i, ty + dy, z, B.PALME); putIfAir(tx - i, ty + dy, z, B.PALME); putIfAir(tx, ty + dy, z + i, B.PALME); putIfAir(tx, ty + dy, z - i, B.PALME); }
        putIfAir(tx + 1, ty + 1, z, B.PALME); putIfAir(tx - 1, ty + 1, z, B.PALME); putIfAir(tx, ty + 1, z + 1, B.PALME); putIfAir(tx, ty + 1, z - 1, B.PALME);
      } else if (kind === 'gran') {
        const th = 6 + Math.floor(hr(1) * 4);
        for (let y = 0; y < th; y++) put(x, y0 + y, z, B.TRE);
        const lb = h2 => 0; let rad = 1;
        for (let y = th + 1; y >= 2; y--) { const rr = Math.max(0, Math.min(3, Math.floor((th + 1 - y) / 1.6) + ((y % 2) ? 0 : 1))); const r2 = y === th + 1 ? 0 : rr; for (let dx = -r2; dx <= r2; dx++) for (let dz = -r2; dz <= r2; dz++) if (Math.abs(dx) + Math.abs(dz) <= r2 + 1 && !(dx === 0 && dz === 0 && y < th)) putIfAir(x + dx, y0 + y, z + dz, secMap[z * W + x] === 3 || secMap[z * W + x] === 6 ? ((y % 2) ? B.GRANSNO : B.GRAN) : B.GRAN); }
        putIfAir(x, y0 + th, z, B.GRAN);
      } else if (kind === 'cactus') {
        const th = 2 + Math.floor(hr(1) * 3);
        for (let y = 0; y < th; y++) put(x, y0 + y, z, B.KAKTUS);
        if (hr(2) < 0.5 && th >= 3) { put(x + 1, y0 + 1, z, B.KAKTUS); put(x + 1, y0 + 2, z, B.KAKTUS); }
        if (hr(3) < 0.4 && th >= 3) { put(x - 1, y0 + 2, z, B.KAKTUS); put(x - 1, y0 + 3, z, B.KAKTUS); }
      } else if (kind === 'mushroom') {
        const th = 5 + Math.floor(hr(1) * 6), cr = 3 + Math.floor(hr(2) * 3), hat = hr(3) < 0.4 ? B.SOPPHATT2 : B.SOPPHATT;
        for (let y = 0; y < th; y++) put(x, y0 + y, z, B.SOPPSTILK);
        for (let dy = 0; dy <= 2; dy++) { const rr = cr - (dy === 2 ? 2 : dy); for (let dx = -rr; dx <= rr; dx++) for (let dz = -rr; dz <= rr; dz++) { const d = dx * dx + dz * dz; if (d <= rr * rr + 0.5 && (dy === 2 || d >= (rr - 1.4) * (rr - 1.4) || dy === 1 && false)) put(x + dx, y0 + th - 1 + dy, z + dz, hat); } }
      } else if (kind === 'spire') {
        const th = 4 + Math.floor(hr(1) * 8);
        for (let y = 0; y < th; y++) { const w = y < th * 0.4 ? 1 : 0; for (let dx = -w; dx <= w; dx++) for (let dz = -w; dz <= w; dz++) put(x + dx, y0 + y, z + dz, (y > 1 && hr(y + 5) < 0.12) ? B.MAGMA : B.BASALT); }
      } else if (kind === 'boulder') {
        const r2 = 1 + Math.floor(hr(1) * 2);
        for (let dx = -r2; dx <= r2; dx++) for (let dz = -r2; dz <= r2; dz++) for (let dy = 0; dy <= r2; dy++) if (dx * dx + dz * dz + dy * dy * 1.5 <= r2 * r2 + 0.5) putIfAir(x + dx, y0 + dy - 1 + 1, z + dz, hr(dx * 9 + dz * 3 + dy) < 0.12 ? B.JERNMALM : B.STEIN);
      }
    };
    for (let cz = 0; cz < 64; cz++) for (let cx = 0; cx < 64; cx++) {
      const x = cx * 4 + Math.floor(TR.hash2(cx, cz, seed + 2) * 4), z = cz * 4 + Math.floor(TR.hash2(cx, cz, seed + 4) * 4);
      if (x < 6 || z < 6 || x > W - 7 || z > W - 7) continue;
      const i = z * W + x, s = ssArr[i], sl = secMap[i]; if (sl < 0) continue; // ikke i landsbyen
      if (zoneMask[i]) continue;
      let blocked = false;
      for (let dz = -3; dz <= 3 && !blocked; dz++) for (let dx = -3; dx <= 3; dx++) if (pathMask[(z + dz) * W + x + dx]) { blocked = true; break; }
      if (blocked) continue;
      const ch = TR.hash2(cx, cz, seed + 3), y = topY(x, z), tb = getRaw(x, y, z), h = hh[i];
      if (h < SEA + 1 && s !== 2) continue;
      switch (s) {
        case 0: if (ch < 0.1) tree(x, z, 'oak'); else if (ch < 0.14) tree(x, z, 'boulder'); break;
        case 1: if (ch < 0.55 && tb === B.GRESS) tree(x, z, ch < 0.3 ? 'bigoak' : 'oak'); else if (ch > 0.97) tree(x, z, 'boulder'); break;
        case 2: if (ch < 0.2 && tb === B.SAND && h >= SEA + 1) tree(x, z, 'palm'); else if (ch > 0.96 && h >= SEA + 1) tree(x, z, 'boulder'); break;
        case 3: if (ch < 0.3 && h >= SEA) tree(x, z, 'gran'); else if (ch > 0.95 && h >= SEA) tree(x, z, 'boulder'); break;
        case 4: if (ch < 0.14) tree(x, z, 'cactus'); else if (ch > 0.95) tree(x, z, 'boulder'); break;
        case 5: if (ch < 0.35) tree(x, z, 'mushroom'); break;
        case 6: if (ch < 0.1 && h < 42) tree(x, z, 'gran'); else if (ch > 0.85 && h < 56) tree(x, z, 'boulder'); break;
        case 7: if (ch < 0.1 && h > LAVAY + 1) tree(x, z, 'spire'); else if (ch > 0.93 && h > LAVAY + 1) tree(x, z, 'boulder'); break;
      }
    }
    // gress/blomster
    for (let z = 2; z < W - 2; z++) for (let x = 2; x < W - 2; x++) {
      const i = z * W + x; if (pathMask[i]) continue;
      const y = topY(x, z), tb = getRaw(x, y, z); if (getRaw(x, y + 1, z) !== 0) continue;
      const s = ssArr[i], r = TR.hash2(x, z, seed + 11), r2 = TR.hash2(x, z, seed + 12);
      let p = 0;
      if (tb === B.GRESS) {
        if (secMap[i] === -1) { if (Math.hypot(x - C, z - C) < 11) continue; if (r < 0.04) p = B.HOYGRESS; else if (r > 0.985) p = r2 < 0.5 ? B.BLOMST_R : B.BLOMST_B; }
        else if (s === 0) { if (r < 0.07) p = B.HOYGRESS; else if (r > 0.94) p = r2 < 0.4 ? B.BLOMST_R : r2 < 0.7 ? B.BLOMST_G : B.BLOMST_B; }
        else if (s === 1) { if (r < 0.14) p = B.HOYGRESS; else if (r < 0.2) p = B.BREGNE; else if (r > 0.99) p = B.BLOMST_B; }
        else if (s === 2 || s === 6) { if (r < 0.04) p = B.HOYGRESS; }
        else if (r < 0.05) p = B.HOYGRESS;
      } else if (tb === B.SAND && s === 4 && r < 0.01) p = B.DODBUSK;
      else if (tb === B.MYCEL && r < 0.07) p = B.GLOWSOPP;
      else if (tb === B.SAND && s === 2 && r < 0.003) p = B.DODBUSK;
      if (p) put(x, y + 1, z, p);
    }

    // ---- landsby ----
    const GY = 22; const hub = World.hub = { y: GY, pedestals: [], npcSpots: [] };
    const floorDisc = (cx, cz, r, fn) => { for (let z = cz - r; z <= cz + r; z++) for (let x = cx - r; x <= cx + r; x++) { const d = Math.hypot(x - cx, z - cz); if (d <= r + 0.3) fn(x, z, d); } };
    floorDisc(C, C, 22, (x, z) => { clearBox(x, GY + 1, z, x, GY + 14, z); });
    floorDisc(C, C, 10, (x, z, d) => { put(x, GY, z, d < 3.5 ? ((x + z) % 2 ? B.TEMPEL : B.TEMPEL2) : d > 8.3 && d < 9.5 ? B.TEMPEL2 : B.GRUS); });
    // obelisk
    for (let y = 1; y <= 4; y++) put(C, GY + y, C, B.TEMPEL2); put(C, GY + 5, C, B.KRYSTALL);
    // sokler for 8 krystaller
    for (let k = 0; k < 8; k++) {
      const a = (k + 0.5) * PI4, px = Math.round(C + 6.2 * Math.cos(a)), pz = Math.round(C + 6.2 * Math.sin(a));
      put(px, GY + 1, pz, B.TEMPEL); put(px, GY + 2, pz, B.TEMPEL2);
      hub.pedestals.push({ x: px + 0.5, y: GY + 3, z: pz + 0.5, k });
    }
    const house = (cx, cz, w, d, wall, roof, doorSide) => {
      const x0 = cx - (w >> 1), z0 = cz - (d >> 1), x1 = x0 + w - 1, z1 = z0 + d - 1;
      clearBox(x0 - 1, GY + 1, z0 - 1, x1 + 1, GY + 9, z1 + 1);
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) put(x, GY, z, B.PLANKER);
      for (let y = 1; y <= 3; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        const edgeX = x === x0 || x === x1, edgeZ = z === z0 || z === z1; if (!(edgeX || edgeZ)) continue;
        const corner = edgeX && edgeZ; put(x, GY + y, z, corner ? B.TRE : wall);
      }
      // dør
      const mx = (x0 + x1) >> 1, mz = (z0 + z1) >> 1;
      const dp = [[mx, z0], [x1, mz], [mx, z1], [x0, mz]][doorSide];
      put(dp[0], GY + 1, dp[1], 0); put(dp[0], GY + 2, dp[1], 0);
      // vinduer
      for (const [wx, wz] of [[mx, z0], [x1, mz], [mx, z1], [x0, mz]]) if (!(wx === dp[0] && wz === dp[1])) put(wx, GY + 2, wz, 0);
      for (let l = 0; l < Math.ceil(Math.max(w, d) / 2) + 1; l++) { for (let z = z0 - 1 + l; z <= z1 + 1 - l; z++) for (let x = x0 - 1 + l; x <= x1 + 1 - l; x++) { if (l > 0 && x > x0 - 1 + l && x < x1 + 1 - l && z > z0 - 1 + l && z < z1 + 1 - l && l < Math.ceil(Math.max(w, d) / 2)) { /* hul */ } put(x, GY + 4 + l, z, roof); } }
      put(mx, GY + 3, mz, B.LYKT);
    };
    const hs = [[0, 'PLANKER', 'STEIN'], [1, 'PLANKER', 'BASALT'], [2, 'SANDSTEIN', 'SANDSTEIN'], [3, 'PLANKER', 'STEIN'], [4, 'STEIN', 'BASALT'], [5, 'PLANKER', 'SANDSTEIN'], [6, 'PLANKER', 'BASALT'], [7, 'SANDSTEIN', 'STEIN']];
    const houseSpots = [];
    for (const [k, w, r] of hs) {
      const a = k * PI4 + 0.0, rr = 15.5; const hx = Math.round(C + rr * Math.cos(a)), hz = Math.round(C + rr * Math.sin(a));
      const dx = C - hx, dz = C - hz; const side = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 1 : 3) : (dz > 0 ? 2 : 0);
      house(hx, hz, 5 + (k % 2) * 2, 5, B[w], B[r], side); houseSpots.push({ x: hx, z: hz, side });
    }
    hub.houses = houseSpots;
    // smie (crafting) - mellom sektor 0 og 1 sti? plasseres på 22.5grader forskjell
    const placeStall = (sx, sz, centerBlock) => {
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { put(sx + dx, GY + 1, sz + dz, B.TRE); put(sx + dx, GY + 2, sz + dz, B.TRE); put(sx + dx, GY + 3, sz + dz, B.TRE); }
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) put(sx + dx, GY + 4, sz + dz, B.PLANKER);
      put(sx, GY + 3, sz, B.LYKT);
      if (centerBlock) put(sx, GY + 1, sz, centerBlock);
    };
    const sp = (a, r) => [Math.round(C + r * Math.cos(a)), Math.round(C + r * Math.sin(a))];
    const smiP = sp(Math.PI * 2 - 0.52, 12.5); placeStall(smiP[0], smiP[1], B.SMIE);
    hub.smie = { x: smiP[0] + 0.5, y: GY + 1, z: smiP[1] + 0.5 };
    const boardP = sp(Math.PI * 0.5 + 0.0 - 0.45 + 0.0, 12.0);
    // oppslagstavle
    { const bx = boardP[0], bz = boardP[1]; for (let y = 1; y <= 3; y++) { put(bx - 2, GY + y, bz, B.TRE); put(bx + 2, GY + y, bz, B.TRE); } for (let dx = -1; dx <= 1; dx++) { put(bx + dx, GY + 2, bz, B.PLANKER); put(bx + dx, GY + 3, bz, B.PLANKER); } put(bx - 2, GY + 4, bz, B.LYKT); put(bx + 2, GY + 4, bz, B.LYKT); hub.board = { x: bx + 0.5, y: GY + 1, z: bz + 1.5 }; }
    // nødbord (møtebord)
    const tabP = sp(Math.PI + 0.45, 11.5); hub.table = { x: tabP[0] + 0.5, y: GY + 1, z: tabP[1] + 0.5 };
    for (let y = 1; y <= 1; y++) for (const [dx, dz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) { put(tabP[0] + dx, GY + 1, tabP[1] + dz, B.TRE); put(tabP[0] + dx, GY + 2, tabP[1] + dz, B.LYKT); }
    // NPC-plasser
    hub.spawn = { x: C + 0.5, y: GY + 1, z: C + 0.5 + 9 };
    hub.npcSpots = [{ x: C + 3.5, z: C + 9.5 }, { x: smiP[0] + 0.5, z: smiP[1] + 2.5 }, { x: boardP[0] - 1.5, z: boardP[1] + 2.5 }, { x: C - 8.5, z: C - 3.5 }, { x: C + 9.5, z: C - 6.5 }, { x: C - 4.5, z: C + 12.5 }];
    // landsby-gress rundt
    // ---- leire ----
    const cover = [B.BLADER, B.BLADER, B.SANDSTEIN, B.SNO, B.SANDSTEIN, B.SOPPHATT, B.STEIN, B.BASALT];
    World.camps = camps.map(cp => {
      const { x, z, y } = cp;
      for (let dz = -9; dz <= 9; dz++) for (let dx = -9; dx <= 9; dx++) { const d = Math.hypot(dx, dz); if (d <= 8) { clearBox(x + dx, y + 1, z + dz, x + dx, y + 8, z + dz); if (d < 3.6) put(x + dx, y, z + dz, B.GRUS); } }
      // bål + lykter
      put(x, y + 1, z, B.LYKT); for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) put(x + dx, y + 1, z + dz, B.STEIN);
      for (const [dx, dz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) { put(x + dx, y + 1, z + dz, B.TRE); put(x + dx, y + 2, z + dz, B.TRE); put(x + dx, y + 3, z + dz, B.LYKT); }
      // telt (A-ramme)
      for (let dz = -1; dz <= 1; dz++) { put(x - 6, y + 1, z + dz, B.PLANKER); put(x - 5, y + 2, z + dz, B.PLANKER); put(x - 4, y + 1, z + dz, B.PLANKER); put(x - 5, y + 1, z + dz, 0); }
      return Object.assign({ table: { x: x + 3.5, y: y + 1, z: z + 0.5 }, npc: { x: x - 2.5, z: z + 2.5 } }, cp);
    });
    // ---- arenaer ----
    World.arenas = arenas.map(ar => {
      const { x, z, y } = ar, R = 12;
      for (let dz = -R - 2; dz <= R + 2; dz++) for (let dx = -R - 2; dx <= R + 2; dx++) {
        const d = Math.hypot(dx, dz); if (d <= R + 1.5) { clearBox(x + dx, y + 1, z + dz, x + dx, y + 14, z + dz); for (let yy = y - 3; yy < y; yy++) { const b = getRaw(x + dx, yy, z + dz); if (b === 0 || D[b].fluid) put(x + dx, yy, z + dz, B.STEIN); } }
        if (d <= R) put(x + dx, y, z + dz, ((Math.floor(d / 2) + (dx + dz)) & 1) ? B.TEMPEL : B.TEMPEL2);
        else if (d <= R + 1.5) put(x + dx, y, z + dz, B.TEMPEL2);
      }
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (Math.hypot(dx, dz) <= 2.5) put(x + dx, y + 1, z + dz, B.TEMPEL2);
      const toHub = Math.atan2(C - z, C - x);
      for (let i = 0; i < 10; i++) {
        const a = i * TAU / 10 + 0.3; let da = Math.abs(((a - toHub + Math.PI * 3) % TAU) - Math.PI); if (da < 0.45) continue; // åpning mot landsbyen... (da = vinkelavstand)
        const px = Math.round(x + R * Math.cos(a)), pz = Math.round(z + R * Math.sin(a));
        for (let yy = 1; yy <= 7; yy++) put(px, y + yy, pz, yy === 7 ? B.KRYSTALL : (yy % 3 === 0 ? B.TEMPEL2 : B.TEMPEL));
      }
      // inngang: portal
      const ex = Math.round(x + (R + 0) * Math.cos(toHub + Math.PI)), ez = Math.round(z + R * Math.sin(toHub + Math.PI));
      void ex; void ez;
      return ar;
    });
    // ørken-ruiner
    const rr = TR.mulberry(seed + 222); const ruins = [];
    function findSpot(k, rmin, rmax, tries, opt) {
      opt = opt || {};
      for (let t = 0; t < tries; t++) {
        const r = rmin + rr() * (rmax - rmin), a = angleFor((k + 0.15 + rr() * 0.7) * PI4, r);
        const x = Math.round(C + 0.5 + r * Math.cos(a)), z = Math.round(C + 0.5 + r * Math.sin(a));
        if (x < 10 || z < 10 || x > W - 11 || z > W - 11) continue;
        if (secMap[z * W + x] !== k) continue;
        if (zoneMask[z * W + x]) continue;
        let bad = false; for (let dz = -2; dz <= 2 && !bad; dz++) for (let dx = -2; dx <= 2; dx++) if (pathMask[(z + dz) * W + x + dx]) { bad = true; break; }
        if (bad) continue;
        const y = topY(x, z); if (y < SEA + 1 && !opt.water) continue; if (y >= 52 && !opt.high) continue;
        if (getRaw(x, y + 1, z) !== 0 || D[getRaw(x, y, z)].fluid) continue;
        if (Math.abs(topY(x + 1, z) - y) > 1 || Math.abs(topY(x, z + 1) - y) > 1 || Math.abs(topY(x - 1, z) - y) > 1 || Math.abs(topY(x, z - 1) - y) > 1) continue;
        let far = true; for (const u of (opt.used || used)) if (Math.hypot(u.x - x, u.z - z) < 7) { far = false; break; }
        if (!far) continue;
        (opt.used || used).push({ x, z });
        return { x, z, y: y + 1 };
      }
      return null;
    }
    const used = [];
    for (let i = 0; i < 6; i++) {
      const sp2 = findSpot(4, 55, 100, 40); if (!sp2) continue; ruins.push(sp2);
      const { x, z, y } = sp2;
      for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
        const wall = (Math.abs(dx) === 3 || Math.abs(dz) === 3); const hr2 = TR.hash2(x + dx, z + dz, seed + 31);
        if (wall && hr2 < 0.6 && !(dx === 0 && Math.abs(dz) === 3)) { const hh2 = 1 + Math.floor(hr2 * 4); for (let yy = 0; yy < hh2; yy++) put(x + dx, y + yy, z + dz, yy === hh2 - 1 && hr2 < 0.3 ? B.SANDSTEIN : B.SANDSTEIN); }
      }
      for (const [dx, dz] of [[-2, -2], [2, 2]]) { const hh2 = 3 + (i % 3); for (let yy = 0; yy < hh2; yy++) put(x + dx, y + yy, z + dz, B.SANDSTEIN); }
    }
    // ---- oppdagelser ----
    const F = World.F = { chests: [], lore: [], runes: [], spots: [] };
    let cid = 0, lid = 0, rid = 0, sid = 0;
    const coverBlock = (k) => cover[k];
    for (let k = 0; k < 8; k++) {
      for (let c = 0; c < 3; c++) {
        const secret = c === 2;
        const p = findSpot(k, 38, 100, 80); if (!p) continue;
        const chest = { id: 'k' + cid++, x: p.x + 0.5, y: p.y, z: p.z + 0.5, k, secret };
        if (secret) { const pil = k === 4 ? B.SANDSTEIN : B.STEIN; for (let yy = 0; yy < 3; yy++) put(p.x, p.y + yy, p.z, pil); chest.y = p.y + 3; clearBox(p.x, p.y + 3, p.z, p.x, p.y + 6, p.z); }
        else { const open = Math.floor(rr() * 4); const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]]; for (let d = 0; d < 4; d++) if (d !== open) { putIfAir(p.x + dirs[d][0], p.y, p.z + dirs[d][1], coverBlock(k)); putIfAir(p.x + dirs[d][0], p.y + 1, p.z + dirs[d][1], coverBlock(k)); } putIfAir(p.x, p.y + 1, p.z, coverBlock(k)); }
        F.chests.push(chest);
      }
      for (let c = 0; c < 2; c++) { const p = findSpot(k, 38, 98, 80); if (p) F.lore.push({ id: 'l' + lid++, x: p.x + 0.5, y: p.y, z: p.z + 0.5, k, n: c }); }
      for (let c = 0; c < 2; c++) { const p = findSpot(k, 36, 100, 80); if (p) F.runes.push({ id: 'r' + rid++, x: p.x + 0.5, y: p.y + 0.9, z: p.z + 0.5, k }); }
      // utsiktspunkt: høyeste sted i sektoren som er nåbart
      let best = null;
      for (let t = 0; t < 120; t++) { const p = findSpot(k, 40, 96, 3, { used: [], high: true, water: false }); if (p && (!best || p.y > best.y)) best = p; }
      if (best) F.spots.push({ id: 's' + sid++, x: best.x + 0.5, y: best.y, z: best.z + 0.5, k });
    }
    // landsby-oppdagelser
    F.chests.push({ id: 'k' + cid++, x: C + 14.5, y: GY + 1, z: C - 13.5, k: -1, secret: false });
    F.lore.push({ id: 'l' + lid++, x: C + 0.5, y: GY + 1, z: C - 9.5, k: -1, n: 0 }, { id: 'l' + lid++, x: C - 13.5, y: GY + 1, z: C + 7.5, k: -1, n: 1 });
    F.runes.push({ id: 'r' + rid++, x: C + 8.5, y: GY + 1.9, z: C + 14.5, k: -1 });
    // hub-kiste skjules bak lykt
    // kolonne-maks og kilder
    for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) { let y = H - 1; while (y > 0 && data[(y * W + z) * W + x] === 0) y--; colMax[z * W + x] = y; }
    World.colMax = colMax;
    World.tintAt = (x, z) => { const i = (Math.max(0, Math.min(W - 1, z)) * W + Math.max(0, Math.min(W - 1, x))) * 3; return [tintMap[i], tintMap[i + 1], tintMap[i + 2]]; };
    World.tintMap = tintMap;
    // kart-farger
    World.mapImage = (() => {
      const c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d'), img = g.createImageData(W, W);
      for (let z = 0; z < W; z++) for (let x = 0; x < W; x++) {
        let y = colMax[z * W + x]; let b = data[(y * W + z) * W + x]; const col = hexToRgb(b === B.VANN ? '#3c78c8' : b === B.LAVA ? '#ff6a1a' : TR.blockColor(b === 0 ? 1 : b)); let sh = 0.7 + Math.min(0.4, (y - 18) * 0.012);
        if (b === B.VANN) { let yy = y; while (yy > 0 && data[(yy * W + z) * W + x] === B.VANN) yy--; sh = 0.7 + (y - yy) * -0.02; }
        const o = (z * W + x) * 4; img.data[o] = col[0] * sh; img.data[o + 1] = col[1] * sh; img.data[o + 2] = col[2] * sh; img.data[o + 3] = 255;
      }
      g.putImageData(img, 0, 0); return c;
    })();
    World.ready = true;
  };
  function hexToRgb(s) { if (s[0] === '#') { const n = parseInt(s.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; } const m = s.match(/\d+/g); return [+m[0], +m[1], +m[2]]; }

  // ---------- spørringer ----------
  World.get = (x, y, z) => { if (x < 0 || z < 0 || x >= W || z >= W) return y < 50 ? B.STEIN : 0; if (y < 0) return B.STEIN; if (y >= H) return 0; return World.data[(y * W + z) * W + x]; };
  World.solid = (x, y, z) => D[World.get(x, y, z)].solid;
  World.topSolid = (x, z, from) => { x = Math.floor(x); z = Math.floor(z); for (let y = Math.min(H - 1, Math.floor(from == null ? H - 1 : from)); y >= 0; y--) if (World.solid(x, y, z)) return y; return 0; };
  World.set = (x, y, z, id, record) => {
    if (x < 0 || z < 0 || x >= W || z >= W || y < 1 || y >= H) return false;
    const i = (y * W + z) * W + x; const old = World.data[i];
    if (old === id) return false;
    World.data[i] = id;
    const ci = z * W + x; if (id !== 0 && y > colMax[ci]) colMax[ci] = y; else if (id === 0 && y === colMax[ci]) { let yy = y - 1; while (yy > 0 && World.data[(yy * W + z) * W + x] === 0) yy--; colMax[ci] = yy; }
    if (id === B.LYKT) World.sources.push({ x, y, z, L: 1 });
    if (old === B.LYKT) { const k = World.sources.findIndex(s => s.x === x && s.y === y && s.z === z); if (k >= 0) World.sources.splice(k, 1); }
    if (record !== false) World.edits.set(i, id);
    TR.emit('blockchange', { x, y, z, id, old });
    return true;
  };
  World.packEdits = () => { const n = World.edits.size, u = new Uint32Array(n); let k = 0; World.edits.forEach((id, i) => { u[k++] = ((i << 8) | id) >>> 0; }); return TR.b64.enc(new Uint8Array(u.buffer)); };
  World.applyEdits = (str) => { if (!str) return; const u8 = TR.b64.dec(str); const u = new Uint32Array(u8.buffer, u8.byteOffset, u8.length >> 2); for (let k = 0; k < u.length; k++) { const id = u[k] & 255, i = u[k] >>> 8; const y = Math.floor(i / (W * W)), z = Math.floor((i - y * W * W) / W), x = i % W; World.set(x, y, z, id, true); } };
  // DDA-stråle: første faste blokk
  World.raycast = (ox, oy, oz, dx, dy, dz, maxD, passFluid) => {
    let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
    const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    const tdx = dx === 0 ? 1e30 : Math.abs(1 / dx), tdy = dy === 0 ? 1e30 : Math.abs(1 / dy), tdz = dz === 0 ? 1e30 : Math.abs(1 / dz);
    let tx = dx === 0 ? 1e30 : ((dx > 0 ? x + 1 - ox : ox - x) * tdx), ty = dy === 0 ? 1e30 : ((dy > 0 ? y + 1 - oy : oy - y) * tdy), tz = dz === 0 ? 1e30 : ((dz > 0 ? z + 1 - oz : oz - z) * tdz);
    let nx = 0, ny = 0, nz = 0, t = 0;
    for (let i = 0; i < 200; i++) {
      const id = World.get(x, y, z);
      if (id && D[id].solid) return { x, y, z, id, nx, ny, nz, dist: t };
      if (tx < ty && tx < tz) { x += sx; t = tx; tx += tdx; nx = -sx; ny = 0; nz = 0; }
      else if (ty < tz) { y += sy; t = ty; ty += tdy; nx = 0; ny = -sy; nz = 0; }
      else { z += sz; t = tz; tz += tdz; nx = 0; ny = 0; nz = -sz; }
      if (t > maxD) return null;
    }
    return null;
  };
  World.TINT_BIOME = null;
})();
