/* Stemmer: talesyntese (speechSynthesis) med norske stemmer, og WebAudio-babbel som reserve */
(function () {
  'use strict';
  const TR = window.TR;
  const V = TR.Voice = { enabled: true, volume: 1, lastSpoken: null };
  const SS = window.speechSynthesis, UT = window.SpeechSynthesisUtterance;
  const FEM = /pernille|iselin|hulda|nora|nora|female|kvinne/i, MALE = /finn|\bjon\b|magnus|male|mann/i;
  let voices = [], cur = null, babbleTimer = null, curAudio = null;
  function loadVoices() {
    if (!SS) return;
    try {
      voices = SS.getVoices().filter(v => /^(nb|no|nn)([-_]|$)/i.test(v.lang)).map(v => {
        const g = FEM.test(v.name) ? 'f' : MALE.test(v.name) ? 'm' : '?';
        return { v, g, score: (/natural/i.test(v.name) ? 4 : 0) + (/online/i.test(v.name) ? 2 : 0) + (/^nb/i.test(v.lang) ? 1 : 0) };
      }).sort((a, b) => b.score - a.score);
    } catch (e) { voices = []; }
  }
  if (SS) { loadVoices(); try { SS.addEventListener('voiceschanged', loadVoices); } catch (e) { SS.onvoiceschanged = loadVoices; } }
  V.hasVoice = () => voices.length > 0;
  V.voices = () => voices.map(x => x.v.name + ' (' + x.g + ')');

  // ---- profiler: gender f/m/any, pitch 0.5-2, rate 0.8-1.2 ----
  const P = (gender, pitch, rate) => ({ gender, pitch, rate });
  const PROFILES = {
    'Pixel': P('f', 1.6, 1.1), 'Fortelleren': P('m', 0.95, 0.92), 'Runestein': P('m', 0.6, 0.85), 'Feilregneren': P('m', 0.5, 0.85),
    'Mia': P('f', 1.15, 1.05), 'Smed Tor': P('m', 0.55, 0.9), 'Bestemor Gunnhild': P('f', 0.7, 0.85), 'Kasper': P('m', 0.95, 1.05),
    'Lillemor': P('f', 1.55, 1.15), 'Reidar': P('m', 0.85, 0.95),
    'Ylva': P('f', 1.2, 1.05), 'Torvald': P('m', 0.7, 0.9), 'Marit': P('f', 1.0, 1.0), 'Odd': P('m', 0.8, 0.88), 'Sahra': P('f', 1.3, 1.05), 'Pelle': P('m', 1.3, 1.15), 'Brit': P('f', 0.85, 0.95), 'Gunnar': P('m', 0.65, 0.9),
    'Olle': P('m', 1.35, 1.12), 'Pia': P('f', 1.5, 1.1), 'Tuva': P('f', 1.3, 1.05), 'Lars': P('m', 1.0, 1.0),
    'Slimkongen': P('m', 0.7, 0.9), 'Gammeleika': P('m', 0.5, 0.8), 'Klokrabben': P('m', 0.65, 0.85), 'Frostjuren': P('f', 0.6, 0.85), 'Sandfaraoen': P('m', 0.55, 0.85), 'Soppmoren': P('f', 0.6, 0.82), 'Steinkjempen': P('m', 0.5, 0.8), 'Lavaherren': P('m', 0.5, 0.82)
  };
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  V.key = (speaker, raw) => hash(String(speaker || '') + '|' + String(raw == null ? '' : raw)).toString(36); // samme som tools/gen-voices.js
  V.profile = (name) => {
    const n = String(name || '').replace(/\s*\(.*\)\s*$/, '').trim();
    if (PROFILES[n]) return PROFILES[n];
    const h = hash(n), f = (h & 1) === 0, r1 = ((h >>> 1) % 100) / 100, r2 = ((h >>> 8) % 100) / 100;
    return P(f ? 'f' : 'm', +(f ? 1.05 + r1 * 0.4 : 0.75 + r1 * 0.3).toFixed(2), +(0.92 + r2 * 0.18).toFixed(2));
  };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  function pickVoice(pr, name) {
    if (!voices.length) return null;
    let pool = pr.gender === 'any' ? voices : voices.filter(x => x.g === pr.gender || x.g === '?');
    if (!pool.length) pool = voices;
    // samme høyde for pitch -> ulike stemmer: velg blant de beste via hash av navn
    const top = pool.filter(x => x.score >= pool[0].score);
    return top[hash(String(name || '')) % top.length].v;
  }

  // ---- normalisering ----
  V.normalize = (text) => {
    let s = String(text == null ? '' : text);
    s = s.replace(/<[^>]*>/g, ' ').replace(/\{navn\}/g, (TR.G && TR.G.name) || '');
    try { s = s.replace(/[\p{Extended_Pictographic}‍️⃣]/gu, ' '); } catch (e) { s = s.replace(/[☀-➿\ud83c-􏰀-\udfff]/g, ' '); }
    s = s.replace(/[«»"“”◈◇✔★☆→←▲▼■□●○•·]/g, ' ')
      .replace(/(\d)\s*[×x*·]\s*(?=\d)/g, '$1 ganger ').replace(/×/g, ' ganger ').replace(/÷/g, ' delt på ').replace(/(\d)\s*:\s*(?=\d)/g, '$1 delt på ')
      .replace(/(\d)\s*\/\s*(\d)/g, '$1 delt på $2')
      .replace(/(\d)\s*[-−–]\s*(?=\d)/g, '$1 minus ').replace(/(^|[\s(=])[-−–](?=\d)/g, '$1minus ').replace(/\s[-−–]\s/g, ' minus ')
      .replace(/\+/g, ' pluss ').replace(/=/g, ' er lik ').replace(/%/g, ' prosent ').replace(/\^2|²/g, ' i andre ').replace(/\^3|³/g, ' i tredje ')
      .replace(/°/g, ' grader ').replace(/[()\[\]{}]/g, ', ').replace(/\.{2,}/g, '.').replace(/[_*#~|\\]/g, ' ');
    return s.replace(/\s+/g, ' ').replace(/\s+([,.!?])/g, '$1').trim();
  };

  // ---- babbel (reserve) ----
  function babble(text, pr) {
    const A = TR.Audio; if (!A) return;
    try {
      if (!A.ctx) A.init(); const C = A.ctx; if (!C) return; if (C.state === 'suspended') C.resume();
      const g = C.createGain(); g.gain.value = 0.5 * V.volume; g.connect(C.destination);
      const dur = clamp(text.length * 0.045, 0.3, 2.5), base = 220 * pr.pitch, step = 0.11 / pr.rate, h = hash(text);
      const n = Math.max(1, Math.floor(dur / step)), t0 = C.currentTime + 0.02;
      for (let i = 0; i < n; i++) {
        const t = t0 + i * step, r = ((h >>> (i % 24)) & 7) / 7, o = C.createOscillator(), e = C.createGain(), f = C.createBiquadFilter();
        o.type = pr.pitch < 0.9 ? 'sawtooth' : 'triangle'; o.frequency.setValueAtTime(base * (0.85 + r * 0.5), t); o.frequency.linearRampToValueAtTime(base * (0.8 + ((r * 7 + i) % 5) * 0.12), t + step * 0.8);
        f.type = 'bandpass'; f.frequency.value = 500 + r * 1200; f.Q.value = 1.5;
        e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(0.5, t + 0.015); e.gain.exponentialRampToValueAtTime(0.0001, t + step * 0.85);
        o.connect(f); f.connect(e); e.connect(g); o.start(t); o.stop(t + step);
      }
      clearTimeout(babbleTimer); babbleTimer = setTimeout(() => { try { g.disconnect(); } catch (e) { } }, (dur + 0.5) * 1000);
      V._babbleGain = g;
    } catch (e) { }
  }

  V.stop = () => {
    cur = null; clearTimeout(babbleTimer);
    try { if (V._babbleGain) { V._babbleGain.gain.value = 0; V._babbleGain = null; } } catch (e) { }
    try { if (SS) SS.cancel(); } catch (e) { }
    try { if (curAudio) { const a = curAudio; curAudio = null; a.onended = a.onerror = null; a.pause(); a.currentTime = 0; } } catch (e) { }
  };
  V.speak = (text, speaker) => {
    try {
      V.stop();
      const S = TR.Save && TR.Save.settings; if (S) { V.enabled = S.voice !== false; V.volume = S.voiceVol == null ? 1 : S.voiceVol; if (S.muted) return; }
      if (!V.enabled || V.volume <= 0) return;
      // ferdiglagde nevrale lydfiler (audio/voice, js/voice-manifest.js) for statiske replikker
      const file = TR.VoiceManifest && TR.VoiceManifest[V.key(speaker, text)];
      if (file) {
        try {
          const a = new Audio(file); a.volume = clamp(V.volume, 0, 1); curAudio = a; V.lastSpoken = { text: String(text), speaker, file };
          const fb = () => { if (curAudio === a) { curAudio = null; speakSynth(text, speaker); } };
          a.onerror = fb; const pr = a.play(); if (pr && pr.catch) pr.catch(fb); return;
        } catch (e) { curAudio = null; }
      }
      speakSynth(text, speaker);
    } catch (e) { }
  };
  function speakSynth(text, speaker) {
    try {
      const t = V.normalize(text); if (!t) return;
      const pr = V.profile(speaker); V.lastSpoken = { text: t, speaker, profile: pr };
      const vo = SS && UT ? pickVoice(pr, speaker) : null;
      if (!vo) { babble(t, pr); return; }
      const u = new UT(t); u.voice = vo; u.lang = vo.lang; u.pitch = clamp(1 + (pr.pitch - 1) * (/natural|online/i.test(vo.name) ? 0.3 : 0.5), 0.7, 1.4); u.rate = clamp(pr.rate, 0.8, 1.2); u.volume = clamp(V.volume, 0, 1);
      u.onerror = () => { }; cur = u; SS.speak(u);
    } catch (e) { }
  }
})();
