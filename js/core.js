/* Tallriket - kjerne: hjelpefunksjoner og støy */
(function () {
  'use strict';
  const TR = window.TR = { VERSION: 1 };
  TR.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  TR.lerp = (a, b, t) => a + (b - a) * t;
  TR.smooth = (a, b, x) => { const t = TR.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  TR.$ = (id) => document.getElementById(id);
  TR.el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  TR.pick = (arr, r) => arr[Math.floor((r || Math.random)() * arr.length)];
  TR.shuffle = (arr, r) => { r = r || Math.random; for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
  TR.mulberry = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  TR.hash2 = (x, z, s) => { let h = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(s | 0, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  TR.hash3 = (x, y, z, s) => TR.hash2(x * 31 + y * 1013, z + y * 7, s);
  TR.fmtTime = (s) => { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ' t ' : '') + m + ' min'; };
  TR.b64 = {
    enc(u8) { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); },
    dec(str) { const s = atob(str), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  };

  // ---- Verdistøy (value noise) ----
  TR.Noise = function (seed) {
    const P = new Uint8Array(512), r = TR.mulberry(seed), p = [];
    for (let i = 0; i < 256; i++) p[i] = i;
    TR.shuffle(p, r);
    for (let i = 0; i < 512; i++) P[i] = p[i & 255];
    const vals = new Float32Array(256); for (let i = 0; i < 256; i++) vals[i] = r();
    const f = (t) => t * t * t * (t * (t * 6 - 15) + 10);
    const n2 = (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      const X = xi & 255, Y = yi & 255;
      const a = vals[P[P[X] + Y]], b = vals[P[P[X + 1] + Y]], c = vals[P[P[X] + Y + 1]], d = vals[P[P[X + 1] + Y + 1]];
      const u = f(xf), v = f(yf);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
    return {
      n2,
      fbm(x, y, oct) { let s = 0, a = 0.5, fr = 1, t = 0; for (let i = 0; i < (oct || 4); i++) { s += n2(x * fr, y * fr) * a; t += a; a *= 0.5; fr *= 2; } return s / t; },
      ridge(x, y, oct) { let s = 0, a = 0.5, fr = 1, t = 0; for (let i = 0; i < (oct || 3); i++) { s += (1 - Math.abs(n2(x * fr, y * fr) * 2 - 1)) * a; t += a; a *= 0.5; fr *= 2; } return s / t; }
    };
  };

  // ---- Enkel hendelsesbuss ----
  const handlers = {};
  TR.on = (ev, fn) => { (handlers[ev] = handlers[ev] || []).push(fn); };
  TR.emit = (ev, a, b) => { const h = handlers[ev]; if (h) for (const fn of h) { try { fn(a, b); } catch (e) { console.error(e); } } };

  // Biom-oppsett (sektorer rundt landsbyen). Rekkefølgen = opplåsingsrekkefølge.
  TR.BIOMES = [
    { id: 'slette', name: 'Sletta', topic: 'store_tall', color: '#7cc04a', hue: [0.55, 0.85, 0.35] },
    { id: 'skog', name: 'Skogen', topic: 'regning', color: '#2f7d3a', hue: [0.35, 0.65, 0.3] },
    { id: 'strand', name: 'Stranden', topic: 'desimal', color: '#e8d48a', hue: [0.7, 0.85, 0.4] },
    { id: 'is', name: 'Isfjellet', topic: 'negative', color: '#b8e6f5', hue: [0.8, 0.9, 1] },
    { id: 'ørken', name: 'Ørkenen', topic: 'brok', color: '#d9a94a', hue: [0.9, 0.75, 0.4] },
    { id: 'sopp', name: 'Soppskogen', topic: 'prosent', color: '#b05acb', hue: [0.7, 0.45, 0.7] },
    { id: 'fjell', name: 'Fjellene', topic: 'geometri', color: '#8a8f99', hue: [0.6, 0.65, 0.6] },
    { id: 'lava', name: 'Lavalandet', topic: 'statistikk', color: '#e0501c', hue: [0.7, 0.35, 0.3] }
  ];
  TR.biomeIndex = (id) => TR.BIOMES.findIndex(b => b.id === id);
  TR.topicBiome = (tid) => TR.BIOMES.findIndex(b => b.topic === tid);
})();
