/* Blokker, teksturer (16x16 pikselkunst tegnet på canvas) */
(function () {
  'use strict';
  const TR = window.TR;
  const B = TR.B = {};
  const defs = TR.BLOCKS = [];
  // [navn, konstant, [topp, side, bunn], flagg]
  // flagg: s=solid o=opak(skjuler flater) h=hardhet l=lys(0..1.2) c=kryssplante f=væske d=drop t=tint(gress/blader)
  function def(id, key, name, faces, o) {
    o = o || {};
    B[key] = id;
    defs[id] = Object.assign({ id, key, name, faces, solid: true, opaque: true, hard: 1, light: 0, cross: false, fluid: false, drop: null, tint: false, color: '#888' }, o);
  }
  def(0, 'AIR', 'luft', ['', '', ''], { solid: false, opaque: false });
  def(1, 'GRESS', 'gress', ['gress_top', 'gress_side', 'jord'], { hard: 0.5, drop: 'jord', tint: true });
  def(2, 'JORD', 'jord', ['jord', 'jord', 'jord'], { hard: 0.45, drop: 'jord' });
  def(3, 'STEIN', 'stein', ['stein', 'stein', 'stein'], { hard: 1.6, drop: 'stein' });
  def(4, 'SAND', 'sand', ['sand', 'sand', 'sand'], { hard: 0.4, drop: 'sand' });
  def(5, 'SNO', 'snø', ['sno', 'sno_side', 'jord'], { hard: 0.4, drop: 'snø' });
  def(6, 'IS', 'is', ['is', 'is', 'is'], { hard: 0.7, drop: 'is' });
  def(7, 'TRE', 'tre', ['log_top', 'log_side', 'log_top'], { hard: 1.0, drop: 'tre' });
  def(8, 'BLADER', 'blader', ['blader', 'blader', 'blader'], { hard: 0.3, drop: 'blader', tint: true });
  def(9, 'VANN', 'vann', ['', '', ''], { solid: false, opaque: false, fluid: true });
  def(10, 'LAVA', 'lava', ['lava', 'lava', 'lava'], { solid: false, opaque: false, fluid: true, light: 1.2 });
  def(11, 'BASALT', 'basalt', ['basalt', 'basalt_side', 'basalt'], { hard: 1.8, drop: 'stein' });
  def(12, 'KAKTUS', 'kaktus', ['kaktus_top', 'kaktus_side', 'kaktus_top'], { hard: 0.5, drop: 'kaktus' });
  def(13, 'SOPPSTILK', 'soppstilk', ['soppstilk_top', 'soppstilk', 'soppstilk_top'], { hard: 0.6, drop: 'sopp' });
  def(14, 'SOPPHATT', 'sopphatt', ['sopphatt', 'sopphatt', 'sopphatt'], { hard: 0.5, drop: 'sopp', light: 0.5 });
  def(15, 'JERNMALM', 'jernmalm', ['jernmalm', 'jernmalm', 'jernmalm'], { hard: 2.2, drop: 'jern' });
  def(16, 'TALLMALM', 'tallsteinmalm', ['tallmalm', 'tallmalm', 'tallmalm'], { hard: 2.6, drop: 'tallstein', light: 0.6 });
  def(17, 'PLANKER', 'planker', ['planker', 'planker', 'planker'], { hard: 0.8, drop: 'planker' });
  def(18, 'LYKT', 'lykt', ['lykt', 'lykt', 'lykt'], { hard: 0.3, drop: 'lykt', light: 1.15 });
  def(19, 'SANDSTEIN', 'sandstein', ['sand', 'sandstein', 'sandstein'], { hard: 1.2, drop: 'stein' });
  def(20, 'GRAN', 'granbar', ['gran', 'gran', 'gran'], { hard: 0.3, drop: 'blader' });
  def(21, 'PALME', 'palmeblad', ['palme', 'palme', 'palme'], { hard: 0.3, drop: 'blader' });
  def(22, 'MYCEL', 'mycel', ['mycel_top', 'mycel_side', 'jord'], { hard: 0.5, drop: 'jord' });
  def(23, 'GRUNN', 'grunnfjell', ['grunn', 'grunn', 'grunn'], { hard: 0 });
  def(24, 'GRUS', 'grus', ['grus', 'grus', 'grus'], { hard: 0.6, drop: 'stein' });
  def(25, 'TEMPEL', 'tempelstein', ['tempel', 'tempel_side', 'tempel'], { hard: 0 });
  def(26, 'KRYSTALL', 'krystallblokk', ['krystall', 'krystall', 'krystall'], { hard: 0, light: 1.2 });
  def(27, 'SMIE', 'smie', ['smie_top', 'smie_side', 'planker'], { hard: 0 });
  def(28, 'TEMPEL2', 'tempelstein', ['tempel2', 'tempel_side', 'tempel2'], { hard: 0 });
  def(29, 'SNOGRESS', 'snø', ['sno', 'sno', 'sno'], { hard: 0.4, drop: 'snø' });
  def(30, 'BLOMST_R', 'blomst', ['blomst_r', 'blomst_r', 'blomst_r'], { solid: false, opaque: false, cross: true, hard: 0.05 });
  def(31, 'BLOMST_G', 'blomst', ['blomst_g', 'blomst_g', 'blomst_g'], { solid: false, opaque: false, cross: true, hard: 0.05 });
  def(32, 'HOYGRESS', 'høygress', ['hoygress', 'hoygress', 'hoygress'], { solid: false, opaque: false, cross: true, hard: 0.05, tint: true });
  def(33, 'DODBUSK', 'busk', ['dodbusk', 'dodbusk', 'dodbusk'], { solid: false, opaque: false, cross: true, hard: 0.05 });
  def(34, 'GLOWSOPP', 'glødesopp', ['glowsopp', 'glowsopp', 'glowsopp'], { solid: false, opaque: false, cross: true, hard: 0.05, light: 0.9 });
  def(35, 'BREGNE', 'bregne', ['bregne', 'bregne', 'bregne'], { solid: false, opaque: false, cross: true, hard: 0.05, tint: true });
  def(36, 'BLOMST_B', 'blomst', ['blomst_b', 'blomst_b', 'blomst_b'], { solid: false, opaque: false, cross: true, hard: 0.05 });
  def(37, 'GRANSNO', 'snøgran', ['gransno', 'gransno', 'gransno'], { hard: 0.3, drop: 'blader' });
  def(38, 'SOPPHATT2', 'sopphatt', ['sopphatt2', 'sopphatt2', 'sopphatt2'], { hard: 0.5, drop: 'sopp', light: 0.7 });
  def(39, 'MAGMA', 'magmastein', ['magma', 'magma', 'magma'], { hard: 2.0, drop: 'stein', light: 0.8 });

  // Gjenstand (inventar) -> blokk som kan plasseres
  TR.ITEM_BLOCK = { tre: B.TRE, planker: B.PLANKER, stein: B.STEIN, sand: B.SAND, jord: B.JORD, snø: B.SNO, blader: B.BLADER, kaktus: B.KAKTUS, sopp: B.SOPPSTILK, lykt: B.LYKT, is: B.IS };
  TR.ITEM_NAMES = { tre: 'Tre', planker: 'Planker', stein: 'Stein', sand: 'Sand', jord: 'Jord', snø: 'Snø', blader: 'Blader', kaktus: 'Kaktus', sopp: 'Sopp', lykt: 'Lykt', is: 'Is', jern: 'Jern', tallstein: 'Tallstein' };
  TR.ITEM_ORDER = ['tre', 'planker', 'stein', 'jern', 'tallstein', 'lykt', 'jord', 'sand', 'snø', 'is', 'blader', 'kaktus', 'sopp'];
  TR.isSolid = (id) => defs[id].solid;

  // ---------- teksturer ----------
  const TILE = 16, GRID = 16;
  const tiles = TR.TILES = {};
  const atlas = document.createElement('canvas'); atlas.width = atlas.height = TILE * GRID;
  const actx = atlas.getContext('2d');
  let nextTile = 0;
  const tileColors = {};
  function hex(c) { return [(c >> 16) & 255, (c >> 8) & 255, c & 255]; }
  function paint(name, fn, seed) {
    const idx = nextTile++; tiles[name] = idx;
    const rnd = TR.mulberry((seed || 1) * 7919 + idx * 131);
    const img = actx.createImageData(TILE, TILE);
    let sr = 0, sg = 0, sb = 0, sn = 0;
    for (let y = 0; y < TILE; y++) for (let x = 0; x < TILE; x++) {
      const c = fn(x, y, rnd) || [255, 0, 255, 255];
      const o = (y * TILE + x) * 4;
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = c[3] == null ? 255 : c[3];
      if (img.data[o + 3] > 128) { sr += c[0]; sg += c[1]; sb += c[2]; sn++; }
    }
    actx.putImageData(img, (idx % GRID) * TILE, Math.floor(idx / GRID) * TILE);
    tileColors[name] = sn ? 'rgb(' + (sr / sn | 0) + ',' + (sg / sn | 0) + ',' + (sb / sn | 0) + ')' : '#888';
  }
  const jit = (c, v, r) => { const d = (r() - 0.5) * 2 * v; return [TR.clamp(c[0] + d, 0, 255), TR.clamp(c[1] + d, 0, 255), TR.clamp(c[2] + d * 0.9, 0, 255)]; };
  const noisy = (col, v) => { const c = hex(col); return (x, y, r) => jit(c, v, r); };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  // ruter/celler for steinmønster
  const cellLine = (x, y, w, h, off) => (x % w === 0) || (y % h === 0) || (((y / h | 0) % 2) && (x + off) % w === 0);

  paint('gress_top', (x, y, r) => { const c = hex(0x6fb83f); const j = jit(c, 18, r); if (r() < 0.08) return jit(hex(0x9be05b), 10, r); return j; });
  paint('gress_side', (x, y, r) => { const top = y < 3 + ((x * 7 + 3) % 3 === 0 ? 1 : 0) ; if (top) return jit(hex(0x6fb83f), 16, r); return jit(hex(0x8a5a35), 14, r); });
  paint('jord', (x, y, r) => r() < 0.07 ? jit(hex(0x5c3a20), 10, r) : jit(hex(0x8a5a35), 14, r));
  paint('stein', (x, y, r) => { const c = jit(hex(0x8d9096), 14, r); return (cellLine(x + (y > 7 ? 3 : 0), y, 8, 8, 4) && r() < 0.6) ? mix(c, [60, 62, 70], 0.4) : c; });
  paint('sand', noisy(0xe8d9a0, 10));
  paint('sandstein', (x, y, r) => { const band = (y % 5 === 4) ? 0.25 : 0; return mix(jit(hex(0xdcc489), 8, r), [170, 130, 70], band); });
  paint('sno', (x, y, r) => jit(hex(0xf2f8ff), 7, r));
  paint('sno_side', (x, y, r) => y < 4 + ((x * 5) % 3 === 0 ? 1 : 0) ? jit(hex(0xf2f8ff), 7, r) : jit(hex(0x8a5a35), 14, r));
  paint('is', (x, y, r) => { const c = jit(hex(0x9fd8f0), 10, r); return ((x + y * 2) % 13 === 0 || (x * 3 + y) % 17 === 0) ? mix(c, [240, 252, 255], 0.7) : c; });
  paint('log_side', (x, y, r) => { const c = jit(hex(0x6e4a26), 8, r); return (x % 4 === 0 || (x % 4 === 2 && r() < 0.3)) ? mix(c, [40, 26, 12], 0.4) : c; });
  paint('log_top', (x, y, r) => { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); const ring = (d | 0) % 3 === 0; return ring ? jit(hex(0x9a6e3c), 8, r) : jit(hex(0xc29a62), 8, r); });
  paint('blader', (x, y, r) => r() < 0.2 ? jit(hex(0x2c6d28), 8, r) : jit(hex(0x4a9a3a), 16, r));
  paint('gran', (x, y, r) => r() < 0.25 ? jit(hex(0x14452c), 6, r) : jit(hex(0x1f6a3f), 12, r));
  paint('gransno', (x, y, r) => r() < 0.4 ? jit(hex(0xeef6ff), 6, r) : jit(hex(0x1f6a3f), 12, r));
  paint('palme', (x, y, r) => (x + y) % 5 === 0 ? jit(hex(0x2f8f3c), 8, r) : jit(hex(0x5ec44a), 14, r));
  paint('lava', (x, y, r) => { const t = Math.sin(x * 0.9 + y * 0.4) + Math.sin(y * 1.1 - x * 0.3) + r() * 0.8; return t > 1 ? jit(hex(0xffd23a), 10, r) : t > -0.2 ? jit(hex(0xff7a1a), 14, r) : jit(hex(0xc63a0a), 12, r); });
  paint('basalt', (x, y, r) => r() < 0.1 ? jit(hex(0x2a2430), 6, r) : jit(hex(0x3d3744), 8, r));
  paint('basalt_side', (x, y, r) => (x % 5 === 0 || y % 6 === 0) && r() < 0.7 ? jit(hex(0x241f2a), 6, r) : jit(hex(0x3f3947), 8, r));
  paint('kaktus_side', (x, y, r) => (x % 4 === 0) ? jit(hex(0x1c6b34), 6, r) : (r() < 0.06 ? [240, 240, 200] : jit(hex(0x3f9a4a), 10, r)));
  paint('kaktus_top', (x, y, r) => { const e = x < 2 || y < 2 || x > 13 || y > 13; return e ? jit(hex(0x1c6b34), 6, r) : jit(hex(0x5cb85c), 8, r); });
  paint('soppstilk', (x, y, r) => (x % 5 === 0) ? jit(hex(0xcfc3a8), 6, r) : jit(hex(0xece3cf), 8, r));
  paint('soppstilk_top', noisy(0xd8cdb4, 8));
  paint('sopphatt', (x, y, r) => { const spot = ((x - 4) ** 2 + (y - 5) ** 2 < 6) || ((x - 11) ** 2 + (y - 10) ** 2 < 7); return spot ? jit(hex(0x7ff0ff), 10, r) : jit(hex(0xa23fc9), 14, r); });
  paint('sopphatt2', (x, y, r) => { const spot = ((x - 9) ** 2 + (y - 4) ** 2 < 6) || ((x - 3) ** 2 + (y - 11) ** 2 < 7); return spot ? jit(hex(0xffe27a), 10, r) : jit(hex(0x2fb0b0), 14, r); });
  paint('mycel_top', (x, y, r) => r() < 0.12 ? jit(hex(0xb88ad0), 8, r) : jit(hex(0x6c4f7e), 12, r));
  paint('mycel_side', (x, y, r) => y < 3 + ((x * 5 + 1) % 3 === 0 ? 1 : 0) ? jit(hex(0x6c4f7e), 12, r) : jit(hex(0x7a5a3a), 12, r));
  const ore = (col, glow) => (x, y, r) => { const base = jit(hex(0x8d9096), 14, r); const cx = [[3, 3], [10, 4], [6, 10], [12, 12], [2, 12]]; for (const c of cx) if (Math.abs(x - c[0]) + Math.abs(y - c[1]) < 2.2) return jit(hex(col), 12, r); return base; };
  paint('jernmalm', ore(0xd8a67a));
  paint('tallmalm', ore(0x5affc8));
  paint('planker', (x, y, r) => { const c = jit(hex(0xb98a50), 8, r); return (y % 4 === 3) ? mix(c, [80, 50, 20], 0.5) : ((y >> 2) % 2 === 0 && x === 5) || ((y >> 2) % 2 === 1 && x === 12) ? mix(c, [80, 50, 20], 0.4) : c; });
  paint('lykt', (x, y, r) => { const edge = x < 2 || y < 2 || x > 13 || y > 13 || x === 7 || x === 8; return edge ? jit(hex(0x5a4326), 6, r) : jit(hex(0xffd96a), 10, r); });
  paint('grunn', noisy(0x1c1c22, 12));
  paint('grus', (x, y, r) => r() < 0.2 ? jit(hex(0x7c7f84), 10, r) : jit(hex(0xb3b0a6), 14, r));
  paint('tempel', (x, y, r) => { const c = jit(hex(0xc9bfa6), 8, r); return (x === 0 || y === 0 || x === 15 || y === 15) ? mix(c, [100, 90, 70], 0.5) : (x > 4 && x < 11 && y > 4 && y < 11 && ((x + y) % 3 === 0)) ? mix(c, [90, 160, 190], 0.55) : c; });
  paint('tempel2', (x, y, r) => { const c = jit(hex(0x8f8672), 8, r); return (x === 0 || y === 0 || x === 15 || y === 15) ? mix(c, [50, 45, 35], 0.5) : c; });
  paint('tempel_side', (x, y, r) => { const c = jit(hex(0xb5aa90), 8, r); const rune = (x > 5 && x < 10 && (y === 4 || y === 11 || (y > 4 && y < 11 && x === 7))); return rune ? [90, 220, 240] : (y % 8 === 0 || (x + (y > 7 ? 4 : 0)) % 8 === 0) ? mix(c, [70, 62, 48], 0.5) : c; });
  paint('krystall', (x, y, r) => { const d = Math.abs(x - 7.5) + Math.abs(y - 7.5); return d < 4 ? jit(hex(0xe6ffff), 8, r) : d < 8 ? jit(hex(0x66e0ff), 14, r) : jit(hex(0x2a8fd0), 14, r); });
  paint('magma', (x, y, r) => (x * 3 + y * 5) % 11 < 2 ? jit(hex(0xff8a2a), 14, r) : jit(hex(0x3a2a2a), 8, r));
  paint('smie_top', (x, y, r) => { const c = jit(hex(0xb98a50), 8, r); return (x > 2 && x < 13 && y > 2 && y < 13) ? ((x + y) % 4 === 0 ? [90, 90, 100] : jit(hex(0x70737a), 8, r)) : mix(c, [90, 60, 30], 0.3); });
  paint('smie_side', (x, y, r) => { const c = jit(hex(0xa07040), 8, r); return (y < 5) ? jit(hex(0x55585f), 8, r) : (x === 3 || x === 12) ? mix(c, [40, 25, 10], 0.5) : c; });
  // planter (gjennomsiktig bakgrunn)
  const plant = (fn) => (x, y, r) => fn(x, y, r) || [0, 0, 0, 0];
  paint('blomst_r', plant((x, y, r) => { if (x >= 7 && x <= 8 && y >= 7) return jit(hex(0x2f8f3c), 8, r); if (x >= 5 && x <= 10 && y >= 3 && y <= 7 && !(x === 7 || x === 8) || (x >= 7 && x <= 8 && y >= 4 && y <= 6)) return (x >= 7 && x <= 8 && y >= 4 && y <= 6) ? [255, 220, 60] : jit(hex(0xe03a4a), 10, r); }));
  paint('blomst_g', plant((x, y, r) => { if (x >= 7 && x <= 8 && y >= 7) return jit(hex(0x2f8f3c), 8, r); if (Math.abs(x - 7.5) + Math.abs(y - 4.5) < 3.5) return (Math.abs(x - 7.5) + Math.abs(y - 4.5) < 1.5) ? [255, 140, 30] : jit(hex(0xffe14a), 10, r); }));
  paint('blomst_b', plant((x, y, r) => { if (x >= 7 && x <= 8 && y >= 7) return jit(hex(0x2f8f3c), 8, r); if (Math.abs(x - 7.5) + Math.abs(y - 5) < 3.6) return (Math.abs(x - 7.5) + Math.abs(y - 5) < 1.4) ? [255, 255, 255] : jit(hex(0x5a7aff), 10, r); }));
  paint('hoygress', plant((x, y, r) => { const b = [2, 5, 8, 11, 13]; for (const bx of b) { const h = 6 + ((bx * 7) % 5); if (y > 15 - h && Math.abs(x - bx - Math.sin(y * 0.5) * 0.7) < 0.8) return jit(hex(0x7cc04a), 12, r); } }));
  paint('bregne', plant((x, y, r) => { const t = (15 - y); if (t > 0 && t < 11 && Math.abs(x - 7.5) < 0.6 + t * 0.4 && ((x + y) % 2 === 0 || Math.abs(x - 7.5) < 1)) return jit(hex(0x3f8a3a), 14, r); }));
  paint('dodbusk', plant((x, y, r) => { for (let i = 0; i < 4; i++) { const a = -0.9 + i * 0.6; const ty = 15 - (x - 7.5) * 0 ; } const d = Math.abs(x - 7.5); if (y > 15 - 9 && (d < 0.7 || (Math.abs(d - (15 - y) * 0.45) < 0.7 && y > 8))) return jit(hex(0x8a6a3a), 10, r); }));
  paint('glowsopp', plant((x, y, r) => { if (x >= 7 && x <= 8 && y >= 9) return [230, 230, 210]; const d = (x - 7.5) ** 2 / 20 + (y - 8) ** 2 / 6; if (y >= 5 && y <= 9 && d < 1) return ((x + y) % 4 === 0) ? [255, 255, 255] : jit(hex(0x58f0e0), 16, r); }));

  TR.atlasCanvas = atlas;
  TR.tileColor = (name) => tileColors[name];
  TR.blockColor = (id) => tileColors[defs[id].faces[1]] || '#888';
  TR.makeTexture = () => {
    const t = new THREE.CanvasTexture(atlas);
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    return t;
  };
  TR.tileUV = (name) => { const i = tiles[name]; const e = 0.0006; const s = 1 / GRID; const u0 = (i % GRID) * s, v1 = 1 - Math.floor(i / GRID) * s; return [u0 + e, v1 - s + e, u0 + s - e, v1 - e]; }; // u0,v0,u1,v1
  // ikon (dataURL) til hotbar
  const iconCache = {};
  TR.itemIcon = (item) => {
    if (iconCache[item]) return iconCache[item];
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    let tile;
    if (item === 'jern') { x.fillStyle = '#cfd3da'; x.fillRect(6, 10, 20, 12); x.fillStyle = '#9aa0ab'; x.fillRect(6, 18, 20, 4); x.fillStyle = '#fff'; x.fillRect(8, 11, 8, 2); }
    else if (item === 'tallstein') { x.fillStyle = '#35e6b4'; x.beginPath(); x.moveTo(16, 3); x.lineTo(27, 14); x.lineTo(16, 29); x.lineTo(5, 14); x.fill(); x.fillStyle = '#c8fff0'; x.fillRect(13, 9, 3, 6); }
    else { const b = TR.ITEM_BLOCK[item]; tile = tiles[defs[b || 3].faces[1]]; x.drawImage(atlas, (tile % GRID) * TILE, Math.floor(tile / GRID) * TILE, TILE, TILE, 2, 2, 28, 28); x.strokeStyle = 'rgba(0,0,0,.5)'; x.strokeRect(2.5, 2.5, 27, 27); }
    return iconCache[item] = c.toDataURL();
  };
  // sprekk-teksturer
  TR.crackTextures = [];
  for (let s = 0; s < 10; s++) {
    const c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d'); const r = TR.mulberry(99);
    x.fillStyle = 'rgba(0,0,0,0.75)';
    for (let k = 0; k < (s + 1) * 6; k++) { let px = 8, py = 8; const len = 2 + r() * 6 * (s + 1) / 4; const a = r() * 6.28; for (let i = 0; i < len; i++) { px += Math.cos(a + r() * 0.8); py += Math.sin(a + r() * 0.8); x.fillRect(px | 0, py | 0, 1, 1); } }
    const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; TR.crackTextures.push(t);
  }
})();
