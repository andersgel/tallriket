/* Oppdrag: tre aktive, rettet mot svakeste fag */
(function () {
  'use strict';
  const TR = window.TR;
  const Q = TR.Quests = { active: false };
  const NOUN = { store_tall: ['store tall-oppgave', 'store tall-oppgaver'], regning: ['regneoppgave', 'regneoppgaver'], desimal: ['desimaltall-oppgave', 'desimaltall-oppgaver'], negative: ['oppgave om negative tall', 'oppgaver om negative tall'], brok: ['brøkoppgave', 'brøkoppgaver'], prosent: ['prosentoppgave', 'prosentoppgaver'], geometri: ['geometri-oppgave', 'geometri-oppgaver'], statistikk: ['statistikk-oppgave', 'statistikk-oppgaver'] };
  const IN = { slette: 'på Sletta', skog: 'i skogen', strand: 'på stranden', is: 'i isfjellet', 'ørken': 'i ørkenen', sopp: 'i soppskogen', fjell: 'i fjellene', lava: 'i lavalandet' };
  let nid = 1;
  function unlockedTopics() { const out = []; TR.BIOMES.forEach((b, k) => { if (!TR.World.locked[k]) out.push(b.topic); }); return out; }
  function weakest() {
    const ts = unlockedTopics(); let best = ts[0], bs = 9;
    ts.forEach(t => { const s = TR.Stats.get(t); const score = s.n < 3 ? 0.5 - s.n * 0.01 : s.c / s.n; if (score < bs) { bs = score; best = t; } });
    return best;
  }
  function make(type, used) {
    const G = TR.G, ts = unlockedTopics(); const id = nid++;
    if (type === 'solve') { const topic = used.weak ? TR.pick(ts) : weakest(); used.weak = true; const n = 5 + Math.floor(Math.random() * 4); return { id, type, topic, target: n, progress: 0, reward: { gem: 8 + n * 3 }, text: 'Løs ' + n + ' ' + NOUN[topic][1] }; }
    if (type === 'chest') { const ks = TR.BIOMES.map((b, k) => k).filter(k => !TR.World.locked[k] && TR.World.F.chests.filter(c => c.k === k && !G.chests[c.id]).length >= 1); if (!ks.length) return make('mobs', used); const k = TR.pick(ks); const left = TR.World.F.chests.filter(c => c.k === k && !G.chests[c.id]).length; const n = Math.min(2, left); return { id, type, k, target: n, progress: 0, reward: { gem: 25 * n, item: ['jern', 1] }, text: 'Finn ' + n + ' skjulte kister ' + IN[TR.BIOMES[k].id] }; }
    if (type === 'spy') return { id, type, target: 1, progress: 0, reward: { gem: 30 }, text: 'Avslør en spion (nødknapp)' };
    if (type === 'rune') return { id, type, target: 2, progress: 0, reward: { gem: 25 }, text: 'Samle 2 runesider' };
    return { id, type: 'mobs', target: 5, progress: 0, reward: { gem: 20, item: ['stein', 4] }, text: 'Beseir 5 skapninger' };
  }
  Q.fill = () => {
    const G = TR.G; const types = ['solve', 'chest', 'spy', 'mobs', 'rune'];
    const used = {}; for (const q of G.quests) if (q.type === 'solve') used.weak = true;
    while (G.quests.length < 3) {
      const have = G.quests.map(q => q.type); let t = !have.includes('solve') ? 'solve' : TR.pick(types.filter(x => !have.includes(x) || Math.random() < 0.15));
      if (!t) t = 'mobs'; G.quests.push(make(t, used));
    }
  };
  Q.init = () => {
    const root = TR.el('div', 'overlay quests hidden'); root.id = 'quests'; root.innerHTML = '<div class="panel qpanel2 journal"><div class="c-head"><h2>📖 Journal</h2><button class="btn qb-close">Lukk (Q)</button></div><div class="jgoal"></div><h3>Oppdrag</h3><div class="qlist"></div><p class="muted">Oppdragene velges ut fra fagene du trenger mest trening i.</p><h3>Tallkrystaller</h3><div class="jcrys"></div><h3>Historiebiter</h3><div class="jlore"></div></div>';
    TR.$('ui').appendChild(root); root.querySelector('.qb-close').addEventListener('click', Q.close);
    TR.on('answer', (e) => { if (e.ok) Q.progress('solve', e.tid); });
  };
  Q.progress = (type, key, n) => {
    let ch = false; for (const q of TR.G.quests) { if (q.type !== type || q.progress >= q.target) continue; if (type === 'solve' && q.topic !== key) continue; if (type === 'chest' && q.k !== key) continue; q.progress = Math.min(q.target, q.progress + (n || 1)); ch = true; if (q.progress >= q.target) { TR.Game.say('Oppdrag fullført: «' + q.text + '». Hent belønningen i journalen (Q)!'); TR.Audio.sfx('pickup'); } }
    if (ch) { TR.emit('hud'); if (Q.active) Q.render(); }
  };
  Q.toggle = () => { if (Q.active) Q.close(); else if (TR.Game.state === 'play') Q.open(); };
  Q.open = () => { Q.active = true; TR.$('quests').classList.remove('hidden'); TR.Game.setState('quests'); Q.fill(); Q.render(); TR.Audio.sfx('click'); };
  Q.close = () => { if (!Q.active) return; Q.active = false; TR.$('quests').classList.add('hidden'); TR.Game.setState('play'); };
  Q.render = () => {
    const list = TR.$('quests').querySelector('.qlist'); list.innerHTML = '';
    TR.G.quests.forEach((q, i) => {
      const done = q.progress >= q.target; const rw = '💎 ' + q.reward.gem + (q.reward.item ? ' + ' + q.reward.item[1] + ' ' + TR.ITEM_NAMES[q.reward.item[0]] : '');
      const row = TR.el('div', 'quest' + (done ? ' done' : ''), `<div><b>${q.text}</b><div class="bar"><i style="width:${q.progress / q.target * 100}%"></i></div><small>${q.progress} / ${q.target} &nbsp; Belønning: ${rw}</small></div>`);
      const b = TR.el('button', 'btn primary', 'Hent'); b.disabled = !done; b.addEventListener('click', () => { TR.Game.gainCrystals(q.reward.gem); if (q.reward.item) TR.Game.gainItem(q.reward.item[0], q.reward.item[1]); TR.G.questsDone++; TR.G.quests.splice(i, 1); Q.fill(); TR.Audio.sfx('levelup'); TR.Save.save(); Q.render(); TR.emit('hud'); }); row.appendChild(b); list.appendChild(row);
    });
    Q.renderJournal();
  };
  Q.renderJournal = () => {
    const G = TR.G, root = TR.$('quests'), W = TR.World, BOSS = TR.M && TR.M.BOSS;
    const next = TR.BIOMES.findIndex((b, k) => !W.locked[k] && !G.guardians[k]);
    let goal;
    if (G.finalDone) goal = 'Tallriket er i balanse! Utforsk videre og finn alle historiebitene.';
    else if (G.restored >= 8) goal = 'Alle åtte krystaller er tilbake. Gå til obelisken midt i Tallby og møt Feilregneren!';
    else if (next >= 0) goal = 'Neste mål: Finn vokteren' + (BOSS && BOSS[next] ? ' ' + BOSS[next].name : '') + ' ytterst ' + (IN[TR.BIOMES[next].id] || 'i ' + TR.BIOMES[next].name) + '.';
    else goal = 'Neste mål: Utforsk og beseir vokterne for å låse opp nye områder.';
    root.querySelector('.jgoal').innerHTML = '<div class="quest"><div><b>🧭 ' + goal + '</b></div></div>';
    root.querySelector('.jcrys').innerHTML = TR.BIOMES.map((b, k) => '<span class="jc' + (G.guardians[k] ? ' ok' : W.locked[k] ? ' lock' : '') + '" title="' + b.name + '">' + (G.guardians[k] ? '💎' : W.locked[k] ? '🔒' : '◇') + ' ' + b.name + '</span>').join('');
    const L = TR.Objs.LORE, read = W.F.lore.filter(l => G.lore[l.id]);
    root.querySelector('.jlore').innerHTML = read.length ? read.map(l => '<p class="jl">' + L[l.k][l.n % 2] + '</p>').join('') : '<p class="muted">Ingen ennå. Let etter runesteiner rundt om i verden og les dem med E.</p>';
    root.querySelector('.jlore').insertAdjacentHTML('afterbegin', '<p class="muted">' + read.length + ' av ' + W.F.lore.length + ' runesteiner lest · ' + Object.keys(G.runes || {}).length + ' runesider · ' + Object.keys(G.chests || {}).length + ' kister åpnet</p>');
  };
})();
