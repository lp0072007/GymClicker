// Prüft die Sprachpakete (js/lang/*.js) gegen Deutsch als Vorlage:
// - fehlt ein Text / gibt es einen zu viel?
// - stimmen die Platzhalter {…} und HTML-Tags überein?
// - sind Listen (Sprüche, Stufen-Namen, Wettkämpfe) gleich lang?
// - sind in Englisch/Italienisch noch deutsche Wörter oder Umlaute übrig?
// - werden die Spielbegriffe überall gleich übersetzt (Glossar)?
// - kommt jedes Gebäude, Upgrade, Skill … aus data.js auch im Sprachpaket vor?
//
// Aufruf:  node tools/i18n-check.js

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const LANGS = ['de', 'en', 'it'];

const ctx = { console };
vm.createContext(ctx);
for (const l of LANGS) vm.runInContext(fs.readFileSync(path.join(ROOT, `js/lang/${l}.js`), 'utf8'), ctx);
const PACKS = ctx.LANG_PACKS;

let problems = 0;
const report = (lang, where, msg) => { problems++; console.log(`  [${lang}] ${where}: ${msg}`); };

const placeholders = s => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',');
const tags = s => [...s.matchAll(/<\/?(\w+)/g)].map(m => m[0]).sort().join(',');

// Alle Texte eines Pakets als flache Liste: "ui.key", "buildings.partner.0", …
function flatten(obj, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'string') out[key] = v;
    else if (Array.isArray(v) || (v && typeof v === 'object')) flatten(v, key, out);
  }
  return out;
}

const de = flatten(PACKS.de);

// Deutsche Wörter, die in EN/IT nicht vorkommen sollten (ganze Wörter)
const GERMAN_WORDS = ['und', 'der', 'die', 'das', 'nicht', 'mit', 'für', 'ist', 'auf', 'noch', 'alle', 'dein', 'deine',
  'Gebäude', 'Trophäe', 'Trophäen', 'Erfahrung', 'Wiedergeburt', 'Klicks', 'Wiederholungen', 'Runde', 'Sekunden',
  'kaufen', 'gekauft', 'Stufe', 'Muskeln', 'Spielstand', 'Einstellungen', 'Weiter', 'Zurück'];
// Ausnahmen: Eigennamen/Fachbegriffe, die absichtlich in allen Sprachen gleich sind
const ALLOWED = ['Skip Leg Day', 'Leg Day Lover', 'Mr. Olympia', 'GymClicker', 'noPainNoGain', 'Schrödinger'];

// Spielbegriffe: Wenn der deutsche Text das Wort enthält, muss die Übersetzung den Begriff enthalten
const GLOSSARY = {
  'Trophäe': { en: /troph/i, it: /trofe/i },
  'Erfahrung': { en: /experience|⭐/i, it: /esperienza|⭐/i },
  'Wiedergeburt': { en: /rebirth/i, it: /rinascit/i },
  'Skill-Tree': { en: /skill tree/i, it: /albero delle abilità|abilità/i },
  'Kraft-Level': { en: /strength level/i, it: /livello di forza/i },
  'Pre-Workout': { en: /pre-workout/i, it: /pre-workout/i },
  'Proteinriegel': { en: /protein bar/i, it: /barrett/i },
  'Wettkampf': { en: /competition|compet/i, it: /competizion/i },
};

for (const lang of LANGS.filter(l => l !== 'de')) {
  console.log(`\n=== ${PACKS[lang].label} (${lang}) ===`);
  const tr = flatten(PACKS[lang]);

  for (const key of Object.keys(de)) {
    if (!(key in tr)) { report(lang, key, 'fehlt'); continue; }
    const a = de[key], b = tr[key];
    if (!b.trim()) report(lang, key, 'ist leer');
    if (placeholders(a) !== placeholders(b)) report(lang, key, `Platzhalter {${placeholders(a)}} ≠ {${placeholders(b)}}`);
    if (tags(a) !== tags(b)) report(lang, key, `HTML-Tags ${tags(a)} ≠ ${tags(b)}`);
    if (key.startsWith('suffixes') || key === 'locale' || key === 'label') continue;

    let check = b;
    for (const ok of ALLOWED) check = check.split(ok).join('');
    if (/[äöüßÄÖÜ]/.test(check)) report(lang, key, `Umlaut/ß im Text: "${b}"`);
    for (const w of GERMAN_WORDS) {
      if (new RegExp(`(^|[^\\p{L}])${w}([^\\p{L}]|$)`, 'u').test(check)) report(lang, key, `deutsches Wort "${w}": "${b}"`);
    }
    for (const [term, re] of Object.entries(GLOSSARY)) {
      if (a.includes(term) && !re[lang].test(b)) report(lang, key, `Begriff „${term}“ nicht einheitlich übersetzt: "${b}"`);
    }
  }
  for (const key of Object.keys(tr)) if (!(key in de)) report(lang, key, 'gibt es im Deutschen nicht');
}

// Listen gleich lang?
for (const lang of LANGS) {
  const p = PACKS[lang];
  if (p.suffixes.length !== PACKS.de.suffixes.length) report(lang, 'suffixes', 'falsche Anzahl');
  if (p.tierNames.length !== PACKS.de.tierNames.length) report(lang, 'tierNames', 'falsche Anzahl');
  if (p.comps.length !== PACKS.de.comps.length) report(lang, 'comps', 'falsche Anzahl');
}

// Jeder Eintrag aus data.js hat einen Text?
const game = { console, globalThis: null };
vm.createContext(game);
game.globalThis = game;
game.LANG_PACKS = PACKS;
game.localStorage = { getItem: () => 'de', setItem() {} };
for (const f of ['js/i18n.js', 'js/format.js', 'js/data.js', 'js/character.js']) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), game, { filename: f });
}
const sections = { BUILDINGS: 'buildings', TROPHY_UPGRADES: 'trophyUpgrades', GYM_THEMES: 'themes', SKILLS: 'skills', ACHIEVEMENTS: 'achievements' };
for (const [list, section] of Object.entries(sections)) {
  const ids = vm.runInContext(`${list}.map(x => x.id)`, game);
  for (const lang of LANGS) for (const id of ids) if (!PACKS[lang][section][id]) report(lang, `${section}.${id}`, 'fehlt für ein Element aus data.js');
}
const upgradeIds = vm.runInContext(`UPGRADES.filter(u => !u.id.startsWith('b_') && !u.id.startsWith('syn_')).map(u => u.id)`, game);
const synIds = vm.runInContext(`SYNERGIES.map(s => s.id)`, game);
const buildingIds = vm.runInContext(`BUILDINGS.map(b => b.id)`, game);
const exerciseIds = vm.runInContext(`Object.keys(EXERCISES)`, game);
for (const lang of LANGS) {
  for (const id of upgradeIds) if (!PACKS[lang].upgrades[id]) report(lang, `upgrades.${id}`, 'fehlt');
  for (const id of synIds) if (!PACKS[lang].synergies[id]) report(lang, `synergies.${id}`, 'fehlt');
  for (const id of buildingIds) if (!PACKS[lang].bubbles[id]) report(lang, `bubbles.${id}`, 'keine Sprüche');
  for (const id of exerciseIds) if (!PACKS[lang].exercises[id]) report(lang, `exercises.${id}`, 'fehlt');
}

// Werden alle ui-Texte im Code auch benutzt? (findet Tippfehler bei t('…'))
const code = ['js/ui.js', 'js/minigames.js', 'js/game.js', 'js/main.js', 'js/state.js', 'js/data.js', 'js/i18n.js', 'index.html']
  .map(f => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^\s*\/\/.*$/gm, '')).join('\n'); // ohne Kommentarzeilen
const used = new Set([
  ...[...code.matchAll(/\bt\('(\w+)'/g)].map(m => m[1]),
  ...[...code.matchAll(/tn\([^,]+,\s*'(\w+)'/g)].flatMap(m => [`${m[1]}_one`, `${m[1]}_other`]),
  ...[...code.matchAll(/data-i18n(?:-title|-aria)?="(\w+)"/g)].map(m => m[1]),
  ...[...code.matchAll(/text: '(\w+)'/g)].map(m => m[1]),
  ...[...code.matchAll(/button: '(\w+)'/g)].map(m => m[1]),
  ...[...code.matchAll(/\['(st[A-Z]\w+)',/g)].map(m => m[1]),
  ...[...code.matchAll(/'(li[A-Z]\w+)'/g)].map(m => m[1]),
]);
for (const key of used) if (!(key in PACKS.de.ui)) report('de', `ui.${key}`, 'wird im Code benutzt, fehlt aber im Sprachpaket');
for (const key of Object.keys(PACKS.de.ui)) if (!used.has(key)) report('de', `ui.${key}`, 'wird nirgends benutzt');

console.log(problems ? `\n${problems} Problem(e) gefunden.` : '\n✅ Alle Sprachpakete sind vollständig und konsistent.');
process.exitCode = problems ? 1 : 0;
