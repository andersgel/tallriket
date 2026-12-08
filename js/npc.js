/* Verdensobjekter: landsbyfolk, kister, runesteiner, krystaller, stemmebord, vokterarenaer */
(function () {
  'use strict';
  const TR = window.TR, World = TR.World, M = TR.M;
  const Objs = TR.Objs = { list: [], near: null, chests: {}, lore: {}, runes: {}, spots: {}, tables: [], npcs: [], bosses: [], pedestals: [], crew: {} };
  let scene;
  const CREW = [{ n: 'Olle', c: 0xff8a2a, cn: 'oransje' }, { n: 'Pia', c: 0xa05ae0, cn: 'lilla' }, { n: 'Tuva', c: 0x20c8c0, cn: 'turkis' }, { n: 'Lars', c: 0x8ad02a, cn: 'lime' }];
  Objs.CREW = CREW;
  Objs.LORE = {
    '-1': ['«Her sto den første Tallkrystallen. Den sang når noen regnet riktig, og den sang aller høyest for dem som turte å gjøre feil og prøve igjen.»', '«Feilregneren var en gang en vanlig regnevokter. Han ble så redd for å regne feil at han begynte å få alle andre til å gjøre det i stedet.»'],
    0: ['«Sletta er der alle store tall begynner. Et tall med mange sifre er bare små tall som holder hverandre i hendene.»', '«Plassverdi er hemmeligheten: hvert siffer er verdt ti ganger mer enn naboen til høyre.»'],
    1: ['«Gammeleika har stått her i tusen år og telt årringer. Den sier at gange og dele er to sider av samme mynt.»', '«Små grener, store grener, alle vokser fra det samme treet. Slik er også gangetabellen.»'],
    2: ['«Havet teller bølger med komma. Mellom to hele bølger finnes ti tideler, og mellom hver av dem ti hundredeler.»', '«Skjellene her ligger i rekkefølge fra minst til størst. Se nøye etter hvor kommaet står!»'],
    3: ['«I isen bor de negative tallene. Under null går tallinjen videre, bare i den andre retningen.»', '«Kaldere enn minus ti? Da er det minus tolv som er kaldest. Jo lenger fra null, jo kaldere.»'],
    4: ['«Ørkenfolket delte alt rettferdig. Halvparten til deg, en fjerdedel til meg, resten til sanda.»', '«En brøk er et løfte om å dele like store biter. Teller og nevner må begge være med.»'],
    5: ['«Sopp vokser i ringer: hundre prosent betyr alt, femti prosent betyr halvparten og ti prosent er én av ti biter.»', '«Sporene fra Soppmoren skjuler prisene på markedet. Rabatten er alltid prosent av den gamle prisen.»'],
    6: ['«Fjellene er bygd av vinkler. Rett vinkel er 90 grader, og en hel runde er 360.»', '«Areal er hvor mye som dekker flaten. Omkrets er hvor langt du går rundt kanten.»'],
    7: ['«I Lavalandet lagrer de tall i søyler. Den høyeste søylen er ikke alltid den viktigste, men den er lett å se.»', '«Gjennomsnittet er det tallet alle ville fått hvis alt ble delt rettferdig. Medianen står midt i rekken.»']
  };
  const HUB_NPC = [
    { name: 'Mia', role: 'Oppdragsgiver', tunic: 0x8a4fd0, skin: 0xf2c9a0, hair: 0x3a2a1a, hat: 2, act: 'board', lines: (G) => G.restored >= 8 ? ['Du klarte det, Regnevokter! Tallriket synger igjen!', 'Oppdragstavlen har alltid nye oppgaver hvis du vil ha mer.'] : ['Hei, {navn}! Jeg er Mia. Tallriket trenger deg.', 'Feilregneren har knust de åtte Tallkrystallene. Uten dem blir verden grå.', 'Se på oppdragstavlen for dagens oppgaver. Jeg tar vare på belønningene dine!'] },
    { name: 'Smed Tor', role: 'Smed', tunic: 0xd0603a, skin: 0xe8b890, hair: 0x6a3a1a, hat: 0, act: 'craft', lines: (G) => ['Bank bank! Jeg lager utstyr av stein, jern og tallstein.', 'Bedre sverd gir flere krystaller. Skjoldet tåler én feil per kamp.', 'Tallstein finner du dypt i fjell og lavaland. Hold utkikk etter grønne gnister.'] },
    { name: 'Bestemor Gunnhild', role: 'Historieforteller', tunic: 0x5aa0b0, skin: 0xf0d0b0, hair: 0xd8d8d8, hat: 0, lines: (G) => ['Før i tiden kunne alle regne uten feil. Så kom Feilregneren, en skygge som hvisker gale svar.', 'Han kan ikke lyve hvis du dobbeltsjekker. Hjelp meg å minne alle om det.', G.restored ? 'Jeg kjenner at ' + G.restored + ' av krystallene lyser igjen. Det varmer gamle bein.' : 'Finn vokterne og mind dem om hva tall egentlig betyr.'] },
    { name: 'Kasper', role: 'Vaktpost', tunic: 0x4a6aa0, skin: 0xf2c9a0, hair: 0x202020, hat: 1, lines: () => ['Stopp! Å nei, du er jo Regnevokteren. Gå videre!', 'Se etter blå gnistrende vegger. Krystallbarrierer stenger de biomene du ikke er klar for.', 'Trykk på de røde nødknappene hvis du mistenker at noen regner feil. Jeg har hørt at spionene gjemmer seg blant blobbene.'] },
    { name: 'Lillemor', role: 'Nysgjerrig barn', tunic: 0xe8c040, skin: 0xf0c8a0, hair: 0xa0501a, hat: 3, lines: () => ['Visste du at hvis du ganger et tall med ti, flytter kommaet seg én plass?', 'Jeg prøvde å telle alle blomstene på Sletta, men jeg ga opp etter tusen.', 'Pixel er kjempesøt! Får jeg klappe den?'] },
    { name: 'Reidar', role: 'Kartmaker', tunic: 0x60a050, skin: 0xe8b890, hair: 0x4a3a2a, hat: 1, lines: () => ['Trykk M for å se kartet. Det tegner seg selv mens du utforsker.', 'Skjulte kister har en liten glød. Pixel kjenner dem på lang avstand.', 'Noen kister står på høye søyler. Høyhoppstøvler eller glider hjelper deg opp.'] }
  ];
  const CAMP_NPC = [
    ['Ylva', 'Her på Sletta lærer du store tall og plassverdi. Slim er greie å slå, bare tell sifrene riktig!'],
    ['Torvald', 'Skogen er full av beinkneker. De elsker gangetabellen, og de elsker deg ikke.'],
    ['Marit', 'Salt og komma! På stranden handler alt om desimaltall. Vær nøye med plassene etter kommaet.'],
    ['Odd', 'Brr. Isen skjuler negative tall. Tenk på tallinjen, null er midten.'],
    ['Sahra', 'Sanden holder på brøker. Del det i like deler, og bruk samme nevner.'],
    ['Pelle', 'Sporene her svever rundt prosent. Ti prosent er alltid en tidel!'],
    ['Brit', 'Fjellet er nøye med vinkler, areal og omkrets. Tegn gjerne figuren i hodet.'],
    ['Gunnar', 'I Lavalandet ser vi på statistikk og koordinater. Les diagrammet nøye før du svarer.']
  ];
  Objs.HUB_NPC = HUB_NPC; Objs.CAMP_NPC = CAMP_NPC;
  function addInter(o) { Objs.list.push(o); return o; }

  Objs.build = (sc) => {
    scene = sc; const H = World.hub, G = TR.G;
    // krystaller på sokler i landsbyen
    H.pedestals.forEach((p) => {
      const col = M.BOSS[p.k].crystal;
      const cr = M.crystal(col, 0.8); cr.position.set(p.x, p.y + 0.6, p.z); scene.add(cr);
      const sh = M.shards(); sh.position.set(p.x, p.y, p.z); scene.add(sh);
      Objs.pedestals.push({ k: p.k, crystal: cr, shards: sh, y: p.y + 0.6 });
    });
    // hub-NPCer
    HUB_NPC.forEach((d, i) => {
      const s = H.npcSpots[i]; if (!s) return;
      const gy = World.hub.y; const ok = (x, z) => World.solid(Math.floor(x), gy, Math.floor(z)) && !World.solid(Math.floor(x), gy + 1, Math.floor(z)) && !World.solid(Math.floor(x), gy + 2, Math.floor(z));
      if (!ok(s.x, s.z)) { let f = null; for (let r = 1; r <= 6 && !f; r++) for (let dz = -r; dz <= r && !f; dz++) for (let dx = -r; dx <= r && !f; dx++) if ((Math.abs(dx) === r || Math.abs(dz) === r) && ok(s.x + dx, s.z + dz)) f = { x: s.x + dx, z: s.z + dz }; if (f) { s.x = f.x; s.z = f.z; } }
      const g = M.npc(d.tunic, d.skin, d.hair, d.hat); const y = gy + 1; g.position.set(s.x, y, s.z); scene.add(g);
      const l = M.label(d.name, '#ffe9a0', 0.9); l.position.set(s.x, y + 2.6, s.z); scene.add(l);
      const o = { g, x: s.x, y, z: s.z, d, face: 0, t: Math.random() * 6 }; Objs.npcs.push(o);
      addInter({ x: s.x, y, z: s.z, r: 2.8, prompt: () => 'Snakk med ' + d.name, act: () => TR.Game.talk(d, d.lines(TR.G), d.act) });
    });
    // camp-NPCer, bord, blobber
    const tableDefs = [{ x: H.table.x, y: H.table.y, z: H.table.z, id: 'hub', k: -1 }];
    World.camps.forEach((c) => {
      const d = CAMP_NPC[c.k]; const g = M.npc([0x4a8a50, 0x4a7aa0, 0xb08a40, 0x6a8ab0, 0xc07a3a, 0x8a5ab0, 0x707a8a, 0xb04a2a][c.k], 0xf0c8a0, 0x3a2a1a, 1); const y = World.topSolid(c.npc.x, c.npc.z, 63) + 1; g.position.set(c.npc.x, y, c.npc.z); scene.add(g);
      const l = M.label(d[0] + ' (leirvakt)', '#ffe9a0', 1); l.position.set(c.npc.x, y + 2.6, c.npc.z); scene.add(l);
      Objs.npcs.push({ g, x: c.npc.x, y, z: c.npc.z, d: { name: d[0] }, t: Math.random() * 6 });
      const dd = { name: d[0] + ' (leirvakt)' };
      addInter({ x: c.npc.x, y, z: c.npc.z, r: 2.8, prompt: () => 'Snakk med ' + d[0], act: () => TR.Game.talk(dd, ['Velkommen til leiren i ' + TR.BIOMES[c.k].name + '!', d[1], 'Nødknappen ved bordet kaller sammen et møte. Kanskje en av blobbene regner feil?'], null) });
      tableDefs.push({ x: c.table.x, y: c.table.y, z: c.table.z, id: 'c' + c.k, k: c.k });
    });
    tableDefs.forEach((t) => {
      const g = M.table(); const y = t.y; g.position.set(t.x, y, t.z); scene.add(g);
      const crew = []; CREW.forEach((c, i) => { const a = i * Math.PI / 2 + 0.78; const b = M.blob(c.c, c.n); const bx = t.x + Math.cos(a) * 2.6, bz = t.z + Math.sin(a) * 2.6; const by = World.topSolid(bx, bz, y + 3) + 1; b.position.set(bx, by, bz); b.rotation.y = Math.atan2(t.x - bx, t.z - bz); scene.add(b); crew.push({ g: b, x: bx, y: by, z: bz, home: b.position.clone(), c, t: i }); });
      const tb = { def: t, g, crew, id: t.id, k: t.k }; Objs.tables.push(tb);
      addInter({ x: t.x, y, z: t.z, r: 3.6, prompt: () => { const cd = TR.G.tables[t.id] || 0; return cd > 0 ? 'Bordet hviler... (' + Math.ceil(cd) + ' s)' : 'Trykk på nødknappen!'; }, act: () => TR.Game.meeting(tb) });
    });
    // smie, tavle
    addInter({ x: H.smie.x, y: H.smie.y, z: H.smie.z, r: 3, prompt: () => 'Åpne smia (lag utstyr)', act: () => TR.Crafting.open(true) });
    addInter({ x: H.board.x, y: H.board.y, z: H.board.z, r: 3.2, prompt: () => 'Åpne journalen', act: () => TR.Quests.open() });
    // obelisk (siste kamp)
    addInter({ x: World.C + 0.5, y: H.y + 1, z: World.C + 0.5, r: 2.6, prompt: () => (TR.G.restored >= 8 && !TR.G.finalDone) ? 'Kall på Feilregneren!' : 'Tallkrystallenes obelisk', act: () => TR.Game.obelisk() });
    // kister
    World.F.chests.forEach((c) => {
      const g = M.chest(); g.position.set(c.x, c.y, c.z); g.rotation.y = Math.random() * 6.28; scene.add(g);
      const o = { c, g, open: !!G.chests[c.id], lid: 0 }; Objs.chests[c.id] = o; if (o.open) { g.userData.lid.rotation.x = -1.8; g.userData.glow.visible = false; }
      addInter({ x: c.x, y: c.y, z: c.z, r: 2.6, prompt: () => o.open ? null : 'Åpne kisten (løs en gåte)', act: () => TR.Game.openChest(c, o), active: () => !o.open });
    });
    World.F.lore.forEach((l) => {
      const g = M.lore(); g.position.set(l.x, l.y, l.z); g.rotation.y = Math.random() * 6.28; scene.add(g); Objs.lore[l.id] = { l, g };
      addInter({ x: l.x, y: l.y, z: l.z, r: 2.6, prompt: () => 'Les steinen', act: () => TR.Game.readLore(l, Objs.LORE[l.k][l.n % 2]) });
    });
    World.F.runes.forEach((r) => { if (G.runes[r.id]) return; const g = M.rune(); g.position.set(r.x, r.y + 0.5, r.z); scene.add(g); Objs.runes[r.id] = { r, g }; });
    World.F.spots.forEach((s) => { const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.07, 6, 28), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })); ring.rotation.x = Math.PI / 2; ring.position.set(s.x, s.y + 0.15, s.z); scene.add(ring); const gl = M.glow(0xffe27a, 3, 0.5); gl.position.set(s.x, s.y + 0.8, s.z); scene.add(gl); Objs.spots[s.id] = { s, ring, gl, done: !!G.spots[s.id] }; if (G.spots[s.id]) { ring.visible = false; gl.visible = false; } });
    // arenaer
    World.arenas.forEach((a) => {
      const bo = M.boss(a.k); const g = bo.g; g.position.set(a.x + 0.5, a.y + 2 + (a.k === 4 || a.k === 7 ? 0 : 0), a.z + 0.5); g.rotation.y = Math.atan2(World.C - a.z, World.C - a.x) - Math.PI / 2 + Math.PI; g.rotation.y = Math.atan2(World.C - a.x, World.C - a.z); scene.add(g);
      const mon = M.crystal(M.BOSS[a.k].crystal, 1.3); mon.position.set(a.x + 0.5, a.y + 4.2, a.z + 0.5); scene.add(mon); mon.visible = false;
      const ob = { a, bo, g, mon, defeated: false }; Objs.bosses[a.k] = ob;
      addInter({ x: a.x + 0.5, y: a.y + 2, z: a.z + 0.5, r: 7, prompt: () => (!ob.defeated && !World.locked[a.k]) ? 'Utfordre ' + M.BOSS[a.k].name : null, act: () => TR.Game.startBoss(a.k), active: () => !ob.defeated });
    });
    Objs.refreshBosses();
  };
  Objs.refreshBosses = () => {
    const G = TR.G;
    for (let k = 0; k < 8; k++) { const ob = Objs.bosses[k]; if (!ob) continue; ob.defeated = !!G.guardians[k]; ob.g.visible = !ob.defeated; ob.mon.visible = ob.defeated; }
    Objs.pedestals.forEach(p => { const on = !!G.guardians[p.k]; p.crystal.visible = on; p.shards.visible = !on; });
    TR.Env.restored = G.restored;
  };
  Objs.openChest = (id) => { const o = Objs.chests[id]; if (!o) return; o.open = true; o.opening = 0; o.g.userData.glow.visible = false; };
  Objs.removeRune = (id) => { const r = Objs.runes[id]; if (r) { scene.remove(r.g); delete Objs.runes[id]; } };
  Objs.launch = (crew) => { crew.launch = { t: 0, vy: 6, spin: 0 }; };
  Objs.update = (dt, P, active) => {
    const t = TR.Ent.time, G = TR.G;
    Objs.pedestals.forEach((p, i) => { if (p.crystal.visible) { p.crystal.position.y = p.y + Math.sin(t * 1.5 + i) * 0.12; p.crystal.rotation.y += dt; } });
    for (let k = 0; k < 8; k++) { const ob = Objs.bosses[k]; if (!ob) continue; if (ob.defeated) { ob.mon.position.y = ob.a.y + 4.2 + Math.sin(t * 1.2) * 0.25; ob.mon.rotation.y += dt * 0.7; } else if (!ob.fighting && ob.g.visible) ob.bo.anim(t * 0.6, null); }
    for (const id in Objs.chests) { const o = Objs.chests[id]; if (o.opening != null) { o.opening += dt; o.g.userData.lid.rotation.x = -Math.min(1, o.opening * 2) * 1.8; if (o.opening > 1) o.opening = null; } else if (!o.open) o.g.userData.glow.material.opacity = 0.35 + Math.sin(t * 3 + o.c.x) * 0.15; }
    for (const id in Objs.lore) { const o = Objs.lore[id]; o.g.userData.glow.material.opacity = 0.25 + Math.sin(t * 2 + o.l.x) * 0.12; }
    for (const id in Objs.runes) { const o = Objs.runes[id]; o.g.rotation.y += dt * 1.5; o.g.position.y = o.r.y + 0.5 + Math.sin(t * 2 + o.r.x) * 0.15; }
    for (const id in Objs.spots) { const o = Objs.spots[id]; if (!o.done) { o.ring.scale.setScalar(1 + Math.sin(t * 2) * 0.08); o.gl.material.opacity = 0.35 + Math.sin(t * 2.5) * 0.15; } }
    for (const o of Objs.npcs) {
      const p = o.g.userData.p; if (!p) continue; const dx = P.x - o.x, dz = P.z - o.z; const d = Math.hypot(dx, dz);
      if (d < 7) { const tgt = Math.atan2(dx, dz); let df = tgt - o.g.rotation.y; df = Math.atan2(Math.sin(df), Math.cos(df)); o.g.rotation.y += df * Math.min(1, dt * 4); }
      p.head.rotation.x = Math.sin(t * 1.2 + o.t) * 0.04; p.armL.rotation.x = Math.sin(t * 1.4 + o.t) * 0.05; if (o.g.userData.mark) { o.g.userData.mark.position.y = 2.3 + Math.sin(t * 3 + o.t) * 0.08; o.g.userData.mark.visible = d < 12 && !G.talked[o.d.name]; }
    }
    for (const tb of Objs.tables) {
      const cd = G.tables[tb.id] || 0; tb.g.userData.btn.material.color.setHex(cd > 0 ? 0x703030 : (Math.sin(t * 5) > 0 ? 0xff3030 : 0xff6a50)); tb.g.userData.glow.visible = cd <= 0;
      for (const c of tb.crew) {
        if (c.launch) { const L = c.launch; L.t += dt; L.vy += 14 * dt; c.g.position.y += L.vy * dt; c.g.position.x += dt * 2; c.g.rotation.x += dt * 9; c.g.rotation.z += dt * 6; if (Math.random() < 0.6) TR.Ent.burst(c.g.position.x, c.g.position.y, c.g.position.z, 0xffe27a, 1, 1.5, 0.12, 0.8, 0); if (L.t > 2.2) { c.g.visible = false; c.launch = null; c.gone = true; } continue; }
        if (c.gone && cd <= 0) { c.gone = false; c.g.visible = true; c.g.position.copy(c.home); c.g.rotation.x = c.g.rotation.z = 0; }
        c.g.position.y = c.home.y;
        const U = c.g.userData; if (U.hover) { U.hover.position.y = 0.95 + Math.sin(t * 2.2 + c.t * 1.7) * 0.05; U.hover.rotation.z = Math.sin(t * 1.5 + c.t) * 0.05; U.ant.forEach((a, i) => { a.rotation.z = (i ? 0.38 : -0.38) + Math.sin(t * 3.3 + c.t + i * 1.5) * 0.12; }); }
      }
    }
    // nærmeste interaksjon
    let best = null, bd = 1e9;
    for (const it of Objs.list) { if (it.active && !it.active()) continue; const d = Math.hypot(it.x - P.x, it.z - P.z); if (d < it.r && Math.abs(it.y - P.y) < 4 && d < bd) { bd = d; best = it; } }
    Objs.near = best;
    if (!active) return;
    for (const id in Objs.runes) { const o = Objs.runes[id]; if (Math.hypot(o.r.x - P.x, o.r.z - P.z) < 1.6 && Math.abs(o.r.y - P.y - 1) < 2.2) { TR.Game.collectRune(o.r); break; } }
    for (const id in Objs.spots) { const o = Objs.spots[id]; if (!o.done && Math.hypot(o.s.x - P.x, o.s.z - P.z) < 3.5 && Math.abs(o.s.y - P.y) < 3) { o.done = true; o.ring.visible = false; o.gl.visible = false; TR.Game.discoverSpot(o.s); break; } }
    for (const c of World.F.chests) { const o = Objs.chests[c.id]; if (!o.open && !o.hinted && Math.hypot(c.x - P.x, c.z - P.z) < 9) { o.hinted = true; TR.Game.say(c.secret ? 'Jeg kjenner en skatt høyt oppe! Kanskje du trenger høyhoppstøvler eller en glider?' : 'Psst! Jeg kjenner en skjult kiste i nærheten. Se etter en liten gylden glød.'); break; } }
    for (let k = 0; k < 8; k++) { const ob = Objs.bosses[k]; if (!ob.defeated && !World.locked[k] && !ob.fighting) { const d = Math.hypot(ob.a.x + 0.5 - P.x, ob.a.z + 0.5 - P.z); if (d < 9.5 && Math.abs(P.y - ob.a.y) < 5 && TR.Game.canEncounter()) { TR.Game.startBoss(k); break; } } }
  };
})();
