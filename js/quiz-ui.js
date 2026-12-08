/* Oppgavepanel (HTML-overlegg), statistikk og adaptivt nivå */
(function () {
  'use strict';
  const TR = window.TR;
  // ---------- statistikk ----------
  const Stats = TR.Stats = {};
  Stats.get = (tid) => { const s = TR.G.stats; return s[tid] || (s[tid] = { n: 0, c: 0, recent: [], level: 1 }); };
  Stats.level = (tid) => Stats.get(tid).level;
  Stats.record = (tid, ok, q, given) => {
    const s = Stats.get(tid); s.n++; if (ok) s.c++; s.recent.push(ok ? 1 : 0); if (s.recent.length > 8) s.recent.shift();
    let change = 0;
    if (s.recent.length >= 8) {
      const acc = s.recent.reduce((a, b) => a + b, 0) / s.recent.length;
      if (acc >= 0.8 && s.level < 3) { s.level++; change = 1; s.recent = []; } else if (acc < 0.5 && s.level > 1) { s.level--; change = -1; s.recent = []; }
    }
    TR.emit('answer', { tid, ok, change });
    if (change) TR.Game.levelChange(tid, change, s.level);
    return change;
  };
  Stats.mistake = (tid, q, given, correct) => { const m = TR.G.mistakes; m.push({ t: tid, q: q, g: String(given), c: String(correct), at: Date.now() }); while (m.length > 40) m.shift(); };
  Stats.accuracy = (tid) => { const s = Stats.get(tid); return s.n ? s.c / s.n : null; };
  TR.topicInfo = (tid) => (window.MathQ.TOPICS.find(t => t.id === tid) || { id: tid, name: tid, icon: '?' });

  // ---------- visualiseringer ----------
  function drawVisual(cv, v) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height; g.clearRect(0, 0, W, H);
    g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = 2;
    const fmt = (x) => String(x).replace('.', ',');
    switch (v.kind) {
      case 'fraction_bar': {
        const x0 = 20, w = W - 40, h = 56, y0 = (H - h) / 2;
        for (let i = 0; i < v.parts; i++) { g.fillStyle = i < v.filled ? '#ffb347' : 'rgba(255,255,255,.12)'; g.fillRect(x0 + w * i / v.parts + 1, y0, w / v.parts - 2, h); }
        g.strokeStyle = '#fff'; g.strokeRect(x0, y0, w, h); break;
      }
      case 'numberline': {
        const x0 = 30, x1 = W - 30, y = H * 0.6, span = v.max - v.min; const sx = (val) => x0 + (val - v.min) / span * (x1 - x0);
        g.beginPath(); g.moveTo(x0 - 10, y); g.lineTo(x1 + 10, y); g.stroke();
        let step = 1; const cands = [0.1, 0.2, 0.25, 0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000, 5000, 10000]; for (const c of cands) { if (span / c <= 12) { step = c; break; } }
        const first = Math.ceil(v.min / step - 1e-9) * step;
        for (let val = first; val <= v.max + 1e-9; val += step) { const x = sx(val); g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x, y + 7); g.stroke(); g.fillStyle = '#cfe'; g.font = '13px sans-serif'; g.fillText(fmt(Math.round(val * 1e6) / 1e6), x, y + 24); }
        (v.marks || []).forEach((m) => { const val = typeof m === 'object' ? (m.value != null ? m.value : m.x) : m; const lab = typeof m === 'object' ? (m.label != null ? m.label : '') : fmt(val); const x = sx(val); g.fillStyle = '#5affc8'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.fillStyle = '#5affc8'; g.font = 'bold 15px sans-serif'; g.fillText(lab, x, y - 14); });
        if (v.highlight != null) { const x = sx(v.highlight); g.fillStyle = '#ffb347'; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); g.font = 'bold 18px sans-serif'; g.fillText('?', x, y - 16); }
        break;
      }
      case 'rect': {
        const mx = W - 100, my = H - 50, k = Math.min(mx / v.w, my / v.h), rw = v.w * k, rh = v.h * k, x0 = (W - rw) / 2, y0 = 14;
        g.fillStyle = 'rgba(90,255,200,.2)'; g.fillRect(x0, y0, rw, rh); g.strokeStyle = '#5affc8'; g.strokeRect(x0, y0, rw, rh);
        if (v.w <= 14 && v.h <= 14) { g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1; for (let i = 1; i < v.w; i++) { g.beginPath(); g.moveTo(x0 + i * k, y0); g.lineTo(x0 + i * k, y0 + rh); g.stroke(); } for (let j = 1; j < v.h; j++) { g.beginPath(); g.moveTo(x0, y0 + j * k); g.lineTo(x0 + rw, y0 + j * k); g.stroke(); } }
        g.fillStyle = '#fff'; g.font = 'bold 16px sans-serif'; g.fillText(fmt(v.w) + (v.unit ? ' ' + v.unit : ''), W / 2, y0 + rh + 22); g.save(); g.translate(x0 - 14, y0 + rh / 2); g.rotate(-Math.PI / 2); g.fillText(fmt(v.h) + (v.unit ? ' ' + v.unit : ''), 0, 0); g.restore(); break;
      }
      case 'angle': {
        const cx = W / 2 - 50, cy = H - 28, L = Math.min(W / 2 - 30, H - 50), a = v.degrees * Math.PI / 180;
        g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + L, cy); g.stroke(); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * L, cy - Math.sin(a) * L); g.stroke();
        g.strokeStyle = '#ffb347'; g.beginPath(); g.arc(cx, cy, 34, -a, 0); g.stroke(); g.fillStyle = '#ffb347'; g.font = 'bold 20px sans-serif'; g.fillText('?', cx + Math.cos(a / 2) * 52, cy - Math.sin(a / 2) * 52 + 6);
        if (v.degrees === 90) { g.strokeStyle = '#ffb347'; g.strokeRect(cx, cy - 20, 20, 20); } break;
      }
      case 'grid': {
        const m = 28, gw = W - m - 14, gh = H - m - 10, sx = gw / 10, sy = gh / 10; g.lineWidth = 1; g.font = '11px sans-serif';
        for (let i = 0; i <= 10; i++) { g.strokeStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(m + i * sx, 6); g.lineTo(m + i * sx, 6 + gh); g.stroke(); g.beginPath(); g.moveTo(m, 6 + i * sy); g.lineTo(m + gw, 6 + i * sy); g.stroke(); g.fillStyle = '#cfe'; g.fillText(i, m + i * sx, 6 + gh + 14); g.fillText(10 - i, m - 10, 6 + i * sy + 4); }
        g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(m, 6); g.lineTo(m, 6 + gh); g.lineTo(m + gw, 6 + gh); g.stroke();
        (v.points || []).forEach((p) => { const x = m + p.x * sx, y = 6 + gh - p.y * sy; g.fillStyle = '#ffb347'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 15px sans-serif'; g.fillText(p.label || '', x + 12, y - 8); });
        break;
      }
      case 'bars': {
        const n = v.values.length, mx = Math.max.apply(null, v.values) || 1; let top = 1; while (top < mx) top = top < 5 ? top + 1 : top < 20 ? Math.ceil((top + 1) / 5) * 5 : Math.ceil((top + 1) / 10) * 10; top = Math.max(top, mx);
        const m = 34, gw = W - m - 10, gh = H - 46, bw = gw / n * 0.62; g.font = '11px sans-serif';
        const ticks = 4; for (let i = 0; i <= ticks; i++) { const val = top * i / ticks, y = 8 + gh - gh * i / ticks; g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1; g.beginPath(); g.moveTo(m, y); g.lineTo(m + gw, y); g.stroke(); g.fillStyle = '#cfe'; g.textAlign = 'right'; g.fillText(fmt(Math.round(val * 10) / 10), m - 4, y + 4); }
        g.textAlign = 'center';
        v.values.forEach((val, i) => { const x = m + gw * (i + 0.5) / n, h = gh * val / top; g.fillStyle = ['#5affc8', '#ffb347', '#ff7ad8', '#7ab8ff', '#c8ff5a', '#ffd34a'][i % 6]; g.fillRect(x - bw / 2, 8 + gh - h, bw, h); g.fillStyle = '#fff'; g.font = 'bold 13px sans-serif'; g.fillText(fmt(val), x, 8 + gh - h - 4); g.font = '12px sans-serif'; g.fillText(v.labels[i], x, 8 + gh + 15); });
        break;
      }
    }
  }

  // ---------- panel ----------
  const Quiz = TR.Quiz = { active: false };
  let root, el = {}, cur = null;
  Quiz.init = () => {
    root = TR.el('div', 'overlay quiz hidden'); root.id = 'quiz';
    root.innerHTML = `<div class="panel qpanel"><div class="q-head"><span class="q-icon"></span><span class="q-topic"></span><span class="q-lvl"></span><span class="q-title"></span></div>
      <div class="q-extra"></div><div class="q-text"></div><canvas class="q-vis" width="460" height="190"></canvas>
      <div class="q-mc"></div><div class="q-input"><div class="q-disp"></div><div class="q-pad"></div></div>
      <div class="q-fb"></div><div class="q-hintbox"></div><div class="q-exp"></div>
      <div class="q-btns"><button class="btn q-read" style="margin-right:auto" title="Les opp spørsmålet">🔊 Les opp</button><button class="btn q-hint">Hint (1 💎)</button><button class="btn q-flee">Flykt</button><button class="btn primary q-next">Neste</button></div></div>`;
    TR.$('ui').appendChild(root);
    for (const k of ['icon', 'topic', 'lvl', 'title', 'extra', 'text', 'vis', 'mc', 'input', 'disp', 'pad', 'fb', 'hintbox', 'exp', 'hint', 'flee', 'next', 'read']) el[k] = root.querySelector('.q-' + k);
    const keys = ['7', '8', '9', '4', '5', '6', '1', '2', '3', ',', '0', '-', '/', '(', ')', '␣', '⌫', 'OK'];
    keys.forEach(k => { const b = TR.el('button', 'key' + (k === 'OK' ? ' ok' : ''), k); b.addEventListener('click', () => padKey(k)); el.pad.appendChild(b); });
    el.read.addEventListener('click', () => { if (cur) TR.Voice.speak(cur.q.text, 'Pixel'); }); el.hint.addEventListener('click', useHint); el.flee.addEventListener('click', () => finish({ fled: true })); el.next.addEventListener('click', () => { if (cur && cur.stage === 'explain') finish({ correct: false }); });
    TR.on('key', (e) => { if (!Quiz.active || !cur) return; onKey(e); });
  };
  Quiz.ask = (opts, cb) => {
    const q = window.MathQ.generate(opts.topic, opts.level || TR.Stats.level(opts.topic));
    cur = { opts, cb, q, attempt: 0, hinted: false, typed: '', stage: 'ask', wrongSet: {}, first: true };
    Quiz.active = true; root.classList.remove('hidden');
    const t = TR.topicInfo(opts.topic);
    el.icon.textContent = t.icon; el.topic.textContent = t.name; el.lvl.textContent = 'Nivå ' + q.level; el.title.textContent = opts.title || ''; el.extra.innerHTML = opts.extra ? opts.extra() : '';
    el.text.textContent = q.text; el.fb.textContent = ''; el.fb.className = 'q-fb'; el.hintbox.style.display = 'none'; el.exp.style.display = 'none'; el.next.style.display = 'none';
    el.flee.style.display = opts.flee === false ? 'none' : ''; el.hint.style.display = ''; el.hint.disabled = false;
    if (q.visual) { el.vis.style.display = 'block'; drawVisual(el.vis, q.visual); } else el.vis.style.display = 'none';
    el.mc.innerHTML = ''; el.mc.style.display = 'none'; el.input.style.display = 'none';
    if (q.type === 'mc') {
      el.mc.style.display = 'grid';
      q.choices.forEach((c, i) => { const b = TR.el('button', 'choice', `<span class="kn">${i + 1}</span><span>${c}</span>`); b.dataset.i = i; b.addEventListener('click', () => submit(c, b)); el.mc.appendChild(b); });
    } else { el.input.style.display = 'block'; el.disp.textContent = ''; el.disp.dataset.empty = '1'; }
    TR.Audio.sfx('click');
  };
  function padKey(k) {
    if (!cur || cur.stage !== 'ask') return; TR.Audio.sfx('click');
    if (k === 'OK') { if (cur.typed) submit(cur.typed); return; }
    if (k === '⌫') cur.typed = cur.typed.slice(0, -1); else if (k === '␣') cur.typed += ' '; else if (cur.typed.length < 14) cur.typed += k;
    el.disp.textContent = cur.typed;
  }
  function onKey(e) {
    if (cur.stage === 'explain') { if (e.code === 'Enter' || e.code === 'Space') finish({ correct: false }); return; }
    if (cur.stage !== 'ask') return;
    if (cur.q.type === 'mc') { const m = /^(Digit|Numpad)([1-4])$/.exec(e.code); if (m) { const b = el.mc.children[+m[2] - 1]; if (b && !b.disabled) b.click(); } return; }
    if (e.code === 'Enter' || e.code === 'NumpadEnter') return padKey('OK');
    if (e.code === 'Backspace') return padKey('⌫');
    const k = e.key; if (k && k.length === 1) { if (/[0-9]/.test(k)) padKey(k); else if (k === ',' || k === '.') padKey(','); else if (k === '-' || k === '−') padKey('-'); else if (k === '/' || k === '(' || k === ')') padKey(k); else if (k === ' ') padKey('␣'); }
  }
  function useHint() {
    if (!cur || cur.stage !== 'ask') return; const G = TR.G;
    if (!cur.hinted) { if (G.crystals < 1) { el.fb.textContent = 'Du trenger 1 krystall for et hint.'; el.fb.className = 'q-fb bad'; return; } G.crystals--; cur.hinted = true; TR.emit('hud'); TR.Audio.sfx('gem'); }
    showHint();
  }
  function showHint() { el.hintbox.style.display = 'block'; el.hintbox.innerHTML = '💡 ' + cur.q.hint; }
  function submit(val, btn) {
    if (!cur || cur.stage !== 'ask') return; const q = cur.q; const ok = window.MathQ.check(q, val);
    if (ok) {
      cur.stage = 'done'; if (btn) btn.classList.add('good'); el.fb.textContent = cur.attempt === 0 ? 'Riktig! 🎉' : 'Riktig! Bra jobba!'; el.fb.className = 'q-fb good'; TR.Audio.sfx('correct');
      TR.Stats.record(cur.opts.topic, cur.attempt === 0 && !cur.hinted ? true : cur.attempt === 0, q, val);
      setTimeout(() => finish({ correct: true, first: cur.attempt === 0 }), 850);
    } else {
      cur.attempt++; TR.Audio.sfx('wrong'); TR.Stats.mistake(cur.opts.topic, q.text, val, q.answer);
      if (btn) { btn.classList.add('bad'); btn.disabled = true; }
      let free = false; if (cur.opts.onWrong) free = cur.opts.onWrong(cur.attempt); if (cur.opts.extra) el.extra.innerHTML = cur.opts.extra();
      const tries = cur.opts.tries || 2;
      if (cur.attempt < tries) {
        el.fb.textContent = free ? 'Ikke riktig - men skjoldet beskyttet deg! Prøv igjen.' : 'Ikke helt. Prøv en gang til!'; el.fb.className = 'q-fb bad'; showHint();
        if (q.type !== 'mc') { cur.typed = ''; el.disp.textContent = ''; }
      } else {
        TR.Stats.record(cur.opts.topic, false, q, val);
        cur.stage = 'explain'; el.fb.textContent = free ? 'Feil - skjoldet beskyttet deg.' : 'Feil denne gangen.'; el.fb.className = 'q-fb bad'; el.hintbox.style.display = 'none';
        el.exp.style.display = 'block'; el.exp.innerHTML = '<b>Riktig svar: ' + q.answer + '</b><br>' + String(q.explanation).replace(/\n/g, '<br>');
        el.next.style.display = ''; el.mc.querySelectorAll('button').forEach(b => { b.disabled = true; if (window.MathQ.check(q, b.textContent.slice(1))) b.classList.add('good'); }); el.input.style.display = 'none'; el.hint.style.display = 'none';
      }
    }
  }
  // MC-svarknappene har nummer foran teksten; håndter ved å lagre verdi
  function finish(res) { TR.Voice.stop(); const c = cur; cur = null; Quiz.active = false; root.classList.add('hidden'); if (c && c.cb) c.cb(Object.assign({ question: c.q }, res)); }
  Quiz.current = () => cur && cur.q;
  Quiz.close = () => { cur = null; Quiz.active = false; root.classList.add('hidden'); };
})();
