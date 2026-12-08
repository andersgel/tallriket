/* Dev-side only (never loaded by the game): pre-generates neural TTS mp3 for static dialog lines.
   Run: see tools/README.md. Uses msedge-tts (Microsoft Edge read-aloud voices). Incremental. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'audio', 'voice');
const FORMAT = 'audio-24khz-48kbitrate-mono-mp3';

// ---- key hash: FNV-1a 32 -> base36 (identical to TR.Voice.key in js/voice.js) ----
function key(speaker, raw) {
  const s = speaker + '|' + raw; let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}

// ---- voice map ----
// Edge read-aloud only offers Pernille (f) and Finn (m) for nb-NO; Iselin exists only in Azure Speech. Bright characters use Pernille with higher pitch/rate.
const PER = 'nb-NO-PernilleNeural', FIN = 'nb-NO-FinnNeural', ISE = PER;
const V = (voice, pitch, rate) => ({ voice, pitch, rate }); // percent
const PROFILES = {
  'Pixel': V(ISE, 12, 8), 'Fortelleren': V(PER, 0, -5), 'Feilregneren': V(FIN, -15, -12),
  'Runestein': V(FIN, -12, -8), 'Smed Tor': V(FIN, -12, -6), 'Bestemor Gunnhild': V(PER, -8, -12),
  'Lillemor': V(ISE, 15, 8), 'Mia': V(PER, 4, 0), 'Kasper': V(FIN, 0, 3), 'Reidar': V(FIN, -5, -3),
  'Slimkongen': V(FIN, -12, -8), 'Gammeleika': V(FIN, -15, -12), 'Klokrabben': V(FIN, -10, -8), 'Frostjuren': V(PER, -8, -8),
  'Sandfaraoen': V(FIN, -12, -8), 'Soppmoren': V(PER, -8, -10), 'Steinkjempen': V(FIN, -15, -12), 'Lavaherren': V(FIN, -12, -10),
  'Pelle': V(FIN, 8, 6)
};
const FEMALE = new Set(['Ylva', 'Marit', 'Sahra', 'Brit', 'Pia', 'Tuva']);
function profile(speaker) {
  const n = speaker.replace(/\s*\(.*\)\s*$/, '').trim();
  if (PROFILES[n]) return PROFILES[n];
  const h = parseInt(key('', n), 36), f = FEMALE.has(n);
  const voice = f ? (h & 1 ? ISE : PER) : FIN, r1 = (h >>> 1) % 9 - 4, r2 = (h >>> 5) % 9 - 4; // -4..+4
  return V(voice, Math.max(-15, Math.min(15, (f ? 4 : -4) + r1)), Math.max(-15, Math.min(10, r2)));
}

// ---- same normalisation as TR.Voice.normalize ({navn} -> Regnevokter) ----
function normalize(text) {
  let s = String(text == null ? '' : text);
  s = s.replace(/<[^>]*>/g, ' ').replace(/\{navn\}/g, 'Regnevokter');
  try { s = s.replace(/[\p{Extended_Pictographic}‍️⃣]/gu, ' '); } catch (e) { }
  s = s.replace(/[«»"“”◈◇✔★☆→←▲▼■□●○•·]/g, ' ')
    .replace(/(\d)\s*[×x*·]\s*(?=\d)/g, '$1 ganger ').replace(/×/g, ' ganger ').replace(/÷/g, ' delt på ').replace(/(\d)\s*:\s*(?=\d)/g, '$1 delt på ')
    .replace(/(\d)\s*\/\s*(\d)/g, '$1 delt på $2')
    .replace(/(\d)\s*[-−–]\s*(?=\d)/g, '$1 minus ').replace(/(^|[\s(=])[-−–](?=\d)/g, '$1minus ').replace(/\s[-−–]\s/g, ' minus ')
    .replace(/\+/g, ' pluss ').replace(/=/g, ' er lik ').replace(/%/g, ' prosent ').replace(/\^2|²/g, ' i andre ').replace(/\^3|³/g, ' i tredje ')
    .replace(/°/g, ' grader ').replace(/[()\[\]{}]/g, ', ').replace(/\.{2,}/g, '.').replace(/[_*#~|\\]/g, ' ');
  return s.replace(/\s+/g, ' ').replace(/\s+([,.!?])/g, '$1').trim();
}

// ---- collect static lines from the game's own source ----
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
function loadTR(file, TR) { const win = { TR }; vm.runInNewContext(read(file), { window: win, document: {}, THREE: {}, console }); return win.TR; }
function block(src, startRe) { const m = startRe.exec(src); if (!m) throw new Error('not found: ' + startRe); return blockAt(src, m.index + m[0].length - 1); }
function blockAt(src, i) { // balanced [...] literal starting at src[i]
  let d = 0, q = null; const st = i;
  for (; i < src.length; i++) {
    const c = src[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; }
    if (c === "'" || c === '"' || c === '`') q = c; else if (c === '[') d++; else if (c === ']' && --d === 0) return src.slice(st, i + 1);
  }
  throw new Error('unbalanced');
}
const entries = new Map(); // key -> {speaker, raw}
const skipped = [];
function add(speaker, raw) {
  if (typeof raw !== 'string' || !raw.trim() || /NaN|undefined|\[object/.test(raw)) { skipped.push([speaker, raw]); return; }
  const k = key(speaker, raw), prev = entries.get(k);
  if (prev && (prev.speaker !== speaker || prev.raw !== raw)) throw new Error('hash collision ' + k);
  entries.set(k, { speaker, raw });
}

const TRc = loadTR('js/core.js', {}); // TR.BIOMES
const BIOMES = TRc.BIOMES;
const BOSS = new Function('return ' + block(read('js/models.js'), /M\.BOSS = \[/))();
const stub = { BIOMES, M: {}, World: {}, Ent: {}, Game: {} };
const NPC = loadTR('js/npc.js', Object.assign({}, stub));
const Objs = NPC.Objs;

// hub NPCs: lines(G) for several G; keep only lines that don't depend on runtime numbers
const gen = (r) => ({ name: '{navn}', restored: r, tables: {}, talked: {} });
Objs.HUB_NPC.forEach((d) => {
  const base = new Set([...d.lines(gen(0)), ...d.lines(gen(8))]);
  base.forEach(l => add(d.name, l));
  d.lines(gen(3)).forEach(l => { if (!base.has(l)) skipped.push([d.name, l]); });
});
// camp NPCs
Objs.CAMP_NPC.forEach((d, k) => {
  const who = d[0] + ' (leirvakt)';
  add(who, 'Velkommen til leiren i ' + BIOMES[k].name + '!'); add(who, d[1]);
  add(who, 'Nødknappen ved bordet kaller sammen et møte. Kanskje en av blobbene regner feil?');
});
// runestones
Object.keys(Objs.LORE).forEach(k => Objs.LORE[k].forEach(t => add('Runestein', t)));
// story beats (Fortelleren) + barrier-unlock lines
const mainSrc = read('js/main.js');
const STORY = new Function('return ' + block(mainSrc, /const STORY = \[/))();
STORY.forEach(ls => ls.forEach(l => add('Fortelleren', l)));
[[2, 3], [4, 5], [6, 7]].forEach(p => add('Fortelleren', 'Krystallbarrierene mot ' + p.map(i => BIOMES[i].name).join(' og ') + ' smuldrer! Nye områder er åpne.'));
// literal HUD.dialog({name:'X'}, [..]) arrays in main.js (Pixel, Feilregneren, ...)
{
  const re = /HUD\.dialog\(\{ name: '([^']+)'[^}]*\}, \[/g; let m;
  while ((m = re.exec(mainSrc))) {
    const arr = blockAt(mainSrc, re.lastIndex - 1);
    for (let k = 0; k < 8; k++) {
      let lines; try { lines = new Function('G', 'M', 'k', 'return ' + arr)({ name: '{navn}', restored: NaN }, { BOSS }, k); } catch (e) { break; }
      lines.forEach(l => add(m[1], l));
    }
  }
}
add('Pixel', 'Hei, jeg er Pixel!'); // settings voice-volume sample

// ---- synthesis ----
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const pct = (n) => (n >= 0 ? '+' : '') + n + '%';
async function main() {
  if (process.argv.includes('--list')) { entries.forEach((e, k) => console.log(k, e.speaker, '|', e.raw)); console.log(entries.size + ' lines'); return; }
  fs.mkdirSync(OUT, { recursive: true });
  let MsEdgeTTS; for (const p of [process.env.TTSGEN_DIR && path.join(process.env.TTSGEN_DIR, 'node_modules', 'msedge-tts'), 'msedge-tts', 'C:/Users/Public/ttsgen/node_modules/msedge-tts']) { if (!p) continue; try { MsEdgeTTS = require(p).MsEdgeTTS; break; } catch (e) { } }
  const todo = [], manifest = {}, stats = {};
  for (const [k, e] of entries) { const f = path.join(OUT, k + '.mp3'); const p = profile(e.speaker); e.p = p; e.text = normalize(e.raw); e.file = f; (stats[e.speaker] = stats[e.speaker] || { n: 0, made: 0, voice: p.voice.replace(/nb-NO-|Neural/g, '') }).n++; if (!fs.existsSync(f) || fs.statSync(f).size === 0) todo.push([k, e]); }
  const byVoice = {}; todo.forEach(([k, e]) => (byVoice[e.p.voice] = byVoice[e.p.voice] || []).push([k, e]));
  let failed = 0;
  for (const voice of Object.keys(byVoice)) {
    let tts = null;
    for (const [k, e] of byVoice[voice]) {
      let ok = false;
      for (let a = 0; a < 6 && !ok; a++) {
        try {
          if (!tts) { tts = new MsEdgeTTS(); await tts.setMetadata(voice, FORMAT); }
          const { audioStream } = tts.toStream(esc(e.text), { pitch: pct(e.p.pitch), rate: pct(e.p.rate) });
          const bufs = []; await new Promise((res, rej) => { audioStream.on('data', d => bufs.push(d)); audioStream.on('close', res); audioStream.on('error', rej); });
          const buf = Buffer.concat(bufs); if (buf.length < 500) throw new Error('empty audio');
          fs.writeFileSync(e.file, buf); stats[e.speaker].made++; ok = true;
        } catch (err) { tts = null; if (a === 5) console.error('FAIL', k, e.speaker, err.message); else await new Promise(r => setTimeout(r, 1500 * (a + 1))); } // fresh connection after any error
      }
      if (!ok) failed++;
    }
  }
  let total = 0;
  for (const [k, e] of entries) if (fs.existsSync(e.file) && fs.statSync(e.file).size > 0) { manifest[k] = 'audio/voice/' + k + '.mp3'; total += fs.statSync(e.file).size; }
  const lines = Object.keys(manifest).sort().map(k => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(manifest[k]));
  fs.writeFileSync(path.join(ROOT, 'js', 'voice-manifest.js'), '/* Generert av tools/gen-voices.js - ikke rediger for hand */\nwindow.TR = window.TR || {};\nTR.VoiceManifest = {\n' + lines.join(',\n') + '\n};\n');
  console.log('speaker'.padEnd(26) + 'voice'.padEnd(10) + 'lines  new');
  Object.keys(stats).sort().forEach(s => console.log(s.padEnd(26) + stats[s].voice.padEnd(10) + String(stats[s].n).padStart(5) + String(stats[s].made).padStart(5)));
  console.log('total lines ' + entries.size + ', generated now ' + todo.length + ', failed ' + failed + ', size ' + (total / 1048576).toFixed(2) + ' MB, manifest entries ' + Object.keys(manifest).length);
  if (skipped.length) { console.log('skipped (dynamic, fallback):'); [...new Set(skipped.map(s => s[0] + ': ' + s[1]))].forEach(s => console.log('  ' + s)); }
  if (failed) process.exit(1);
}
main().catch(e => { console.error(e); process.exit(1); });
