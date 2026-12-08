/* MathQ: prosedyregenerator for matteoppgaver (6. trinn, LK20). Ingen moduler. Definerer kun window.MathQ. */
(function (global) {
'use strict';

// ---------- hjelpere ----------
var NAMES = ['Ola', 'Sara', 'Emil', 'Noor', 'Jonas', 'Ida', 'Mia', 'Lars', 'Nora', 'Adam', 'Amina', 'Henrik', 'Sofie', 'Kasper'];
function R(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
function P(a) { return a[R(0, a.length - 1)]; }
function shuffle(a) { var b = a.slice(); for (var i = b.length - 1; i > 0; i--) { var j = R(0, i); var t = b[i]; b[i] = b[j]; b[j] = t; } return b; }
function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
function rd(x) { return Math.round(x * 1e6) / 1e6; }
function grp(s) { return s.replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
function N(x) { x = rd(x); var neg = x < 0; var p = String(Math.abs(x)).split('.'); return (neg ? '\u2212' : '') + grp(p[0]) + (p[1] ? ',' + p[1] : ''); }
function Nf(x, d) { var neg = x < 0; var p = Math.abs(x).toFixed(d).split('.'); return (neg ? '\u2212' : '') + grp(p[0]) + (p[1] ? ',' + p[1] : ''); }
function kr(x) { x = Math.round(x * 100) / 100; return (x % 1 === 0 ? N(x) : Nf(x, 2)) + ' kr'; }
function pc(x) { return N(x) + ' %'; }
function names(n) { return shuffle(NAMES).slice(0, n); }
function fs(n, d) { return n + '/' + d; }
function rf(n, d) { var g = gcd(n, d); n /= g; d /= g; if (d === 1) return String(n); if (n > d) { var w = Math.floor(n / d), r = n % d; return r ? w + ' ' + r + '/' + d : String(w); } return n + '/' + d; }
function sum(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s; }
function sortNum(a) { return a.slice().sort(function (x, y) { return x - y; }); }
function perms(a) { if (a.length <= 1) return [a.slice()]; var out = []; for (var i = 0; i < a.length; i++) { var rest = a.slice(0, i).concat(a.slice(i + 1)); perms(rest).forEach(function (p) { out.push([a[i]].concat(p)); }); } return out; }
function pow10(n) { return Math.pow(10, n); }
function rndStr(nd) { var s = String(R(1, 9)); for (var i = 1; i < nd; i++) s += R(0, 9); return s; }

// ---------- sjekk av svar ----------
function norm(s) { return String(s).replace(/[\u2212\u2013\u2014]/g, '-').replace(/[\u00a0\u202f]/g, ' ').trim().toLowerCase(); }
var UNITS = '(?:kr|rupees|cm\u00b2|cm2|m\u00b2|m2|mm|cm|dm|km|m|\u00b0c|\u00b0|%|grader|stk)';
function parseVal(s) {
  s = norm(s).replace(/,/g, '.');
  s = s.replace(new RegExp('(\\d)\\s*' + UNITS + '$'), '$1');
  var m = /^(-?)(\d+)\s+(\d+)\/(\d+)$/.exec(s);
  var n, d;
  if (m) { d = +m[4]; n = (+m[2]) * d + (+m[3]); if (m[1]) n = -n; }
  else {
    var t = s.replace(/\s+/g, '');
    m = /^(-?\d+)\/(\d+)$/.exec(t);
    if (m) { n = +m[1]; d = +m[2]; }
    else {
      m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(t);
      if (!m) return null;
      var fr = m[3] || '';
      if (fr.length > 8) return null;
      d = pow10(fr.length); n = +(m[2] + fr); if (m[1]) n = -n;
    }
  }
  if (!d) return null;
  var g = gcd(n, d) || 1;
  return [n / g, d / g];
}
function key(s, exact) {
  if (exact) return 's' + norm(s).replace(/\s+/g, '').replace(/,/g, '.');
  var v = parseVal(s);
  return v ? 'v' + v[0] + '/' + v[1] : 's' + norm(s).replace(/\s+/g, ' ');
}
function coord(s) { var m = /^\(?(\d+)[,;.](\d+)\)?$/.exec(s.replace(/\s+/g, '')); return m ? m[1] + ',' + m[2] : null; }
function check(q, input) {
  if (!q || input == null) return false;
  var s = norm(input);
  if (!s) return false;
  var a = norm(q.answer);
  if (a.charAt(0) === '(') { var c1 = coord(s), c2 = coord(a); return !!c1 && c1 === c2; }
  if (q.exactForm) return s.replace(/\s+/g, '').replace(/,/g, '.') === a.replace(/\s+/g, '').replace(/,/g, '.');
  var x = parseVal(s), y = parseVal(a);
  if (x && y) return x[0] === y[0] && x[1] === y[1];
  return s.replace(/\s+/g, ' ') === a.replace(/\s+/g, ' ');
}

// ---------- sporsmalsbygger ----------
function Q(topic, L, o) {
  var type = o.type || (Math.random() < (o.pmc == null ? 0.5 : o.pmc) ? 'mc' : 'input');
  var fmt = o.fmt || N;
  var ans = o.ans != null ? o.ans : fmt(o.num);
  var q = { topic: topic, level: L, text: o.text, type: type, answer: ans, hint: o.hint, explanation: Array.isArray(o.expl) ? o.expl.join('\n') : o.expl };
  if (o.exact) q.exactForm = true;
  if (o.visual) q.visual = o.visual;
  if (type === 'mc') {
    var seen = {}; seen[key(ans, o.exact)] = 1;
    var cands = [];
    var add = function (c) {
      if (c == null) return;
      if (typeof c === 'number') {
        if (!isFinite(c)) return;
        if (!o.neg && c <= 0) return;
        if (Math.abs(c * 1000 - Math.round(c * 1000)) > 1e-6) return;
        c = fmt(c);
      }
      c = String(c);
      var k = key(c, o.exact);
      if (seen[k]) return;
      seen[k] = 1; cands.push(c);
    };
    (o.dist || []).forEach(add);
    if (cands.length < 3 && o.num != null) {
      [1, -1, 2, -2, 3, -3, 5, -5, 10, -10].forEach(function (k) { if (cands.length < 8) add(rd(o.num + k * (o.step || 1))); });
    }
    if (cands.length < 3) throw new Error('for faa valg: ' + o.text);
    q.choices = shuffle([ans].concat(shuffle(cands).slice(0, 3)));
  }
  return q;
}

// ---------- tallord ----------
var ONES = ['', 'en', 'to', 'tre', 'fire', 'fem', 'seks', 'sju', '\u00e5tte', 'ni', 'ti', 'elleve', 'tolv', 'tretten', 'fjorten', 'femten', 'seksten', 'sytten', 'atten', 'nitten'];
var TENS = ['', '', 'tjue', 'tretti', 'f\u00f8rti', 'femti', 'seksti', 'sytti', '\u00e5tti', 'nitti'];
function w999(c) {
  var h = Math.floor(c / 100), r = c % 100, out = [];
  if (h) out.push(h === 1 ? 'hundre' : ONES[h] + ' hundre');
  if (r) { if (r < 20) out.push(ONES[r]); else { var o = r % 10; out.push(TENS[Math.floor(r / 10)] + (o ? ONES[o] : '')); } }
  return out.join(' ');
}
function words(n) {
  var m = Math.floor(n / 1e6), t = Math.floor(n / 1e3) % 1000, u = n % 1000, out = [];
  if (m) out.push(m === 1 ? 'en million' : w999(m) + ' millioner');
  if (t) out.push(t === 1 ? 'tusen' : w999(t) + ' tusen');
  if (u) out.push(w999(u));
  return out.join(' ');
}
function okChunk(c, small) { if (c === 0) return true; if (c === 1) return !small; return c % 10 !== 1 || c % 100 === 11; }
function wordsOk(n) { return n > 0 && okChunk(Math.floor(n / 1e6), false) && okChunk(Math.floor(n / 1e3) % 1000, false) && okChunk(n % 1000, true); }
function wordNum(L) {
  for (var i = 0; i < 500; i++) {
    var m = 0, t, u;
    if (L === 1) { t = R(2, 99); u = R(0, 9) * 100; }
    else if (L === 2) { t = R(2, 999); u = P([0, R(1, 9) * 100, R(1, 999)]); }
    else { m = R(1, 99); t = P([0, 0, R(1, 999)]); u = P([0, R(1, 9) * 100, R(1, 999)]); }
    var n = m * 1e6 + t * 1e3 + u;
    if (wordsOk(n)) return n;
  }
  return 3400000;
}
function mangle(n) {
  var s = String(n), out = [], i;
  for (i = 1; i <= s.length; i++) out.push(s.slice(0, i) + '0' + s.slice(i));
  for (i = 0; i < s.length; i++) if (s.charAt(i) === '0' && i > 0) out.push(s.slice(0, i) + s.slice(i + 1));
  for (i = 0; i < s.length - 1; i++) if (s.charAt(i) !== s.charAt(i + 1)) { var a = s.split(''); var t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; if (a[0] !== '0') out.push(a.join('')); }
  return shuffle(out).map(Number).filter(function (x) { return x !== n && wordsOk(x); });
}

// ---------- store tall ----------
var PLACE = ['enerplassen', 'tierplassen', 'hundrerplassen', 'tusenplassen', 'titusenplassen', 'hundretusenplassen', 'millionplassen'];
var PNAMES = ['enere', 'tiere', 'hundrere', 'tusener', 'titusener', 'hundretusener', 'millioner'];
function dig(L) { return L === 1 ? R(4, 5) : L === 2 ? R(5, 6) : R(6, 7); }
function uniqDigit(nd) {
  for (var i = 0; i < 1000; i++) {
    var s = rndStr(nd), pos = R(0, nd - 1), ch = s.charAt(nd - 1 - pos);
    if (ch !== '0' && s.split(ch).length === 2) return { s: s, pos: pos, ch: ch };
  }
  throw new Error('uniqDigit');
}
function varNums(nd, k, common) {
  var base = rndStr(nd), set = {}, arr = [base], tries = 0; set[base] = 1;
  while (arr.length < k && tries < 300) {
    tries++;
    var d = base.split(''), p = R(common, nd - 1), nv = String(R(0, 9));
    if (p === 0 && nv === '0') continue;
    d[p] = nv; var s = d.join('');
    if (!set[s]) { set[s] = 1; arr.push(s); }
  }
  if (arr.length < k) throw new Error('varNums');
  return arr.map(Number);
}
function partsOf(n) { var s = String(n), out = []; for (var i = 0; i < s.length; i++) if (s.charAt(i) !== '0') out.push(+s.charAt(i) * pow10(s.length - 1 - i)); return out; }
function rndHalf(x, u) { return Math.floor((x + u / 2) / u) * u; }
function unitName(u) { return u === 10 ? 'tier' : u === 100 ? 'hundre' : u === 1000 ? 'tusen' : 'titusen'; }
function roundData(L) {
  var u = P(L === 1 ? [10, 100] : L === 2 ? [10, 100, 1000] : [100, 1000, 10000]);
  var nd = L === 1 ? R(3, 4) : L === 2 ? R(4, 5) : R(5, 7);
  var lo0 = Math.max(1, Math.ceil(pow10(nd - 1) / u)), hi0 = Math.floor((pow10(nd) - 1) / u) - 1;
  var base = R(lo0, hi0);
  var x = base * u + (L > 1 && Math.random() < 0.3 ? u / 2 : R(1, u - 1));
  return { u: u, x: x, lo: base * u, hi: base * u + u, ans: rndHalf(x, u) };
}
function placeDigitInfo(L) { var u = uniqDigit(dig(L)); u.d = +u.ch; u.v = u.d * pow10(u.pos); return u; }
function moreLessData(L) {
  var nd = L === 1 ? R(4, 5) : L === 2 ? R(5, 6) : R(5, 7);
  var us = L === 1 ? [10, 100, 1000] : L === 2 ? [1000, 10000, 100000] : [100, 1000, 10000, 100000];
  var u = P(us), s = '';
  for (var i = 0; i < nd; i++) { var dg = (L === 3 && Math.random() < 0.4) ? 9 : R(0, 9); if (i === 0 && dg === 0) dg = R(1, 9); s += dg; }
  var x = +s, up = Math.random() < 0.5;
  if (!up && x - u <= 0) up = true;
  return { x: x, u: u, up: up, ans: up ? x + u : x - u };
}

var T = {};
T.store_tall = [
  function verdi(L) {
    var u = placeDigitInfo(L);
    return Q('store_tall', L, { text: 'Hva er verdien av sifferet ' + u.d + ' i tallet ' + N(+u.s) + '?', num: u.v,
      dist: [u.d, u.v * 10, u.pos > 0 ? u.v / 10 : null, u.v * 100, u.d * pow10(u.pos + 2)],
      hint: 'Se hvilken plass sifferet st\u00e5r p\u00e5: enere, tiere, hundrere ...',
      expl: ['Sifferet ' + u.d + ' st\u00e5r p\u00e5 ' + PLACE[u.pos] + '.', 'Verdien er ' + u.d + ' \u00d7 ' + N(pow10(u.pos)) + ' = ' + N(u.v) + '.'] });
  },
  function plassnavn(L) {
    var u = uniqDigit(Math.max(dig(L), 4));
    return Q('store_tall', L, { text: 'P\u00e5 hvilken plass st\u00e5r sifferet ' + u.ch + ' i tallet ' + N(+u.s) + '?', pmc: 1, ans: PNAMES[u.pos],
      dist: PNAMES.filter(function (n, i) { return i !== u.pos; }),
      hint: 'Tell fra h\u00f8yre: enere, tiere, hundrere, tusener ...',
      expl: ['Sifferet ' + u.ch + ' st\u00e5r p\u00e5 ' + PLACE[u.pos] + '.', 'Svar: ' + PNAMES[u.pos] + '.'] });
  },
  function avrunding(L) {
    var r = roundData(L), x = r.x, u = r.u, wrong = r.ans === r.lo ? r.hi : r.lo;
    var dgt = Math.floor(x / (u / 10)) % 10;
    return Q('store_tall', L, { text: 'Rund av ' + N(x) + ' til n\u00e6rmeste ' + unitName(u) + '.', num: r.ans,
      dist: [wrong, rndHalf(x, u * 10), u > 10 ? rndHalf(x, u / 10) : null, r.ans + u, r.ans - u],
      hint: 'Se p\u00e5 sifferet rett til h\u00f8yre for avrundingsplassen. 5 eller mer: rund opp.',
      expl: ['Sifferet til h\u00f8yre er ' + dgt + '.', dgt >= 5 ? '5 eller mer, s\u00e5 vi runder opp.' : 'Mindre enn 5, s\u00e5 vi runder ned.', 'Svar: ' + N(r.ans) + '.'] });
  },
  function sammenlign(L) {
    var nums = varNums(L === 1 ? R(4, 5) : L === 2 ? R(5, 6) : 7, 4, L === 1 ? 0 : L === 2 ? 1 : 2);
    var big = Math.random() < 0.5, s = sortNum(nums), ans = big ? s[3] : s[0];
    var others = nums.filter(function (n) { return n !== ans; });
    return Q('store_tall', L, { text: 'Hvilket tall er ' + (big ? 'st\u00f8rst' : 'minst') + '?', pmc: 1, ans: N(ans), dist: others,
      hint: 'Start med sifferet lengst til venstre. Er de like, g\u00e5 videre til neste.',
      expl: ['Sammenlign siffer for siffer fra venstre.', 'Rekkef\u00f8lge: ' + s.map(N).join(' < '), (big ? 'St\u00f8rst' : 'Minst') + ': ' + N(ans) + '.'] });
  },
  function rekkefolge(L) {
    var k = L === 1 ? 3 : 4;
    var nums = varNums(L === 1 ? R(3, 4) : L === 2 ? R(4, 5) : 6, k, L === 3 ? 2 : 0);
    var asc = Math.random() < 0.5, s = sortNum(nums); if (!asc) s.reverse();
    var ans = s.map(N).join(', ');
    var others = perms(s).map(function (p) { return p.map(N).join(', '); }).filter(function (x) { return x !== ans; });
    return Q('store_tall', L, { text: 'Hvilken rekke g\u00e5r fra ' + (asc ? 'minst til st\u00f8rst' : 'st\u00f8rst til minst') + '?', pmc: 1, ans: ans, dist: others,
      hint: 'Finn f\u00f8rst det ' + (asc ? 'minste' : 'st\u00f8rste') + ' tallet.',
      expl: ['Sammenlign tallene siffer for siffer.', 'Riktig rekke: ' + ans + '.'] });
  },
  function utvidet(L) {
    var nd = L === 1 ? R(4, 5) : L === 2 ? R(5, 6) : R(6, 7), s = String(R(1, 9));
    for (var i = 1; i < nd; i++) s += Math.random() < 0.3 ? '0' : String(R(1, 9));
    var n = +s, ps = partsOf(n);
    if (ps.length < 2) throw new Error('utvidet');
    var ans = ps.map(N).join(' + '), cands = [];
    ps.forEach(function (v, i) {
      [v * 10, v >= 10 ? v / 10 : null].forEach(function (w) { if (w == null) return; var c = ps.slice(); c[i] = w; cands.push(c.map(N).join(' + ')); });
    });
    return Q('store_tall', L, { text: 'Hvilken utvidet form passer til ' + N(n) + '?', pmc: 1, ans: ans, dist: shuffle(cands),
      hint: 'Skriv hvert siffer med riktig plassverdi.',
      expl: ['Del tallet etter plassverdi.', N(n) + ' = ' + ans + '.'] });
  },
  function manglerDel(L) {
    var nd = L === 1 ? 4 : L === 2 ? R(5, 6) : R(6, 7), s = String(R(1, 9));
    for (var i = 1; i < nd; i++) s += String(R(1, 9));
    var n = +s, ps = partsOf(n), h = R(0, ps.length - 1), v = ps[h];
    var shown = ps.map(function (p, i) { return i === h ? '___' : N(p); }).join(' + ');
    return Q('store_tall', L, { type: 'input', text: 'Hva mangler?\n' + shown + ' = ' + N(n), num: v, dist: [],
      hint: 'Se p\u00e5 hvilket siffer i ' + N(n) + ' som ikke er med, og hvilken plass det st\u00e5r p\u00e5.',
      expl: ['Tallet ' + N(n) + ' har delene ' + ps.map(N).join(', ') + '.', 'Den som mangler er ' + N(v) + '.'] });
  },
  function ordTilTall(L) {
    var n = wordNum(L);
    var cands = [n * 10, n % 10 === 0 ? n / 10 : null].concat(mangle(n));
    return Q('store_tall', L, { text: 'Skriv som tall:\n' + words(n), num: n, dist: cands,
      hint: 'Ta millioner, tusen og enere hver for seg.',
      expl: [words(n) + ' = ' + N(n) + '.'] });
  },
  function tallTilOrd(L) {
    var n = wordNum(L), ds = mangle(n);
    if (ds.length < 3) throw new Error('tallTilOrd');
    return Q('store_tall', L, { text: 'Hvordan skriver vi ' + N(n) + ' med ord?', pmc: 1, ans: words(n), dist: ds.map(words),
      hint: 'Les tallet i grupper p\u00e5 tre siffer.',
      expl: [N(n) + ' skrives: ' + words(n) + '.'] });
  },
  function merMindre(L) {
    var d = moreLessData(L);
    return Q('store_tall', L, { text: 'Hva er ' + N(d.u) + (d.up ? ' mer' : ' mindre') + ' enn ' + N(d.x) + '?', num: d.ans,
      dist: [d.up ? d.x + d.u / 10 : d.x - d.u / 10, d.up ? d.x + d.u * 10 : d.x - d.u * 10, d.up ? d.x - d.u : d.x + d.u, d.up ? d.x + 10 * d.u / 10 + d.u : d.x - d.u - d.u / 10],
      hint: 'Hvilket siffer endrer seg? Pass p\u00e5 n\u00e5r det er 9 i veien.',
      expl: [N(d.x) + (d.up ? ' + ' : ' \u2212 ') + N(d.u) + ' = ' + N(d.ans) + '.'] });
  },
  function antallEnheter(L) {
    var u = P(L === 1 ? [10, 100] : L === 2 ? [100, 1000] : [1000, 10000]);
    var k = R(L === 1 ? 2 : 11, L === 1 ? 99 : 999), x = k * u + R(0, u - 1);
    var nm = u === 10 ? 'tiere' : u === 100 ? 'hundrere' : u === 1000 ? 'tusener' : 'titusener';
    return Q('store_tall', L, { text: 'Hvor mange hele ' + nm + ' er det i ' + N(x) + '?', num: k,
      dist: [k * 10, k + 1, Math.floor(k / 10), k - 1],
      hint: 'Dele p\u00e5 ' + N(u) + ' og se bort fra resten.',
      expl: [N(x) + ' \u00f7 ' + N(u) + ' er litt over ' + N(k) + '.', 'Svar: ' + N(k) + '.'] });
  }
];

// ---------- regning ----------
function opsForm(L) {
  var a, b, c, d, e, s, forms = [];
  if (L === 1) {
    forms.push(function () { a = R(2, 9); b = R(2, 6); c = R(2, 6); return { str: a + ' + ' + b + ' \u00d7 ' + c, val: a + b * c, wrong: (a + b) * c, ex: ['Gange f\u00f8r pluss: ' + b + ' \u00d7 ' + c + ' = ' + b * c, a + ' + ' + b * c + ' = ' + (a + b * c)] }; });
    forms.push(function () { a = R(3, 9); b = R(3, 9); c = R(2, Math.min(20, a * b - 1)); return { str: a + ' \u00d7 ' + b + ' \u2212 ' + c, val: a * b - c, wrong: a * (b - c), ex: ['Gange f\u00f8rst: ' + a + ' \u00d7 ' + b + ' = ' + a * b, a * b + ' \u2212 ' + c + ' = ' + (a * b - c)] }; });
  } else if (L === 2) {
    forms.push(function () { a = R(2, 10); b = R(2, 10); c = R(2, 6); return { str: '(' + a + ' + ' + b + ') \u00d7 ' + c, val: (a + b) * c, wrong: a + b * c, ex: ['Parentes f\u00f8rst: ' + a + ' + ' + b + ' = ' + (a + b), (a + b) + ' \u00d7 ' + c + ' = ' + (a + b) * c] }; });
    forms.push(function () { a = R(2, 9); b = R(5, 12); c = R(1, b - 2); return { str: a + ' \u00d7 (' + b + ' \u2212 ' + c + ')', val: a * (b - c), wrong: a * b - c, ex: ['Parentes f\u00f8rst: ' + b + ' \u2212 ' + c + ' = ' + (b - c), a + ' \u00d7 ' + (b - c) + ' = ' + a * (b - c)] }; });
    forms.push(function () { a = R(5, 30); b = R(2, 9); c = R(2, 9); d = R(1, 20); return { str: a + ' + ' + b + ' \u00d7 ' + c + ' \u2212 ' + d, val: a + b * c - d, wrong: (a + b) * c - d, ex: ['Gange f\u00f8rst: ' + b + ' \u00d7 ' + c + ' = ' + b * c, a + ' + ' + b * c + ' \u2212 ' + d + ' = ' + (a + b * c - d)] }; });
    forms.push(function () { c = R(2, 6); s = c * R(2, 8); a = R(1, s - 1); b = s - a; return { str: '(' + a + ' + ' + b + ') \u00f7 ' + c, val: s / c, wrong: a + b / c, ex: ['Parentes f\u00f8rst: ' + a + ' + ' + b + ' = ' + s, s + ' \u00f7 ' + c + ' = ' + s / c] }; });
  } else {
    forms.push(function () { a = R(3, 9); b = R(3, 9); c = R(2, 9); d = R(2, 9); return { str: a + ' \u00d7 ' + b + ' + ' + c + ' \u00d7 ' + d, val: a * b + c * d, wrong: (a * b + c) * d, ex: ['Gange f\u00f8rst: ' + a * b + ' og ' + c * d, a * b + ' + ' + c * d + ' = ' + (a * b + c * d)] }; });
    forms.push(function () { a = R(10, 20); b = a - R(2, 10); c = R(2, 6); d = R(2, 6); return { str: '(' + a + ' \u2212 ' + b + ') \u00d7 (' + c + ' + ' + d + ')', val: (a - b) * (c + d), wrong: a - b * c + d, ex: ['Parentesene: ' + (a - b) + ' og ' + (c + d), (a - b) + ' \u00d7 ' + (c + d) + ' = ' + (a - b) * (c + d)] }; });
    forms.push(function () { a = R(3, 12); b = R(2, 6); c = R(2, 6); d = R(1, 30); return { str: a + ' \u00d7 (' + b + ' + ' + c + ') \u2212 ' + d, val: a * (b + c) - d, wrong: a * b + c - d, ex: ['Parentes f\u00f8rst: ' + b + ' + ' + c + ' = ' + (b + c), a + ' \u00d7 ' + (b + c) + ' = ' + a * (b + c), a * (b + c) + ' \u2212 ' + d + ' = ' + (a * (b + c) - d)] }; });
    forms.push(function () { e = R(2, 6); d = e * R(2, 9); a = R(5, 30); b = R(2, 9); c = R(2, 9); return { str: a + ' + ' + b + ' \u00d7 ' + c + ' \u2212 ' + d + ' \u00f7 ' + e, val: a + b * c - d / e, wrong: a + b * c - d, ex: ['\u00d7 og \u00f7 f\u00f8rst: ' + b * c + ' og ' + d / e, a + ' + ' + b * c + ' \u2212 ' + d / e + ' = ' + (a + b * c - d / e)] }; });
  }
  for (var i = 0; i < 50; i++) { var f = P(forms)(); if (f.val > 0 && f.wrong !== f.val) return f; }
  throw new Error('opsForm');
}
function multData(L) {
  var a, b;
  if (L === 1) { a = R(2, 10); b = R(2, 10); }
  else if (L === 2) { a = R(12, 39); b = R(3, 9); if (Math.random() < 0.5) { var t0 = a; a = b; b = t0; } }
  else { var v3 = R(0, 2); if (v3 === 0) { a = R(2, 9) * 10; b = R(2, 9) * 10; } else if (v3 === 1) { a = R(1, 9) * 50; b = R(2, 8); if (Math.random() < 0.5) { var t1 = a; a = b; b = t1; } } else { a = R(11, 15); b = R(11, 15); } }
  return { a: a, b: b };
}
function divData(L) {
  var d, q;
  if (L === 1) { d = R(2, 9); q = R(2, 10); }
  else if (L === 2) { d = R(3, 9); q = R(11, 20); }
  else if (Math.random() < 0.5) { d = R(2, 9); q = R(2, 9) * 10; }
  else { d = P([2, 4]); q = R(2, 6) * 50; }
  return { d: d, q: q };
}
function shiftCase(L) {
  var k = L === 1 ? R(1, 2) : R(1, 3), mul = L === 1 ? true : Math.random() < 0.5, x;
  if (mul) x = L === 1 ? R(2, 99) : R(11, 999); else x = R(2, 99) * pow10(k) + (L === 3 ? 0 : 0);
  var ans = mul ? x * pow10(k) : x / pow10(k);
  return { x: x, k: k, mul: mul, ans: ans };
}

T.regning = [
  function gange(L) {
    var d = multData(L), a = d.a, b = d.b, ans = a * b, x = Math.max(a, b), y = Math.min(a, b), lines;
    if (x % 10 === 0 && y % 10 === 0) { lines = [(x / 10) + ' × ' + (y / 10) + ' = ' + N(x * y / 100), 'Legg til to nuller: ' + N(x * y) + '.']; }
    else if (x % 10 === 0) { lines = [(x / 10) + ' × ' + y + ' = ' + N(x * y / 10), 'Gang med 10: ' + N(x * y) + '.']; }
    else if (y >= 10) { var p1 = x * (y - y % 10), p2 = x * (y % 10); lines = [x + ' \u00d7 ' + (y - y % 10) + ' = ' + N(p1), x + ' \u00d7 ' + (y % 10) + ' = ' + N(p2), N(p1) + ' + ' + N(p2) + ' = ' + N(ans)]; }
    else { var q1 = (x - x % 10) * y, q2 = (x % 10) * y; lines = [(x - x % 10) + ' \u00d7 ' + y + ' = ' + N(q1), (x % 10) + ' \u00d7 ' + y + ' = ' + N(q2), N(q1) + ' + ' + N(q2) + ' = ' + N(ans)]; }
    var noShift = y >= 10 ? x * (y % 10) + x * Math.floor(y / 10) : ans + y;
    return Q('regning', L, { text: 'Regn ut: ' + N(a) + ' \u00d7 ' + N(b), num: ans, dist: [ans + 10, ans - 10, ans + 100, ans - 100, noShift],
      hint: 'Del opp det ene tallet i tiere og enere.', expl: lines });
  },
  function dele(L) {
    var d, q;
    var dd = divData(L); d = dd.d; q = dd.q;
    var x = d * q, rev = +String(q).split('').reverse().join('');
    return Q('regning', L, { text: 'Regn ut: ' + N(x) + ' \u00f7 ' + d, num: q, dist: [q + 1, q - 1, q + 10, q - 10, rev !== q ? rev : null],
      hint: 'Hva m\u00e5 du gange ' + d + ' med for \u00e5 f\u00e5 ' + N(x) + '?',
      expl: ['Tenk: ' + d + ' \u00d7 ? = ' + N(x) + '.', d + ' \u00d7 ' + q + ' = ' + N(x) + ', s\u00e5 svaret er ' + q + '.'] });
  },
  function deleMedRest(L) {
    var d = L === 1 ? R(2, 5) : R(3, 9), q = R(3, L === 1 ? 10 : 12), r = R(1, d - 1), x = q * d + r, ans = q + ' rest ' + r;
    return Q('regning', L, { text: 'Regn ut ' + N(x) + ' \u00f7 ' + d + '. Svar med rest.', pmc: 1, ans: ans,
      dist: [(q + 1) + ' rest ' + r, q + ' rest ' + (r + 1), r + ' rest ' + q, (q - 1) + ' rest ' + (r + d), (q + 1) + ' rest ' + (d - r)],
      hint: 'Finn n\u00e6rmeste gangetabell-tall under ' + N(x) + '.',
      expl: [d + ' \u00d7 ' + q + ' = ' + N(q * d) + '.', N(x) + ' \u2212 ' + N(q * d) + ' = ' + r + '.', 'Svar: ' + ans + '.'] });
  },
  function restOrd(L) {
    var d = L === 1 ? R(2, 5) : R(3, 9), q = R(3, L === 1 ? 10 : 12), r = R(1, d - 1), x = q * d + r, nm = names(1)[0];
    var askRest = Math.random() < 0.5;
    return Q('regning', L, { type: 'input', text: nm + ' har ' + N(x) + ' kort og deler dem likt p\u00e5 ' + d + ' venner. ' + (askRest ? 'Hvor mange kort blir til overs?' : 'Hvor mange kort f\u00e5r hver venn?'),
      num: askRest ? r : q, hint: 'Finn hvor mange ganger ' + d + ' g\u00e5r opp i ' + N(x) + '.',
      expl: [d + ' \u00d7 ' + q + ' = ' + N(q * d) + '.', N(x) + ' \u2212 ' + N(q * d) + ' = ' + r + '.', askRest ? 'Til overs: ' + r + ' kort.' : 'Hver f\u00e5r ' + q + ' kort.'] });
  },
  function rekkef(L) {
    var f = opsForm(L);
    return Q('regning', L, { text: 'Regn ut: ' + f.str, num: f.val, dist: [f.wrong, f.val + 1, f.val - 1, f.val + 10],
      hint: 'Parentes f\u00f8rst, s\u00e5 \u00d7 og \u00f7, til slutt + og \u2212.', expl: f.ex });
  },
  function ordMult(L) {
    var c = R(0, 4), n, k, nm = names(1)[0], t, noun, verb = null;
    if (L === 1) { n = R(2, 5); k = R(11, 20); } else if (L === 2) { n = R(3, 9); k = R(12, 39); } else if (Math.random() < 0.5) { n = R(2, 9) * 10; k = R(2, 9) * 10; } else { n = R(3, 8); k = R(2, 9) * 50; }
    if (c === 0) { k = 64; if (L === 1) n = R(2, 3); if (L === 3) n = P([5, 10, 20]); }
    var q;
    if (c === 0) { t = 'Du har ' + n + ' stabler med 64 blokker i Tallriket.'; q = 'Hvor mange blokker er det til sammen?'; noun = 'blokker'; verb = 'bruker'; }
    else if (c === 1) { t = 'Regnevokteren samler ' + k + ' krystaller hver dag i ' + n + ' dager.'; q = 'Hvor mange krystaller har han til sammen?'; noun = 'krystaller'; verb = 'bruker'; }
    else if (c === 2) { t = nm + ' l\u00f8per ' + k + ' meter hver dag i ' + n + ' dager.'; q = 'Hvor mange meter l\u00f8per hun til sammen?'; noun = 'meter'; }
    else if (c === 3) { t = 'Det er ' + n + ' esker. I hver eske er det ' + k + ' kort.'; q = 'Hvor mange kort er det til sammen?'; noun = 'kort'; verb = 'gir bort'; }
    else { t = 'Skolen kj\u00f8per ' + n + ' pakker med ' + k + ' blyanter.'; q = 'Hvor mange blyanter er det til sammen?'; noun = 'blyanter'; verb = 'deler ut'; }
    var tot = n * k, s = 0;
    if (L === 3 && verb && Math.random() < 0.6) { s = R(1, 9) * 10; q = 'Etterp\u00e5 ' + verb + ' du ' + s + ' ' + noun + '. Hvor mange er igjen?'; }
    var ans = tot - s;
    return Q('regning', L, { text: t + '\n' + q, num: ans, dist: [n + k, ans + 10, ans - 10, ans + 100, s ? tot : ans - 100, s ? tot + s : ans + k],
      hint: 'Hvor mange er det i hver gruppe, og hvor mange grupper?',
      expl: [n + ' \u00d7 ' + k + ' = ' + N(tot) + '.'].concat(s ? [N(tot) + ' \u2212 ' + s + ' = ' + N(ans) + '.'] : []) });
  },
  function ordDele(L) {
    var d, q;
    var dv = divData(L); d = dv.d; q = dv.q;
    var rem = L >= 2 && Math.random() < 0.4 ? 1 : 0;
    if (rem) { d = R(3, 9); q = R(3, 12); rem = R(1, d - 1); }
    var x = d * q + rem, nm = names(2);
    var c = R(0, 3), t, ask, ans;
    if (rem) {
      if (c < 2) { t = 'Du har ' + N(x) + ' blokker i Tallriket. Hver kiste rommer ' + d + ' blokker.'; ask = 'Hvor mange kister f\u00e5r du helt fulle?'; ans = q; }
      else { t = nm[0] + ' har ' + N(x) + ' kort og pakker dem i bunker med ' + d + ' kort.'; ask = 'Hvor mange kort blir til overs?'; ans = rem; }
    } else {
      if (c === 0) { t = N(x) + ' oppgaver fordeles likt p\u00e5 ' + d + ' elever.'; ask = 'Hvor mange oppgaver f\u00e5r hver elev?'; }
      else if (c === 1) { t = 'Du har ' + N(x) + ' blokker. Hver kiste rommer ' + d + ' blokker.'; ask = 'Hvor mange kister trenger du?'; }
      else if (c === 2) { t = nm[0] + ' deler ' + N(x) + ' kr likt mellom ' + d + ' s\u00f8sken.'; ask = 'Hvor mange kr f\u00e5r hver?'; }
      else { t = N(x) + ' elever skal fordeles likt p\u00e5 ' + d + ' lag.'; ask = 'Hvor mange elever blir det p\u00e5 hvert lag?'; }
      ans = q;
    }
    return Q('regning', L, { text: t + '\n' + ask, num: ans, dist: [ans + 1, ans - 1, ans + 10, ans - 10, rem ? q + 1 : d],
      hint: 'Del ' + N(x) + ' p\u00e5 ' + d + '.',
      expl: [d + ' \u00d7 ' + q + ' = ' + N(d * q) + '.'].concat(rem ? [N(x) + ' \u2212 ' + N(d * q) + ' = ' + rem + '.'] : []) });
  },
  function titalls(L) {
    var s = shiftCase(L);
    if (L === 3 && Math.random() < 0.5) {
      var k = R(2, 3), m = R(11, 99), v = m * pow10(k);
      return Q('regning', L, { text: 'Hvilket tall mangler?\n___ \u00d7 ' + N(pow10(k)) + ' = ' + N(v), num: m, dist: [m * 10, m / 10 === Math.floor(m / 10) ? m / 10 : null, v * 10],
        hint: 'Hvor mange nuller har ' + N(pow10(k)) + '?', expl: [N(v) + ' \u00f7 ' + N(pow10(k)) + ' = ' + N(m) + '.'] });
    }
    var wrongs = s.mul ? [s.ans * 10, s.ans / 10, s.x * pow10(s.k - 1), s.x * pow10(s.k + 1)] : [s.ans * 10, s.ans / 10, s.x / pow10(s.k - 1)];
    return Q('regning', L, { text: 'Regn ut: ' + N(s.x) + (s.mul ? ' \u00d7 ' : ' \u00f7 ') + N(pow10(s.k)), num: s.ans, dist: wrongs,
      hint: s.mul ? 'Hver 0 i ' + N(pow10(s.k)) + ' flytter sifrene ett hakk til venstre.' : 'Fjern nuller: hver 0 flytter sifrene ett hakk til h\u00f8yre.',
      expl: [(s.mul ? 'Gange' : 'Dele') + ' med ' + N(pow10(s.k)) + ' flytter sifrene ' + s.k + ' plass' + (s.k > 1 ? 'er' : '') + '.', 'Svar: ' + N(s.ans) + '.'] });
  },
  function hoderegning(L) {
    var opts = [], n, ans, text, ex, hint;
    if (L === 1) opts = ['fem', 'ni'];
    else if (L === 2) opts = ['tjuefem', 'nittini'];
    else opts = ['tjuefem', 'nittini', 'femten'];
    var v = P(opts);
    if (v === 'fem') { n = R(2, 20) * 2; ans = 5 * n; text = 'Smart triks: Regn ut 5 \u00d7 ' + n; hint = 'Regn 10 \u00d7 ' + n + ' og ta halvparten.'; ex = ['10 \u00d7 ' + n + ' = ' + 10 * n + '.', 'Halvparten: ' + N(ans) + '.']; }
    else if (v === 'ni') { n = R(3, 12); ans = 9 * n; text = 'Smart triks: Regn ut 9 \u00d7 ' + n; hint = '9 \u00d7 ' + n + ' = 10 \u00d7 ' + n + ' minus ' + n + '.'; ex = ['10 \u00d7 ' + n + ' = ' + 10 * n + '.', 10 * n + ' \u2212 ' + n + ' = ' + ans + '.']; }
    else if (v === 'tjuefem') { n = R(1, L === 2 ? 10 : 20) * 4; ans = 25 * n; text = 'Smart triks: Regn ut 25 \u00d7 ' + n; hint = '25 \u00d7 4 = 100. Hvor mange firere er det i ' + n + '?'; ex = [n + ' = ' + n / 4 + ' \u00d7 4.', n / 4 + ' \u00d7 100 = ' + N(ans) + '.']; }
    else if (v === 'nittini') { n = R(3, L === 2 ? 12 : 25); ans = 99 * n; text = 'Smart triks: Regn ut 99 \u00d7 ' + n; hint = '99 er 1 mindre enn 100.'; ex = ['100 \u00d7 ' + n + ' = ' + N(100 * n) + '.', N(100 * n) + ' \u2212 ' + n + ' = ' + N(ans) + '.']; }
    else { n = R(6, 16) * 2; ans = 15 * n; text = 'Smart triks: Regn ut 15 \u00d7 ' + n; hint = '15 \u00d7 n = 10 \u00d7 n + 5 \u00d7 n.'; ex = ['10 \u00d7 ' + n + ' = ' + 10 * n + ', 5 \u00d7 ' + n + ' = ' + 5 * n + '.', 10 * n + ' + ' + 5 * n + ' = ' + ans + '.']; }
    return Q('regning', L, { text: text, num: ans, dist: [ans + 10, ans - 10, ans + n, ans - n, ans * 10], hint: hint, expl: ex });
  },
  function manglerTall(L) {
    var a, b;
    if (L === 1) { a = R(2, 9); b = R(2, 12); } else if (L === 2) { a = R(6, 9); b = R(11, 20); } else { a = P([20, 30, 40, 50]); b = R(2, 12); }
    var div = Math.random() < 0.4;
    if (div) { var x = a * b;
      return Q('regning', L, { type: 'input', text: 'Hvilket tall mangler?\n___ \u00f7 ' + a + ' = ' + b, num: x, dist: [], hint: 'Bruk det motsatte regnestykket: gange.', expl: [b + ' \u00d7 ' + a + ' = ' + N(x) + '.'] }); }
    return Q('regning', L, { type: 'input', text: 'Hvilket tall mangler?\n___ \u00d7 ' + a + ' = ' + N(a * b), num: b, dist: [], hint: 'Bruk det motsatte regnestykket: dele.', expl: [N(a * b) + ' \u00f7 ' + a + ' = ' + b + '.'] });
  }
];

// ---------- desimaltall ----------
function decStr(i, s) { return i + ',' + s; }
function decDigitInfo(L) {
  var dn = L, ip = R(0, 99) + (L > 1 ? 0 : 0);
  for (var t = 0; t < 1000; t++) {
    var ints = String(R(1, 99)), fr = '';
    for (var i = 0; i < dn; i++) fr += R(i === dn - 1 ? 1 : 0, 9);
    var all = ints + fr, idx = R(0, all.length - 1), ch = all.charAt(idx);
    if (ch !== '0' && all.split(ch).length === 2) {
      var pos = idx < ints.length ? ints.length - 1 - idx : -(idx - ints.length + 1);
      return { str: ints + ',' + fr, ch: +ch, pos: pos, dn: dn, ints: ints, fr: fr };
    }
  }
  throw new Error('decDigit');
}
function decPool(L) {
  for (var t = 0; t < 300; t++) {
    var a = R(1, 9), b = R(1, 9), c = R(1, 9), i = L === 3 ? R(1, 9) : (L === 2 ? R(0, 5) : 0);
    var pool = L === 1 ? [String(a), String(b), a + '' + b, b + '' + a, '0' + a, c + '' + a] : L === 2 ? [String(a), a + '' + b, b + '' + a, '0' + a, a + '0' + b, a + '' + b + c] : [a + '' + b + c, a + '' + c + b, b + '' + a + c, '0' + a + b, a + '' + b, a + '0' + c];
    var chosen = shuffle(pool).slice(0, 4), vals = {}, ok = true;
    chosen.forEach(function (s) { var v = +('0.' + s); if (vals[v] || /0$/.test(s)) ok = false; vals[v] = 1; });
    if (ok) return chosen.map(function (s) { return { s: decStr(i, s), v: +(i + '.' + s) }; });
  }
  throw new Error('decPool');
}
function addSubData(L) {
  var da, db, a, b, sub = Math.random() < 0.5;
  if (L === 1) { da = 1; db = 1; a = R(11, 99); b = R(11, 99); }
  else if (L === 2) { da = 1; db = 1; a = R(11, 199); b = R(11, 99); }
  else if (Math.random() < 0.5) { da = 2; db = 2; a = R(1, 16) * 25; b = R(1, 16) * 25; } else if (Math.random() < 0.5) { da = 1; db = 1; a = R(101, 399); b = R(11, 199); } else { da = 0; db = 1; a = R(5, 20); b = R(11, 99); }
  if (da === 0) sub = true;
  var A = a / pow10(da), B = b / pow10(db);
  if (sub && A <= B) { var t = A; A = B; B = t; var td = da; da = db; db = td; var ta = a; a = b; b = ta; }
  var d = Math.max(da, db), ans = rd(sub ? A - B : A + B);
  var sa = String(a), sb = String(b), mis = sub ? Math.abs(+sa - +sb) / pow10(d) : (+sa + +sb) / pow10(d);
  return { A: A, B: B, da: da, db: db, d: d, sub: sub, ans: ans, mis: mis };
}
function roundDec(s, d, t) { var unit = pow10(d - t); return Math.floor((s + unit / 2) / unit) / pow10(t); }

T.desimal = [
  function plassverdi(L) {
    var u = decDigitInfo(L);
    var ordName = ['', 'tideler', 'hundredeler', 'tusendeler'];
    if (Math.random() < 0.6 || u.pos > 0) {
      var v = u.ch * (u.pos >= 0 ? pow10(u.pos) : 1 / pow10(-u.pos));
      return Q('desimal', L, { text: 'Hva er verdien av sifferet ' + u.ch + ' i tallet ' + u.str + '?', num: v,
        dist: [u.ch, v * 10, v / 10, u.ch / 10 === v ? null : u.ch / 10, v * 100], step: 0.1,
        hint: 'Etter komma kommer tideler, hundredeler, tusendeler.',
        expl: ['Sifferet ' + u.ch + ' st\u00e5r p\u00e5 ' + (u.pos >= 0 ? PLACE[u.pos] : ordName[-u.pos] + 'plassen') + '.', 'Verdien er ' + N(v) + '.'] });
    }
    return Q('desimal', L, { text: 'Hvilket siffer st\u00e5r p\u00e5 ' + ordName[-u.pos].replace('er', 'els') + 'plassen i tallet ' + u.str + '?', num: u.ch, pmc: 1,
      dist: (u.ints + u.fr).split('').filter(function (c) { return +c !== u.ch; }).map(Number),
      hint: 'F\u00f8rste siffer etter komma er tideler.', expl: ['Sifferet er ' + u.ch + '.'] });
  },
  function sammenlign(L) {
    var pool = decPool(L), big = Math.random() < 0.5, s = pool.slice().sort(function (a, b) { return a.v - b.v; }), ans = big ? s[3] : s[0];
    return Q('desimal', L, { text: 'Hvilket tall er ' + (big ? 'st\u00f8rst' : 'minst') + '?', pmc: 1, ans: ans.s, dist: pool.filter(function (x) { return x !== ans; }).map(function (x) { return x.s; }),
      hint: 'Sammenlign tideler f\u00f8rst, s\u00e5 hundredeler. Ikke tell siffer!',
      expl: ['Sorter: ' + s.map(function (x) { return x.s; }).join(' < '), (big ? 'St\u00f8rst: ' : 'Minst: ') + ans.s + '.'] });
  },
  function rekkefolge(L) {
    var pool = decPool(L).slice(0, L === 3 ? 4 : 3), s = pool.slice().sort(function (a, b) { return a.v - b.v; }).map(function (x) { return x.s; }), ans = s.join(' < ');
    var others = perms(s).map(function (p) { return p.join(' < '); }).filter(function (x) { return x !== ans; });
    return Q('desimal', L, { text: 'Hvilken rekke er sortert fra minst til st\u00f8rst?', pmc: 1, ans: ans, dist: others,
      hint: 'Sammenlign tideler f\u00f8rst.', expl: ['Riktig rekkef\u00f8lge: ' + ans + '.'] });
  },
  function pluss(L) {
    var d = addSubData(L), op = d.sub ? ' \u2212 ' : ' + ';
    var line = Nf(d.A, d.d) + op + Nf(d.B, d.d) + ' = ' + Nf(d.ans, d.d);
    return Q('desimal', L, { text: 'Regn ut: ' + N(d.A) + op + N(d.B), num: d.ans, step: d.d >= 2 ? 0.01 : 0.1,
      dist: [d.mis, d.ans + 0.1, d.ans - 0.1, d.ans + 1, d.ans - 1, d.ans + 0.01],
      hint: 'Sett komma under komma. Fyll inn nuller ved behov.',
      expl: ['Komma under komma:', Nf(d.A, d.d) + op + Nf(d.B, d.d), 'Svar: ' + N(d.ans) + '.'] });
  },
  function tiToer(L) {
    var s = shiftCase(L), x = s.mul && L > 1 && Math.random() < 0.6 ? R(11, 999) / 100 : s.x;
    var ans = s.mul ? x * pow10(s.k) : x / pow10(s.k);
    if (L === 3 && !s.mul) { x = R(2, 99); }
    ans = s.mul ? x * pow10(s.k) : x / pow10(s.k);
    return Q('desimal', L, { text: 'Regn ut: ' + N(x) + (s.mul ? ' \u00d7 ' : ' \u00f7 ') + N(pow10(s.k)), num: ans, step: 0.1,
      dist: [ans * 10, ans / 10, s.mul ? x / pow10(s.k) : x * pow10(s.k), s.mul ? x * pow10(s.k + 1) : x / pow10(s.k + 1)],
      hint: s.mul ? 'Komma flytter seg mot h\u00f8yre.' : 'Komma flytter seg mot venstre.',
      expl: [(s.mul ? 'Gange' : 'Dele') + ' med ' + N(pow10(s.k)) + ': flytt komma ' + s.k + ' plass' + (s.k > 1 ? 'er' : '') + (s.mul ? ' mot h\u00f8yre.' : ' mot venstre.'), 'Svar: ' + N(ans) + '.'] });
  },
  function gangeHel(L) {
    var dv = L >= 2 && Math.random() < 0.4, n = L === 1 ? R(2, 5) : R(3, 9), x, ans, text, ex;
    if (dv) {
      n = R(2, 9); var q = R(11, 99) / 10; x = rd(q * n); ans = q;
      text = 'Regn ut: ' + N(x) + ' \u00f7 ' + n; ex = [n + ' \u00d7 ' + N(q) + ' = ' + N(x) + '.', 'Svar: ' + N(q) + '.'];
      return Q('desimal', L, { text: text, num: ans, step: 0.1, dist: [ans * 10, ans / 10, ans + 0.1, ans - 0.1], hint: 'Hva ganger n gir tallet?'.replace('n', String(n)).replace('Hva ganger', 'Hva m\u00e5 du gange'), expl: ex });
    }
    var A = L === 1 ? R(11, 60) / 10 : L === 2 ? R(11, 99) / 10 : P([R(11, 99) / 10, R(2, 20) + 0.5]); if (L > 1 && Math.random() < 0.25) { A = 0.5; n = 2 * R(2, 15); }
    ans = rd(A * n);
    var digits = String(Math.round(A * pow10(L === 1 ? 1 : 2) * (Math.abs(A * 10 - Math.round(A * 10)) < 1e-9 && L > 1 ? 0.1 : 1))), tmp = Math.round(A * 100) * n / 100;
    return Q('desimal', L, { text: 'Regn ut: ' + N(A) + ' \u00d7 ' + n, num: ans, step: 0.1,
      dist: [ans * 10, ans / 10, Math.round(A * 10) * n, rd((Math.floor(A) * n) + (A - Math.floor(A)))],
      hint: 'Regn uten komma f\u00f8rst, og sett inn komma til slutt.',
      expl: ['Uten komma: ' + N(Math.round(A * (Math.abs(A * 10 - Math.round(A * 10)) < 1e-9 ? 10 : 100))) + ' \u00d7 ' + n + ' = ' + N(Math.round(A * (Math.abs(A * 10 - Math.round(A * 10)) < 1e-9 ? 10 : 100)) * n) + '.', 'Sett komma tilbake: ' + N(ans) + '.'] });
  },
  function penger(L) {
    var nm = names(1)[0], c = R(0, 2), t, ans, ex, hint;
    if (c === 0) {
      var a = (L === 1 ? R(5, 40) : R(5, 30)) + P([0, 0.5]), b = (L === 1 ? R(5, 30) : R(5, 40)) + P([0, 0.5]);
      if (L === 3) { var k = R(2, 5), c2 = R(5, 30) + P([0, 0.5]); ans = rd(k * a + c2); t = nm + ' kj\u00f8per ' + k + ' sjokolader til ' + kr(a) + ' per stykk og en brus til ' + kr(c2) + '. Hva betaler ' + 'hun' + ' til sammen?'; ex = [k + ' \u00d7 ' + kr(a) + ' = ' + kr(k * a) + '.', kr(k * a) + ' + ' + kr(c2) + ' = ' + kr(ans) + '.']; hint = 'Regn ut sjokoladene f\u00f8rst.'; }
      else { ans = rd(a + b); t = nm + ' kj\u00f8per en brus til ' + kr(a) + ' og en kake til ' + kr(b) + '. Hva betaler ' + 'hun' + ' til sammen?'; ex = [kr(a) + ' + ' + kr(b) + ' = ' + kr(ans) + '.']; hint = 'Legg sammen kronene og \u00f8rene hver for seg.'; }
      return Q('desimal', L, { text: t, ans: kr(ans), dist: [kr(ans + 1), kr(ans - 1), kr(ans + 0.5), kr(ans - 0.5), kr(ans + 10), kr(ans - 10)], hint: hint, expl: ex });
    }
    if (c === 1) {
      var pay = P([50, 100, 200]), price = (L === 1 ? R(11, pay / 2) : R(11, pay - 10)) + P([0, 0.5]);
      ans = rd(pay - price);
      return Q('desimal', L, { text: nm + ' betaler ' + pay + ' kr for en vare til ' + kr(price) + '. Hvor mye f\u00e5r ' + 'hun' + ' tilbake?', ans: kr(ans),
        dist: [kr(ans + 1), kr(ans - 1), kr(ans + 10), kr(ans - 10), kr(rd(price - Math.floor(price))), kr(ans + 0.1)], hint: 'Trekk prisen fra det du betalte.',
        expl: [pay + ' \u2212 ' + Nf(price, price % 1 ? 2 : 0) + ' = ' + Nf(ans, ans % 1 ? 2 : 0) + ' kr.'] });
    }
    var n = L === 1 ? R(2, 5) : L === 2 ? R(2, 9) : R(2, 6), each = (L === 1 ? R(2, 12) : L === 2 ? R(2, 15) : R(5, 30)) + P([0, 0.5]);
    if (L === 3) { var tot = rd(n * each); return Q('desimal', L, { text: n + ' venner deler regningen p\u00e5 ' + kr(tot) + ' likt. Hvor mye betaler hver?', ans: kr(each), dist: [kr(each * 10), kr(each / 10), kr(each + 0.5), kr(each - 0.5), kr(each + 1)], hint: 'Del totalen p\u00e5 antall venner.', expl: [kr(tot) + ' \u00f7 ' + n + ' = ' + kr(each) + '.'] }); }
    return Q('desimal', L, { text: nm + ' kj\u00f8per ' + n + ' epler til ' + kr(each) + ' per stykk. Hva koster det til sammen?', ans: kr(n * each),
      dist: [kr(n * each + 1), kr(n * each - 1), kr(n * each * 10), kr(n * each / 10), kr(n + each)], hint: 'Gang prisen med antallet.', expl: [n + ' \u00d7 ' + kr(each) + ' = ' + kr(n * each) + '.'] });
  },
  function tallinje(L) {
    var a = R(0, 9), step = L === 1 ? 0.1 : L === 2 ? 0.05 : 0.01, span = L === 1 ? 1 : L === 2 ? 0.5 : 0.1, t = R(1, L === 1 ? 9 : L === 2 ? 9 : 9);
    var marks = []; for (var i = 0; i <= 10; i++) marks.push(rd(a + i * step));
    var v = rd(a + t * step);
    return Q('desimal', L, { text: 'Hvilket tall peker pilen p\u00e5 p\u00e5 tallinjen?', num: v, step: step, visual: { kind: 'numberline', min: a, max: rd(a + span), marks: marks, highlight: v },
      dist: [v + step, v - step, rd(a + (10 - t) * step), v + 2 * step, v - 2 * step],
      hint: 'Tell hvor mange streker det er fra ' + N(a) + '. Hver strek er ' + N(step) + '.',
      expl: ['Det er ' + t + ' streker fra ' + N(a) + '.', N(a) + ' + ' + t + ' \u00d7 ' + N(step) + ' = ' + N(v) + '.'] });
  },
  function avrund(L) {
    var d = L === 1 ? 1 : L === 2 ? 2 : 3, t = L === 1 ? 0 : L === 2 ? P([0, 1]) : P([1, 2]);
    var s = R(Math.pow(10, d) + 1, 9 * pow10(d + 0) + 99);
    if (L === 3) s = R(1001, 9999);
    if (s % pow10(d - t) === 0) s += 1;
    var x = s / pow10(d), ans = roundDec(s, d, t), unit = pow10(d - t);
    var lo = Math.floor(s / unit) / pow10(t), hi = lo + 1 / pow10(t);
    var tn = ['hele tall', 'tiendedel', 'hundredel'][t];
    return Q('desimal', L, { text: 'Rund av ' + N(x) + ' til n\u00e6rmeste ' + tn + '.', num: ans, step: 1 / pow10(t),
      dist: [ans === lo ? hi : lo, rd(Math.floor(x)), roundDec(s, d, Math.max(0, t - 1)), roundDec(s, d, Math.min(d, t + 1))],
      hint: 'Se p\u00e5 sifferet rett etter avrundingsplassen. 5 eller mer: rund opp.',
      expl: ['Sifferet rett etter er ' + (Math.floor(s / (unit / 10)) % 10) + '.', 'Svar: ' + N(ans) + '.'] });
  },
  function utvidetDes(L) {
    var dg = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]), w = dg[0], a = dg[1], b = dg[2], c = dg[3], ans, text;
    if (L === 1) { ans = w + ',' + a; text = 'Skriv som desimaltall:\n' + w + ' hele og ' + a + ' tideler'; }
    else if (L === 2) { ans = w + ',' + a + b; text = 'Skriv som desimaltall:\n' + w + ' + ' + a + '/10 + ' + b + '/100'; }
    else { ans = w + ',' + a + '0' + c; text = 'Skriv som desimaltall:\n' + w + ' + ' + a + '/10 + ' + c + '/1000'; }
    var ds = L === 1 ? [w + ',' + a + a, a + ',' + w, w + a / 10 + ',0'] : L === 2 ? [w + ',' + b + a, w + ',' + a + '0' + b, a + ',' + w + b] : [w + ',' + a + c, w + ',' + a + c + '0', w + ',' + c + '0' + a, w + ',0' + a + c];
    return Q('desimal', L, { text: text, pmc: 1, ans: ans, dist: ds.filter(function (x) { return !/NaN/.test(x); }), hint: 'Tideler f\u00f8rst, s\u00e5 hundredeler, s\u00e5 tusendeler. Bruk 0 hvis en plass er tom.', expl: [text.split('\n')[1] + ' = ' + ans + '.'] });
  }
];

// ---------- negative tall ----------
function M(x) { return N(x); }
function compareNegPool(L) {
  var lim = L === 1 ? 9 : L === 2 ? 15 : 20;
  for (var t = 0; t < 300; t++) {
    var s = {}, arr = [];
    while (arr.length < 4) { var v = R(-lim, lim); if (!s[v]) { s[v] = 1; arr.push(v); } }
    if (arr.filter(function (x) { return x < 0; }).length >= 2) return arr;
  }
  return [-3, 5, -8, 2];
}
T.negative = [
  function tallinje(L) {
    var lo, hi, st, v, marks = [], i;
    if (L === 1) { lo = -6; hi = 6; st = 1; v = R(-6, 6); if (v === 0) v = -3; }
    else if (L === 2) { lo = -10; hi = 10; st = 2; do { v = R(-9, 9); } while (v % 2 === 0); }
    else { lo = -20; hi = 20; st = 4; do { v = R(-9, 9) * 2; } while (v % 4 === 0); }
    for (i = lo; i <= hi; i += st) marks.push(i);
    var u = L === 3 ? 2 : 1;
    return Q('negative', L, { text: 'Hvilket tall peker pilen p\u00e5?', num: v, neg: true, visual: { kind: 'numberline', min: lo, max: hi, marks: marks, highlight: v }, step: u,
      dist: [-v, v + u, v - u, -v + u, -v - u], hint: 'Negative tall ligger til venstre for 0.',
      expl: ['Pilen er til ' + (v < 0 ? 'venstre' : 'h\u00f8yre') + ' for 0.', 'Tallet er ' + M(v) + '.'] });
  },
  function temperatur(L) {
    var s, c, steps = [], t, ans;
    if (L === 1) { s = R(-5, 5); c = R(Math.abs(s) + 1, 9); var up = s < 0; steps = [up ? c : -c]; }
    else if (L === 2) { s = R(-12, 12); c = R(Math.abs(s) + 1, 18); steps = [s < 0 ? c : -c]; if (Math.random() < 0.3) steps = [s < 0 ? R(1, Math.abs(s)) : -R(1, s)]; }
    else { s = R(-10, 10); var c1 = R(3, 15), c2 = R(3, 15); steps = Math.random() < 0.5 ? [c1, -c2] : [-c1, c2]; }
    ans = s + sum(steps);
    if (Math.abs(ans) > 20 || Math.abs(s + steps[0]) > 20) return null;
    t = 'Det er ' + M(s) + ' \u00b0C. ' + steps.map(function (x, i) { return (i ? 'Senere ' : 'Utover dagen ') + (x > 0 ? 'stiger' : 'faller') + ' temperaturen ' + Math.abs(x) + ' grader.'; }).join(' ') + '\nHva er temperaturen n\u00e5? Svar i \u00b0C.';
    var first = s + steps[0];
    return Q('negative', L, { text: t, num: ans, neg: true, dist: [-ans, s - steps[0], s + Math.abs(steps[0]), first, Math.abs(s) + Math.abs(steps[0]), ans + 2, ans - 2],
      hint: 'Tegn en tallinje. Opp = pluss, ned = minus.',
      expl: ['Start: ' + M(s) + '.'].concat(steps.map(function (x, i) { var f = s + sum(steps.slice(0, i)); return M(f) + (x > 0 ? ' + ' : ' \u2212 ') + Math.abs(x) + ' = ' + M(f + x) + '.'; })) });
  },
  function sammenlign(L) {
    var arr = compareNegPool(L), mode = L === 3 ? P(['st', 'mi', 'nu']) : P(['st', 'mi']), ans, text;
    var s = sortNum(arr);
    if (mode === 'st') { ans = s[3]; text = 'Hvilket tall er st\u00f8rst?'; }
    else if (mode === 'mi') { ans = s[0]; text = 'Hvilket tall er minst?'; }
    else { var ab = arr.map(Math.abs); var m = Math.min.apply(null, ab); if (ab.filter(function (x) { return x === m; }).length > 1) { ans = s[3]; text = 'Hvilket tall er st\u00f8rst?'; } else { ans = arr[ab.indexOf(m)]; text = 'Hvilket tall ligger n\u00e6rmest 0?'; } }
    return Q('negative', L, { text: text, pmc: 1, neg: true, ans: M(ans), dist: arr.filter(function (x) { return x !== ans; }),
      hint: 'Jo lenger til venstre p\u00e5 tallinjen, jo mindre tall.', expl: ['Fra minst til st\u00f8rst: ' + s.map(M).join(' < ') + '.', 'Svar: ' + M(ans) + '.'] });
  },
  function pluss(L) {
    var x, y, expr, ans, parts;
    if (L === 1) { if (Math.random() < 0.5) { x = -R(2, 8); y = R(Math.abs(x) + 1, 12); expr = M(x) + ' + ' + y; ans = x + y; } else { x = R(2, 8); y = R(x + 1, 12); expr = x + ' \u2212 ' + y; ans = x - y; } }
    else if (L === 2) { var m = R(0, 2); if (m === 0) { x = -R(2, 12); y = R(2, 12); expr = M(x) + ' + ' + y; ans = x + y; } else if (m === 1) { x = R(2, 12); y = R(x + 1, 20); expr = x + ' \u2212 ' + y; ans = x - y; } else { x = -R(2, 9); y = R(2, 9); expr = M(x) + ' \u2212 ' + y; ans = x - y; } }
    else { var a = -R(5, 15), b = R(5, 15), c = R(5, 15); if (Math.random() < 0.5) { expr = M(a) + ' + ' + b + ' \u2212 ' + c; ans = a + b - c; } else { var d = R(3, 10); b = Math.min(b, 10); expr = d + ' \u2212 ' + (d + b) + ' + ' + c; ans = d - (d + b) + c; } x = a; y = b; }
    if ((ans === 0 && L > 1) || Math.abs(ans) > 20) return null;
    return Q('negative', L, { text: 'Regn ut: ' + expr, num: ans, neg: true, dist: [-ans, Math.abs(x) + Math.abs(y), Math.abs(Math.abs(x) - Math.abs(y)), -(Math.abs(x) + Math.abs(y)), ans + 2, ans - 2],
      hint: 'Tenk p\u00e5 tallinjen: pluss g\u00e5r mot h\u00f8yre, minus mot venstre.', expl: ['Tegn en tallinje og start p\u00e5 f\u00f8rste tall.', expr + ' = ' + M(ans) + '.'] });
  },
  function rekke(L) {
    var arr = compareNegPool(L).slice(0, L === 1 ? 3 : 4), s = sortNum(arr), ans = s.map(M).join(' < ');
    var others = perms(s).map(function (p) { return p.map(M).join(' < '); }).filter(function (x) { return x !== ans; });
    return Q('negative', L, { text: 'Hvilken rekke g\u00e5r fra minst til st\u00f8rst?', pmc: 1, ans: ans, dist: others, neg: true, hint: 'Det mest negative tallet er minst.', expl: ['Riktig rekke: ' + ans + '.'] });
  },
  function avstand(L) {
    var a = -R(2, L === 1 ? 8 : L === 2 ? 15 : 20), b = R(2, L === 1 ? 8 : L === 2 ? 12 : 15);
    if (Math.abs(a) === b) b += 1;
    var ans = b - a, up = Math.random() < 0.5;
    return Q('negative', L, { text: up ? 'Hvor mange grader er det fra ' + M(a) + ' \u00b0C opp til ' + b + ' \u00b0C?' : 'Hvor mange grader er forskjellen mellom ' + b + ' \u00b0C og ' + M(a) + ' \u00b0C?', num: ans,
      dist: [Math.abs(Math.abs(a) - b), Math.max(Math.abs(a), b), b + a + 2 * Math.abs(a), ans + 1, ans - 1],
      hint: 'Regn avstanden til 0 f\u00f8rst, s\u00e5 videre.', expl: ['Fra ' + M(a) + ' til 0: ' + Math.abs(a) + '.', 'Fra 0 til ' + b + ': ' + b + '.', Math.abs(a) + ' + ' + b + ' = ' + ans + '.'] });
  },
  function kontekst(L) {
    var c = R(0, 4), nm = names(1)[0], t, ans, ex, a, b, unit = '';
    if (c === 0) { a = R(1, 4); b = a + R(1, L === 1 ? 3 : 5); ans = a - b; t = 'Heisen er i ' + a + '. etasje og g\u00e5r ned ' + b + ' etasjer. Kjelleren er etasje \u22121, \u22122 og s\u00e5 videre. Hvilken etasje havner den i?'; ex = [a + ' \u2212 ' + b + ' = ' + M(ans) + '.']; }
    else if (c === 1) { a = -R(5, 20); b = R(2, -a - 1); ans = a + b; t = 'En dykker er p\u00e5 ' + M(a) + ' m. Hun svømmer ' + b + ' m opp. Hvor dypt er hun n\u00e5? Svar i meter.'; ex = [M(a) + ' + ' + b + ' = ' + M(ans) + '.']; }
    else if (c === 2) { a = R(1, 3) * 5; b = a + R(1, Math.min(3, (20 - a) / 5)) * 5; ans = a - b; t = nm + ' har ' + a + ' kr p\u00e5 konto og kj\u00f8per noe til ' + b + ' kr. Hva er saldoen n\u00e5? Svar i kr.'; ex = [a + ' \u2212 ' + b + ' = ' + M(ans) + '.']; }
    else if (c === 3) { a = -R(5, 15); var down = Math.random() < 0.5; b = down ? R(3, 20 + a) : R(3, 15); ans = down ? a - b : a + b; t = 'I Tallriket st\u00e5r du p\u00e5 y = ' + M(a) + '. Du ' + (down ? 'graver deg ' + b + ' blokker ned.' : 'g\u00e5r ' + b + ' blokker opp.') + ' Hva er y n\u00e5?'; ex = [M(a) + (down ? ' \u2212 ' : ' + ') + b + ' = ' + M(ans) + '.']; }
    else { a = -R(2, 15); b = R(5, 20); ans = a + b; t = nm + ' har ' + M(a) + ' poeng i et spill, og f\u00e5r s\u00e5 ' + b + ' poeng. Hvor mange poeng har hun n\u00e5?'; ex = [M(a) + ' + ' + b + ' = ' + M(ans) + '.']; }
    if (ans === 0) return null;
    return Q('negative', L, { text: t, num: ans, neg: true, dist: [-ans, Math.abs(a) + Math.abs(b), a + b === ans ? a - b : a + b, Math.abs(ans), ans + 1, ans - 1], hint: 'Tegn en tallinje. Negative tall ligger under null.', expl: ex });
  },
  function naboer(L) {
    var m = L === 1 ? R(0, 1) : L === 2 ? R(1, 2) : R(2, 3), t, ans, ex, a;
    if (m === 0) { a = -R(2, 15); if (Math.random() < 0.5) { ans = a - 1; t = 'Hvilket heltall kommer rett f\u00f8r ' + M(a) + '?'; ex = ['Rett f\u00f8r betyr 1 mindre: ' + M(a) + ' \u2212 1 = ' + M(ans) + '.']; } else { ans = a + 1; t = 'Hvilket heltall kommer rett etter ' + M(a) + '?'; ex = ['Rett etter betyr 1 mer: ' + M(a) + ' + 1 = ' + M(ans) + '.']; } }
    else if (m === 1) { a = R(2, 20) * (Math.random() < 0.5 ? -1 : 1); ans = -a; t = 'Hva er motsatt tall av ' + M(a) + '?'; ex = ['Motsatt tall har samme avstand til 0 p\u00e5 den andre siden.', 'Svar: ' + M(ans) + '.']; }
    else if (m === 2) { var lo = -2 * R(2, 8), hi = 2 * R(1, 6); ans = (lo + hi) / 2; t = 'Hvilket tall ligger midt mellom ' + M(lo) + ' og ' + M(hi) + '?'; a = lo; if (ans === 0) hi += 2, ans = (lo + hi) / 2, t = 'Hvilket tall ligger midt mellom ' + M(lo) + ' og ' + M(hi) + '?'; ex = ['Avstanden er ' + (hi - lo) + ', halvparten er ' + (hi - lo) / 2 + '.', M(lo) + ' + ' + (hi - lo) / 2 + ' = ' + M(ans) + '.']; a = lo; }
    else { a = -R(3, 15); var k = R(2, Math.min(12, 20 + a)); ans = a - k; t = 'Hvilket tall er ' + k + ' mindre enn ' + M(a) + '?'; ex = [M(a) + ' \u2212 ' + k + ' = ' + M(ans) + '.']; }
    if (ans === 0 && m !== 0) return null;
    return Q('negative', L, { text: t, num: ans, neg: true, dist: [-ans, ans + 1, ans - 1, ans + 2, ans - 2, a], hint: 'Bruk en tallinje.', expl: ex });
  }
];

// ---------- brok ----------
function fracLarge(L) {
  var fr = [], i, t;
  if (L === 1) { var d = P([5, 6, 8, 10, 12]), nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].filter(function (x) { return x < d; })).slice(0, 4); nums.forEach(function (n) { fr.push([n, d]); }); }
  else if (L === 2) { var n2 = R(2, 5), ds = shuffle([3, 4, 5, 6, 8, 10, 12].filter(function (x) { return x > n2; })).slice(0, 4); ds.forEach(function (dd) { fr.push([n2, dd]); }); }
  else {
    var D = 12, divs = []; for (i = 2; i <= D; i++) if (D % i === 0) divs.push(i);
    for (t = 0; t < 500; t++) {
      fr = []; var seen = {};
      while (fr.length < 4) { var q = P(divs), p = R(1, q - 1), v = p * D / q; if (!seen[v]) { seen[v] = 1; fr.push([p, q]); } }
      var vs = fr.map(function (x) { return x[0] * D / x[1]; }); if (vs.length === 4) break;
    }
  }
  return fr;
}
function fval(f) { return f[0] / f[1]; }
function amountCtx(nm, amt, L) {
  var c = R(0, 3);
  if (c === 0) return { t: 'Du har ' + amt + ' blokker i Tallriket.', unit: 'blokker' };
  if (c === 1) return { t: nm + ' har ' + amt + ' kr.', unit: 'kr' };
  if (c === 2) return { t: 'Det er ' + amt + ' elever i klassen.', unit: 'elever' };
  return { t: 'Regnevokteren har ' + amt + ' krystaller.', unit: 'krystaller' };
}
T.brok = [
  function delAvFigur(L) {
    var n = P(L === 1 ? [2, 3, 4, 5, 6, 8, 10] : L === 2 ? [3, 4, 5, 6, 8, 10, 12] : [5, 6, 8, 10, 12]), k = R(1, n - 1), rest = Math.random() < 0.4 && L >= 2;
    var a = rest ? n - k : k;
    return Q('brok', L, { text: 'Hvor stor del av figuren er ' + (rest ? 'IKKE farget' : 'farget') + '?', ans: fs(a, n), visual: { kind: 'fraction_bar', parts: n, filled: k },
      dist: [fs(n - a, n), fs(a, n - a), fs(a + 1, n), fs(n, a), fs(a, n + 1), a > 1 ? fs(a - 1, n) : null],
      hint: 'Teller: hvor mange deler det gjelder. Nevner: hvor mange deler totalt.',
      expl: ['Figuren har ' + n + ' like deler.', (rest ? n - k + ' er ikke farget' : k + ' er farget') + '.', 'Svar: ' + fs(a, n) + '.'] });
  },
  function likeBrok(L) {
    var p, q, m1, m2;
    if (L === 1) { q = P([2, 3, 4, 5]); p = R(1, q - 1); m1 = 1; m2 = R(2, 3); if (q * m2 > 12) m2 = 2; }
    else if (L === 2) { q = P([2, 3, 4, 5, 6]); p = R(1, q - 1); m1 = 1; m2 = R(2, Math.floor(12 / q)); }
    else { q = P([2, 3, 4]); p = R(1, q - 1); var mm = Math.floor(12 / q); m1 = R(2, mm); m2 = R(2, mm); if (m1 === m2) m2 = m1 === mm ? 2 : m1 + 1; }
    if (gcd(p, q) !== 1) return null;
    if ([2, 3, 4, 5, 6, 8, 10, 12].indexOf(q * m1) < 0 || [2, 3, 4, 5, 6, 8, 10, 12].indexOf(q * m2) < 0) return null;
    var t = p * m2;
    return Q('brok', L, { text: 'Finn tallet som mangler:\n' + fs(p * m1, q * m1) + ' = ___/' + (q * m2), num: t, dist: [p + (q * m2 - q * m1), t + 1, t - 1, q * m2 - 1, p * m1 * m2],
      hint: 'Hva er nevneren ganget med? Gang telleren med det samme.',
      expl: [(L === 3 ? 'Forkort f\u00f8rst: ' + fs(p * m1, q * m1) + ' = ' + fs(p, q) + '. ' : '') + q * m1 + ' \u2192 ' + q * m2 + ' er \u00d7' + (L === 3 ? '' : '') + (q * m2 / (q * m1)).toString().replace('.', ',') + '.', 'Telleren: ' + p * m1 + ' \u2192 ' + t + '.'].map(function (s) { return s; }) });
  },
  function forkort(L) {
    var q, p, m;
    for (var t = 0; t < 100; t++) {
      q = R(2, L === 1 ? 4 : L === 2 ? 6 : 8); p = R(1, q - 1);
      if (gcd(p, q) === 1) break;
    }
    if (gcd(p, q) !== 1) return null;
    m = L === 1 ? 2 : L === 2 ? R(2, Math.floor(12 / q)) : R(2, Math.min(4, Math.floor(24 / q)));
    var n = p * m, d = q * m, ans = fs(p, q), c = [];
    if ((L === 3 ? [2, 3, 4, 5, 6, 8, 10, 12, 15, 16, 18, 20, 24] : [2, 3, 4, 5, 6, 8, 10, 12]).indexOf(d) < 0) return null;
    for (var k = 2; k < m; k++) if (m % k === 0) c.push(fs(p * (m / k), q * (m / k)));
    c.push(fs(p, d), fs(n, q), fs(p + 1, q), fs(p, q + 1), fs(n / 2 | 0 || 1, d));
    return Q('brok', L, { text: 'Forkort s\u00e5 mye som mulig:\n' + fs(n, d), exact: true, ans: ans, dist: c,
      hint: 'Finn et tall som g\u00e5r opp i b\u00e5de teller og nevner.',
      expl: ['Begge tall kan deles p\u00e5 ' + m + '.', n + ' \u00f7 ' + m + ' = ' + p + ' og ' + d + ' \u00f7 ' + m + ' = ' + q + '.', 'Svar: ' + ans + '.'] });
  },
  function sammenlignBrok(L) {
    var fr = fracLarge(L), big = Math.random() < 0.5, sorted = fr.slice().sort(function (a, b) { return fval(a) - fval(b); }), ans = big ? sorted[3] : sorted[0];
    if (fr.length < 4) return null;
    var hintTxt = L === 1 ? 'Like nevnere: den med st\u00f8rst teller er st\u00f8rst.' : L === 2 ? 'Lik teller: jo st\u00f8rre nevner, jo mindre deler.' : 'Finn felles nevner f\u00f8rst.';
    return Q('brok', L, { text: 'Hvilken br\u00f8k er ' + (big ? 'st\u00f8rst' : 'minst') + '?', pmc: 1, ans: fs(ans[0], ans[1]), exact: true,
      dist: fr.filter(function (x) { return x !== ans; }).map(function (x) { return fs(x[0], x[1]); }), hint: hintTxt,
      expl: [L === 3 ? 'Felles nevner gj\u00f8r det lett \u00e5 sammenligne.' : hintTxt, 'Sortert: ' + sorted.map(function (x) { return fs(x[0], x[1]); }).join(' < '), 'Svar: ' + fs(ans[0], ans[1]) + '.'] });
  },
  function plussBrok(L) {
    var d1, d2, a, b, sub = Math.random() < 0.5, D;
    if (L === 1) { d1 = d2 = P([3, 4, 5, 6, 8, 10]); a = R(1, d1 - 2); b = R(1, d1 - 1 - a); }
    else if (L === 2) { d1 = d2 = P([4, 5, 6, 8, 10, 12]); a = R(2, d1 - 1); b = R(2, d1 - 1); }
    else { var pr = P([[2, 4], [3, 6], [4, 8], [5, 10], [6, 12], [2, 6], [4, 12]]); d1 = pr[0]; d2 = pr[1]; if (Math.random() < 0.5) { var t = d1; d1 = d2; d2 = t; } a = R(1, d1 - 1); b = R(1, d2 - 1); }
    D = Math.max(d1, d2);
    var n1 = a * D / d1, n2 = b * D / d2;
    if (sub && n1 <= n2) { var tn = a; a = b; b = tn; var td = d1; d1 = d2; d2 = td; n1 = a * D / d1; n2 = b * D / d2; }
    if (sub && n1 === n2) return null;
    var n = sub ? n1 - n2 : n1 + n2, ans = rf(n, D);
    var op = sub ? ' \u2212 ' : ' + ';
    return Q('brok', L, { text: 'Regn ut:\n' + fs(a, d1) + op + fs(b, d2), ans: ans,
      dist: [fs(sub ? a - b : a + b, d1 + d2), fs(sub ? Math.abs(a - b) : a + b, d1 === d2 ? d1 * 2 : D), fs(n + 1, D), n > 1 ? fs(n - 1, D) : null, fs(n, D * 2), fs(n + 2, D), fs(n, D + 1), fs(n + 1, D + 1), n > 2 ? fs(n - 2, D) : null].filter(function (x) { return x && !/^0|\/0$/.test(x); }),
      hint: d1 === d2 ? 'Nevneren er lik. Regn bare med tellerne.' : 'Gj\u00f8r nevnerne like f\u00f8rst.',
      expl: [d1 === d2 ? 'Samme nevner: nevneren beholdes.' : 'Felles nevner: ' + D + '. Det blir ' + fs(n1, D) + op + fs(n2, D) + '.', fs(n1, D) + op + fs(n2, D) + ' = ' + fs(n, D) + '.', 'Svar: ' + ans + '.'] });
  },
  function avMengde(L) {
    var d, k, amt, nm = names(1)[0];
    if (L === 1) { d = P([2, 3, 4, 5, 10]); k = 1; amt = d * R(2, 10); }
    else if (L === 2) { d = P([3, 4, 5, 6, 8, 10]); k = R(2, d - 1); amt = d * R(2, 10); }
    else { d = P([6, 8, 10, 12]); k = R(2, d - 1); amt = d * R(2, 10); }
    var part = amt / d * k, c = amountCtx(nm, amt, L), left = Math.random() < 0.4 && L === 3, ans = left ? amt - part : part;
    return Q('brok', L, { text: (k === 1 && L === 1 && Math.random() < 0.5) ? 'Hva er ' + fs(k, d) + ' av ' + amt + '?' : c.t + '\n' + (left ? 'Du bruker ' + fs(k, d) + ' av dem. Hvor mange er igjen?' : 'Hvor mye er ' + fs(k, d) + ' av ' + amt + '?'), num: ans,
      dist: [amt / d, amt * k, left ? part : amt - part, amt / d * (k + 1), amt / d * (k - 1), amt - part + amt / d],
      hint: 'Finn f\u00f8rst 1/' + d + ' (del p\u00e5 ' + d + '), s\u00e5 gang med ' + k + '.',
      expl: ['1/' + d + ' av ' + amt + ' = ' + amt + ' \u00f7 ' + d + ' = ' + amt / d + '.'].concat(k > 1 ? [fs(k, d) + ' av ' + amt + ' = ' + k + ' \u00d7 ' + amt / d + ' = ' + part + '.'] : []).concat(left ? [amt + ' \u2212 ' + part + ' = ' + ans + '.'] : []) });
  },
  function blandet(L) {
    var d = L === 1 ? P([2, 3, 4]) : L === 2 ? P([3, 4, 5, 6, 8]) : P([5, 6, 8, 10, 12]), w = L === 1 ? R(1, 2) : L === 2 ? R(1, 4) : R(2, 6), n = R(1, d - 1);
    if (gcd(n, d) !== 1 && L < 3) return null;
    var imp = w * d + n, mix = w + ' ' + n + '/' + d, toMixed = Math.random() < 0.5;
    if (toMixed) {
      return Q('brok', L, { text: 'Skriv som blandet tall:\n' + fs(imp, d), exact: true, ans: mix,
        dist: [(w + 1) + ' ' + n + '/' + d, n + ' ' + w + '/' + d, w + ' ' + (n + 1) + '/' + d, w + ' ' + n + '/' + (d + 1), (w - 1 || 2) + ' ' + n + '/' + d],
        hint: 'Hvor mange hele ' + d + '-deler g\u00e5r opp i ' + imp + '?',
        expl: [imp + ' \u00f7 ' + d + ' = ' + w + ' rest ' + n + '.', 'Svar: ' + mix + '.'] });
    }
    return Q('brok', L, { text: 'Skriv som uekte br\u00f8k:\n' + mix, exact: true, ans: fs(imp, d),
      dist: [fs(w + n, d), fs(w * n + d, d), fs(imp + d, d), fs(imp - 1, d), fs(imp, n), fs(w * d, d)],
      hint: 'Gjør de hele om til ' + d + '-deler.',
      expl: [w + ' hele = ' + w * d + '/' + d + '.', w * d + ' + ' + n + ' = ' + imp + '.', 'Svar: ' + fs(imp, d) + '.'] });
  },
  function brokDesimal(L) {
    var pool = L === 1 ? [[1, 2], [1, 4], [1, 10], [3, 10]] : L === 2 ? [[3, 4], [7, 10], [1, 5], [2, 5], [3, 5], [9, 10], [1, 4], [1, 2]] : [[1, 8], [3, 8], [5, 8], [4, 5], [3, 20], [7, 20], [3, 4], [1, 20]];
    var f = P(pool), v = f[0] / f[1];
    if (Math.random() < 0.5) {
      return Q('brok', L, { text: 'Skriv ' + fs(f[0], f[1]) + ' som desimaltall.', num: v, step: 0.1,
        dist: [+('0.' + f[0] + f[1]), 1 - v, f[0] / 10, f[1] / 10, v * 10, f[0] * 10 / f[1] > 1 ? null : f[0] * 10 / f[1]], hint: 'Gj\u00f8r nevneren om til 10 eller 100, eller del teller p\u00e5 nevner.',
        expl: [fs(f[0], f[1]) + ' = ' + f[0] + ' \u00f7 ' + f[1] + ' = ' + N(v) + '.'] });
    }
    return Q('brok', L, { text: 'Skriv ' + N(v) + ' som br\u00f8k.', ans: rf(f[0], f[1]),
      dist: [fs(1, Math.round(v * 100)), fs(f[1], f[0]), fs(f[0] + 1, f[1]), fs(f[0], f[1] + 1), fs(f[0] + 1, f[1] + 1), fs(1, f[1] + 1)], hint: 'Les desimaltallet som tideler eller hundredeler, og forkort.',
      expl: [N(v) + ' = ' + (v * 100) + '/100.', 'Forkorter: ' + rf(f[0], f[1]) + '.'] });
  }
];

// ---------- prosent ----------
function amtFor(p, cap) { var step = 100 / gcd(p, 100); step = step * 10 / gcd(step, 10); return step * R(1, Math.max(1, Math.floor(cap / step))); }
var PCTS = [[50, 10, 25], [75, 20, 50, 10, 25], [75, 20, 30, 40, 60, 5, 15, 25]];
T.prosent = [
  function omgjoring(L) {
    var m = R(0, 3), p, t, ans, dist, ex, hint;
    if (m === 0) {
      p = L === 1 ? P([50, 25, 10, 75, 20]) : L === 2 ? R(1, 99) : P([R(1, 99), 120, 150, 5, 125]);
      return Q('prosent', L, { text: 'Skriv ' + p + ' % som desimaltall.', num: p / 100, step: 0.1, dist: [p / 10, p / 1000, p, p / 100 * 10], hint: 'Prosent betyr hundredeler. Del p\u00e5 100.', expl: [p + ' % = ' + p + '/100 = ' + N(p / 100) + '.'] });
    }
    if (m === 1) {
      p = L === 1 ? P([50, 25, 10, 75, 20]) : L === 2 ? R(1, 99) : P([R(1, 99), 120, 150, 5, 125]);
      return Q('prosent', L, { text: 'Skriv ' + N(p / 100) + ' som prosent.', ans: pc(p), fmt: pc, num: p, dist: [p / 10, p * 10, p / 100, 100 - p], hint: 'Gang med 100.', expl: [N(p / 100) + ' \u00d7 100 = ' + p + ', s\u00e5 ' + pc(p) + '.'] });
    }
    if (m === 2) {
      p = L === 1 ? P([50, 25, 10, 75, 20]) : L === 2 ? P([1, 3, 7, 9, 13, 37, 47, 99, 60, 40, 5]) : P([5, 15, 35, 45, 65, 85, 4, 8, 12]);
      return Q('prosent', L, { text: 'Skriv ' + p + ' % som br\u00f8k.', ans: rf(p, 100), dist: [fs(1, p), fs(p, 10), fs(p, 1000), fs(100, p), fs(p, p + 100)], hint: 'Prosent betyr "av 100".', expl: [p + ' % = ' + p + '/100.', 'Forkortet: ' + rf(p, 100) + '.'] });
    }
    var d = P(L === 1 ? [2, 4, 5, 10] : L === 2 ? [2, 4, 5, 10, 20, 25] : [4, 5, 20, 25, 50, 10, 20]), n = R(1, d - 1);
    p = n * 100 / d;
    return Q('prosent', L, { text: 'Skriv ' + fs(n, d) + ' som prosent.', ans: pc(p), fmt: pc, num: p, dist: [n * 10 / d, d, 100 - p, n, p * 10, p / 10], hint: 'Gj\u00f8r nevneren til 100.',
      expl: [fs(n, d) + ' = ' + fs(p, 100) + ' (gang med ' + 100 / d + ').', 'Svar: ' + pc(p) + '.'] });
  },
  function avMengde(L) {
    var p = P(PCTS[L - 1]), amt = amtFor(p, L === 1 ? 200 : L === 2 ? 300 : 400), ans = amt * p / 100, c = amountCtx(names(1)[0], amt, L);
    var hint = p === 50 ? '50 % er det samme som en halv.' : p === 25 ? '25 % er en fjerdedel.' : p === 10 ? '10 % er \u00e9n tidel: del p\u00e5 10.' : p === 75 ? '75 % er 3 fjerdedeler.' : 'Finn 1 % (del p\u00e5 100) og gang med ' + p + '. Eller bruk 10 %.';
    return Q('prosent', L, { text: 'Hva er ' + p + ' % av ' + N(amt) + '?', num: ans, dist: [ans * 10, ans / 10, amt - ans, p, amt / p, Math.round(amt * p / 10)], hint: hint,
      expl: ['1 % av ' + N(amt) + ' = ' + N(amt / 100) + '.', p + ' % = ' + p + ' \u00d7 ' + N(amt / 100) + ' = ' + N(ans) + '.'] });
  },
  function rabatt(L) {
    var p = P(PCTS[L - 1]), price = amtFor(p, L === 1 ? 200 : L === 2 ? 300 : 500), save = price * p / 100, unit = 'kr';
    var f = function (x) { return N(x) + ' ' + unit; };
    var item = P(['En genser', 'Et par sko', 'Et dataspill', 'En jakke']);
    var inc = L === 3 && [10, 20, 25, 50].indexOf(p) >= 0 && Math.random() < 0.3, mode = inc ? 2 : (L > 1 && Math.random() < 0.4 ? 1 : 0), ans, t, ex;
    if (inc) { ans = price + save; t = item + ' koster ' + f(price) + '. Prisen \u00f8ker med ' + p + ' %. Hva koster den n\u00e5?'; ex = [p + ' % av ' + price + ' = ' + save + '.', price + ' + ' + save + ' = ' + ans + '.']; }
    else if (mode === 1) { ans = save; t = item + ' koster ' + f(price) + ', og det er ' + p + ' % rabatt. Hvor mye sparer du?'; ex = [p + ' % av ' + price + ' = ' + save + '.']; }
    else { ans = price - save; t = item + ' koster ' + f(price) + '. Det er ' + p + ' % rabatt. Hva koster den n\u00e5?'; ex = [p + ' % av ' + price + ' = ' + save + '.', price + ' \u2212 ' + save + ' = ' + ans + '.']; }
    return Q('prosent', L, { text: t, fmt: f, num: ans, dist: [mode === 1 ? price - save : (inc ? save : save), price - p, inc ? price - save : price + save, ans + 10, ans - 10, mode === 0 ? price - p * 10 : price], hint: 'Regn ut hvor mye prosenten er i kroner f\u00f8rst.', expl: ex });
  },
  function rutenett(L) {
    var T0, f, p;
    if (L === 1) { T0 = P([2, 4, 5, 10, 20]); f = R(1, T0 - 1); p = f * 100 / T0; return Q('prosent', L, { text: 'Hvor mange prosent av figuren er farget?', ans: pc(p), fmt: pc, num: p, visual: { kind: 'fraction_bar', parts: T0, filled: f }, dist: [f, 100 - p, f * 10, p / 10, T0 - f], hint: 'Hvor stor del er farget? Gj\u00f8r om til hundredeler.', expl: [f + ' av ' + T0 + ' deler er farget.', fs(f, T0) + ' = ' + fs(p, 100) + '.', 'Svar: ' + pc(p) + '.'] }); }
    for (var t = 0; t < 200; t++) {
      T0 = P(L === 2 ? [100, 50, 20, 25, 10] : [200, 40, 25, 50, 20, 8, 80]); p = R(1, 99); if ((p * T0) % 100 === 0 && p * T0 / 100 >= 1 && p * T0 / 100 < T0) break;
    }
    f = p * T0 / 100;
    var text = T0 === 100 ? 'I et rutenett med 100 ruter er ' + f + ' ruter farget. Hvor mange prosent er farget?' : 'I et rutenett med ' + T0 + ' ruter er ' + f + ' ruter farget. Hvor mange prosent er farget?';
    return Q('prosent', L, { text: text, ans: pc(p), fmt: pc, num: p, dist: [f, 100 - p, f * 10, p / 10, T0 - f], hint: 'Gj\u00f8r nevneren om til 100.', expl: [fs(f, T0) + ' = ' + fs(p, 100) + '.', 'Svar: ' + pc(p) + '.'] });
  },
  function likMed(L) {
    var pool = L === 1 ? [[50, '1/2'], [25, '1/4'], [10, '1/10'], [75, '3/4'], [20, '1/5']] : L === 2 ? [[50, '1/2'], [25, '1/4'], [75, '3/4'], [20, '1/5'], [40, '2/5'], [60, '3/5'], [80, '4/5'], [5, '1/20']] : [[35, '7/20'], [15, '3/20'], [45, '9/20'], [12, '3/25'], [4, '1/25'], [85, '17/20'], [8, '2/25'], [65, '13/20']];
    var e = P(pool), others = [];
    if (Math.random() < 0.5) {
      pool.forEach(function (x) { if (x[1] !== e[1]) others.push(x[1]); });
      return Q('prosent', L, { text: 'Hvilken br\u00f8k er lik ' + e[0] + ' %?', pmc: 1, ans: e[1], dist: others.concat([fs(1, e[0]), fs(e[0], 10)]), hint: e[0] + ' % = ' + e[0] + '/100. Forkort.', expl: [e[0] + ' % = ' + fs(e[0], 100) + '.', 'Forkortet: ' + e[1] + '.'] });
    }
    return Q('prosent', L, { text: 'Hvilken prosent er lik ' + e[1] + '?', pmc: 1, ans: pc(e[0]), fmt: pc, dist: pool.filter(function (x) { return x[0] !== e[0]; }).map(function (x) { return pc(x[0]); }), hint: 'Gj\u00f8r nevneren til 100.', expl: [e[1] + ' = ' + fs(e[0], 100) + ' = ' + pc(e[0]) + '.'] });
  },
  function ordOppgave(L) {
    var p = P(L === 1 ? [50, 25, 10] : L === 2 ? [50, 25, 10, 20, 75, 5] : [30, 40, 60, 15, 20, 75, 5]), tot = amtFor(p, L === 1 ? 40 : L === 2 ? 80 : 200), part = tot * p / 100, c = R(0, 3), t, ans, ex;
    var nm = names(1)[0];
    if (c === 0) { t = 'Det er ' + tot + ' deltakere på en tur. ' + p + ' % har med seg matpakke. Hvor mange har matpakke?'; ans = part; ex = [p + ' % av ' + tot + ' = ' + part + '.']; }
    else if (c === 1) { t = nm + ' har ' + tot + ' kr og bruker ' + p + ' % av pengene. Hvor mange kr har ' + 'hun' + ' igjen?'; ans = tot - part; ex = [p + ' % av ' + tot + ' = ' + part + ' kr brukt.', tot + ' \u2212 ' + part + ' = ' + ans + ' kr.']; }
    else if (c === 2) { t = 'I klassen er det ' + tot + ' elever. ' + p + ' % er jenter. Hvor mange gutter er det?'; ans = tot - part; ex = [p + ' % av ' + tot + ' = ' + part + ' jenter.', tot + ' \u2212 ' + part + ' = ' + ans + ' gutter.']; }
    else { t = 'Du har ' + tot + ' blokker i Tallriket og bruker ' + p + ' % av dem p\u00e5 et hus. Hvor mange blokker bruker du?'; ans = part; ex = [p + ' % av ' + tot + ' = ' + part + '.']; }
    return Q('prosent', L, { text: t, num: ans, dist: [part, tot - part, part * 10, part / 10, p, ans + 5, ans - 5], hint: 'Finn prosenten av tallet f\u00f8rst. Les sp\u00f8rsm\u00e5let n\u00f8ye!', expl: ex });
  },
  function storst(L) {
    var opts = [], seen = {}, ps = L === 1 ? [10, 50, 25] : L === 2 ? [10, 20, 25, 50, 75] : [5, 15, 20, 30, 40, 60, 75];
    for (var t = 0; t < 400 && opts.length < 4; t++) {
      var p = P(ps), a = amtFor(p, L === 1 ? 200 : L === 2 ? 300 : 500), v = a * p / 100;
      if (!seen[v]) { seen[v] = 1; opts.push({ s: p + ' % av ' + N(a), v: v }); }
    }
    if (opts.length < 4) return null;
    var big = Math.random() < 0.5, s = opts.slice().sort(function (a, b) { return a.v - b.v; }), ans = big ? s[3] : s[0];
    return Q('prosent', L, { text: 'Hvilket er ' + (big ? 'st\u00f8rst' : 'minst') + '?', pmc: 1, ans: ans.s, dist: opts.filter(function (x) { return x !== ans; }).map(function (x) { return x.s; }), hint: 'Regn ut hver av dem.',
      expl: opts.map(function (x) { return x.s + ' = ' + N(x.v); }).concat(['Svar: ' + ans.s + '.']).slice(0, 4) });
  },
  function finnHele(L) {
    var p = P(L === 2 ? [50, 25, 10, 20] : [5, 15, 25, 30, 40, 75, 20, 10]), amt = amtFor(p, L === 3 ? 400 : 200), part = amt * p / 100;
    if (L === 1) { p = P([50, 10]); amt = amtFor(p, 100); part = amt * p / 100; }
    return Q('prosent', L, { text: p + ' % av et tall er ' + N(part) + '. Hva er tallet?', num: amt, dist: [part * p, part * 10, part * 2, part + p, part * 100 / (100 - p) | 0], hint: 'Finn f\u00f8rst hvor mye 1 % (eller 10 %) er.',
      expl: [p + ' % er ' + N(part) + '.', '1 % er ' + N(part / p) + '.', '100 % er ' + N(part / p) + ' \u00d7 100 = ' + N(amt) + '.'] });
  }
];

// ---------- geometri ----------
function rectVis(w, h) { return { kind: 'rect', w: w, h: h, unit: 'cm' }; }
function typeOfAngle(d) { return d < 90 ? 'spiss' : d === 90 ? 'rett' : d < 180 ? 'butt' : 'rett linje'; }
T.geometri = [
  function omkrets(L) {
    var w, h, ans, t, ex, d, m = L === 1 ? 0 : R(0, 2);
    if (L === 1) { w = R(3, 12); h = R(2, 9); if (w === h) w++; }
    else if (L === 2) { w = R(8, 30); h = R(5, 20); }
    else { w = R(2, 15) + 0.5; h = R(2, 12) + P([0, 0.5]); }
    var P0 = 2 * (w + h);
    if (m === 1) { return Q('geometri', L, { text: 'Et rektangel har omkrets ' + N(P0) + ' cm. Den ene siden er ' + N(w) + ' cm. Hvor lang er den andre siden? Svar i cm.', num: h, step: 1, visual: rectVis(w, h),
      dist: [P0 - w, P0 / 2, P0 - 2 * w, h + 1, w], hint: 'Omkretsen er 2 lengder + 2 bredder. Trekk fra to ganger siden.', expl: [N(P0) + ' \u2212 2 \u00d7 ' + N(w) + ' = ' + N(P0 - 2 * w) + '.', N(P0 - 2 * w) + ' \u00f7 2 = ' + N(h) + '.'] }); }
    if (m === 2 && L >= 2) { var s = L === 2 ? R(5, 25) : R(10, 50), up = Math.random() < 0.5;
      return Q('geometri', L, { text: up ? 'Et kvadrat har sider p\u00e5 ' + s + ' cm. Hva er omkretsen? Svar i cm.' : 'Et kvadrat har omkrets ' + 4 * s + ' cm. Hvor lang er \u00e9n side? Svar i cm.', num: up ? 4 * s : s, visual: rectVis(s, s),
        dist: up ? [s * s, 2 * s, s + s + s, 8 * s] : [4 * s / 2, 4 * s - 4, s * s, 2 * s], hint: 'Et kvadrat har fire like sider.', expl: up ? [s + ' \u00d7 4 = ' + 4 * s + '.'] : [N(4 * s) + ' \u00f7 4 = ' + s + '.'] }); }
    return Q('geometri', L, { text: 'Et rektangel er ' + N(w) + ' cm langt og ' + N(h) + ' cm bredt. Hva er omkretsen? Svar i cm.', num: P0, visual: rectVis(w, h),
      dist: [w * h, w + h, 2 * w + h, w + 2 * h, P0 + 2, P0 - 2], hint: 'Omkretsen er summen av alle sidene.', expl: ['2 \u00d7 ' + N(w) + ' + 2 \u00d7 ' + N(h) + ' = ' + N(2 * w) + ' + ' + N(2 * h) + ' = ' + N(P0) + '.'] });
  },
  function areal(L) {
    var w, h;
    if (L === 1) { w = R(3, 12); h = R(2, 9); }
    else if (L === 2) { w = R(6, 20); h = R(3, 12); }
    else if (Math.random() < 0.5) { w = R(2, 9) * 10; h = R(2, 9) * 10; }
    else { w = R(2, 12) + 0.5; h = 2 * R(1, 6); }
    var A = w * h, m = L >= 2 && Math.random() < 0.4;
    if (m) { var ph = Math.floor(h); return Q('geometri', L, { text: 'Et rektangel har areal ' + N(w * ph) + ' cm\u00b2. Den ene siden er ' + N(w) + ' cm. Hvor lang er den andre? Svar i cm.', num: ph, visual: rectVis(w, ph), dist: [w * ph - w, ph + 1, ph - 1, (w * ph) / 2], hint: 'Areal = lengde \u00d7 bredde. Del arealet p\u00e5 den kjente siden.', expl: [N(w * ph) + ' \u00f7 ' + N(w) + ' = ' + ph + '.'] }); }
    return Q('geometri', L, { text: 'Et rektangel er ' + N(w) + ' cm langt og ' + N(h) + ' cm bredt. Hva er arealet? Svar i cm\u00b2.', num: A, visual: rectVis(w, h),
      dist: [2 * (w + h), w + h, A * 2, A / 2, A + w, A - h], hint: 'Areal = lengde \u00d7 bredde.', expl: [N(w) + ' \u00d7 ' + N(h) + ' = ' + N(A) + ' cm\u00b2.'] });
  },
  function trekantAreal(L) {
    if (L === 1) return null;
    var b, h, A;
    for (var t = 0; t < 100; t++) { b = R(4, L === 2 ? 12 : 16); h = R(3, L === 2 ? 10 : 14); if ((b * h) % 2 === 0) break; }
    A = b * h / 2;
    if (L === 3 && Math.random() < 0.4) { return Q('geometri', L, { text: 'En trekant har areal ' + A + ' cm\u00b2 og grunnlinje ' + b + ' cm. Hvor h\u00f8y er trekanten? Svar i cm.', num: h, dist: [A / b, 2 * A, A * b, h + 1, h - 1], hint: 'Areal = grunnlinje \u00d7 h\u00f8yde \u00f7 2. Snu regnestykket.', expl: [A + ' \u00d7 2 = ' + 2 * A + '.', 2 * A + ' \u00f7 ' + b + ' = ' + h + '.'] }); }
    return Q('geometri', L, { text: 'En trekant har grunnlinje ' + b + ' cm og h\u00f8yde ' + h + ' cm. Hva er arealet? Svar i cm\u00b2.', num: A, dist: [b * h, b + h, A * 2 === b * h ? A + b : A / 2, A + h, A - h], hint: 'Trekanten er halvparten av et rektangel.', expl: [b + ' \u00d7 ' + h + ' = ' + b * h + '.', b * h + ' \u00f7 2 = ' + A + ' cm\u00b2.'] });
  },
  function vinkeltype(L) {
    var type = P(['spiss', 'rett', 'butt', 'rett linje']), d;
    if (L === 1) d = type === 'spiss' ? P([30, 45, 60]) : type === 'rett' ? 90 : type === 'butt' ? P([120, 135, 150]) : 180;
    else if (L === 2) d = type === 'spiss' ? (R(2, 17) * 5) : type === 'rett' ? 90 : type === 'butt' ? (R(19, 35) * 5) : 180;
    else d = type === 'spiss' ? P([70, 75, 80, 85]) : type === 'rett' ? 90 : type === 'butt' ? P([95, 100, 105, 170, 175]) : 180;
    return Q('geometri', L, { text: 'Se p\u00e5 vinkelen. Hva slags vinkel er dette?\n(Den er ' + d + '\u00b0)', pmc: 1, ans: type, visual: { kind: 'angle', degrees: d }, dist: ['spiss', 'rett', 'butt', 'rett linje'].filter(function (x) { return x !== type; }),
      hint: 'Spiss: under 90\u00b0. Rett: 90\u00b0. Butt: mellom 90\u00b0 og 180\u00b0. Rett linje: 180\u00b0.', expl: [d + '\u00b0 er ' + (d < 90 ? 'mindre enn 90\u00b0' : d === 90 ? 'lik 90\u00b0' : d < 180 ? 'mellom 90\u00b0 og 180\u00b0' : 'lik 180\u00b0') + '.', 'Det er en ' + type + (type === 'rett linje' ? '' : ' vinkel') + '.'] });
  },
  function supplement(L) {
    var x, tot, text, ex;
    if (L === 1) { x = P([20, 25, 30, 35, 40, 45, 50, 60]); tot = 90; text = 'To vinkler danner sammen en rett vinkel (90\u00b0). Den ene er ' + x + '\u00b0. Hvor stor er den andre? Svar i grader.'; ex = ['90 \u2212 ' + x + ' = ' + (90 - x) + '.']; }
    else if (L === 2) { x = R(2, 17) * 10 - R(0, 1) * 5; tot = 180; text = 'To vinkler ligger p\u00e5 en rett linje (180\u00b0). Den ene er ' + x + '\u00b0. Hvor stor er den andre? Svar i grader.'; ex = ['180 \u2212 ' + x + ' = ' + (180 - x) + '.']; }
    else { var a = R(3, 8) * 10, b = R(3, 8) * 10; x = a + b; tot = 180; text = 'Tre vinkler ligger p\u00e5 en rett linje: ' + a + '\u00b0, ' + b + '\u00b0 og ?. Hvor stor er den siste? Svar i grader.'; ex = [a + ' + ' + b + ' = ' + x + '.', '180 \u2212 ' + x + ' = ' + (180 - x) + '.']; }
    var ans = tot - x;
    return Q('geometri', L, { text: text, num: ans, visual: { kind: 'angle', degrees: x > 180 ? 90 : (L === 3 ? 180 : x) }, dist: [x, tot === 90 ? 180 - x : 90 - x, ans + 10, ans - 10, 360 - x], hint: 'Rett vinkel = 90\u00b0. Rett linje = 180\u00b0.', expl: ex });
  },
  function trekantVinkler(L) {
    var a, b, ans, text, ex, hint;
    if (L === 1) { a = R(2, 10) * 10; b = R(2, 12) * 10; if (a + b >= 170) b = 50; ans = 180 - a - b; text = 'To vinkler i en trekant er ' + a + '\u00b0 og ' + b + '\u00b0. Hvor stor er den tredje? Svar i grader.'; ex = [a + ' + ' + b + ' = ' + (a + b) + '.', '180 \u2212 ' + (a + b) + ' = ' + ans + '.']; hint = 'Vinklene i en trekant er til sammen 180\u00b0.'; }
    else if (L === 2) {
      if (Math.random() < 0.5) { var top = R(2, 15) * 10; ans = (180 - top) / 2; text = 'En likebeint trekant har toppvinkel ' + top + '\u00b0. Hvor stor er hver av de to andre vinklene? Svar i grader.'; ex = ['180 \u2212 ' + top + ' = ' + (180 - top) + '.', (180 - top) + ' \u00f7 2 = ' + ans + '.']; hint = 'De to grunnvinklene er like store.'; a = top; b = top; }
      else { a = R(3, 12) * 5 + 5; b = R(3, 12) * 5 + 5; ans = 180 - a - b; text = 'To vinkler i en trekant er ' + a + '\u00b0 og ' + b + '\u00b0. Hva er den tredje? Svar i grader.'; ex = [a + ' + ' + b + ' = ' + (a + b) + '.', '180 \u2212 ' + (a + b) + ' = ' + ans + '.']; hint = 'Summen er 180\u00b0.'; }
    } else {
      if (Math.random() < 0.5) { var x = R(3, 9) * 10 + R(0, 1) * 5, dd = R(1, 3) * 5; if (3 * x + 3 * dd >= 180) x = 40; ans = (180 - 3 * dd) / 3; if (!Number.isInteger(ans)) { dd = 10; ans = (180 - 30) / 3; }
        text = 'Vinklene i en trekant er x, x + ' + dd + '\u00b0 og x + ' + 2 * dd + '\u00b0. Hva er x? Svar i grader.'; var dd2 = dd; ans = (180 - 3 * dd2) / 3; ex = ['x + (x+' + dd2 + ') + (x+' + 2 * dd2 + ') = 180.', '3x + ' + 3 * dd2 + ' = 180, s\u00e5 3x = ' + (180 - 3 * dd2) + '.', 'x = ' + ans + '.']; hint = 'Legg sammen alle tre og sett lik 180.'; a = dd2; b = 3 * dd2; }
      else { a = R(2, 8) * 10 + R(0, 1) * 5; ans = 90 - a; text = 'En rettvinklet trekant har en spiss vinkel p\u00e5 ' + a + '\u00b0. Hvor stor er den andre spisse vinkelen? Svar i grader.'; ex = ['Den rette vinkelen er 90\u00b0.', '180 \u2212 90 \u2212 ' + a + ' = ' + ans + '.']; hint = 'Rett vinkel + to spisse = 180\u00b0.'; b = 90; }
    }
    return Q('geometri', L, { text: text, num: ans, dist: [a + b, 360 - a - b, 90 - a, ans + 10, ans - 10, 180 - a], hint: hint, expl: ex });
  },
  function enheter(L) {
    var UC = [['m', 'cm', 100, 2], ['cm', 'mm', 10, 1], ['km', 'm', 1000, 3], ['m', 'mm', 1000, 3]];
    var u = L === 1 ? UC[R(0, 1)] : L === 2 ? UC[R(0, 2)] : UC[R(0, 3)], f = u[2], lg = u[3], toSmall = Math.random() < 0.5, x, ans, pd;
    if (toSmall) { x = L === 1 ? R(2, 20) : L === 2 ? R(11, 99) / 10 : R(11, 999) / 100; ans = rd(x * f); }
    else { x = L === 1 ? R(2, 20) * f : R(11, L === 2 ? 99 : 999) * Math.max(1, f / 10); ans = rd(x / f); }
    var from = toSmall ? u[0] : u[1], to = toSmall ? u[1] : u[0];
    return Q('geometri', L, { text: 'Gj\u00f8r om:\n' + N(x) + ' ' + from + ' = ___ ' + to, num: ans, step: 1, dist: [ans * 10, ans / 10, ans * 100, ans / 100, toSmall ? x / f : x * f],
      hint: '1 ' + u[0] + ' = ' + N(f) + ' ' + u[1] + '.', expl: ['1 ' + u[0] + ' = ' + N(f) + ' ' + u[1] + '.', toSmall ? 'Gang: ' + N(x) + ' \u00d7 ' + N(f) + ' = ' + N(ans) + '.' : 'Del: ' + N(x) + ' \u00f7 ' + N(f) + ' = ' + N(ans) + '.'] });
  },
  function sammensatt(L) {
    var m = L === 3 ? R(0, 2) : 0, t, ans, ex, dist, hint;
    if (m === 0) {
      var sz = L === 1 ? [2, 6] : L === 2 ? [2, 9] : [3, 10], a = R(sz[0], sz[1]), b = R(sz[0], sz[1]), c = R(sz[0], sz[1]), d = R(sz[0], sz[1]);
      ans = a * b + c * d; t = 'En figur best\u00e5r av to rektangler: ' + a + ' cm \u00d7 ' + b + ' cm og ' + c + ' cm \u00d7 ' + d + ' cm. Hva er arealet til hele figuren? Svar i cm\u00b2.'; ex = [a + ' \u00d7 ' + b + ' = ' + a * b + '.', c + ' \u00d7 ' + d + ' = ' + c * d + '.', a * b + ' + ' + c * d + ' = ' + ans + '.']; dist = [a * b, c * d, (a + c) * (b + d), 2 * (a + b + c + d), ans + 10, ans - 10]; hint = 'Regn ut hvert rektangel for seg.';
    } else {
      var W = R(8, 12), H = R(6, 10), w = R(2, W - 4), h = R(2, H - 4);
      if (m === 1) { ans = W * H - w * h; t = 'Fra et rektangel p\u00e5 ' + W + ' cm \u00d7 ' + H + ' cm klipper du bort et hj\u00f8rne p\u00e5 ' + w + ' cm \u00d7 ' + h + ' cm. Hva er arealet av det som er igjen? Svar i cm\u00b2.'; ex = ['Hele: ' + W + ' \u00d7 ' + H + ' = ' + W * H + '.', 'Bortklippet: ' + w + ' \u00d7 ' + h + ' = ' + w * h + '.', W * H + ' \u2212 ' + w * h + ' = ' + ans + '.']; dist = [W * H, w * h, W * H + w * h, 2 * (W + H), ans + 10]; hint = 'Areal av hele minus det som er klippet bort.'; }
      else { ans = 2 * (W + H); t = 'Fra et rektangel p\u00e5 ' + W + ' cm \u00d7 ' + H + ' cm klipper du bort et hj\u00f8rne p\u00e5 ' + w + ' cm \u00d7 ' + h + ' cm. Hva er omkretsen av figuren som er igjen? Svar i cm.'; ex = ['Hjørne-utklipp flytter sidene, men lengden blir den samme.', 'Omkrets = 2 \u00d7 (' + W + ' + ' + H + ') = ' + ans + '.']; dist = [ans - 2 * (w + h), ans + 2 * (w + h), W * H - w * h, ans - 2 * w, ans + 2 * h]; hint = 'Tenk: hva skjer med omkretsen n\u00e5r du klipper bort et hj\u00f8rne?'; }
    }
    return Q('geometri', L, { text: t, num: ans, dist: dist, hint: hint, expl: ex });
  },
  function hverdag(L) {
    var c = L, nm = names(1)[0], w, h, ans, t, ex, f = null;
    if (c === 1) { w = R(4, 12); h = R(3, 9); ans = w * h; t = 'Du bygger et gulv i Tallby. Det er ' + w + ' blokker langt og ' + h + ' blokker bredt. Hvor mange blokker trenger du?'; ex = [w + ' \u00d7 ' + h + ' = ' + ans + '.']; }
    else if (c === 2) { w = R(8, 30); h = R(6, 20); ans = 2 * (w + h); t = nm + ' skal sette gjerde rundt en hage p\u00e5 ' + w + ' m \u00d7 ' + h + ' m. Hvor mange meter gjerde trenger hun?'; ex = ['2 \u00d7 (' + w + ' + ' + h + ') = ' + ans + '.']; }
    else { w = R(2, 8); h = R(2, 6); var pr = P([10, 20, 50, 100]); ans = w * h * pr; f = function (x) { return N(x) + ' kr'; }; t = nm + ' skal legge gulv i et rom p\u00e5 ' + w + ' m \u00d7 ' + h + ' m. Gulvet koster ' + pr + ' kr per m\u00b2. Hva koster det til sammen?'; ex = ['Areal: ' + w + ' \u00d7 ' + h + ' = ' + w * h + ' m\u00b2.', w * h + ' \u00d7 ' + pr + ' = ' + N(ans) + ' kr.']; }
    return Q('geometri', L, { text: t, num: ans, fmt: f || N, dist: c === 1 ? [2 * (w + h), w + h, ans + w, ans - h] : c === 2 ? [w * h, w + h, 2 * w + h, ans + 4, ans - 4] : [(w + h) * 2 * pr, w * h + pr, w * h, ans + pr, ans - pr], hint: c === 2 ? 'Gjerde rundt = omkrets.' : 'Areal = lengde \u00d7 bredde.', expl: ex });
  }
];

// ---------- statistikk ----------
function meanSet(n, lo, hi) {
  for (var t = 0; t < 300; t++) {
    var arr = [], i; for (i = 0; i < n - 1; i++) arr.push(R(lo, hi));
    var s = sum(arr), c = []; for (var v = lo; v <= hi; v++) if ((s + v) % n === 0) c.push(v);
    if (c.length) { arr.push(P(c)); return shuffle(arr); }
  }
  throw new Error('meanSet');
}
function modeSet(L) {
  var c = L === 1 ? 2 : R(2, 3), lo = 1, hi = L === 1 ? 9 : L === 2 ? 20 : 30, m = R(lo, hi), arr = [], cnt = {}, i;
  for (i = 0; i < c; i++) arr.push(m);
  var extra = R(L === 1 ? 3 : 4, L === 1 ? 4 : 6), g = 0;
  while (extra > 0 && g++ < 500) { var v = R(lo, hi); if (v === m) continue; cnt[v] = cnt[v] || 0; if (cnt[v] < c - 1) { cnt[v]++; arr.push(v); extra--; } }
  return { arr: shuffle(arr), m: m, c: c };
}
function medianOf(a) { var s = sortNum(a), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; }
function ctxList(L, nums) {
  var nm = names(1)[0], c = R(0, 3);
  var k = nums.length;
  if (c === 0) return nm + ' fikk disse poengene p\u00e5 ' + k + ' pr\u00f8ver: ' + nums.join(', ') + '.';
  if (c === 1) return nm + ' scoret disse antall m\u00e5l i ' + k + ' kamper: ' + nums.join(', ') + '.';
  if (c === 2) return 'Du samler disse antall kort p\u00e5 ' + k + ' dager: ' + nums.join(', ') + '.';
  return 'Tallene er: ' + nums.join(', ') + '.';
}
var LBL = [['Pizza', 'Taco', 'Pasta', 'Burger'], ['Sjokolade', 'Vanilje', 'Jordbær', 'Karamell'], ['R\u00f8d', 'Bl\u00e5', 'Gr\u00f8nn', 'Gul', 'Lilla'], ['Hund', 'Katt', 'Hest', 'Kanin'], ['Fotball', 'Svømming', 'Ski', 'Dans', 'Turn']];
function barData(L) {
  var labels = P(LBL), mx = L === 1 ? 12 : 20, vals;
  for (var t = 0; t < 300; t++) {
    vals = labels.map(function () { return L === 3 ? 5 * R(2, 12) : R(2, mx); });
    var m = Math.max.apply(null, vals);
    if (vals.filter(function (v) { return v === m; }).length === 1 && (L < 2 || sum(vals) % vals.length === 0) && new Set(vals).size === vals.length) return { labels: labels, values: vals };
  }
  throw new Error('barData');
}
function ptsDistinct(n) {
  var pts = [], xs = {}, ys = {};
  while (pts.length < n) { var x = R(1, 9), y = R(1, 9); if (xs[x] || ys[y]) continue; xs[x] = 1; ys[y] = 1; pts.push({ x: x, y: y }); }
  return pts;
}
function cs(x, y) { return '(' + x + ', ' + y + ')'; }
T.statistikk = [
  function gjennomsnitt(L) {
    var n = L === 1 ? R(3, 4) : R(4, 5), arr = meanSet(n, L === 1 ? 1 : L === 2 ? 2 : 10, L === 1 ? 20 : L === 2 ? 30 : 60), s = sum(arr), m = s / n;
    return Q('statistikk', L, { text: ctxList(L, arr) + '\nHva er gjennomsnittet?', num: m, dist: [s, medianOf(arr), m + 1, m - 1, s / (n - 1), m + 2], hint: 'Legg sammen alle tallene og del p\u00e5 hvor mange de er.',
      expl: ['Summen: ' + arr.join(' + ') + ' = ' + s + '.', 'Antall: ' + n + '.', s + ' \u00f7 ' + n + ' = ' + N(m) + '.'] });
  },
  function median(L) {
    var n = L === 3 ? P([4, 6]) : L === 2 ? P([5, 7]) : P([3, 5, 7]), arr = [], i, g = {};
    var mx = L === 1 ? 20 : L === 2 ? 30 : 60;
    while (arr.length < n) { var v = R(1, mx); if (!g[v]) { g[v] = 1; arr.push(v); } }
    var sorted = sortNum(arr), med = medianOf(arr), show = L === 1 ? sorted : arr;
    if (L > 1 && n % 2 === 1 && arr[(n - 1) / 2] === med) return null;
    var mean = sum(arr) / n;
    return Q('statistikk', L, { text: ctxList(L, show) + '\nHva er medianen?', num: med, step: 1, dist: [n % 2 ? arr[(n - 1) / 2] : arr[n / 2], mean, sorted[0], sorted[n - 1], sorted[Math.floor(n / 2)] + 1, n % 2 ? sorted[(n - 1) / 2 + 1] : sorted[n / 2]],
      hint: 'Sorter fra minst til st\u00f8rst. Medianen er midt i rekken' + (n % 2 ? '.' : ' (to i midten: finn snittet).'),
      expl: ['Sortert: ' + sorted.join(', ') + '.', n % 2 ? 'Midterste tall: ' + N(med) + '.' : 'To midterste: ' + sorted[n / 2 - 1] + ' og ' + sorted[n / 2] + '. Snittet er ' + N(med) + '.'] });
  },
  function typetall(L) {
    var d = modeSet(L), arr = d.arr;
    var vals = Array.from(new Set(arr)).filter(function (x) { return x !== d.m; });
    return Q('statistikk', L, { text: ctxList(L, arr) + '\nHva er typetallet?', num: d.m, dist: vals.concat([d.c, medianOf(arr), Math.max.apply(null, arr)]), hint: 'Typetallet er tallet som kommer flest ganger.',
      expl: ['Sorterer: ' + sortNum(arr).join(', ') + '.', N(d.m) + ' kommer ' + d.c + ' ganger, flest av alle.'] });
  },
  function variasjonsbredde(L) {
    var n = L === 1 ? R(4, 5) : R(5, 6), mx = L === 1 ? 20 : L === 2 ? 50 : 40, arr = [], g = {};
    while (arr.length < n) { var v = R(L === 3 ? 5 : 1, mx); if (!g[v]) { g[v] = 1; arr.push(v); } }
    var lo = Math.min.apply(null, arr), hi = Math.max.apply(null, arr), ans = hi - lo;
    var text = L === 3 ? 'Temperaturen (\u00b0C) m\u00e5lt ' + n + ' dager: ' + arr.join(', ') + '.\nHva er variasjonsbredden?' : ctxList(L, arr) + '\nHva er variasjonsbredden?';
    return Q('statistikk', L, { text: text, num: ans, dist: [hi, lo, hi + lo, ans + 1, ans - 1, Math.round(sum(arr) / n)], hint: 'Variasjonsbredde = st\u00f8rste verdi minus minste verdi.', expl: ['St\u00f8rst: ' + hi + '. Minst: ' + lo + '.', hi + ' \u2212 ' + lo + ' = ' + ans + '.'] });
  },
  function soyle(L) {
    var d = barData(L), labels = d.labels, vals = d.values, intro = 'Se p\u00e5 s\u00f8ylediagrammet.', mode = L === 1 ? R(0, 1) : L === 2 ? R(0, 2) : R(0, 2), vis = { kind: 'bars', labels: labels, values: vals }, i, j;
    if (L === 1) {
      i = R(0, labels.length - 1);
      if (mode === 0) return Q('statistikk', L, { text: intro + '\nHvor mange valgte ' + labels[i] + '?', num: vals[i], visual: vis, dist: [vals[i] + 1, vals[i] - 1, Math.max.apply(null, vals), vals[(i + 1) % vals.length]], hint: 'Les av h\u00f8yden p\u00e5 s\u00f8yla.', expl: ['S\u00f8yla for ' + labels[i] + ' er ' + vals[i] + ' h\u00f8y.'] });
      var mi = vals.indexOf(Math.max.apply(null, vals)), ans = labels[mi];
      return Q('statistikk', L, { text: intro + '\nHva er mest popul\u00e6rt?', pmc: 1, ans: ans, visual: vis, dist: shuffle(labels.filter(function (x) { return x !== ans; })), hint: 'Finn den h\u00f8yeste s\u00f8yla.', expl: ['H\u00f8yeste s\u00f8yle: ' + ans + ' med ' + vals[mi] + '.'] });
    }
    if (mode === 0) { i = R(0, labels.length - 1); do { j = R(0, labels.length - 1); } while (j === i); var diff = Math.abs(vals[i] - vals[j]), big = vals[i] > vals[j] ? i : j, sm = big === i ? j : i;
      return Q('statistikk', L, { text: intro + '\nHvor mange flere valgte ' + labels[big] + ' enn ' + labels[sm] + '?', num: diff, visual: vis, dist: [vals[i] + vals[j], vals[big], diff + 1, diff - 1, vals[sm]], hint: 'Les av begge s\u00f8ylene og trekk fra.', expl: [labels[big] + ': ' + vals[big] + ', ' + labels[sm] + ': ' + vals[sm] + '.', vals[big] + ' \u2212 ' + vals[sm] + ' = ' + diff + '.'] }); }
    if (mode === 1) { var s = sum(vals);
      return Q('statistikk', L, { text: intro + '\nHvor mange er det til sammen?', num: s, visual: vis, dist: [s + 1, s - 1, s + 10, s - 10, Math.max.apply(null, vals)], hint: 'Les av alle s\u00f8ylene og legg sammen.', expl: [vals.join(' + ') + ' = ' + s + '.'] }); }
    var sm2 = sum(vals), m = sm2 / vals.length;
    return Q('statistikk', L, { text: intro + '\nHva er gjennomsnittet av s\u00f8ylene?', num: m, visual: vis, dist: [sm2, m + 1, m - 1, Math.max.apply(null, vals), medianOf(vals)], hint: 'Legg sammen alle s\u00f8ylene og del p\u00e5 antallet.', expl: ['Sum: ' + vals.join(' + ') + ' = ' + sm2 + '.', sm2 + ' \u00f7 ' + vals.length + ' = ' + N(m) + '.'] });
  },
  function koordinater(L) {
    var pts, labs = shuffle(['A', 'B', 'C', 'D']), mode = L === 1 ? 0 : L === 2 ? P([1, 2, 3]) : P([4, 5, 6]), i;
    if (mode === 0) {
      pts = ptsDistinct(3).map(function (p, k) { return { x: R(1, 6) === 0 ? p.x : Math.min(p.x, 8), y: p.y, label: labs[k] }; }); var t = pts[0]; var ans = cs(t.x, t.y);
      var d = [cs(t.y, t.x), cs(t.x + 1, t.y), cs(t.x, t.y + 1), cs(t.x - 1, t.y), cs(t.x, t.y - 1), cs(t.x + 2, t.y), cs(t.x, t.y + 2), cs(t.y + 1, t.x)].filter(function (s) { return !/\(0|, 0\)|\(-|-\d/.test(s) && !/\(1[1-9]|, 1[1-9]/.test(s); });
      return Q('statistikk', L, { text: 'Hva er koordinatene til punkt ' + t.label + '?', ans: ans, visual: { kind: 'grid', points: pts }, dist: d, hint: 'Først bortover (x), s\u00e5 oppover (y).', expl: ['G\u00e5 ' + t.x + ' til h\u00f8yre og ' + t.y + ' opp.', 'Svar: ' + ans + '.'] });
    }
    if (mode === 1) { pts = ptsDistinct(3).map(function (p, k) { p.label = labs[k]; return p; }); var tp = pts[0], xq = Math.random() < 0.5;
      return Q('statistikk', L, { text: 'Hva er ' + (xq ? 'x' : 'y') + '-koordinaten til punkt ' + tp.label + '?', num: xq ? tp.x : tp.y, visual: { kind: 'grid', points: pts }, dist: [xq ? tp.y : tp.x, xq ? tp.x + 1 : tp.y + 1, xq ? tp.x - 1 : tp.y - 1], hint: 'x er bortover, y er oppover.', expl: ['Punkt ' + tp.label + ' er ' + cs(tp.x, tp.y) + '.', (xq ? 'x' : 'y') + ' = ' + (xq ? tp.x : tp.y) + '.'] }); }
    if (mode === 2) { var t4 = ptsDistinct(4); var tg = t4[0], sw = null;
      do { t4 = ptsDistinct(4); tg = t4[0]; } while (tg.x === tg.y);
      t4[1] = { x: tg.y, y: tg.x };
      var seen = {}; t4.forEach(function (p) { seen[p.x + ',' + p.y] = 1; });
      t4.forEach(function (p, k) { p.label = labs[k]; });
      var sample = t4.slice();
      return Q('statistikk', L, { text: 'Hvilket punkt ligger p\u00e5 ' + cs(tg.x, tg.y) + '?', pmc: 1, ans: tg.label, visual: { kind: 'grid', points: sample }, dist: sample.filter(function (p) { return p !== tg; }).map(function (p) { return p.label; }), hint: 'G\u00e5 ' + tg.x + ' til h\u00f8yre, s\u00e5 ' + tg.y + ' opp.', expl: ['G\u00e5 ' + tg.x + ' til h\u00f8yre og ' + tg.y + ' opp.', 'Punktet er ' + tg.label + '.'] }); }
    if (mode === 3) { var x1 = R(1, 6), x2 = x1 + R(2, 4), y = R(1, 9), dd = x2 - x1;
      return Q('statistikk', L, { text: 'Hvor mange ruter er det fra A til B?', num: dd, visual: { kind: 'grid', points: [{ x: x1, y: y, label: 'A' }, { x: x2, y: y, label: 'B' }] }, dist: [dd + 1, dd - 1, x1 + x2, x2], hint: 'Begge punktene har samme y. Trekk x-ene fra hverandre.', expl: ['A er ' + cs(x1, y) + ' og B er ' + cs(x2, y) + '.', x2 + ' \u2212 ' + x1 + ' = ' + dd + '.'] }); }
    if (mode === 4) { var ay = R(1, 4), by = ay + R(2, 4), ax = R(1, 5), bx = ax + R(2, 4), dy = by - ay;
      return Q('statistikk', L, { text: 'Hvor mange ruter er det fra A til B?', num: dy, visual: { kind: 'grid', points: [{ x: ax, y: ay, label: 'A' }, { x: ax, y: by, label: 'B' }] }, dist: [dy + 1, dy - 1, ay + by, by], hint: 'Begge punktene har samme x. Trekk y-ene fra hverandre.', expl: ['A er ' + cs(ax, ay) + ' og B er ' + cs(ax, by) + '.', by + ' \u2212 ' + ay + ' = ' + dy + '.'] }); }
    var rx1 = R(1, 5), rx2 = rx1 + R(2, 4), ry1 = R(1, 5), ry2 = ry1 + R(2, 4), ans2 = cs(rx1, ry2);
    return Q('statistikk', L, { text: 'A, B og C er tre hj\u00f8rner i et rektangel. Hva er koordinatene til det fjerde hj\u00f8rnet, D?', ans: ans2, visual: { kind: 'grid', points: [{ x: rx1, y: ry1, label: 'A' }, { x: rx2, y: ry1, label: 'B' }, { x: rx2, y: ry2, label: 'C' }] },
      dist: [cs(ry2, rx1), cs(rx2, ry2 + 1), cs(rx1, ry1), cs(rx2, ry1 + 1), cs(rx1 - 1 < 0 ? 0 : rx1 - 1, ry2), cs(rx1 + 1, ry2)], hint: 'D har samme x som A og samme y som C.',
      expl: ['A ' + cs(rx1, ry1) + ', B ' + cs(rx2, ry1) + ', C ' + cs(rx2, ry2) + '.', 'D f\u00e5r x fra A (' + rx1 + ') og y fra C (' + ry2 + ').', 'Svar: ' + ans2 + '.'] });
  },
  function snittTrekk(L) {
    if (L === 1) return null;
    if (L === 2 || Math.random() < 0.5) {
      var n = L === 2 ? 4 : R(4, 5), m = R(L === 2 ? 5 : 8, L === 2 ? 15 : 25), arr = [], i, tot = m * n;
      for (i = 0; i < n - 1; i++) arr.push(Math.max(1, m + R(-4, 4) * (L === 3 ? 2 : 1)));
      var miss = tot - sum(arr);
      if (miss < 1) return null;
      return Q('statistikk', L, { text: 'Gjennomsnittet av ' + n + ' tall er ' + m + '. Tre av dem er ' + arr.slice(0, 3).join(', ') + (n === 5 ? ', ' + arr[3] : '') + '. Hva er det siste tallet?', num: miss, dist: [m, tot, miss + 1, miss - 1, m * (n - 1) - sum(arr) < 1 ? null : m * (n - 1) - sum(arr)], hint: 'Summen m\u00e5 v\u00e6re snitt \u00d7 antall.',
        expl: ['Summen m\u00e5 v\u00e6re ' + m + ' \u00d7 ' + n + ' = ' + tot + '.', 'De kjente: ' + arr.join(' + ') + ' = ' + sum(arr) + '.', tot + ' \u2212 ' + sum(arr) + ' = ' + miss + '.'] });
    }
    var cnt = R(3, 5), mm = R(6, 12), k = R(1, 4), x = mm + (cnt + 1) * k, nm = names(1)[0];
    return Q('statistikk', L, { text: nm + ' har gjennomsnitt ' + mm + ' p\u00e5 ' + cnt + ' pr\u00f8ver. P\u00e5 neste pr\u00f8ve f\u00e5r ' + 'hun' + ' ' + x + '. Hva er det nye gjennomsnittet?', num: mm + k, dist: [(mm + x) / 2, mm + 1, mm + k + 1, mm + k - 1, x], hint: 'Finn summen f\u00f8r (snitt \u00d7 antall), legg til ny verdi, del p\u00e5 nytt antall.',
      expl: ['F\u00f8r: ' + mm + ' \u00d7 ' + cnt + ' = ' + mm * cnt + '.', 'N\u00e5: ' + mm * cnt + ' + ' + x + ' = ' + (mm * cnt + x) + '.', (mm * cnt + x) + ' \u00f7 ' + (cnt + 1) + ' = ' + (mm + k) + '.'] });
  },
  function begreper(L) {
    var defs = [['typetall', 'Hva kaller vi tallet som kommer flest ganger?'], ['median', 'Hva kaller vi tallet som st\u00e5r midt i rekken n\u00e5r tallene er sortert?'], ['gjennomsnitt', 'Hva kaller vi summen av tallene delt p\u00e5 antall tall?'], ['variasjonsbredde', 'Hva kaller vi st\u00f8rste verdi minus minste verdi?']];
    var d = P(defs), hs = { typetall: 'Typetall: flest ganger.', median: 'Median: det midterste tallet.', gjennomsnitt: 'Gjennomsnitt: summen delt p\u00e5 antall.', variasjonsbredde: 'Variasjonsbredde: st\u00f8rst minus minst.' };
    return Q('statistikk', L, { text: d[1], pmc: 1, ans: d[0], dist: defs.filter(function (x) { return x !== d; }).map(function (x) { return x[0]; }), hint: 'Tenk p\u00e5 hva ordene betyr: type, midt, snitt, spredning.', expl: [hs[d[0]]] });
  }
];

// ---------- toppics ----------
var TOPICS = [
  { id: 'store_tall', name: 'Store tall og plassverdi', icon: '\ud83d\udd22', biome: 'slette' },
  { id: 'regning', name: 'Regnestykker (\u00d7 og \u00f7)', icon: '\u2716\ufe0f', biome: 'skog' },
  { id: 'desimal', name: 'Desimaltall', icon: '\ud83d\udd35', biome: 'strand' },
  { id: 'negative', name: 'Negative tall', icon: '\u2744\ufe0f', biome: 'is' },
  { id: 'brok', name: 'Br\u00f8k', icon: '\ud83c\udf55', biome: '\u00f8rken' },
  { id: 'prosent', name: 'Prosent', icon: '\ud83d\udcaf', biome: 'sopp' },
  { id: 'geometri', name: 'Geometri (vinkler, areal, omkrets)', icon: '\ud83d\udcd0', biome: 'fjell' },
  { id: 'statistikk', name: 'Statistikk og koordinater', icon: '\ud83d\udcca', biome: 'lava' }
];

// ---------- imposter-runder ----------
var IMP = {};
function rangeFor(L, a, b, c) { return L === 1 ? a : L === 2 ? b : c; }
IMP.store_tall = [
  function (L, ok) {
    var r = roundData(L), wrong = Math.random() < 0.5 ? (r.ans === r.lo ? r.hi : r.lo) : r.ans + (Math.random() < 0.5 ? 1 : -1) * r.u * 10;
    if (wrong <= 0) wrong = r.ans === r.lo ? r.hi : r.lo;
    return { t: N(r.x) + ' rundet av til n\u00e6rmeste ' + unitName(r.u) + ' blir ' + N(ok ? r.ans : wrong), fix: 'Riktig svar er ' + N(r.ans) + '.' };
  },
  function (L, ok) {
    var nums = varNums(rangeFor(L, R(4, 5), R(5, 6), 7), 2, rangeFor(L, 0, 1, 2)), a = nums[0], b = nums[1], gt = a > b;
    var sign = (ok ? gt : !gt) ? ' > ' : ' < ';
    return { t: N(a) + sign + N(b), fix: N(a) + ' er ' + (gt ? 'st\u00f8rre' : 'mindre') + ' enn ' + N(b) + '.' };
  },
  function (L, ok) {
    var u = placeDigitInfo(L), wrong = Math.random() < 0.5 ? u.d : u.v * 10;
    return { t: 'Sifferet ' + u.d + ' i ' + N(+u.s) + ' har verdien ' + N(ok ? u.v : wrong), fix: 'Sifferet st\u00e5r p\u00e5 ' + PLACE[u.pos] + ', s\u00e5 verdien er ' + N(u.v) + '.' };
  },
  function (L, ok) {
    var n = wordNum(L), ms = mangle(n), w = ms.length ? ms[0] : n * 10;
    return { t: words(n) + ' skrives som ' + N(ok ? n : w), fix: words(n) + ' = ' + N(n) + '.' };
  },
  function (L, ok) {
    var d = moreLessData(L), wrong = d.up ? d.x + d.u / 10 : d.x - d.u / 10; if (wrong <= 0 || wrong === d.ans) wrong = d.ans + d.u;
    return { t: N(d.u) + (d.up ? ' mer enn ' : ' mindre enn ') + N(d.x) + ' er ' + N(ok ? d.ans : wrong), fix: N(d.x) + (d.up ? ' + ' : ' \u2212 ') + N(d.u) + ' = ' + N(d.ans) + '.' };
  }
];
IMP.regning = [
  function (L, ok) {
    var d = multData(L), ans = d.a * d.b, w = P([ans + 10, ans - 10, ans + 100, ans - 100]);
    return { t: N(d.a) + ' \u00d7 ' + N(d.b) + ' = ' + N(ok ? ans : w), fix: N(d.a) + ' \u00d7 ' + N(d.b) + ' = ' + N(ans) + '.' };
  },
  function (L, ok) {
    var d, q;
    var dd = divData(L); d = dd.d; q = dd.q;
    var w = P([q + 1, q - 1, q + 10, q - 10]);
    return { t: N(d * q) + ' \u00f7 ' + d + ' = ' + N(ok ? q : w), fix: d + ' \u00d7 ' + q + ' = ' + N(d * q) + ', s\u00e5 svaret er ' + q + '.' };
  },
  function (L, ok) {
    var f = opsForm(L);
    return { t: f.str + ' = ' + N(ok ? f.val : f.wrong), fix: 'Regn i riktig rekkef\u00f8lge: ' + f.str + ' = ' + N(f.val) + '.' };
  },
  function (L, ok) {
    var s = shiftCase(L), w = Math.random() < 0.5 ? s.ans * 10 : s.ans / 10;
    return { t: N(s.x) + (s.mul ? ' \u00d7 ' : ' \u00f7 ') + N(pow10(s.k)) + ' = ' + N(ok ? s.ans : w), fix: 'Flytt sifrene ' + s.k + ' plass' + (s.k > 1 ? 'er' : '') + ': svaret er ' + N(s.ans) + '.' };
  }
];
IMP.desimal = [
  function (L, ok) {
    var d = addSubData(L), w = Math.abs(d.mis - d.ans) > 1e-9 ? d.mis : d.ans + 0.1, op = d.sub ? ' \u2212 ' : ' + ';
    return { t: N(d.A) + op + N(d.B) + ' = ' + N(ok ? d.ans : w), fix: 'Komma under komma: ' + Nf(d.A, d.d) + op + Nf(d.B, d.d) + ' = ' + N(d.ans) + '.' };
  },
  function (L, ok) {
    var k = R(1, rangeFor(L, 2, 3, 3)), x = rangeFor(L, R(11, 99) / 10, R(101, 999) / 100, R(2, 99)), mul = Math.random() < 0.5, ans = mul ? x * pow10(k) : x / pow10(k), w = Math.random() < 0.5 ? ans * 10 : ans / 10;
    return { t: N(x) + (mul ? ' \u00d7 ' : ' \u00f7 ') + N(pow10(k)) + ' = ' + N(ok ? ans : w), fix: 'Flytt komma ' + k + ' plass' + (k > 1 ? 'er' : '') + (mul ? ' mot h\u00f8yre' : ' mot venstre') + ': ' + N(ans) + '.' };
  },
  function (L, ok) {
    var pool = decPool(L), a = pool[0], b = pool[1], gt = a.v > b.v, sign = (ok ? gt : !gt) ? ' > ' : ' < ';
    return { t: a.s + sign + b.s, fix: a.s + ' er ' + (gt ? 'st\u00f8rre' : 'mindre') + ' enn ' + b.s + '. Sammenlign tideler f\u00f8rst.' };
  },
  function (L, ok) {
    var n = L === 1 ? R(2, 5) : R(2, 9), x = R(11, 99) / 10, ans = rd(x * n), w = Math.random() < 0.5 ? ans * 10 : ans / 10;
    return { t: N(x) + ' \u00d7 ' + n + ' = ' + N(ok ? ans : w), fix: N(x) + ' \u00d7 ' + n + ' = ' + N(ans) + '.' };
  }
];
IMP.negative = [
  function (L, ok) {
    var x = -R(2, rangeFor(L, 8, 12, 15)), y = R(Math.abs(x) + 1, Math.min(20, Math.abs(x) + rangeFor(L, 5, 8, 12))), ans = x + y, w = P([-ans, Math.abs(x) + y, ans - 2 * y]);
    if (w === ans) w = -ans || 1;
    return { t: M(x) + ' + ' + y + ' = ' + M(ok ? ans : w), fix: M(x) + ' + ' + y + ' = ' + M(ans) + '.' };
  },
  function (L, ok) {
    var x = R(2, rangeFor(L, 8, 12, 15)), y = R(x + 1, Math.min(20, x + rangeFor(L, 5, 8, 12))), ans = x - y, w = P([y - x, x + y, -(x + y)]);
    return { t: x + ' \u2212 ' + y + ' = ' + M(ok ? ans : w), fix: x + ' \u2212 ' + y + ' = ' + M(ans) + '.' };
  },
  function (L, ok) {
    var lim = rangeFor(L, 9, 15, 20), a = -R(2, lim), b = -R(2, lim); if (a === b) b -= 1;
    var gt = a > b, sign = (ok ? gt : !gt) ? ' > ' : ' < ';
    return { t: M(a) + sign + M(b), fix: M(a) + ' er ' + (gt ? 'st\u00f8rre' : 'mindre') + ' enn ' + M(b) + '. Av to negative tall er det med minst minus st\u00f8rst.' };
  },
  function (L, ok) {
    var s = R(-8, -2), c = R(Math.abs(s) + 1, Math.abs(s) + rangeFor(L, 5, 9, 12)), ans = s + c, w = P([Math.abs(s) + c, -ans, s - c]);
    if (w === ans) w = -ans - 1;
    return { t: 'Det er ' + M(s) + ' \u00b0C. Det blir ' + c + ' grader varmere. Da er det ' + M(ok ? ans : w) + ' \u00b0C', fix: M(s) + ' + ' + c + ' = ' + M(ans) + '.' };
  }
];
IMP.brok = [
  function (L, ok) {
    var d = P(rangeFor(L, [4, 5, 6, 8], [4, 5, 6, 8, 10], [5, 6, 8, 10, 12])), a = R(1, d - 2), b = R(1, d - 1 - a);
    return { t: fs(a, d) + ' + ' + fs(b, d) + ' = ' + (ok ? fs(a + b, d) : fs(a + b, 2 * d)), fix: 'Nevneren beholdes: ' + fs(a, d) + ' + ' + fs(b, d) + ' = ' + fs(a + b, d) + '.' };
  },
  function (L, ok) {
    var d = P([3, 4, 5, 6, 8, 10]), k = R(2, d - 1), amt = d * R(2, 10), part = amt / d * k, w = amt / d;
    return { t: fs(k, d) + ' av ' + amt + ' = ' + (ok ? part : w), fix: 'Finn 1/' + d + ' = ' + w + ', og gang med ' + k + ': ' + part + '.' };
  },
  function (L, ok) {
    var pool = [[1, 2, '0,5'], [1, 4, '0,25'], [3, 4, '0,75'], [1, 10, '0,1'], [3, 10, '0,3'], [1, 5, '0,2'], [2, 5, '0,4'], [7, 10, '0,7']].concat(L === 3 ? [[1, 8, '0,125'], [3, 20, '0,15']] : []);
    var e = P(pool), w = '0,' + e[1]; if (w === e[2]) w = '0,' + e[0] + e[1];
    return { t: fs(e[0], e[1]) + ' = ' + (ok ? e[2] : w), fix: fs(e[0], e[1]) + ' = ' + e[2] + '.' };
  },
  function (L, ok) {
    var p = P([1, 2, 3]), q = P([2, 3, 4, 5]), m = R(2, Math.min(rangeFor(L, 3, 4, 6), Math.floor(12 / q))); if (p >= q) p = 1;
    return { t: fs(p, q) + ' = ' + (ok ? fs(p * m, q * m) : fs(p + m, q + m)), fix: 'Gang teller og nevner med samme tall: ' + fs(p, q) + ' = ' + fs(p * m, q * m) + '.' };
  }
];
IMP.prosent = [
  function (L, ok) {
    var p = R(1, 9) * (L === 1 ? 5 : 1) + (L > 1 ? 0 : 0); p = L === 1 ? P([5, 10, 25, 50, 75]) : R(2, 95); var w = P([p / 10, p / 1000, p]);
    if (w === p / 100) w = p / 10;
    return { t: p + ' % = ' + N(ok ? p / 100 : w), fix: p + ' % = ' + p + '/100 = ' + N(p / 100) + '.' };
  },
  function (L, ok) {
    var p = P(PCTS[L - 1]), amt = amtFor(p, rangeFor(L, 200, 300, 400)), ans = amt * p / 100, w = Math.random() < 0.5 ? ans * 10 : ans / 10;
    return { t: p + ' % av ' + N(amt) + ' = ' + N(ok ? ans : w), fix: '1 % av ' + N(amt) + ' er ' + N(amt / 100) + ', s\u00e5 ' + p + ' % er ' + N(ans) + '.' };
  },
  function (L, ok) {
    var p = P(PCTS[L - 1]), price = amtFor(p, rangeFor(L, 200, 300, 500)), save = price * p / 100, ans = price - save, w = Math.random() < 0.5 ? save : price - p;
    if (w === ans) w = save + 10;
    return { t: p + ' % rabatt p\u00e5 ' + N(price) + ' kr gir ny pris ' + N(ok ? ans : w) + ' kr', fix: 'Rabatten er ' + N(save) + ' kr. ' + N(price) + ' \u2212 ' + N(save) + ' = ' + N(ans) + ' kr.' };
  },
  function (L, ok) {
    var d = P([2, 4, 5, 20, 25, 50]), n = ok ? R(1, d - 1) : 1, p = n * 100 / d, w = d;
    return { t: fs(n, d) + ' = ' + (ok ? p : w) + ' %', fix: fs(n, d) + ' = ' + fs(p, 100) + ' = ' + p + ' %.' };
  }
];
IMP.geometri = [
  function (L, ok) {
    var w = rangeFor(L, R(3, 12), R(6, 20), R(6, 20)), h = rangeFor(L, R(2, 9), R(3, 12), R(3, 12)), per = 2 * (w + h), ar = w * h, askPer = Math.random() < 0.5;
    var right = askPer ? per : ar, wrong = askPer ? ar : per;
    return { t: 'Et rektangel p\u00e5 ' + w + ' cm \u00d7 ' + h + ' cm har ' + (askPer ? 'omkrets ' : 'areal ') + (ok ? right : wrong) + (askPer ? ' cm' : ' cm\u00b2'), fix: askPer ? 'Omkretsen er 2 \u00d7 (' + w + ' + ' + h + ') = ' + per + ' cm.' : 'Arealet er ' + w + ' \u00d7 ' + h + ' = ' + ar + ' cm\u00b2.' };
  },
  function (L, ok) {
    var type = P(['spiss', 'rett', 'butt', 'rett linje']), d = type === 'spiss' ? (R(2, 17) * 5) : type === 'rett' ? 90 : type === 'butt' ? (R(19, 35) * 5) : 180;
    var shown = ok ? type : P(['spiss', 'rett', 'butt', 'rett linje'].filter(function (x) { return x !== type; }));
    return { t: 'En vinkel p\u00e5 ' + d + '\u00b0 er ' + (shown === 'rett linje' ? 'en rett linje' : 'en ' + shown + ' vinkel'), fix: d + '\u00b0 er ' + (type === 'rett linje' ? 'en rett linje' : 'en ' + type + ' vinkel') + '.' };
  },
  function (L, ok) {
    var UC = [['m', 'cm', 100], ['cm', 'mm', 10], ['km', 'm', 1000]], u = P(UC), x = R(2, 9), ans = x * u[2], w = P([ans * 10, ans / 10, x * (u[2] === 1000 ? 100 : u[2] * 10)]);
    if (w === ans) w = ans * 10;
    return { t: x + ' ' + u[0] + ' = ' + N(ok ? ans : w) + ' ' + u[1], fix: '1 ' + u[0] + ' = ' + N(u[2]) + ' ' + u[1] + ', s\u00e5 ' + x + ' ' + u[0] + ' = ' + N(ans) + ' ' + u[1] + '.' };
  },
  function (L, ok) {
    var a = R(2, 15) * 10, b = R(2, 15) * 10; if (a + b >= 170) b = 40;
    var c = 180 - a - b, w = P([c + 10, c - 10, 90 - a - b > 0 ? 90 - a - b : c + 20, 360 - a - b]);
    if (w === c) w = c + 10;
    return { t: 'To vinkler i en trekant er ' + a + '\u00b0 og ' + b + '\u00b0. Den tredje er ' + (ok ? c : w) + '\u00b0', fix: 'Summen er 180\u00b0: 180 \u2212 ' + (a + b) + ' = ' + c + '\u00b0.' };
  },
  function (L, ok) {
    if (L === 1) { var q = R(3, 9), r = R(2, 8); return { t: 'Et rektangel p\u00e5 ' + q + ' cm \u00d7 ' + r + ' cm har areal ' + (ok ? q * r : q + r) + ' cm\u00b2', fix: 'Areal = ' + q + ' \u00d7 ' + r + ' = ' + q * r + ' cm\u00b2.' }; }
    var b, h; for (var t = 0; t < 50; t++) { b = R(4, 16); h = R(3, 12); if (b * h % 2 === 0) break; }
    return { t: 'En trekant med grunnlinje ' + b + ' cm og h\u00f8yde ' + h + ' cm har areal ' + (ok ? b * h / 2 : b * h) + ' cm\u00b2', fix: 'Trekant: ' + b + ' \u00d7 ' + h + ' \u00f7 2 = ' + b * h / 2 + ' cm\u00b2.' };
  }
];
IMP.statistikk = [
  function (L, ok) {
    var n = R(3, rangeFor(L, 4, 5, 5)), arr = meanSet(n, 1, rangeFor(L, 20, 30, 50)), m = sum(arr) / n, w = P([sum(arr), m + 1, m - 1, medianOf(arr)]);
    if (w === m) w = m + 2;
    return { t: 'Gjennomsnittet av ' + arr.join(', ') + ' er ' + N(ok ? m : w), fix: 'Sum ' + sum(arr) + ' delt p\u00e5 ' + n + ' = ' + N(m) + '.' };
  },
  function (L, ok) {
    var arr, s, g = 0;
    do { arr = [R(1, 30), R(1, 30), R(1, 30)]; s = sortNum(arr); g++; } while ((s[0] === s[1] || s[1] === s[2] || arr[1] === s[1]) && g < 200);
    var med = s[1], w = arr[1] === med ? s[2] : arr[1];
    return { t: 'Medianen av ' + arr.join(', ') + ' er ' + (ok ? med : w), fix: 'Sorter f\u00f8rst: ' + s.join(', ') + '. Medianen er ' + med + '.' };
  },
  function (L, ok) {
    var n = R(4, 5), arr = [], g = {}; while (arr.length < n) { var v = R(1, rangeFor(L, 20, 50, 60)); if (!g[v]) { g[v] = 1; arr.push(v); } }
    var hi = Math.max.apply(null, arr), lo = Math.min.apply(null, arr), w = Math.random() < 0.5 ? hi : hi + lo;
    return { t: 'Variasjonsbredden til ' + arr.join(', ') + ' er ' + (ok ? hi - lo : w), fix: 'St\u00f8rst minus minst: ' + hi + ' \u2212 ' + lo + ' = ' + (hi - lo) + '.' };
  },
  function (L, ok) {
    var x = R(1, 9), y = R(1, 9); if (x === y) y = x % 9 + 1;
    return { t: 'Punktet ' + cs(x, y) + ' ligger ' + (ok ? x : y) + ' ruter til h\u00f8yre og ' + (ok ? y : x) + ' ruter opp', fix: 'F\u00f8rste tall er x (bortover): ' + x + ' til h\u00f8yre og ' + y + ' opp.' };
  },
  function (L, ok) {
    var d = modeSet(L), vals = Array.from(new Set(d.arr)).filter(function (x) { return x !== d.m; }), w = P(vals.concat([Math.max.apply(null, d.arr)]));
    if (w === d.m) w = vals[0];
    return { t: 'Typetallet i ' + d.arr.join(', ') + ' er ' + (ok ? d.m : w), fix: 'Typetallet er tallet som kommer flest ganger: ' + d.m + '.' };
  }
];

// ---------- API ----------
var errors = [], lastIdx = {};
function clampLevel(l) { l = Math.round(+l); return l < 1 ? 1 : l > 3 ? 3 : (l || 1); }
function generate(topicId, level) {
  var L = clampLevel(level), list = T[topicId];
  if (!list) throw new Error('Ukjent tema: ' + topicId);
  for (var tries = 0; tries < 200; tries++) {
    var i = R(0, list.length - 1);
    if (i === lastIdx[topicId] && tries < 60) continue;
    var q = null;
    try { q = list[i](L); } catch (e) { if (errors.length < 50) errors.push(topicId + '#' + i + ' L' + L + ': ' + e.message); }
    if (q) { lastIdx[topicId] = i; return q; }
  }
  throw new Error('Kunne ikke lage sp\u00f8rsm\u00e5l for ' + topicId);
}
function impostorRound(topicId, level) {
  var L = clampLevel(level), fams = IMP[topicId];
  if (!fams) throw new Error('Ukjent tema: ' + topicId);
  for (var attempt = 0; attempt < 100; attempt++) {
    var f = P(fams), good = [], seen = {}, g = 0, bad = null;
    try {
      while (good.length < 3 && g++ < 60) { var s = f(L, true); if (!seen[s.t]) { seen[s.t] = 1; good.push(s); } }
      bad = f(L, false);
    } catch (e) { if (errors.length < 50) errors.push('imp ' + topicId + ': ' + e.message); continue; }
    if (good.length < 3 || !bad || seen[bad.t]) continue;
    var st = good.map(function (x) { return { text: x.t, correct: true, fix: '' }; });
    st.push({ text: bad.t, correct: false, fix: bad.fix });
    return { statements: shuffle(st) };
  }
  throw new Error('Kunne ikke lage imposter-runde for ' + topicId);
}

global.MathQ = {
  TOPICS: TOPICS,
  generate: generate,
  impostorRound: impostorRound,
  check: check,
  _errors: errors,
  _templateCount: function (id) { return T[id] ? T[id].length : 0; },
  _impostorFamilies: function (id) { return IMP[id] ? IMP[id].length : 0; }
};
})(window);
