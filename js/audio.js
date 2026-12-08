/* Lyd: WebAudio-syntese for effekter og rolig prosedyremusikk per biom */
(function () {
  'use strict';
  const TR = window.TR;
  const A = TR.Audio = { ctx: null, sfxVol: 0.7, musVol: 0.5, muted: false, biome: -1 };
  let master, sfxG, musG, noiseBuf, delay, timer = null, nextT = 0, beat = 0;
  A.init = () => {
    if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
    try {
      const C = A.ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = C.createGain(); master.connect(C.destination); sfxG = C.createGain(); sfxG.connect(master); musG = C.createGain();
      const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; musG.connect(lp); lp.connect(master);
      delay = C.createDelay(1.5); delay.delayTime.value = 0.42; const fb = C.createGain(); fb.gain.value = 0.38; const dl = C.createGain(); dl.gain.value = 0.4;
      musG.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(dl); dl.connect(lp);
      noiseBuf = C.createBuffer(1, C.sampleRate * 1, C.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      A.apply(); timer = setInterval(sched, 200); nextT = C.currentTime + 0.1;
    } catch (e) { console.warn('Lyd ikke tilgjengelig', e); }
  };
  A.apply = () => { if (!A.ctx) return; master.gain.value = A.muted ? 0 : 1; sfxG.gain.value = A.sfxVol; musG.gain.value = A.musVol * 0.55; };
  A.setMuted = (m) => { A.muted = m; A.apply(); };
  function tone(f, dur, type, vol, slide, delayS, dest) {
    const C = A.ctx; if (!C) return; const t = C.currentTime + (delayS || 0);
    const o = C.createOscillator(), g = C.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || sfxG); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol, freq, delayS, q, type) {
    const C = A.ctx; if (!C) return; const t = C.currentTime + (delayS || 0);
    const s = C.createBufferSource(); s.buffer = noiseBuf; const f = C.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.value = freq || 1000; f.Q.value = q || 0.7;
    const g = C.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(sfxG); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  const N = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const S = {
    click: () => tone(700, 0.06, 'square', 0.08, 500),
    jump: () => tone(300, 0.15, 'square', 0.07, 600),
    land: () => noise(0.08, 0.2, 400),
    swing: () => noise(0.15, 0.25, 1800, 0, 1, 'bandpass'),
    hit: () => { noise(0.1, 0.3, 900); tone(180, 0.12, 'square', 0.15, 80); },
    correct: () => { [72, 76, 79, 84].forEach((m, i) => tone(N(m), 0.25, 'triangle', 0.18, null, i * 0.07)); },
    wrong: () => { tone(220, 0.25, 'sawtooth', 0.12, 140); tone(165, 0.3, 'sawtooth', 0.1, 110, 0.12); },
    explode: () => { noise(0.5, 0.45, 1500); tone(120, 0.4, 'sawtooth', 0.2, 40); [84, 88, 91].forEach((m, i) => tone(N(m), 0.2, 'square', 0.08, null, 0.05 + i * 0.05)); },
    gem: () => { tone(N(88), 0.1, 'sine', 0.15); tone(N(95), 0.18, 'sine', 0.13, null, 0.06); },
    pickup: () => tone(N(80), 0.12, 'triangle', 0.15, N(92)),
    levelup: () => { [67, 71, 74, 79, 83, 86].forEach((m, i) => tone(N(m), 0.3, 'triangle', 0.17, null, i * 0.09)); },
    chest: () => { [60, 64, 67, 72, 76, 79].forEach((m, i) => tone(N(m), 0.35, 'triangle', 0.16, null, i * 0.08)); noise(0.2, 0.1, 3000, 0.2, 1, 'highpass'); },
    unlock: () => { [55, 62, 67, 74, 79, 86, 91].forEach((m, i) => tone(N(m), 0.9, 'sine', 0.14, null, i * 0.16)); noise(1.2, 0.1, 5000, 0, 1, 'highpass'); },
    hurt: () => { tone(260, 0.25, 'sawtooth', 0.18, 90); noise(0.15, 0.2, 700); },
    boss: () => { tone(70, 1.2, 'sawtooth', 0.25, 45); tone(105, 1.0, 'square', 0.1, 60); noise(0.8, 0.2, 300); },
    alarm: () => { for (let i = 0; i < 4; i++) { tone(880, 0.12, 'square', 0.1, null, i * 0.3); tone(660, 0.12, 'square', 0.1, null, i * 0.3 + 0.15); } },
    launch: () => { tone(200, 1.4, 'sawtooth', 0.12, 2400); noise(1.4, 0.15, 3000, 0, 1, 'highpass'); },
    heal: () => { [76, 79, 83].forEach((m, i) => tone(N(m), 0.2, 'sine', 0.15, null, i * 0.07)); },
    place: () => { tone(160, 0.08, 'square', 0.1, 110); noise(0.06, 0.15, 600); },
    break: () => { noise(0.14, 0.3, 1100); },
    fanfare: () => { [60, 64, 67, 72, 67, 72, 76, 79, 84].forEach((m, i) => tone(N(m), 0.4, 'triangle', 0.17, null, i * 0.13)); },
    step_gress: () => noise(0.06, 0.1, 700), step_sand: () => noise(0.09, 0.09, 1400, 0, 0.5), step_sno: () => noise(0.09, 0.09, 2400, 0, 0.5, 'highpass'),
    step_stein: () => { noise(0.04, 0.14, 2200, 0, 2, 'bandpass'); }, step_tre: () => { noise(0.05, 0.14, 500, 0, 2, 'bandpass'); }, step_vann: () => { noise(0.1, 0.1, 600, 0, 0.5); }
  };
  A.sfx = (n) => { if (!A.ctx || A.muted) return; const f = S[n]; if (f) { try { f(); } catch (e) { } } };
  A.step = (blockId) => {
    const k = TR.BLOCKS[blockId].faces[0];
    const m = { gress_top: 'gress', mycel_top: 'gress', sand: 'sand', sno: 'sno', is: 'stein', stein: 'stein', basalt: 'stein', grus: 'stein', planker: 'tre', log_top: 'tre', tempel: 'stein', tempel2: 'stein' }[k] || 'stein';
    A.sfx('step_' + m);
  };
  // ---- musikk ----
  const SC = { pent: [0, 2, 4, 7, 9], minor: [0, 3, 5, 7, 10], dor: [0, 2, 3, 7, 9], lyd: [0, 2, 4, 6, 7, 11], whole: [0, 2, 4, 6, 8, 10] };
  const MUS = [
    { root: 60, sc: 'pent', tempo: 1.9, wave: 'triangle', mel: 0.5 },
    { root: 55, sc: 'dor', tempo: 2.3, wave: 'sine', mel: 0.35 },
    { root: 62, sc: 'lyd', tempo: 1.7, wave: 'triangle', mel: 0.55 },
    { root: 57, sc: 'pent', tempo: 2.6, wave: 'sine', mel: 0.4 },
    { root: 53, sc: 'minor', tempo: 2.1, wave: 'triangle', mel: 0.45 },
    { root: 58, sc: 'whole', tempo: 2.5, wave: 'sine', mel: 0.5 },
    { root: 50, sc: 'dor', tempo: 3.0, wave: 'sine', mel: 0.3 },
    { root: 48, sc: 'minor', tempo: 1.6, wave: 'sawtooth', mel: 0.35 }
  ];
  A.setBiome = (b) => { A.biome = b; };
  function sched() {
    const C = A.ctx; if (!C || A.muted || A.musVol <= 0.01) return;
    if (nextT < C.currentTime) nextT = C.currentTime + 0.05;
    const night = TR.Env ? TR.Env.night : 0;
    while (nextT < C.currentTime + 0.6) {
      const m = MUS[A.biome < 0 ? 0 : A.biome], sc = SC[m.sc]; const t = nextT - C.currentTime;
      const deg = sc[Math.floor(Math.random() * sc.length)];
      if (beat % 4 === 0) { // pad
        const rt = m.root - 12 + sc[Math.floor(Math.random() * 3)];
        for (const o of [0, 7, 12 + (Math.random() < 0.5 ? 0 : 3)]) tone(N(rt + o), m.tempo * 3.2, m.wave === 'sawtooth' ? 'triangle' : 'sine', 0.1, null, t, musG);
      }
      if (Math.random() < m.mel * (1 - night * 0.3)) tone(N(m.root + 12 + deg + (Math.random() < 0.3 ? 12 : 0)), 1.4, m.wave === 'sawtooth' ? 'triangle' : m.wave, 0.07, null, t, musG);
      beat++; nextT += m.tempo / 2;
    }
  }
})();
