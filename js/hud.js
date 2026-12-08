/* Grensesnitt: HUD, dialoger, kart, pause, innstillinger og foreldreside */
(function () {
  'use strict';
  const TR = window.TR, World = TR.World;
  const HUD = TR.HUD = { dirty: true, mapOpen: false, sel: 0 };
  const $ = TR.$;
  let fog, fogCtx, fogImg, speechQ = [], speechT = 0, bannerT = 0, miniT = 0, toastT = 0, dlg = null;
  HUD.init = () => {
    fog = document.createElement('canvas'); fog.width = fog.height = 64; fogCtx = fog.getContext('2d'); fogImg = fogCtx.createImageData(64, 64);
    const ui = $('ui');
    // dialog
    const d = TR.el('div', 'dialog hidden'); d.id = 'dialog'; d.innerHTML = '<div class="portrait"></div><div class="dbody"><b class="dname"></b><p class="dtext"></p><small>Trykk E, mellomrom eller klikk for å fortsette</small></div>'; ui.appendChild(d); d.addEventListener('click', () => { HUD.nextDialog(); TR.Input.pressed.lmb = false; });
    // pause
    const p = TR.el('div', 'overlay pause hidden'); p.id = 'pause'; p.innerHTML = '<div class="panel small"><h2>Pause</h2><button class="btn big primary" id="p-res">Fortsett</button><button class="btn big" id="p-set">Innstillinger</button><button class="btn big" id="p-par">Foreldreside</button><button class="btn big" id="p-save">Lagre</button><button class="btn big" id="p-menu">Hovedmeny</button></div>'; ui.appendChild(p);
    $('p-res').onclick = () => TR.Game.setState('play'); $('p-set').onclick = () => HUD.openSettings(); $('p-par').onclick = () => HUD.openParent();
    $('p-save').onclick = () => { TR.Save.save(); HUD.toast('Spillet er lagret'); }; $('p-menu').onclick = () => { TR.Save.save(); location.reload(); };
    // innstillinger
    const s = TR.el('div', 'overlay settings hidden'); s.id = 'settings';
    s.innerHTML = '<div class="panel small"><h2>Innstillinger</h2><div class="srow"><span>Grafikk</span><span class="seg" id="s-gfx"><button data-v="low">Lav</button><button data-v="medium">Middels</button><button data-v="high">Høy</button></span></div><div class="srow"><span>Lyd</span><input type="range" id="s-sfx" min="0" max="100"></div><div class="srow"><span>Musikk</span><input type="range" id="s-mus" min="0" max="100"></div><div class="srow"><span>Mus-følsomhet</span><input type="range" id="s-sens" min="30" max="200"></div><div class="srow"><span>Stemmer</span><input type="checkbox" id="s-voice"></div><div class="srow"><span>Stemmevolum</span><input type="range" id="s-voicevol" min="0" max="100"></div><div class="srow"><span>Alt lyd av</span><input type="checkbox" id="s-mute"></div><button class="btn primary" id="s-close">Lukk</button></div>';
    document.body.appendChild(s);
    const S = TR.Save.settings;
    s.querySelectorAll('#s-gfx button').forEach(b => b.onclick = () => { S.gfx = b.dataset.v; HUD.syncSettings(); TR.Game.applySettings(); });
    $('s-sfx').oninput = (e) => { S.sfx = e.target.value / 100; TR.Game.applySettings(); }; $('s-mus').oninput = (e) => { S.mus = e.target.value / 100; TR.Game.applySettings(); };
    $('s-sens').oninput = (e) => { S.sens = e.target.value / 100; TR.Game.applySettings(); }; $('s-voice').onchange = (e) => { S.voice = e.target.checked; if (!S.voice) TR.Voice.stop(); TR.Game.applySettings(); }; $('s-voicevol').oninput = (e) => { S.voiceVol = e.target.value / 100; TR.Game.applySettings(); }; $('s-voicevol').onchange = () => TR.Voice.speak('Hei, jeg er Pixel!', 'Pixel'); $('s-mute').onchange = (e) => { S.muted = e.target.checked; if (S.muted) TR.Voice.stop(); TR.Game.applySettings(); };
    $('s-close').onclick = () => HUD.closeSettings();
    // kart
    const m = TR.el('div', 'overlay map hidden'); m.id = 'map'; m.innerHTML = '<div class="panel"><h2>Kart <small>(M for å lukke)</small></h2><canvas id="bigmap" width="512" height="512"></canvas><div class="legend">🏠 Landsby &nbsp; ⛺ Leir &nbsp; 👑 Vokter &nbsp; 🔒 Låst &nbsp; ▲ Du</div></div>'; ui.appendChild(m); m.addEventListener('click', () => HUD.toggleMap());
    // foreldreside
    const pr = TR.el('div', 'overlay parent hidden'); pr.id = 'parent'; pr.innerHTML = '<div class="panel wide"><div class="c-head"><h2>Foreldreside</h2><button class="btn" id="pr-close">Lukk</button></div><div id="pr-body"></div></div>'; document.body.appendChild(pr); $('pr-close').onclick = () => HUD.closeParent();
    // knapper
    $('b-mute').onclick = () => HUD.toggleMute(); $('b-inv').onclick = () => TR.Game.toggleInv(); $('b-map').onclick = () => HUD.toggleMap(); $('b-par').onclick = () => HUD.openParent(); if ($('b-jour')) $('b-jour').onclick = () => TR.Quests.toggle(); $('b-pause').onclick = () => TR.Game.togglePause();
    TR.on('hud', () => { HUD.dirty = true; });
    TR.on('key', (e) => { if (dlg && (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter')) { HUD.nextDialog(); TR.Input.pressed[e.code] = false; } });
    HUD.syncSettings();
  };
  HUD.syncSettings = () => {
    const S = TR.Save.settings; document.querySelectorAll('#s-gfx button').forEach(b => b.classList.toggle('on', b.dataset.v === S.gfx));
    $('s-sfx').value = S.sfx * 100; $('s-mus').value = S.mus * 100; $('s-sens').value = S.sens * 100; $('s-mute').checked = S.muted; $('s-voice').checked = S.voice !== false; $('s-voicevol').value = (S.voiceVol == null ? 1 : S.voiceVol) * 100; $('b-mute').textContent = S.muted ? '🔇' : '🔊';
  };
  HUD.toggleMute = () => { const S = TR.Save.settings; S.muted = !S.muted; if (S.muted) TR.Voice.stop(); HUD.syncSettings(); TR.Game.applySettings(); };
  HUD.openSettings = () => { $('settings').classList.remove('hidden'); HUD.syncSettings(); };
  HUD.closeSettings = () => { $('settings').classList.add('hidden'); TR.Save.saveSettings(); };
  // ---------- dialog ----------
  HUD.dialog = (who, lines, cb) => {
    dlg = { lines: lines.slice(), i: 0, cb, who }; const d = $('dialog'); d.classList.remove('hidden');
    const pe = d.querySelector('.portrait'); pe.style.background = who.tunic != null ? '#' + who.tunic.toString(16).padStart(6, '0') : '#35a6ff'; pe.textContent = who.name === 'Pixel' ? '◈' : who.name[0];
    d.querySelector('.dname').textContent = who.name; showLine(); TR.Audio.sfx('click');
  };
  function showLine() { const raw = dlg.lines[dlg.i], t = raw.replace('{navn}', TR.G.name); $('dialog').querySelector('.dtext').textContent = t; TR.Voice.speak(raw, dlg.who.name); } // raw (med {navn}) gir nøkkel til forhåndslaget lyd; normalize() fyller inn navnet for talesyntese
  HUD.nextDialog = () => { if (!dlg) return; dlg.i++; TR.Audio.sfx('click'); TR.Voice.stop(); if (dlg.i >= dlg.lines.length) { const cb = dlg.cb; dlg = null; $('dialog').classList.add('hidden'); if (cb) cb(); } else showLine(); };
  HUD.inDialog = () => !!dlg;
  // ---------- Pixel-prat, toast, banner ----------
  HUD.say = (t, ms) => { speechQ.push({ t, ms: ms || Math.max(3500, t.length * 70) }); };
  HUD.toast = (t, cls) => { const e = $('toast'); e.textContent = t; e.className = 'show ' + (cls || ''); toastT = 3; };
  HUD.banner = (title, sub) => { const b = $('banner'); b.querySelector('h1').textContent = title; b.querySelector('p').textContent = sub || ''; b.className = 'show'; bannerT = 3.2; };
  HUD.bossBar = (name, frac) => { const b = $('bossbar'); if (name == null) { b.style.display = 'none'; return; } b.style.display = 'block'; b.querySelector('.bn').textContent = name; b.querySelector('i').style.width = Math.max(0, frac * 100) + '%'; };
  HUD.flash = (c) => { const v = $('vignette'); v.style.boxShadow = 'inset 0 0 160px 40px ' + (c || 'rgba(255,0,0,.55)'); v.style.opacity = 1; setTimeout(() => v.style.opacity = 0, 160); };
  // ---------- hotbar ----------
  HUD.hotItems = () => TR.ITEM_ORDER.filter(k => TR.ITEM_BLOCK[k] && (TR.G.inv[k] || 0) > 0);
  HUD.selected = () => { const it = HUD.hotItems(); if (!it.length) return null; HUD.sel = TR.clamp(HUD.sel, 0, it.length - 1); return it[HUD.sel]; };
  HUD.scroll = (d) => { const n = HUD.hotItems().length; if (n) { HUD.sel = (HUD.sel + d + n) % n; HUD.dirty = true; } };
  // ---------- oppdatering ----------
  function renderStatic() {
    const G = TR.G; let h = '';
    for (let i = 0; i < G.maxHearts; i++) { const v = G.hp - i * 2; h += `<span class="heart ${v >= 2 ? 'full' : v === 1 ? 'half' : 'empty'}">♥</span>`; }
    $('hearts').innerHTML = h; $('gems').innerHTML = '💎 ' + G.crystals + ' &nbsp;<span class="tk">🔷 ' + G.restored + '/8</span>';
    const st = $('streak'); st.textContent = G.streak >= 2 ? (G.streak >= 5 ? '⚡ REGNEKRAFT! ' : '🔥 ') + G.streak + ' på rad' : ''; st.className = G.streak >= 5 ? 'power' : '';
    const it = HUD.hotItems(); let hb = ''; it.forEach((k, i) => { hb += `<div class="hslot ${i === HUD.sel ? 'sel' : ''}"><img src="${TR.itemIcon(k)}"><b>${G.inv[k]}</b><i>${i + 1}</i></div>`; }); $('hotbar').innerHTML = hb;
    let q = ''; G.quests.forEach(x => { q += `<div class="qt ${x.progress >= x.target ? 'done' : ''}">${x.progress >= x.target ? '✔' : '◇'} ${x.text} <b>${x.progress}/${x.target}</b></div>`; }); $('qtrack').innerHTML = q;
  }
  HUD.reveal = (px, pz) => {
    const G = TR.G, cx = Math.floor(px / 4), cz = Math.floor(pz / 4); let ch = false;
    for (let dz = -6; dz <= 6; dz++) for (let dx = -6; dx <= 6; dx++) { if (dx * dx + dz * dz > 38) continue; const x = cx + dx, z = cz + dz; if (x < 0 || z < 0 || x >= 64 || z >= 64) continue; if (!G.discovered[z * 64 + x]) { G.discovered[z * 64 + x] = 1; ch = true; } }
    return ch;
  };
  function refreshFog() { const D = TR.G.discovered; for (let i = 0; i < 4096; i++) { const o = i * 4; fogImg.data[o] = 12; fogImg.data[o + 1] = 14; fogImg.data[o + 2] = 28; fogImg.data[o + 3] = D[i] ? 0 : 235; } fogCtx.putImageData(fogImg, 0, 0); }
  function drawMap(cv, cx, cz, span, big) {
    const g = cv.getContext('2d'), S = cv.width; g.imageSmoothingEnabled = false; g.fillStyle = '#0c0e1c'; g.fillRect(0, 0, S, S);
    const sx = TR.clamp(cx - span / 2, 0, 256 - span), sz = TR.clamp(cz - span / 2, 0, 256 - span);
    g.drawImage(World.mapImage, sx, sz, span, span, 0, 0, S, S);
    g.imageSmoothingEnabled = true; g.drawImage(fog, sx / 4, sz / 4, span / 4, span / 4, 0, 0, S, S);
    const k = S / span, tx = (x) => (x - sx) * k, tz = (z) => (z - sz) * k;
    const disc = (x, z) => TR.G.discovered[Math.floor(z / 4) * 64 + Math.floor(x / 4)];
    g.font = (big ? 20 : 11) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (big) {
      g.fillText('🏠', tx(World.C), tz(World.C));
      World.camps.forEach(c => { if (disc(c.x, c.z)) g.fillText('⛺', tx(c.x), tz(c.z)); });
      World.arenas.forEach(a => { if (disc(a.x, a.z)) g.fillText(TR.G.guardians[a.k] ? '🔷' : '👑', tx(a.x), tz(a.z)); });
      World.F.spots.forEach(s => { if (TR.G.spots[s.id]) g.fillText('★', tx(s.x), tz(s.z)); });
      for (let kk = 0; kk < 8; kk++) if (World.locked[kk]) { const a = World.angleFor((kk + 0.5) * Math.PI / 4, 70); g.fillText('🔒', tx(World.C + 70 * Math.cos(a)), tz(World.C + 70 * Math.sin(a))); }
    }
    const P = TR.Player; g.save(); g.translate(tx(P.x), tz(P.z)); g.rotate(-TR.Cam.yaw + Math.PI); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 2; const r = big ? 9 : 5; g.beginPath(); g.moveTo(0, -r); g.lineTo(r * 0.7, r * 0.7); g.lineTo(-r * 0.7, r * 0.7); g.closePath(); g.stroke(); g.fill(); g.restore();
  }
  HUD.toggleMap = () => {
    const m = $('map'); HUD.mapOpen = !HUD.mapOpen;
    if (HUD.mapOpen) { TR.Game.setState('map'); m.classList.remove('hidden'); refreshFog(); drawMap($('bigmap'), 128, 128, 256, true); } else { m.classList.add('hidden'); TR.Game.setState('play'); }
  };
  HUD.update = (dt, P) => {
    if (HUD.dirty) { HUD.dirty = false; renderStatic(); }
    miniT -= dt; if (miniT <= 0) { miniT = 0.3; if (HUD.reveal(P.x, P.z)) refreshFog(); drawMap($('minimap'), P.x, P.z, 70, false); }
    if (speechT > 0) { speechT -= dt; if (speechT <= 0) $('pixel').classList.remove('show'); }
    if (speechT <= 0 && speechQ.length) { const s = speechQ.shift(); $('ptext').textContent = s.t.replace('{navn}', TR.G.name); $('pixel').classList.add('show'); speechT = s.ms / 1000; }
    if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) $('banner').className = ''; }
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').className = ''; }
    const near = TR.Objs.near; const pe = $('prompt'); const txt = near && TR.Game.state === 'play' ? near.prompt() : null;
    if (txt) { pe.textContent = (TR.Input.touch ? '' : '[E] ') + txt; pe.style.display = 'block'; } else pe.style.display = 'none';
  };
  HUD.setBiome = (k) => { $('biomeinfo').textContent = k < 0 ? 'Tallby' : TR.BIOMES[k].name; };
  HUD.show = (v) => { $('hud').classList.toggle('hidden', !v); };
  // ---------- foreldreside ----------
  HUD.openParent = () => {
    const G = TR.G && TR.G.started ? TR.G : (TR.Save.hasSave() ? TR.Save.load() : null); const body = $('pr-body'); $('parent').classList.remove('hidden');
    if (!G) { body.innerHTML = '<p>Ingen lagret spill ennå. Start et nytt spill først.</p>'; return; }
    const tops = window.MathQ.TOPICS; let t = '<table class="ptab"><tr><th>Fag</th><th>Besvart</th><th>Riktige</th><th>Treffprosent</th><th>Nivå (1-3)</th></tr>';
    tops.forEach(tp => { const s = G.stats[tp.id] || { n: 0, c: 0, level: 1 }; const a = s.n ? Math.round(s.c / s.n * 100) : null; t += `<tr><td>${tp.icon} ${tp.name}</td><td>${s.n}</td><td>${s.c}</td><td>${a == null ? '-' : '<span class="pc ' + (a >= 80 ? 'g' : a >= 50 ? 'y' : 'r') + '">' + a + ' %</span>'}</td><td>${s.level}</td></tr>`; });
    t += '</table>';
    const mist = (G.mistakes || []).slice(-20).reverse(); let m = '<h3>Siste feil (maks 20)</h3>';
    m += mist.length ? '<table class="ptab"><tr><th>Fag</th><th>Spørsmål</th><th>Elevens svar</th><th>Riktig svar</th></tr>' + mist.map(x => `<tr><td>${TR.topicInfo(x.t).icon}</td><td>${esc(x.q)}</td><td class="bad">${esc(x.g)}</td><td class="good">${esc(x.c)}</td></tr>`).join('') + '</table>' : '<p class="muted">Ingen feil registrert ennå.</p>';
    body.innerHTML = `<p class="pname">Spiller: <b>${esc(G.name)}</b> &nbsp;|&nbsp; Spilletid: <b>${TR.fmtTime(G.playtime)}</b> &nbsp;|&nbsp; Tallkrystaller gjenopprettet: <b>${G.restored} av 8</b></p>` + t + m + '<div class="reset"><button class="btn danger" id="pr-reset">Nullstill alt</button><span id="pr-conf" style="display:none"> Er du sikker? Alle data slettes. <button class="btn danger" id="pr-yes">Ja, slett alt</button> <button class="btn" id="pr-no">Avbryt</button></span></div>';
    $('pr-reset').onclick = () => { $('pr-reset').style.display = 'none'; $('pr-conf').style.display = 'inline'; }; $('pr-no').onclick = () => { $('pr-reset').style.display = ''; $('pr-conf').style.display = 'none'; };
    $('pr-yes').onclick = () => { TR.Save.clear(); TR.G && (TR.G.started = false); location.reload(); };
  };
  function esc(s) { return String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }
  HUD.closeParent = () => { $('parent').classList.add('hidden'); };
})();
