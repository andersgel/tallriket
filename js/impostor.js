/* «Hvem regner feil?» - stemmemøte (sosial deduksjon) */
(function () {
  'use strict';
  const TR = window.TR;
  const Imp = TR.Impostor = { active: false };
  let root, cards, sel = -1, round = null, cb = null, done = false;
  function drawBlob(cv, color, flip) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height; g.clearRect(0, 0, W, H);
    const hex = '#' + color.toString(16).padStart(6, '0');
    g.save(); g.translate(W / 2, H / 2 + 6);
    g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(0, 54, 30, 7, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(102,240,255,.35)'; g.beginPath(); g.moveTo(-14, 40); g.lineTo(14, 40); g.lineTo(8, 54); g.lineTo(-8, 54); g.fill();   // thrusterglød
    g.fillStyle = '#4a4e5a'; rr(g, -26, 30, 52, 9, 4); g.fill(); g.fillStyle = '#66f0ff'; rr(g, -20, 38, 40, 4, 2); g.fill();
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillStyle = hex; rr(g, -58, -4, 18, 26, 8); g.fill(); rr(g, 40, -4, 18, 26, 8); g.fill();          // armer
    g.fillStyle = 'rgba(0,0,0,.2)'; rr(g, -58, -4, 18, 26, 8); g.fill(); rr(g, 40, -4, 18, 26, 8); g.fill();
    g.fillStyle = hex; g.beginPath(); g.arc(0, -4, 46, 0, 7); g.fill();                                                                      // kule
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.arc(0, 6, 46, 0.1, Math.PI - 0.1); g.fill();
    g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.ellipse(-22, -30, 10, 6, -0.6, 0, 7); g.fill();
    g.fillStyle = '#3d4458'; g.fillRect(-45, 14, 90, 11); g.fillStyle = '#ffe150'; g.fillRect(-7, 18, 14, 3); g.fillRect(-1.5, 14.5, 3, 10);  // belte med rune
    g.fillStyle = '#3a3e4a'; g.beginPath(); g.arc(0, -10, 27, 0, 7); g.fill(); g.fillStyle = '#0a3a4a'; g.beginPath(); g.arc(0, -10, 22, 0, 7); g.fill();   // rund skjerm
    g.fillStyle = '#7ff8ff'; g.fillRect(-12, -22, 7, 11); g.fillRect(5, -22, 7, 11); g.fillRect(-12, -3, 5, 4); g.fillRect(7, -3, 5, 4); g.fillRect(-9, 0, 18, 4);
    g.strokeStyle = '#2a2a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(-14, -46); g.lineTo(-26, -66); g.moveTo(14, -46); g.lineTo(26, -66); g.stroke();   // antenner
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(-26, -68, 6, 0, 7); g.fill(); g.fillStyle = hex; g.globalAlpha = 0.5; g.beginPath(); g.arc(-26, -68, 6, 0, 7); g.fill(); g.globalAlpha = 1;
    g.fillStyle = '#66f0ff'; g.beginPath(); g.arc(26, -68, 6, 0, 7); g.fill();
    g.restore();
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  Imp.init = () => {
    root = TR.el('div', 'overlay imp hidden'); root.id = 'imp';
    root.innerHTML = '<div class="panel ipanel"><h2 class="i-title">🚨 Nødmøte! Hvem regner feil?</h2><p class="i-sub"></p><div class="i-grid"></div><div class="i-res"></div><div class="i-btns"><button class="btn primary i-vote" disabled>Stem</button><button class="btn primary i-close" style="display:none">Fortsett</button></div></div>';
    TR.$('ui').appendChild(root); cards = root.querySelector('.i-grid');
    root.querySelector('.i-vote').addEventListener('click', vote); root.querySelector('.i-close').addEventListener('click', close);
    TR.on('key', (e) => { if (!Imp.active) return; if (e.code === 'Enter' && done) close(); else if (!done && /^Digit[1-4]$/.test(e.code)) select(+e.code[5] - 1); else if (!done && e.code === 'Enter' && sel >= 0) vote(); });
  };
  Imp.start = (opts, callback) => {
    cb = callback; done = false; sel = -1; Imp.active = true;
    const crew = TR.shuffle(TR.Objs.CREW.slice());
    let items;
    if (opts.mixed) {
      const tids = TR.shuffle(window.MathQ.TOPICS.map(t => t.id)).slice(0, 4); const ri = Math.floor(Math.random() * 4); items = [];
      tids.forEach((tid, i) => { const r = window.MathQ.impostorRound(tid, Math.max(2, TR.Stats.level(tid))); const pick = r.statements.find(s => i === ri ? !s.correct : s.correct); items.push({ s: pick, topic: tid }); });
      round = { topic: 'mixed' };
    } else {
      const r = window.MathQ.impostorRound(opts.topic, TR.Stats.level(opts.topic)); round = { topic: opts.topic }; items = TR.shuffle(r.statements.slice()).map(s => ({ s, topic: opts.topic }));
    }
    round.items = items.map((it, i) => Object.assign({ who: crew[i] }, it)); round.spy = round.items.findIndex(it => !it.s.correct);
    root.classList.remove('hidden'); root.querySelector('.i-res').innerHTML = ''; root.querySelector('.i-res').className = 'i-res';
    root.querySelector('.i-sub').textContent = opts.mixed ? 'Fire romfarere fra fire fag. Én av dem er Feilregnerens spion. Hvem?' : 'Én av de fire har laget en regnefeil. Les nøye og stem på spionen! (' + TR.topicInfo(opts.topic).name + ')';
    root.querySelector('.i-vote').style.display = ''; root.querySelector('.i-vote').disabled = true; root.querySelector('.i-close').style.display = 'none';
    cards.innerHTML = '';
    round.items.forEach((it, i) => {
      const c = TR.el('div', 'icard'); c.innerHTML = `<canvas width="120" height="130"></canvas><div class="iname">${i + 1}. ${it.who.n}</div><div class="isay">«${it.s.text}»</div>${opts.mixed ? '<div class="itopic">' + TR.topicInfo(it.topic).icon + '</div>' : ''}`;
      c.addEventListener('click', () => { TR.Voice.speak(it.s.text, it.who.n); if (!done) select(i); }); drawBlob(c.querySelector('canvas'), it.who.c); cards.appendChild(c);
    });
    TR.Audio.sfx('alarm');
  };
  function select(i) { if (done || !round.items[i]) return; sel = i; [...cards.children].forEach((c, k) => c.classList.toggle('sel', k === i)); root.querySelector('.i-vote').disabled = false; root.querySelector('.i-vote').textContent = 'Stem på ' + round.items[i].who.n; TR.Audio.sfx('click'); }
  function vote() {
    if (sel < 0 || done) return; done = true; const spy = round.items[round.spy], ok = sel === round.spy; const res = root.querySelector('.i-res');
    [...cards.children].forEach((c, k) => { c.classList.remove('sel'); if (k === round.spy) c.classList.add(ok ? 'launch' : 'spy'); else if (k === sel) c.classList.add('wrongpick'); });
    res.className = 'i-res ' + (ok ? 'good' : 'bad');
    res.innerHTML = (ok ? `<b>Riktig!</b> ${spy.who.n} var Feilregnerens spion og blir sendt til himmels! 🚀` : `<b>Ikke denne gangen.</b> Det var ${spy.who.n} som regnet feil.`) + `<br>Feilen: «${spy.s.text}»<br><b>Rett er:</b> ${spy.s.fix}`;
    TR.Audio.sfx(ok ? 'launch' : 'wrong'); if (ok) setTimeout(() => TR.Audio.sfx('correct'), 900);
    const tid = round.topic === 'mixed' ? spy.topic : round.topic; TR.Stats.record(tid, ok);
    if (!ok) TR.Stats.mistake(tid, spy.s.text, round.items[sel].s.text, spy.s.fix);
    root.querySelector('.i-vote').style.display = 'none'; root.querySelector('.i-close').style.display = '';
    round.result = { correct: ok, spy: spy.who, topic: tid };
  }
  function close() { TR.Voice.stop(); Imp.active = false; root.classList.add('hidden'); const r = round.result; if (cb) cb(r); }
})();
