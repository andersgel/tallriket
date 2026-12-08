'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const win = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'questions.js'), 'utf8'), { window: win, console });
const MQ = win.MathQ;
const SAMPLES = process.argv.includes('--samples');
let fails = 0;
const failMsgs = {};
function fail(msg, ctx) {
  fails++;
  if (!failMsgs[msg]) { failMsgs[msg] = 0; console.log('FAIL: ' + msg + '\n   ' + JSON.stringify(ctx)); }
  failMsgs[msg]++;
}
const BAD = /NaN|undefined|Infinity|\[object/;
function clean(s) { return typeof s === 'string' && s.length > 0 && !BAD.test(s); }

const ids = ['store_tall', 'regning', 'desimal', 'negative', 'brok', 'prosent', 'geometri', 'statistikk'];
if (JSON.stringify(MQ.TOPICS.map(t => t.id)) !== JSON.stringify(ids)) fail('TOPICS ids', MQ.TOPICS);
MQ.TOPICS.forEach(t => { if (!t.name || !t.icon || !t.biome) fail('TOPIC fields', t); });

ids.forEach(id => {
  [1, 2, 3].forEach(L => {
    const seenTpl = {};
    const samples = [];
    for (let i = 0; i < 300; i++) {
      let q;
      try { q = MQ.generate(id, L); } catch (e) { fail('generate threw ' + e.message, { id, L }); continue; }
      const c = { id, L, q };
      if (q.topic !== id || q.level !== L) fail('topic/level', c);
      ['text', 'answer', 'hint', 'explanation'].forEach(f => { if (!clean(q[f])) fail('bad field ' + f, c); });
      if (q.type !== 'mc' && q.type !== 'input') fail('type', c);
      const lines = String(q.explanation).split('\n').length;
      if (lines < 1 || lines > 4) fail('explanation lines ' + lines, c);
      if (q.visual && BAD.test(JSON.stringify(q.visual))) fail('bad visual', c);
      if (q.type === 'mc') {
        if (!Array.isArray(q.choices) || q.choices.length !== 4) fail('choices len', c);
        else {
          if (new Set(q.choices).size !== 4) fail('choices unique', c);
          if (q.choices.filter(x => x === q.answer).length !== 1) fail('answer in choices', c);
          q.choices.forEach(x => { if (!clean(x)) fail('bad choice', c); });
          let right = 0;
          q.choices.forEach(x => { if (MQ.check(q, x)) right++; });
          if (right !== 1) fail('mc exactly one accepted: ' + right, c);
          const wrong = q.choices.find(x => x !== q.answer);
          if (MQ.check(q, wrong)) fail('check accepts wrong choice', c);
        }
      } else {
        if (q.choices) fail('input has choices', c);
        ['zzz', '-987654', '0,0001'].forEach(w => { if (MQ.check(q, w)) fail('input check accepts ' + w, c); });
      }
      if (MQ.check(q, q.answer) !== true) fail('check(answer)', c);
      if (MQ.check(q, '  ' + q.answer + ' ') !== true) fail('check trims', c);
      if (/^−?\d[\d ]*(,\d+)?$/.test(q.answer)) {
        if (!MQ.check(q, q.answer.replace(/ /g, '').replace(',', '.'))) fail('check dot/nospace', c);
        if (!MQ.check(q, q.answer.replace(/−/, '-'))) fail('check hyphen minus', c);
      }
      const key = q.text.split('\n')[0].replace(/\d+/g, '#').slice(0, 25);
      seenTpl[key] = 1;
      if (samples.length < 2 && i < 40 && Math.random() < 0.15) samples.push(q);
    }
    for (let i = 0; i < 100; i++) {
      let r;
      try { r = MQ.impostorRound(id, L); } catch (e) { fail('impostor threw ' + e.message, { id, L }); continue; }
      const c = { id, L, r };
      const st = r.statements;
      if (!Array.isArray(st) || st.length !== 4) { fail('impostor len', c); continue; }
      if (st.filter(s => !s.correct).length !== 1) fail('impostor exactly one false', c);
      if (new Set(st.map(s => s.text)).size !== 4) fail('impostor unique texts', c);
      st.forEach(s => {
        if (!clean(s.text)) fail('impostor bad text', c);
        if (s.correct && s.fix !== '') fail('correct has fix', c);
        if (!s.correct && !clean(s.fix)) fail('wrong lacks fix', c);
      });
    }
    if (SAMPLES) {
      while (samples.length < 2) samples.push(MQ.generate(id, L));
      samples.slice(0, 2).forEach(q => console.log(`[${id} L${L}] ${q.type} ${q.text.replace(/\n/g, ' | ')}${q.choices ? '  ' + JSON.stringify(q.choices) : ''}\n   => ${q.answer}   (${q.explanation.replace(/\n/g, ' / ')})`));
      const r = MQ.impostorRound(id, L);
      console.log('   IMP: ' + r.statements.map(s => (s.correct ? '+ ' : 'X ') + s.text + (s.correct ? '' : ' [' + s.fix + ']')).join('  ||  '));
    }
  });
});


// ---------- hoderegning-sjekker (6. trinn, ~30 s uten penn og papir) ----------
const MENTAL_N = 2000;
const NUMRE = /\d{1,3}(?: \d{3})+(?:,\d+)?|\d+(?:,\d+)?/g;
function numsIn(s) { return (String(s).match(NUMRE) || []).map(x => ({ raw: x, v: parseFloat(x.replace(/ /g, '').replace(',', '.')), dec: (x.split(',')[1] || '').length })); }
function stripZeros(v) { if (!Number.isInteger(v) || v === 0) return v; while (v % 10 === 0) v /= 10; return v; }
const isP10 = v => v >= 10 && /^10*$/.test(String(v));
// operandgrenser (etter fjerning av sluttnuller) per tema/nivaa; store_tall er unntatt (lesing av store tall er selve temaet)
const OPMAX = { regning: [100, 200, 200], desimal: [400, 400, 400], negative: [20, 20, 20], brok: [150, 150, 150], prosent: [500, 500, 500], geometri: [360, 360, 360], statistikk: [100, 100, 100] };
const ANSMAX = { regning: [200, 2000, 8100], desimal: [200, 500, 1000], negative: [35, 35, 35], brok: [150, 150, 150], prosent: [200, 400, 800], geometri: [200, 500, 10000], statistikk: [100, 100, 400] };
const DENOM = [2, 3, 4, 5, 6, 8, 10, 12], DENOM3 = DENOM.concat([15, 16, 18, 20, 24]);
const PCT_OK = [5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100];
function ansNum(a) {
  let s = String(a).replace(/−/g, '-').replace(/\s*(kr|cm²|cm|m|°C|°|%)$/, '').trim();
  let m;
  if ((m = /^(-?)(\d+) (\d+)\/(\d+)$/.exec(s))) return (m[1] ? -1 : 1) * (+m[2] + m[3] / m[4]);
  if ((m = /^(-?\d+)\/(\d+)$/.exec(s))) return m[1] / m[2];
  s = s.replace(/ /g, '').replace(',', '.');
  return /^-?\d+(\.\d+)?$/.test(s) ? parseFloat(s) : null;
}
const DELIM = /\s(?:=|er|blir|skrives som|gir ny pris|har verdien|har areal|har omkrets)\s/g;
function lhsOf(text, stmt) {
  let cut = -1, m; DELIM.lastIndex = 0;
  while ((m = DELIM.exec(text))) { if (m[0].trim() === '=' || stmt) cut = m.index; }
  return cut >= 0 ? text.slice(0, cut) : text;
}
function checkText(id, L, text, stmt, c) {
  if (/^Gj\u00f8r om/.test(text)) return;
  if (stmt && id === 'store_tall') return;
  const full = text; text = lhsOf(text, stmt);
  const nums = numsIn(text);
  const shift = nums.some(n => isP10(n.v)) && /[×÷]/.test(text);
  const ob = OPMAX[id] && OPMAX[id][L - 1] * (stmt && id === 'negative' ? 2 : 1);
  if (id === 'store_tall') { nums.forEach(n => { if (n.v >= 1e8) fail('store_tall tall >= 1e8', c); }); return; }
  const arith = /[+×÷−]|\bkr\b|\bav\b|rabatt|mer enn|mindre enn|gjennomsnitt/.test(text);
  if (!shift && id !== 'prosent') nums.forEach(n => { if (stripZeros(n.v) > ob) fail('operand for stor i ' + id + ' L' + L, c); });
  if (id === 'prosent') nums.forEach(n => { if (n.v > ob) fail('prosent: tall for stort', c); });
  if (id === 'regning' && !shift) {
    let m = /^(?:Regn ut: )?(\d+) × (\d+)(?: =|$)/.exec(text);
    if (m) { const a = +m[1], b = +m[2], ra = a % 10 === 0 || a >= 250 && a % 50 === 0, rb = b % 10 === 0;
      const big = Math.max(a, b), small = Math.min(a, b);
      if (L === 1 && (a > 10 || b > 10)) fail('regning L1 gange utenfor tabellen', c);
      else if (!(ra || rb)) { if (small >= 10 && big > 16) fail('2-sifret x 2-sifret ikke-rundt', c); if (small < 10 && big > 99) fail('3-sifret x 1-sifret ikke-rundt', c); if (small >= 100) fail('3-sifret operand', c); } }
    m = /(\d+) ÷ (\d+)(?: =|\.| |$)/.exec(text);
    if (m) { const d = +m[2], x = +m[1]; if (d > 9 && !isP10(d)) fail('divisor > 9', c); if (/rest|til overs/.test(text) && (x / d > 13 || d > 9)) fail('rest-oppgave for stor', c); if (L <= 2 && x / d > 21) fail('kvotient for stor L' + L, c); }
  }
  if (id === 'desimal' && /[+\u00d7\u00f7\u2212]|\bkr\b/.test(text) && !shift) nums.forEach(n => {
    if (n.dec > 2 || (n.dec === 2 && !/[05]$/.test(n.raw))) fail('desimal: for mange/kompliserte desimaler i regnestykke', c);
  });
  if (id === 'negative' && stmt === false) { /* grense over */ }
  if (id === 'brok') {
    const re = /(?:\d+|___)\/(\d+)/g; let m; if (!stmt) text = full; const al = L === 3 ? DENOM3 : DENOM;
    while ((m = re.exec(text))) if (!al.includes(+m[1])) fail('brok: nevner ' + m[1] + ' utenfor settet L' + L, c);
  }
  if (id === 'prosent') {
    const re = /(\d+) % av (\d[\d ]*\d|\d)/g; let m;
    while ((m = re.exec(text))) { const p = +m[1], a = +m[2].replace(/ /g, ''); if (!PCT_OK.includes(p)) fail('prosent: p % utenfor lista ' + p, c); if (a % 10 !== 0) fail('prosent: belop ikke rundt', c); if ((a * p) % 100 !== 0) fail('prosent: ikke heltall', c); }
  }
  if (id === 'geometri') {
    const re = /(\d+(?:,\d+)?)°/g; let m;
    while ((m = re.exec(text))) if (parseFloat(m[1].replace(',', '.')) % 5 !== 0 && !/Den er|Den tredje er|Vinkel/.test(text)) fail('vinkel ikke multiplum av 5', c);
    const sm = /(\d+(?:,\d+)?) cm( ×|\.| lang| bredt|,)/.exec(text);
  }
  if (id === 'statistikk') {
    const lst = /: ([\d, ]+)\./.exec(text);
    if (lst && lst[1].split(',').length > 9) fail('statistikk: for lang liste', c);
  }
}
function checkAnswer(id, L, q, c) {
  if (id === 'store_tall' || !ANSMAX[id]) return;
  const v = ansNum(q.answer);
  if (v === null) return;
  const nn = numsIn(q.text), shiftQ = nn.some(n => isP10(n.v)) && /[\u00d7\u00f7]/.test(q.text), conv = /^Gj\u00f8r om/.test(q.text);
  if (Math.abs(v) > ANSMAX[id][L - 1] && !shiftQ && !conv) fail('svar for stort i ' + id + ' L' + L, c);
  const dp = (String(q.answer).split(',')[1] || '').replace(/\D.*$/, '').length;
  if (dp > 2 && !(id === 'desimal' && /Rund av|Skriv|verdi|siffer|tallinje|peker/.test(q.text)) && !/[+×÷−]/.test('') ) { if (!(id === 'desimal' || id === 'brok' || id === 'prosent')) fail('svar med >2 desimaler', c); else if (dp > 3) fail('svar med >3 desimaler', c); }
  if (q.type === 'mc') q.choices.forEach(x => { const w = ansNum(x); if (w !== null && ((String(x).split(',')[1] || '').replace(/\D.*$/, '').length > 3)) fail('valg med >3 desimaler', c); });
  if (id === 'prosent' && !/desimal|brøk|prosent/i.test(q.text) && Math.abs(v - Math.round(v)) > 1e-9) fail('prosent: svar ikke heltall', c);
}
ids.forEach(id => [1, 2, 3].forEach(L => {
  const t0 = Date.now(); let maxA = 0;
  for (let i = 0; i < MENTAL_N; i++) {
    let q; try { q = MQ.generate(id, L); } catch (e) { fail('mental: generate threw ' + e.message, { id, L }); continue; }
    const c = { id, L, text: q.text, answer: q.answer, ch: q.choices };
    checkText(id, L, q.text, false, c); checkAnswer(id, L, q, c);
    if (q.visual && q.visual.kind === 'bars') {
      if (Math.max(...q.visual.values) > (L === 1 ? 12 : L === 2 ? 20 : 60)) fail('soyle: verdi for stor', c);
      if (L === 3 && q.visual.values.some(v => v % 5)) fail('soyle L3: verdi ikke multiplum av 5', c);
    }
    if (/Minecraft|Zelda|Among Us|rupee|spion|romskip/i.test(q.text + (q.choices || []).join(' '))) fail('merkevare/spillnavn i oppgavetekst', c);
  }
  for (let i = 0; i < 400; i++) {
    let r; try { r = MQ.impostorRound(id, L); } catch (e) { fail('mental: impostor threw ' + e.message, { id, L }); continue; }
    r.statements.forEach(s => { const c = { id, L, stmt: s.text }; checkText(id, L, s.text, true, c); if (/Minecraft|Zelda|Among Us|rupee/i.test(s.text)) fail('spillnavn i imposter-tekst', c); });
  }
}));

if (MQ._errors.length) { console.log('Internal errors seen (non-fatal retries):', [...new Set(MQ._errors)].slice(0, 15)); }
// extra check cases
const q1 = { answer: '1/2', type: 'input' };
const checks = [[q1, '2/4', true], [q1, '0,5', true], [q1, '1/3', false],
  [{ answer: '−5' }, '-5', true], [{ answer: '1 000 000' }, '1000000', true], [{ answer: '3,75' }, '3.75', true],
  [{ answer: '2 3/4', exactForm: true }, '11/4', false], [{ answer: '2/3', exactForm: true }, '4/6', false],
  [{ answer: '(3, 5)' }, '3,5', true], [{ answer: '(3, 5)' }, '(5, 3)', false], [{ answer: '43,25 kr' }, '43.25', true]];
checks.forEach(([q, i, exp]) => { if (MQ.check(q, i) !== exp) fail('check case ' + JSON.stringify([q.answer, i]), {}); });

console.log('Templates per topic:', ids.map(id => id + '=' + MQ._templateCount(id)).join(' '));
console.log('Impostor families:', ids.map(id => id + '=' + MQ._impostorFamilies(id)).join(' '));
Object.keys(failMsgs).forEach(k => console.log(failMsgs[k] + 'x ' + k));
console.log(fails ? 'FAILED: ' + fails + ' assertion failures' : 'PASS');
process.exit(fails ? 1 : 0);
