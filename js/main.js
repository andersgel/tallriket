/* Hovedløkke og spillogikk: kamper, kister, voktere, møter, tittelskjerm */
(function () {
  'use strict';
  const TR = window.TR, World = TR.World, B = TR.B, D = TR.BLOCKS, M = TR.M, I = TR.Input, P = TR.Player, Cam = TR.Cam, Env = TR.Env;
  const $ = TR.$;
  const Game = TR.Game = { state: 'title', invuln: 0 };
  let renderer, scene, clock, autoT = 0, lastBiome = -2, pauseStamp = 0, mine = null, hitbox, crack;
  const SETTINGS = { low: { chunks: 3, mobs: 4, pr: 1 }, medium: { chunks: 5, mobs: 6, pr: 1.25 }, high: { chunks: 7, mobs: 8, pr: 1.5 } };

  const STORY = [
    ['Slimkongen smuldrer til grønn goop. Den første Tallkrystallen stiger mot himmelen og fargene kommer tilbake til Sletta!', 'Pixel: «Store tall er ikke så skumle når du tar ett siffer om gangen.»'],
    ['Gammeleika sukker lettet og lukker øynene. Tallkrystallen fra skogen lyser opp mellom trekronene!', 'Pixel: «Gange og dele hører sammen. Husk det!»'],
    ['Klokrabben klikker fornøyd med klørne. Havet glitrer, og Tallkrystallen stiger fra stranden!', 'Pixel: «Komma er som en grense. Tideler til høyre, hele tall til venstre.»'],
    ['Frostjuren smelter til en skinnende dam. Tallkrystallen svever opp og snøen glitrer i alle farger!', 'Pixel: «Under null er det like mange tall som over null. Bare speilvendt.»'],
    ['Sandfaraoen faller sammen til gyllen sand. En Tallkrystall stiger opp fra ørkenen og varmer hele verden!', 'Pixel: «En brøk er en rettferdig deling. Likt deler og riktig nevner!»'],
    ['Soppmoren slipper en sky av glitrende sporer. Tallkrystallen stiger opp og alle soppene lyser!', 'Pixel: «Prosent betyr hundredeler. 50 prosent er alltid halvparten.»'],
    ['Steinkjempen brister i tusen steiner. Fjellene dirrer av glede mens Tallkrystallen stiger!', 'Pixel: «Vinkler, areal, omkrets. Alt er former du kan se for deg.»'],
    ['Lavaherren kjøles ned til glødende aske. Den siste Tallkrystallen stiger opp fra Lavalandet!', 'Pixel: «Alle åtte lyser igjen! Gå til obelisken i Tallby. Feilregneren venter...»']
  ];

  // ---------- grunnleggende ----------
  Game.say = (t, ms) => TR.HUD.say(t, ms);
  Game.toast = (t, c) => TR.HUD.toast(t, c);
  Game.canEncounter = () => Game.state === 'play' && Game.invuln <= 0 && !TR.HUD.inDialog();
  Game.setState = (s) => {
    Game.state = s; TR.G.state = s;
    $('pause').classList.toggle('hidden', s !== 'pause');
    if (s === 'play') { Cam.follow(); I.clear(); TR.HUD.mapOpen = false; $('map').classList.add('hidden'); }
    else I.release();
    if (s !== 'map') { $('map').classList.add('hidden'); TR.HUD.mapOpen = false; }
    document.body.classList.toggle('inplay', s === 'play');
  };
  Game.togglePause = () => { if (Game.state === 'play') Game.setState('pause'); else if (Game.state === 'pause') { TR.HUD.closeSettings(); $('parent').classList.add('hidden'); Game.setState('play'); } };
  Game.toggleInv = () => { if (TR.Crafting.active) TR.Crafting.close(); else if (Game.state === 'play') TR.Crafting.open(false); };
  Game.applySettings = () => {
    const S = TR.Save.settings, c = SETTINGS[S.gfx] || SETTINGS.medium;
    TR.Chunks.viewChunks = c.chunks; TR.Ent.maxMobs = c.mobs; renderer.setPixelRatio(Math.min(c.pr, 1.5)); Env.setView(c.chunks); Cam.cam.far = c.chunks * 16 + 450; Cam.cam.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    TR.Audio.sfxVol = S.sfx; TR.Audio.musVol = S.mus; TR.Audio.muted = S.muted; TR.Audio.apply(); I.sens = S.sens; TR.HUD.syncSettings(); TR.Save.saveSettings();
  };
  Game.gainCrystals = (n) => { TR.G.crystals += n; TR.emit('hud'); Game.toast('+' + n + ' krystaller 💎', 'good'); };
  Game.gainItem = (k, n) => { TR.G.inv[k] = (TR.G.inv[k] || 0) + n; TR.emit('hud'); Game.toast('+' + n + ' ' + TR.ITEM_NAMES[k], 'good'); TR.Audio.sfx('pickup'); };
  Game.collect = (p) => {
    const G = TR.G;
    if (p.type === 'gem') { G.crystals += p.amount; TR.Audio.sfx('gem'); TR.Ent.floatText(P.x, P.y + 2.2, P.z, '+' + p.amount + ' 💎', 'gem'); }
    else if (p.type === 'heart') { Game.heal(2); }
    else { G.inv[p.item] = (G.inv[p.item] || 0) + p.amount; TR.Audio.sfx('pickup'); TR.Ent.floatText(P.x, P.y + 2.2, P.z, '+' + p.amount + ' ' + TR.ITEM_NAMES[p.item], 'item'); TR.Crafting.render(); }
    TR.emit('hud');
  };
  Game.heal = (h) => { const G = TR.G; const o = G.hp; G.hp = Math.min(G.maxHearts * 2, G.hp + h); if (G.hp > o) { TR.Audio.sfx('heal'); TR.Ent.floatText(P.x, P.y + 2.4, P.z, '+♥', 'heal'); TR.Ent.burst(P.x, P.y + 1.4, P.z, 0xff6a8a, 10, 2, 0.12, 0.9, -1); } TR.emit('hud'); };
  Game.damage = (h, src) => {
    const G = TR.G; G.hp = Math.max(0, G.hp - h); G.streak = 0; Game.invuln = Math.max(Game.invuln, 0.6); TR.Audio.sfx('hurt'); Cam.addShake(0.5); TR.HUD.flash();
    TR.Ent.floatText(P.x, P.y + 2.2, P.z, '-' + (h / 2) + ' ♥', 'dmg-red'); TR.emit('hud'); return G.hp <= 0;
  };
  Game.levelChange = (tid, ch, lv) => {
    const t = TR.topicInfo(tid);
    if (ch > 0) { TR.Audio.sfx('levelup'); Game.toast('Nytt nivå! ' + t.name + ': nivå ' + lv, 'good'); Game.say('Imponerende! Du har gått opp til nivå ' + lv + ' i ' + t.name.toLowerCase() + '.'); }
    else Game.toast(t.name + ': nivå ' + lv + '. Vi tar det litt roligere.', '');
  };
  Game.streakUp = () => {
    const G = TR.G; G.streak++; if (G.streak > G.bestStreak) G.bestStreak = G.streak;
    if (G.streak === 5) { TR.HUD.banner('⚡ REGNEKRAFT! ⚡', 'Fem på rad! Dobbel belønning og turbo!'); TR.Audio.sfx('levelup'); Cam.addShake(0.4); }
    else if (G.streak === 3) Game.toast('🔥 Sverdet gløder! 3 på rad', 'good');
    TR.emit('hud');
  };
  Game.faint = () => {
    const G = TR.G; Game.closeAnyQuiz(); const lost = Math.min(10, Math.floor(G.crystals * 0.25)); G.crystals -= lost; G.hp = G.maxHearts * 2; G.streak = 0;
    const h = World.hub.spawn; P.place(h.x, h.y, h.z); Cam.yaw = 0; Game.setState('play'); Game.invuln = 2;
    Game.say('Oi! Du besvimte, men jeg bar deg tilbake til Tallby.' + (lost ? ' Du mistet ' + lost + ' krystaller.' : '') + ' Hvil litt og prøv igjen!'); TR.HUD.banner('Du besvimte', 'Tilbake i Tallby'); TR.emit('hud');
    TR.Ent.mobs.forEach(m => m.cool = 4);
  };
  Game.closeAnyQuiz = () => { TR.Quiz.close(); TR.HUD.bossBar(null); if (Game.boss) { Game.boss.ob.fighting = false; Game.boss = null; } };
  const heartsHTML = () => { const G = TR.G; let h = ''; for (let i = 0; i < G.maxHearts; i++) { const v = G.hp - i * 2; h += '<span class="heart ' + (v >= 2 ? 'full' : v === 1 ? 'half' : 'empty') + '">♥</span>'; } return '<div class="qhearts">' + h + (G.equip.shield ? ' 🛡' : '') + (G.streak >= 2 ? ' &nbsp; 🔥' + G.streak : '') + '</div>'; };

  // ---------- mob-kamp ----------
  Game.encounter = (mob) => {
    if (!Game.canEncounter()) return;
    const G = TR.G; Game.setState('quiz'); const enc = { free: !!G.equip.shield };
    Cam.startOrbit(new THREE.Vector3((P.x + mob.x) / 2, P.y + 1.4, (P.z + mob.z) / 2), 6.5, 2.2, 0.15);
    TR.Audio.sfx('hit');
    const topic = TR.BIOMES[mob.k].topic;
    const ask = () => TR.Quiz.ask({ topic, title: mob.def.name + ' angriper!', extra: heartsHTML, onWrong: () => { G.streak = 0; if (enc.free) { enc.free = false; return true; } const dead = Game.damage(1); TR.Quiz.refreshExtra && 0; if (dead) setTimeout(() => Game.faint(), 600); return false; }, tries: 2 }, (res) => {
      if (G.hp <= 0) return;
      if (res.fled) { mob.cool = 6; const dx = mob.x - P.x, dz = mob.z - P.z, d = Math.hypot(dx, dz) || 1; mob.x += dx / d * 3; mob.z += dz / d * 3; Game.invuln = 1.5; Game.setState('play'); return; }
      if (res.correct) { Game.streakUp(); Game.victory(mob, res.first); Game.setState('play'); Game.invuln = 0.8; TR.Save.save(); }
      else { G.streak = 0; setTimeout(ask, 200); }
    });
    ask();
  };
  Game.victory = (mob, first) => {
    const G = TR.G; let gems = 2 + (G.equip.sword - 1) + Math.min(6, Math.floor(G.streak / 2)) + (first ? 1 : 0); if (G.streak >= 5) gems *= 2;
    const y = mob.y + mob.def.h * 0.5;
    TR.Ent.burst(mob.x, y, mob.z, mob.def.color, 36, 6, 0.28, 1.1, 14); TR.Ent.burst(mob.x, y, mob.z, 0xffffff, 12, 5, 0.15, 0.8, 8); Cam.addShake(0.35); TR.Audio.sfx('explode');
    const n = Math.min(6, gems); for (let i = 0; i < n; i++) TR.Ent.drop(mob.x, y, mob.z, 'gem', null, Math.floor(gems / n) + (i < gems % n ? 1 : 0), true);
    const k = mob.k, r = Math.random();
    const biomeItem = ['jord', 'tre', 'sand', 'snø', 'sand', 'sopp', 'stein', 'stein'][k];
    if (r < 0.6) TR.Ent.drop(mob.x, y, mob.z, 'item', biomeItem, 1 + Math.floor(Math.random() * 2), true);
    if (Math.random() < ([0, 0.04, 0, 0.12, 0.05, 0.1, 0.22, 0.2][k])) TR.Ent.drop(mob.x, y, mob.z, 'item', k >= 6 ? 'jern' : 'jern', 1, true);
    if (Math.random() < ([0, 0, 0, 0, 0, 0.08, 0.12, 0.14][k])) TR.Ent.drop(mob.x, y, mob.z, 'item', 'tallstein', 1, true);
    if (Math.random() < 0.06) TR.Ent.drop(mob.x, y, mob.z, 'heart', null, 1, true);
    G.mobsKilled++; TR.Quests.progress('mobs');
    TR.Ent.removeMob(mob);
  };

  // ---------- kister, runer, oppdagelser ----------
  Game.openChest = (c, o) => {
    if (o.open || Game.state !== 'play') return; const G = TR.G; Game.setState('quiz');
    const topic = c.k >= 0 ? TR.BIOMES[c.k].topic : TR.pick(TR.BIOMES.filter((b, i) => !World.locked[i]).map(b => b.topic));
    Cam.startOrbit(new THREE.Vector3(c.x, c.y + 0.5, c.z), 4.5, 1.6, 0.18);
    TR.Quiz.ask({ topic, title: '🔒 Kisten er låst med en gåte', tries: 2, flee: true, extra: () => '<div class="qhearts">Løs gåten for å åpne kisten!</div>' }, (res) => {
      if (res.correct) {
        G.streak++; G.chests[c.id] = true; TR.Objs.openChest(c.id); TR.Audio.sfx('chest');
        const gems = 15 + Math.floor(Math.random() * 15) + (c.secret ? 25 : 0); for (let i = 0; i < 6; i++) TR.Ent.drop(c.x, c.y + 0.8, c.z, 'gem', null, Math.ceil(gems / 6), true);
        const loot = TR.pick(['jern', 'tallstein', 'stein', 'tre', 'lykt'], null); TR.Ent.drop(c.x, c.y + 0.8, c.z, 'item', loot, loot === 'tallstein' || loot === 'jern' ? 1 + (c.secret ? 2 : 0) : 3, true);
        if (c.secret || Math.random() < 0.25) TR.Ent.drop(c.x, c.y + 0.8, c.z, 'heart', null, 1, true);
        TR.Ent.burst(c.x, c.y + 0.6, c.z, 0xffe27a, 24, 4, 0.18, 1, 6); TR.Quests.progress('chest', c.k); Game.say('Kisten åpnet seg! Fin jobb.'); TR.Save.save();
      } else if (res.correct === false) { Game.say('Kisten er fortsatt låst. Prøv igjen når du er klar!'); G.streak = 0; }
      Game.setState('play'); TR.emit('hud');
    });
  };
  Game.readLore = (l, text) => {
    const G = TR.G; Game.setState('dialog');
    TR.HUD.dialog({ name: 'Runestein', tunic: 0x55677a }, [text], () => {
      if (!G.lore[l.id]) { G.lore[l.id] = true; Game.gainCrystals(5); Game.say('En ny historiebit! ' + Object.keys(G.lore).length + ' av ' + World.F.lore.length + ' runesteiner lest.'); TR.Save.save(); }
      Game.setState('play');
    });
  };
  Game.collectRune = (r) => {
    const G = TR.G; if (G.runes[r.id]) return; G.runes[r.id] = true; TR.Objs.removeRune(r.id); TR.Audio.sfx('pickup'); TR.Ent.burst(r.x, r.y + 0.5, r.z, 0xb28aff, 18, 3, 0.12, 1, -1);
    const n = Object.keys(G.runes).length; Game.gainCrystals(10); TR.HUD.banner('Runeside funnet!', n + ' av ' + World.F.runes.length); TR.Quests.progress('rune');
    const left = World.F.runes.filter(x => x.k === r.k && !G.runes[x.id]).length; if (!left && r.k >= 0) { Game.gainCrystals(30); Game.say('Du har samlet alle runesidene fra ' + TR.BIOMES[r.k].name + '!'); }
    TR.Save.save();
  };
  Game.discoverSpot = (s) => {
    const G = TR.G; G.spots[s.id] = true; TR.Audio.sfx('fanfare'); Game.gainCrystals(20); TR.HUD.banner('Utsiktspunkt!', s.k >= 0 ? TR.BIOMES[s.k].name : 'Tallby');
    for (let i = 0; i < 4; i++) setTimeout(() => TR.Ent.burst(s.x + (Math.random() - 0.5) * 4, s.y + 4 + Math.random() * 3, s.z + (Math.random() - 0.5) * 4, TR.pick([0xffe27a, 0xff7ad8, 0x66f0ff]), 20, 5, 0.18, 1.2, 4), i * 250);
    Game.say(TR.pick(['For en utsikt! Verden er vakker når den er i balanse.', 'Se så langt vi kan se! Der borte må det være en vokter.', 'Wow! Jeg kunne bodd her for alltid.'])); TR.Save.save();
  };
  Game.talk = (d, lines, act) => {
    if (Game.state !== 'play') return; Game.setState('dialog'); TR.HUD.dialog(d, lines, () => { TR.G.talked[d.name] = true; Game.setState('play'); if (act === 'board') TR.Quests.open(); else if (act === 'craft') TR.Crafting.open(true); });
  };

  // ---------- stemmemøte ----------
  Game.meeting = (tb) => {
    const G = TR.G; if (Game.state !== 'play') return; if ((G.tables[tb.id] || 0) > 0) { Game.say('Bordet hviler litt. Kom tilbake om ' + Math.ceil(G.tables[tb.id]) + ' sekunder.'); return; }
    const topic = tb.k >= 0 ? TR.BIOMES[tb.k].topic : TR.pick(TR.BIOMES.filter((b, i) => !World.locked[i]).map(b => b.topic));
    Game.setState('meeting'); Cam.startOrbit(new THREE.Vector3(tb.def.x, tb.def.y + 1.2, tb.def.z), 7, 3, 0.2); TR.Audio.sfx('alarm');
    TR.Impostor.start({ topic }, (res) => {
      G.tables[tb.id] = 150; Game.setState('play');
      if (res.correct) {
        G.spies++; Game.streakUp(); const gems = 12 + 6 * TR.Stats.level(res.topic) + (G.streak >= 5 ? 10 : 0);
        const cr = tb.crew.find(c => c.c.n === res.spy.n); if (cr) { TR.Objs.launch(cr); TR.Audio.sfx('launch'); }
        setTimeout(() => { for (let i = 0; i < 8; i++) TR.Ent.drop(tb.def.x, tb.def.y + 2, tb.def.z, 'gem', null, Math.ceil(gems / 8), true); Game.toast('Spionen er avslørt! +' + gems + ' 💎', 'good'); }, 600);
        TR.Quests.progress('spy'); Game.say('Godt oppdaget! Feilregneren mister en spion.');
      } else { G.streak = 0; Game.say('Neste gang går det bra. Se etter små detaljer i regnestykkene!'); }
      TR.emit('hud'); TR.Save.save();
    });
  };

  // ---------- vokter-kamp ----------
  Game.startBoss = (k) => {
    const G = TR.G; if (G.guardians[k] || World.locked[k] || Game.state !== 'play') return; const ob = TR.Objs.bosses[k]; ob.fighting = true;
    Game.setState('cutscene'); G.hp = G.maxHearts * 2; TR.emit('hud'); TR.Audio.sfx('boss'); Cam.addShake(0.6);
    const a = ob.a, bx = a.x + 0.5, bz = a.z + 0.5, by = a.y + 2; const dx = World.C - bx, dz = World.C - bz, dl = Math.hypot(dx, dz);
    const ux = dx / dl, uz = dz / dl; const bossR = ob.bo.r;
    P.place(bx + ux * 9, a.y + 1, bz + uz * 9); P.facing = Math.atan2(-ux, -uz); Cam.yaw = Math.atan2(ux, uz) + Math.PI;
    Cam.flyTo({ from: { x: bx + ux * 22 + uz * 8, y: by + 9, z: bz + uz * 22 - ux * 8 }, to: { x: bx + ux * (bossR * 2 + 6), y: by + 2.5, z: bz + uz * (bossR * 2 + 6) }, lookFrom: { x: bx, y: by + 3, z: bz }, lookTo: { x: bx, y: by + ob.bo.h * 0.55, z: bz }, dur: 3.6, onDone: () => {
      TR.HUD.banner(M.BOSS[k].name, M.BOSS[k].title);
      Game.setState('dialog'); TR.HUD.dialog({ name: 'Pixel' }, ['Pass opp! Det er ' + M.BOSS[k].name + '!', 'Svar riktig for å treffe. Svar feil, og vokteren angriper deg.', 'Du klarer dette, {navn}!'], () => Game.fightBoss(k, ob));
    } });
  };
  Game.fightBoss = (k, ob) => {
    const G = TR.G; const need = 6 + Math.floor(k / 3); const topic = TR.BIOMES[k].topic; const st = { hp: need, need, free: !!G.equip.shield, hitFlash: 0, attack: 0 };
    Game.boss = { k, ob, st }; Game.setState('quiz'); const bx = ob.a.x + 0.5, bz = ob.a.z + 0.5, by = ob.a.y + 2;
    Cam.startOrbit(new THREE.Vector3(bx, by + ob.bo.h * 0.4, bz), ob.bo.r * 2 + 8, 3.2, 0.1);
    TR.HUD.bossBar(M.BOSS[k].name, 1);
    const extra = () => '<div class="bosshp"><i style="width:' + (st.hp / st.need * 100) + '%"></i></div><div class="qhearts">Treff ' + (st.need - st.hp) + ' av ' + st.need + ' &nbsp; ' + heartsHTML() + '</div>';
    const next = () => TR.Quiz.ask({ topic, level: Math.min(3, Math.max(2, TR.Stats.level(topic))), title: M.BOSS[k].name, extra, tries: 1, flee: false, onWrong: () => { G.streak = 0; return false; } }, (res) => {
      if (!Game.boss) return;
      if (res.correct) {
        Game.streakUp(); st.hp--; st.hitFlash = 0.5; Cam.addShake(0.5); TR.Audio.sfx('hit'); TR.Ent.burst(bx, by + ob.bo.h * 0.5, bz, 0xffffff, 20, 6, 0.25, 0.8, 6); TR.Ent.floatText(bx, by + ob.bo.h * 0.8, bz, '-1', 'dmg-big');
        TR.HUD.bossBar(M.BOSS[k].name, st.hp / st.need); if (st.hp <= 0) return Game.defeatBoss(k, ob);
        setTimeout(next, 900);
      } else {
        st.attack = 0.01; TR.Audio.sfx('boss'); let dmg = 2; if (st.free) { st.free = false; dmg = 0; Game.say('Skjoldet tok støyten!'); }
        setTimeout(() => { if (dmg && Game.damage(dmg)) { TR.HUD.bossBar(null); ob.fighting = false; Game.boss = null; Game.faint(); Game.say('Vokteren var sterk. Hvil, trene litt og prøv igjen. Vokteren venter.'); return; } setTimeout(next, 700); }, 500);
      }
    });
    st.next = next; next();
  };
  Game.defeatBoss = (k, ob) => {
    const G = TR.G; Game.boss = null; TR.HUD.bossBar(null); Game.setState('cutscene'); const bx = ob.a.x + 0.5, bz = ob.a.z + 0.5, by = ob.a.y + 2;
    TR.Audio.sfx('explode'); setTimeout(() => TR.Audio.sfx('fanfare'), 500);
    const colr = M.BOSS[k].crystal; let n = 0;
    const iv = setInterval(() => { TR.Ent.burst(bx + (Math.random() - 0.5) * ob.bo.r * 2, by + Math.random() * ob.bo.h, bz + (Math.random() - 0.5) * ob.bo.r * 2, TR.pick([colr, 0xffffff, 0xffe27a]), 30, 7, 0.35, 1.3, 10); Cam.addShake(0.35); if (++n > 8) { clearInterval(iv); } }, 140);
    setTimeout(() => {
      ob.g.visible = false; ob.fighting = false;
      // krystall stiger
      const cr = M.crystal(colr, 1.4); cr.position.set(bx, by + 2, bz); scene.add(cr); const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 120, 8, 1, true), new THREE.MeshBasicMaterial({ color: colr, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); beam.position.set(bx, by + 60, bz); scene.add(beam);
      let t = 0; Game.rising = { cr, beam, t: 0, bx, bz, by, done: false };
      Cam.flyTo({ from: { x: Cam.cam.position.x, y: Cam.cam.position.y, z: Cam.cam.position.z }, to: { x: bx + 12, y: by + 10, z: bz + 12 }, lookFrom: { x: bx, y: by + 3, z: bz }, lookTo: { x: bx, y: by + 22, z: bz }, dur: 5 });
      setTimeout(() => {
        scene.remove(cr); scene.remove(beam); Game.rising = null;
        G.guardians[k] = true; G.restored = Object.keys(G.guardians).length; G.maxHearts = Math.min(10, G.maxHearts + 1); G.hp = G.maxHearts * 2;
        const prev = World.locked.slice(); Game.applyLocks(); TR.Objs.refreshBosses(); TR.Audio.sfx('unlock'); TR.emit('hud');
        TR.HUD.banner('Tallkrystall ' + G.restored + ' av 8', 'Verden blir lysere og mer fargerik'); Game.toast('Hjertebeholder! +1 hjerte ❤', 'good');
        const newly = []; for (let i = 0; i < 8; i++) if (prev[i] && !World.locked[i]) newly.push(i);
        newly.forEach(i => { const a = World.angleFor((i + 0.5) * Math.PI / 4, 30); for (let j = 0; j < 20; j++) { const aa = World.angleFor((i + j / 20) * Math.PI / 4, 30); setTimeout(() => TR.Ent.burst(World.C + 30 * Math.cos(aa), 26, World.C + 30 * Math.sin(aa), TR.BIOMES[i].color, 14, 5, 0.3, 1.5, -2, 4), j * 60); } });
        const lines = STORY[k].slice(); if (newly.length) lines.push('Krystallbarrierene mot ' + newly.map(i => TR.BIOMES[i].name).join(' og ') + ' smuldrer! Nye områder er åpne.');
        Cam.follow(); Game.setState('dialog'); TR.HUD.dialog({ name: 'Fortelleren', tunic: 0x6a4ad0 }, lines, () => { Game.setState('play'); TR.Save.save(); });
        P.place(bx + (World.C - bx) / Math.hypot(World.C - bx, World.C - bz) * 8, ob.a.y + 1, bz + (World.C - bz) / Math.hypot(World.C - bx, World.C - bz) * 8);
      }, 5200);
    }, 1500);
  };
  Game.applyLocks = () => { const n = Math.min(8, 2 + 2 * TR.G.restored); for (let i = 0; i < 8; i++) World.locked[i] = i >= n; TR.updateBarriers(); };

  // ---------- obelisk / siste kamp ----------
  Game.obelisk = () => {
    const G = TR.G; if (Game.state !== 'play') return;
    if (G.restored < 8) { Game.setState('dialog'); TR.HUD.dialog({ name: 'Pixel' }, ['Obelisken i midten av Tallby trenger alle åtte Tallkrystaller.', 'Du har ' + G.restored + ' av 8. Beseir de resterende vokterne!'], () => Game.setState('play')); return; }
    if (G.finalDone) { Game.setState('dialog'); TR.HUD.dialog({ name: 'Pixel' }, ['Tallriket er i balanse takket være deg, {navn}!', 'Du kan fortsette å utforske, bygge og løse flere oppgaver.'], () => Game.setState('play')); return; }
    Game.startFinal();
  };
  Game.startFinal = () => {
    const G = TR.G; Game.setState('dialog'); G.hp = G.maxHearts * 2; TR.emit('hud');
    TR.Audio.sfx('boss'); Cam.addShake(0.8);
    const C = World.C + 0.5, y = World.hub.y + 1;
    const bo = M.boss(8); bo.g.position.set(C, y, C - 7); bo.g.rotation.y = 0; scene.add(bo.g); Game.finalBoss = bo;
    Cam.flyTo({ from: { x: C + 10, y: y + 10, z: C + 14 }, to: { x: C + 3, y: y + 3, z: C + 6 }, lookFrom: { x: C, y: y + 3, z: C - 7 }, lookTo: { x: C, y: y + 5, z: C - 7 }, dur: 3 });
    TR.HUD.dialog({ name: 'Pixel' }, ['Se! Skyggen stiger opp fra obelisken...', 'Feilregneren! Han gjemmer seg blant andres svar!'], () => {
      TR.HUD.dialog({ name: 'Feilregneren', tunic: 0x201030 }, ['Hehehe... Du tror du kan stoppe meg? Alle gjør feil. ALLE.', 'Først må du finne spionen min. Om du klarer det!'], () => {
        const meet = () => { Game.setState('meeting'); TR.Impostor.start({ mixed: true }, (res) => { if (res.correct) { Game.say('Du avslørte spionen! Nå står han alene!'); Game.setState('dialog'); TR.HUD.dialog({ name: 'Pixel' }, ['Spionen er avslørt! Nå gjenstår Feilregneren selv.', 'Svar riktig på spørsmål fra alle fag. Ti riktige svar!'], () => Game.fightFinal(bo)); } else { Game.say('Nesten! Prøv et nytt møte.'); setTimeout(meet, 300); } }); };
        meet();
      });
    });
  };
  Game.fightFinal = (bo) => {
    const G = TR.G; const st = { hp: 10, need: 10, free: !!G.equip.shield, correct: 0 }; Game.setState('quiz'); const C = World.C + 0.5, y = World.hub.y + 1;
    Game.boss = { k: 8, ob: { fighting: true, bo, a: { x: C, y: y - 2, z: C - 7 } }, st, final: true };
    P.place(C, y, C + 5); Cam.startOrbit(new THREE.Vector3(C, y + 4, C - 7), 14, 3.2, 0.1); TR.HUD.bossBar('Feilregneren', 1);
    const extra = () => '<div class="bosshp"><i style="width:' + (st.hp / st.need * 100) + '%"></i></div><div class="qhearts">Treff ' + st.correct + ' av ' + st.need + ' &nbsp; ' + heartsHTML() + '</div>';
    const next = () => { const t = TR.pick(window.MathQ.TOPICS).id; TR.Quiz.ask({ topic: t, level: Math.min(3, Math.max(2, TR.Stats.level(t))), title: 'Feilregneren', extra, tries: 1, flee: false, onWrong: () => { G.streak = 0; return false; } }, (res) => {
      if (!Game.boss) return;
      if (res.correct) {
        Game.streakUp(); st.hp--; st.correct++; bo.flash = 0.5; Cam.addShake(0.5); TR.Audio.sfx('hit'); TR.Ent.burst(C, y + 5, C - 7, 0xff4060, 24, 6, 0.25, 0.8, 4); TR.Ent.floatText(C, y + 7, C - 7, '-1', 'dmg-big'); TR.HUD.bossBar('Feilregneren', st.hp / st.need);
        if (st.correct % 3 === 0) Game.heal(2);
        if (st.hp <= 0) return Game.endGame(bo); setTimeout(next, 900);
      } else {
        bo.attack = 0.01; TR.Audio.sfx('boss'); let dmg = 2; if (st.free) { st.free = false; dmg = 0; Game.say('Skjoldet tok støyten!'); }
        setTimeout(() => { if (dmg && Game.damage(dmg)) { TR.HUD.bossBar(null); Game.boss = null; scene.remove(bo.g); Game.finalBoss = null; Game.faint(); Game.say('Feilregneren trakk seg tilbake. Tren litt og prøv igjen!'); return; } setTimeout(next, 700); }, 500);
      }
    }); };
    next();
  };
  Game.endGame = (bo) => {
    const G = TR.G; Game.boss = null; TR.HUD.bossBar(null); Game.setState('cutscene'); G.finalDone = true; TR.Audio.sfx('explode'); TR.Audio.sfx('fanfare'); const C = World.C + 0.5, y = World.hub.y + 1;
    let n = 0; const iv = setInterval(() => { TR.Ent.burst(C + (Math.random() - 0.5) * 3, y + 2 + Math.random() * 6, C - 7, TR.pick([0xff4060, 0x201030, 0xffffff]), 30, 8, 0.4, 1.4, 8); Cam.addShake(0.3); if (++n > 10) clearInterval(iv); }, 150);
    setTimeout(() => {
      scene.remove(bo.g); Game.finalBoss = null; Game.fireworks = 22; TR.Audio.sfx('unlock'); TR.HUD.banner('TALLRIKET ER REDDET!', 'Takk, ' + G.name + '!');
      Cam.startOrbit(new THREE.Vector3(C, y + 8, C), 18, 6, 0.15);
      const ov = TR.el('div', 'overlay ending'); ov.innerHTML = '<div class="panel small"><h2>🎉 Gratulerer, ' + G.name + '! 🎉</h2><p>Alle åtte Tallkrystaller lyser igjen, og Feilregneren er borte for denne gang.</p><p>Spilletid: ' + TR.fmtTime(G.playtime) + '<br>Spioner avslørt: ' + G.spies + '<br>Lengste rekke: ' + G.bestStreak + ' på rad<br>Skapninger beseiret: ' + G.mobsKilled + '</p><button class="btn big primary">Fortsett å utforske</button></div>'; $('ui').appendChild(ov);
      ov.querySelector('button').onclick = () => { ov.remove(); Game.fireworks = 0; Game.setState('play'); TR.Save.save(); };
    }, 2200);
  };

  // ---------- bygging / graving ----------
  function updateTarget(dt) {
    const T = { x: P.x, y: P.y + 1.55, z: P.z }, d = Cam.aimDir(); const hit = World.raycast(T.x, T.y, T.z, d.x, d.y, d.z, 5.2);
    Game.target = hit && (hit.id !== B.GRUNN) ? hit : null; const t = Game.target;
    hitbox.visible = !!t; if (t) hitbox.position.set(t.x + 0.5, t.y + 0.5, t.z + 0.5);
    const holding = I.lmb || I.keys.KeyJ;
    if (t && holding && D[t.id].hard > 0 && Game.state === 'play') {
      if (!mine || mine.x !== t.x || mine.y !== t.y || mine.z !== t.z) mine = { x: t.x, y: t.y, z: t.z, p: 0, s: 0 };
      const spd = 1 + 0.4 * (TR.G.equip.sword - 1); mine.p += dt * spd / D[t.id].hard; mine.s -= dt;
      if (mine.s <= 0) { mine.s = 0.32; P.startSwing(); TR.Audio.sfx('swing'); TR.Ent.blockBurst(t.x, t.y, t.z, t.id, 3); }
      crack.visible = true; crack.position.set(t.x + 0.5, t.y + 0.5, t.z + 0.5); crack.material.map = TR.crackTextures[Math.min(9, Math.floor(mine.p * 10))]; crack.material.needsUpdate = true;
      if (mine.p >= 1) { Game.breakBlock(t); mine = null; crack.visible = false; }
    } else { mine = null; crack.visible = false; }
  }
  Game.breakBlock = (t) => {
    const d = D[t.id]; World.set(t.x, t.y, t.z, 0); TR.Audio.sfx('break'); TR.Ent.blockBurst(t.x, t.y, t.z, t.id, 14);
    if (d.drop && !(d.drop === 'blader' && Math.random() < 0.5)) TR.Ent.drop(t.x + 0.5, t.y + 0.5, t.z + 0.5, 'item', d.drop, 1, true);
    // fjern planter oppå
    const up = World.get(t.x, t.y + 1, t.z); if (D[up].cross) World.set(t.x, t.y + 1, t.z, 0);
  };
  function placeBlock() {
    const t = Game.target, it = TR.HUD.selected(); if (!t || !it) return;
    const x = t.x + t.nx, y = t.y + t.ny, z = t.z + t.nz; if (y < 1 || y >= World.H - 1) return;
    const cur = World.get(x, y, z); if (D[cur].solid) return; if (P.blocksAt(x, y, z)) return;
    if (World.isLocked(x, z)) return;
    World.set(x, y, z, TR.ITEM_BLOCK[it]); TR.G.inv[it]--; TR.Audio.sfx('place'); P.startSwing(); TR.emit('hud'); TR.Crafting.render();
  }

  // ---------- start / tittel ----------
  Game.start = (cont) => {
    const name = ($('nameinp').value || '').trim() || 'Regnevokter'; let G;
    if (cont) { G = TR.Save.load(); if (!G) return; if (G.edits) World.applyEdits(G.edits); } else { TR.Save.clear(); G = TR.newG(name); }
    if (!cont) G.name = name; TR.G = G; G.started = true; G.state = 'play';
    World.locked = [true, true, true, true, true, true, true, true]; Game.applyLocks();
    Env.dayTime = G.dayTime; Env.restored = G.restored;
    TR.Objs.build(scene); TR.Objs.refreshBosses(); TR.Quests.fill();
    const sp = World.hub.spawn; if (G.player) { P.place(G.player.x, G.player.y + 0.2, G.player.z); Cam.yaw = G.player.yaw; } else { P.place(sp.x, sp.y, sp.z); Cam.yaw = 0; }
    P.mesh.visible = true; TR.Chunks.buildAround(P.x, P.z, 2); $('title').style.display = 'none'; TR.HUD.show(true); TR.emit('hud'); Game.setState('play'); Cam.pitch = 0.35; Cam.cur = Cam.dist;
    TR.Audio.init(); lastBiome = -2;
    if (!cont) {
      Game.setState('dialog'); TR.HUD.dialog({ name: 'Pixel' }, ['Hei, {navn}! Jeg er Pixel, en liten lysånd fra Tallriket.', 'De åtte Tallkrystallene holdt verden i balanse. Men Feilregneren, en skygge som sprer gale utregninger, har knust dem.', 'Du er Regnevokteren! Løs oppgaver mot skapningene, finn skjulte skatter og beseir de åtte vokterne.', 'Snakk med folk i Tallby først. Trykk E for å snakke, bruke ting og åpne kister. Lykke til!'], () => { Game.setState('play'); Game.say('Tips: Klikk i vinduet for å styre kameraet med musa. Mellomrom hopper!', 6000); TR.Save.save(); });
    } else Game.say('Velkommen tilbake, ' + G.name + '!');
  };
  function initTitle() {
    const has = TR.Save.hasSave(); const pk = TR.Save.peek();
    if (has && pk) { $('t-cont').style.display = ''; $('t-cont').textContent = 'Fortsett (' + pk.name + ', ' + pk.restored + '/8 krystaller)'; $('nameinp').value = pk.name; }
    $('t-new').onclick = () => { if (has && !confirm('Dette sletter det lagrede spillet. Starte på nytt?')) return; Game.start(false); };
    $('t-cont').onclick = () => Game.start(true); $('t-set').onclick = () => TR.HUD.openSettings(); $('t-par').onclick = () => TR.HUD.openParent();
    $('nameinp').addEventListener('keydown', (e) => { if (e.key === 'Enter') (has ? $('t-cont') : $('t-new')).click(); });
    $('tload').style.display = 'none';
  }

  // ---------- tastetrykk ----------
  function onKey(e) {
    const c = e.code, s = Game.state;
    if (s === 'title') return;
    if (c === 'Escape') {
      if (performance.now() - pauseStamp < 400) return;
      if (!$('parent').classList.contains('hidden')) return TR.HUD.closeParent(); if (!$('settings').classList.contains('hidden')) return TR.HUD.closeSettings();
      if (TR.Crafting.active) return TR.Crafting.close(); if (TR.Quests.active) return TR.Quests.close(); if (TR.HUD.mapOpen) return TR.HUD.toggleMap();
      if (s === 'play' || s === 'pause') return Game.togglePause(); return;
    }
    if (c === 'KeyK') return TR.HUD.toggleMute();
    if (s === 'quiz' || s === 'meeting' || s === 'cutscene') return;
    if (c === 'Tab') return Game.toggleInv();
    if (c === 'KeyM' && (s === 'play' || TR.HUD.mapOpen)) return TR.HUD.toggleMap();
    if (c === 'KeyQ' && (s === 'play' || TR.Quests.active)) return TR.Quests.toggle();
    if (c === 'KeyP') { if ($('parent').classList.contains('hidden')) { if (s === 'play') Game.setState('pause'); TR.HUD.openParent(); } else TR.HUD.closeParent(); return; }
    if (s !== 'play') return;
    if (c === 'KeyE') { if (TR.Objs.near) TR.Objs.near.act(); }
    const m = /^Digit([1-9])$/.exec(c); if (m) { const n = TR.HUD.hotItems().length; if (+m[1] <= n) { TR.HUD.sel = +m[1] - 1; TR.emit('hud'); } }
  }

  // ---------- løkke ----------
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta()); const G = TR.G;
    const s = Game.state;
    TR.U.uTime.value += dt;
    if (s === 'title') {
      Cam.update(dt, P); Env.update(dt, Cam.cam.position, { x: 128, y: 25, z: 128 }, true); TR.Chunks.update(Cam.cam.position.x * 0.5 + 64, Cam.cam.position.z * 0.5 + 64, 6);
      TR.Ent.update(dt, { x: 128, y: 40, z: 128 }, false); renderer.render(scene, Cam.cam); return;
    }
    const play = s === 'play';
    if (Game.invuln > 0) Game.invuln -= dt;
    if (play) {
      G.playtime += dt; autoT += dt; if (autoT > 30) { autoT = 0; TR.Save.save(); }
      Cam.look(I.mdx, I.mdy, dt, I.sens); I.mdx = I.mdy = 0;
      if (I.consume('rmb')) placeBlock();
      const ax = I.axes();
      P.update(dt, { mx: ax.mx, mz: ax.mz, yaw: Cam.yaw, jump: I.consume('Space'), jumpHeld: !!I.keys.Space, sprint: I.keys.ShiftLeft || I.keys.ShiftRight });
      if (I.consume('lmb') || I.consume('KeyJ')) { P.startSwing(); TR.Audio.sfx('swing'); const mob = TR.Ent.mobInCone(P, P.facing + Math.PI, 3.4) || TR.Ent.mobInCone(P, Cam.yaw, 3.4); if (mob) { mob.flash = 0.4; TR.Audio.sfx('hit'); Game.encounter(mob); } }
      updateTarget(dt);
      for (const k in G.tables) if (G.tables[k] > 0) G.tables[k] = Math.max(0, G.tables[k] - dt);
      const bk = World.sectorAt(P.x, P.z); if (bk !== lastBiome) { lastBiome = bk; Env.biome = bk; TR.HUD.setBiome(bk); TR.Audio.setBiome(bk); if (!G.flags['seen' + bk]) { G.flags['seen' + bk] = true; TR.HUD.banner(bk < 0 ? 'Tallby' : TR.BIOMES[bk].name, bk < 0 ? 'Landsbyen i hjertet av Tallriket' : TR.topicInfo(TR.BIOMES[bk].topic).name); if (bk >= 0) Game.say('Velkommen til ' + TR.BIOMES[bk].name + '! Her trener vi: ' + TR.topicInfo(TR.BIOMES[bk].topic).name.toLowerCase() + '.'); } }
      if (G.hp <= 0) Game.faint();
    }
    Cam.update(dt, P);
    if (Game.rising) { const r = Game.rising; r.t += dt; r.cr.position.y = r.by + 2 + r.t * r.t * 3.2; r.cr.rotation.y += dt * 3; r.beam.material.opacity = 0.2 + 0.2 * Math.sin(r.t * 8); TR.Ent.burst(r.bx, r.cr.position.y, r.bz, 0xffffff, 1, 1, 0.12, 0.8, 0); }
    if (Game.fireworks > 0 && Math.random() < dt * 4) { Game.fireworks -= 1; const C = World.C + 0.5; TR.Ent.burst(C + (Math.random() - 0.5) * 30, 40 + Math.random() * 14, C + (Math.random() - 0.5) * 30, TR.pick([0xff4060, 0xffd34a, 0x66f0ff, 0xb28aff, 0x7aff7a]), 50, 9, 0.35, 1.8, 3); TR.Audio.sfx('gem'); }
    const camP = Cam.cam.position;
    Env.update(dt, camP, { x: P.x, y: P.y, z: P.z }, play);
    TR.Chunks.update(P.x, P.z, play ? 5 : 2);
    TR.Ent.update(dt, P, play); TR.Ent.tick(dt, Cam.cam);
    TR.Objs.update(dt, P, play);
    if (Game.boss) { const b = Game.boss, st = b.st; const o = b.ob.bo; if (st.attack > 0) { st.attack += dt * 1.6; if (st.attack > 1) st.attack = 0; } if (b.final) { o.anim(Env.dayTime * 400 + TR.Ent.time, { attack: st.attack }); if (o.flash > 0) { o.flash -= dt; M.flash(o.g, Math.max(0, o.flash * 2)); } } else { o.anim(TR.Ent.time, { attack: st.attack }); if (st.hitFlash > 0) { st.hitFlash -= dt; M.flash(b.ob.g, Math.max(0, st.hitFlash * 2)); } } }
    else if (Game.finalBoss) Game.finalBoss.anim(TR.Ent.time, null);
    TR.U.uPlayer.value.set(P.x, P.y + 1, P.z); TR.U.uLantern.value = TR.Crafting.lanternRadius ? TR.Crafting.lanternRadius() * Math.min(1, Env.night * 1.5) : 0;
    if (play || Game.state === 'quiz') TR.HUD.update(dt, P);
    P.mesh.visible = !(Cam.cur < 1.2 && Cam.mode === 'follow');
    renderer.render(scene, Cam.cam);
  }

  function boot() {
    renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: false, powerPreference: 'high-performance' });
    THREE.ColorManagement.enabled = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    scene = new THREE.Scene(); clock = new THREE.Clock();
    TR.Save.loadSettings(); TR.G = TR.newG(); TR.G.state = 'title';
    Cam.init(innerWidth / innerHeight); Env.init(scene); TR.makeMaterials();
    scene.add(TR.Chunks.group); P.init(scene); P.mesh.visible = false; TR.Ent.init(scene);
    hitbox = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004, 1.004, 1.004)), new THREE.LineBasicMaterial({ color: 0x000000 })); hitbox.visible = false; scene.add(hitbox);
    crack = new THREE.Mesh(new THREE.BoxGeometry(1.006, 1.006, 1.006), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); crack.visible = false; scene.add(crack);
    // koble tema -> biom fra spørsmålsmodulen
    window.MathQ.TOPICS.forEach(t => { const k = TR.BIOMES.findIndex(b => b.id === t.biome); if (k >= 0) TR.BIOMES[k].topic = t.id; });
    I.init($('gl')); TR.HUD.init(); TR.Quiz.init(); TR.Impostor.init(); TR.Crafting.init(); TR.Quests.init();
    window.addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); Cam.cam.aspect = innerWidth / innerHeight; Cam.cam.updateProjectionMatrix(); });
    TR.on('key', onKey); TR.on('wheel', (d) => TR.HUD.scroll(d)); TR.on('unlock', () => { if (Game.state === 'play') { pauseStamp = performance.now(); Game.setState('pause'); } });
    TR.on('jump', () => TR.Audio.sfx('jump')); TR.on('land', (v) => TR.Audio.sfx('land')); TR.on('step', (b) => TR.Audio.step(b));
    TR.on('lava', () => { if (Game.state === 'play' && Game.damage(1)) Game.faint(); TR.Ent.burst(P.x, P.y + 0.5, P.z, 0xff7a22, 12, 4, 0.15, 0.8, 8); });
    TR.on('barrier', (k) => { Game.say(k >= 0 && k < 8 ? 'Krystallbarrieren holder deg tilbake. Beseir flere vokter for å åpne veien til ' + TR.BIOMES[k].name + '!' : 'Her kommer du ikke forbi ennå.'); TR.Audio.sfx('wrong'); Cam.addShake(0.15); });
    TR.on('blockchange', () => { });
    TR.BIOMES.forEach((b, i) => { });
    TR.Game.applySettings();
    $('tload').textContent = 'Bygger verden...';
    setTimeout(() => {
      World.generate(1337); TR.buildBarriers(scene); Game.applyLocks();
      Cam.mode = 'title'; Cam.title.a = 0.5; TR.Chunks.buildAround(128, 128, 3);
      initTitle(); requestAnimationFrame(frame);
    }, 40);
  }
  window.addEventListener('load', boot);
  // debugkrok for tester
  window.__debug = {
    getState: () => ({ state: Game.state, G: TR.G, p: { x: P.x, y: P.y, z: P.z }, mobs: TR.Ent.mobs.length, chunks: TR.Chunks.count, biome: World.sectorAt(P.x, P.z), quiz: TR.Quiz.active }),
    newGame: (n) => { $('nameinp').value = n || 'Test'; Game.start(false); },
    teleport: (x, z, y) => { P.place(x, y || (World.topSolid(x, z, 63) + 1), z); },
    startQuiz: (t, l) => { TR.Quiz.ask({ topic: t || 'brok', level: l || 2, title: 'Test', onWrong: () => false }, (r) => console.log('quiz done', JSON.stringify(r.correct))); Game.setState('quiz'); },
    spawnMob: (type, dx) => { const m = TR.Ent.spawnMob(type || 'slime', P.x + (dx || 3), P.z, Math.max(0, World.sectorAt(P.x, P.z))); return !!m; },
    encounter: () => { const m = TR.Ent.mobs[0]; if (m) Game.encounter(m); return !!m; },
    meeting: (i) => Game.meeting(TR.Objs.tables[i || 0]), openCraft: (t) => TR.Crafting.open(t), parent: () => TR.HUD.openParent(), giveAll: () => { const G = TR.G; G.crystals += 200; for (const k of ['tre', 'stein', 'jern', 'tallstein', 'planker']) G.inv[k] = (G.inv[k] || 0) + 40; TR.emit('hud'); },
    boss: (k) => Game.startBoss(k), unlock: (n) => { TR.G.restored = n; Game.applyLocks(); }, Game, TR
  };
})();
