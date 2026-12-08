/* Inventar og smie (crafting) */
(function () {
  'use strict';
  const TR = window.TR;
  const C = TR.Crafting = { active: false, atTable: false };
  const SWORDS = ['Treverd', 'Steinsverd', 'Jernsverd', 'Tallsverd'];
  TR.SWORDS = SWORDS;
  const R = [
    { id: 'sverd2', name: 'Steinsverd', desc: '+1 krystall for hver seier', cost: { stein: 8, tre: 2, gem: 10 }, show: G => G.equip.sword < 2, ok: G => G.equip.sword === 1, give: G => { G.equip.sword = 2; } },
    { id: 'sverd3', name: 'Jernsverd', desc: '+2 krystaller per seier, raskere graving', cost: { jern: 6, stein: 4, gem: 30 }, show: G => G.equip.sword < 3, ok: G => G.equip.sword === 2, give: G => { G.equip.sword = 3; } },
    { id: 'sverd4', name: 'Tallsverd', desc: '+3 krystaller og ekstra streak-bonus', cost: { tallstein: 4, jern: 4, gem: 60 }, show: G => G.equip.sword < 4, ok: G => G.equip.sword === 3, give: G => { G.equip.sword = 4; } },
    { id: 'skjold', name: 'Skjold', desc: 'Én gratis feil per kamp', cost: { tre: 6, stein: 4, gem: 15 }, show: G => !G.equip.shield, ok: () => true, give: G => { G.equip.shield = true; } },
    { id: 'hjerte', name: 'Hjertebeholder', desc: '+1 hjerte (maks 10)', dyn: G => ({ gem: 40 + 10 * (G.maxHearts - 3), tallstein: 3 }), show: G => G.maxHearts < 10, ok: () => true, give: G => { G.maxHearts++; G.hp = Math.min(G.maxHearts * 2, G.hp + 2); } },
    { id: 'lykt1', name: 'Lykt', desc: 'Lys rundt deg om natten', cost: { jern: 2, tre: 4, gem: 5 }, show: G => G.equip.lantern < 1, ok: () => true, give: G => { G.equip.lantern = 1; } },
    { id: 'lykt2', name: 'Sterk lykt', desc: 'Større lysradius', cost: { jern: 4, tallstein: 1, gem: 20 }, show: G => G.equip.lantern === 1, ok: G => G.equip.lantern === 1, give: G => { G.equip.lantern = 2; } },
    { id: 'boots', name: 'Raske støvler', desc: 'Løp raskere', cost: { jern: 4, gem: 20 }, show: G => !G.equip.boots, ok: () => true, give: G => { G.equip.boots = true; } },
    { id: 'jump', name: 'Høyhoppstøvler', desc: 'Hopp over tre blokker. Nå skjulte steder!', cost: { jern: 5, tallstein: 2, gem: 30 }, show: G => !G.equip.jumpBoots, ok: G => G.equip.boots, need: 'Krever raske støvler', give: G => { G.equip.jumpBoots = true; } },
    { id: 'glider', name: 'Glider', desc: 'Hold hopp i luften for å sveve', cost: { tre: 8, jern: 4, tallstein: 2, gem: 40 }, show: G => !G.equip.glider, ok: () => true, give: G => { G.equip.glider = true; } },
    { id: 'lyktblokk', name: 'Lyktblokker ×4', desc: 'Lys opp bygget ditt', cost: { tre: 1, stein: 1 }, show: () => true, ok: () => true, give: G => { G.inv.lykt = (G.inv.lykt || 0) + 4; }, repeat: true },
    { id: 'plankeblokk', name: 'Planker ×4', desc: 'Byggeblokker', cost: { tre: 1 }, show: () => true, ok: () => true, give: G => { G.inv.planker = (G.inv.planker || 0) + 4; }, repeat: true }
  ];
  let root, body;
  C.init = () => {
    root = TR.el('div', 'overlay craft hidden'); root.id = 'craft';
    root.innerHTML = '<div class="panel cpanel"><div class="c-head"><h2 class="c-title"></h2><button class="btn c-close">Lukk (Tab)</button></div><div class="c-cols"><div class="c-inv"></div><div class="c-recipes"></div></div></div>';
    TR.$('ui').appendChild(root); body = root;
    root.querySelector('.c-close').addEventListener('click', () => C.close());
  };
  C.open = (atTable) => { C.active = true; C.atTable = !!atTable; root.classList.remove('hidden'); TR.Game.setState('craft'); render(); TR.Audio.sfx('click'); };
  C.close = () => { if (!C.active) return; C.active = false; root.classList.add('hidden'); TR.Game.setState('play'); };
  const have = (G, k) => k === 'gem' ? G.crystals : (G.inv[k] || 0);
  function costOf(r, G) { return r.dyn ? r.dyn(G) : r.cost; }
  function chips(cost, G) { return Object.keys(cost).map(k => { const ok = have(G, k) >= cost[k]; return `<span class="chip ${ok ? 'ok' : 'no'}">${k === 'gem' ? '💎' : '<img src="' + TR.itemIcon(k) + '">'} ${have(G, k)}/${cost[k]}</span>`; }).join(''); }
  function render() {
    const G = TR.G;
    root.querySelector('.c-title').textContent = C.atTable ? '⚒ Smia' : '🎒 Sekken din';
    const inv = root.querySelector('.c-inv');
    let h = `<h3>Ting</h3><div class="inv-grid">`;
    TR.ITEM_ORDER.forEach(k => { const n = G.inv[k] || 0; if (n > 0 || ['tre', 'stein', 'jern', 'tallstein'].includes(k)) h += `<div class="slot ${n ? '' : 'empty'}" title="${TR.ITEM_NAMES[k]}"><img src="${TR.itemIcon(k)}"><b>${n}</b><span>${TR.ITEM_NAMES[k]}</span></div>`; });
    h += `</div><h3>Utstyr</h3><ul class="equip"><li>⚔ ${SWORDS[G.equip.sword - 1]}</li><li>🛡 ${G.equip.shield ? 'Skjold' : '-'}</li><li>🥾 ${G.equip.jumpBoots ? 'Høyhoppstøvler' : G.equip.boots ? 'Raske støvler' : '-'}</li><li>🪂 ${G.equip.glider ? 'Glider' : '-'}</li><li>🏮 ${['-', 'Lykt', 'Sterk lykt'][G.equip.lantern]}</li><li>❤ ${G.maxHearts} hjerter</li></ul><p class="muted">💎 ${G.crystals} krystaller<br>Blokker plasseres med høyreklikk. Velg med 1-9 eller musehjulet.</p>`;
    inv.innerHTML = h;
    const rec = root.querySelector('.c-recipes');
    if (!C.atTable) { rec.innerHTML = '<h3>Smia</h3><p class="muted">Gå til smia i landsbyen (det lille skuret med ambolt) for å lage utstyr.</p>'; return; }
    rec.innerHTML = '<h3>Lag utstyr</h3>';
    R.forEach(r => {
      if (!r.show(G)) return; const cost = costOf(r, G); const afford = Object.keys(cost).every(k => have(G, k) >= cost[k]); const can = afford && r.ok(G);
      const row = TR.el('div', 'recipe' + (can ? '' : ' locked'), `<div class="r-main"><b>${r.name}</b><span>${r.desc}${!r.ok(G) && r.need ? ' - <i>' + r.need + '</i>' : ''}</span><div class="chips">${chips(cost, G)}</div></div>`);
      const b = TR.el('button', 'btn primary', 'Lag'); b.disabled = !can; b.addEventListener('click', () => { Object.keys(cost).forEach(k => { if (k === 'gem') G.crystals -= cost[k]; else G.inv[k] -= cost[k]; }); r.give(G); TR.Audio.sfx('levelup'); TR.Game.say('Flott! ' + r.name + ' er klar.'); TR.Ent.floatText(TR.Player.x, TR.Player.y + 2.5, TR.Player.z, '+ ' + r.name, 'good'); TR.emit('hud'); TR.Save.save(); render(); }); row.appendChild(b); rec.appendChild(row);
    });
  };
  C.render = () => { if (C.active) render(); };
  C.swordBonus = () => (TR.G.equip.sword - 1);
  C.lanternRadius = () => [0, 13, 22][TR.G.equip.lantern];
})();
