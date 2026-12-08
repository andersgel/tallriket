/* Lagring i localStorage (spilltilstand, verdensendringer, innstillinger) */
(function () {
  'use strict';
  const TR = window.TR;
  const KEY = 'tallriket_save_v1', SKEY = 'tallriket_settings_v1';
  const S = TR.Save = { settings: { gfx: 'medium', sfx: 0.7, mus: 0.5, sens: 1, muted: false, voice: true, voiceVol: 1 } };
  TR.newG = (name) => ({
    state: 'title', name: name || 'Regnevokter', hp: 6, maxHearts: 3, crystals: 0, inv: { tre: 0, stein: 0 }, equip: { sword: 1, shield: false, boots: false, jumpBoots: false, glider: false, lantern: 0 },
    stats: {}, mistakes: [], guardians: {}, restored: 0, chests: {}, lore: {}, runes: {}, spots: {}, discovered: new Uint8Array(64 * 64), streak: 0, bestStreak: 0, playtime: 0, dayTime: 0.12,
    tables: {}, quests: [], questsDone: 0, talked: {}, flags: {}, finalDone: false, player: null, spies: 0, mobsKilled: 0, created: Date.now()
  });
  S.hasSave = () => { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } };
  S.peek = () => { try { const j = JSON.parse(localStorage.getItem(KEY)); return j ? { name: j.name, restored: j.restored, playtime: j.playtime } : null; } catch (e) { return null; } };
  S.save = () => {
    const G = TR.G; if (!G || !G.started) return;
    try {
      const P = TR.Player; const o = {};
      for (const k of ['name', 'hp', 'maxHearts', 'crystals', 'inv', 'equip', 'stats', 'mistakes', 'guardians', 'restored', 'chests', 'lore', 'runes', 'spots', 'streak', 'bestStreak', 'playtime', 'tables', 'quests', 'questsDone', 'talked', 'flags', 'finalDone', 'spies', 'mobsKilled', 'created']) o[k] = G[k];
      o.dayTime = TR.Env.dayTime; o.player = { x: P.x, y: P.y, z: P.z, yaw: TR.Cam.yaw }; o.discovered = TR.b64.enc(G.discovered); o.edits = TR.World.packEdits(); o.v = 1;
      localStorage.setItem(KEY, JSON.stringify(o));
    } catch (e) { console.warn('Kunne ikke lagre', e); }
  };
  S.load = () => {
    try {
      const j = JSON.parse(localStorage.getItem(KEY)); if (!j) return null; const G = TR.newG(j.name);
      for (const k in j) if (k !== 'discovered' && k !== 'edits' && k !== 'v') G[k] = j[k];
      if (j.discovered) { const d = TR.b64.dec(j.discovered); if (d.length === 64 * 64) G.discovered = d; }
      G.edits = j.edits || ''; return G;
    } catch (e) { console.warn('Ugyldig lagring', e); return null; }
  };
  S.clear = () => { try { localStorage.removeItem(KEY); } catch (e) { } };
  S.loadSettings = () => { try { const j = JSON.parse(localStorage.getItem(SKEY)); if (j) Object.assign(S.settings, j); } catch (e) { } return S.settings; };
  S.saveSettings = () => { try { localStorage.setItem(SKEY, JSON.stringify(S.settings)); } catch (e) { } };
})();
