// Rückübersetzung zur Kontrolle: Alle englischen und italienischen Texte werden mit Google Translate
// zurück ins Deutsche übersetzt und neben das deutsche Original gestellt. So fallen Verwechslungen auf
// (z. B. ein falsches Wort, das zwar gut klingt, aber etwas anderes bedeutet).
//
// Aufruf:  node tools/i18n-backtranslate.js [ausgabe.md]
// Braucht Internet. Schickt nur die Spieltexte an translate.googleapis.com.

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tools', 'i18n-backtranslation.md');

const ctx = {};
vm.createContext(ctx);
for (const l of ['de', 'en', 'it']) vm.runInContext(fs.readFileSync(path.join(ROOT, `js/lang/${l}.js`), 'utf8'), ctx);
const PACKS = ctx.LANG_PACKS;

function flatten(obj, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') out[key] = v;
    else if (v && typeof v === 'object') flatten(v, key, out);
  }
  return out;
}

const SKIP = /^(label|locale|suffixes\.)/;
const clean = s => s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

const PAUSE_MS = 1500;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function translate(text, from) {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${from}&tl=de&dt=t&q=${encodeURIComponent(text)}`;
  for (let attempt = 0; attempt < 5; attempt++) {
    await sleep(PAUSE_MS); // nicht zu schnell hintereinander – sonst sperrt der Dienst kurz (HTTP 429)
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      return data[0].map(seg => seg[0]).join('');
    }
    await sleep(20000 * (attempt + 1));
  }
  throw new Error(`Übersetzung fehlgeschlagen: ${text.slice(0, 40)}`);
}

// Mehrere Texte in einer Anfrage (eine Zeile pro Text); passt die Zeilenzahl nicht, einzeln nachfragen
async function translateAll(texts, from) {
  const out = [];
  const BATCH = 15;
  for (let i = 0; i < texts.length; i += BATCH) {
    const chunk = texts.slice(i, i + BATCH);
    const joined = await translate(chunk.join('\n'), from);
    let lines = joined.split('\n').map(s => s.trim());
    if (lines.length !== chunk.length) {
      lines = [];
      for (const t of chunk) lines.push(await translate(t, from));
    }
    out.push(...lines);
    process.stdout.write(`\r${from}: ${Math.min(i + BATCH, texts.length)}/${texts.length}`);
  }
  process.stdout.write('\n');
  return out;
}

// Grobe Ähnlichkeit (gemeinsame Wörter) – niedrige Werte zuerst anschauen
function similarity(a, b) {
  const words = s => new Set(s.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(w => w.length > 2));
  const A = words(a), B = words(b);
  if (!A.size || !B.size) return 1;
  let common = 0;
  for (const w of A) if (B.has(w)) common++;
  return common / Math.max(A.size, B.size);
}

(async () => {
  const de = flatten(PACKS.de);
  const keys = Object.keys(de).filter(k => !SKIP.test(k));
  const result = { en: {}, it: {} };
  for (const lang of ['en', 'it']) {
    const tr = flatten(PACKS[lang]);
    const texts = keys.map(k => clean(tr[k]));
    const back = await translateAll(texts, lang);
    keys.forEach((k, i) => { result[lang][k] = { text: texts[i], back: back[i] }; });
  }

  const rows = keys.map(k => ({
    key: k,
    de: clean(de[k]),
    en: result.en[k],
    it: result.it[k],
    score: Math.min(similarity(clean(de[k]), result.en[k].back), similarity(clean(de[k]), result.it[k].back)),
  }));
  rows.sort((a, b) => a.score - b.score);

  const esc = s => s.replace(/\|/g, '\\|');
  let md = `# Rückübersetzung (EN/IT → DE)\n\nErstellt mit Google Translate. Sortiert nach Ähnlichkeit zum deutschen Original (niedrig = genauer prüfen).\n\n`;
  for (const r of rows) {
    md += `### ${r.key}  (${Math.round(r.score * 100)} %)\n`;
    md += `- **DE:** ${esc(r.de)}\n- **EN:** ${esc(r.en.text)}\n  - → ${esc(r.en.back)}\n- **IT:** ${esc(r.it.text)}\n  - → ${esc(r.it.back)}\n\n`;
  }
  fs.writeFileSync(OUT, md);
  console.log(`Bericht: ${OUT} (${rows.length} Texte)`);
})();
