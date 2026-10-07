// Mehrsprachigkeit: Deutsch, Englisch, Italienisch.
// Die Texte stehen in js/lang/*.js (dort trägt sich jede Sprache in LANG_PACKS ein).
// Fehlt in einer Sprache ein Text, wird der deutsche genommen (tools/i18n-check.js findet solche Lücken).
// Sprachwechsel = Seite neu laden, damit alle Namen (auch die zusammengesetzten Upgrades) neu aufgebaut werden.

const LANGS = ['de', 'en', 'it'];
const LANG_KEY = 'gymclicker-lang';

function detectLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (LANGS.includes(saved)) return saved;
  } catch (e) { /* kein Speicher → automatisch erkennen */ }
  if (typeof navigator === 'undefined' || !navigator.language) return 'de';
  const nav = navigator.language.slice(0, 2).toLowerCase();
  return LANGS.includes(nav) ? nav : 'en';
}

// Objekte werden zusammengeführt, alles andere (Texte, Listen) ersetzt
function mergePack(base, over) {
  const out = { ...base };
  for (const [k, v] of Object.entries(over || {})) {
    const isObj = v && typeof v === 'object' && !Array.isArray(v);
    out[k] = isObj && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) ? mergePack(base[k], v) : v;
  }
  return out;
}

const LANG = detectLang();
const TX = mergePack(LANG_PACKS.de, LANG_PACKS[LANG]);

// t('key', { name: 'x' }) → Text mit eingesetzten Platzhaltern {name}
function t(key, params = {}) {
  const s = TX.ui[key];
  if (s == null) return key;
  return s.replace(/\{(\w+)\}/g, (m, k) => (k in params ? params[k] : m));
}

// Einzahl/Mehrzahl: tn(1, 'trophy') → "1 Trophäe", tn(5, 'trophy') → "5 Trophäen"
function tn(n, key, params = {}) {
  return t(n === 1 ? `${key}_one` : `${key}_other`, { n: fmt(n), ...params });
}

// [name, beschreibung] aus einem Bereich des Sprachpakets auf die Spieldaten übertragen
function applyTexts(list, section) {
  for (const item of list) {
    const entry = TX[section][item.id];
    if (!entry) continue;
    item.name = entry[0];
    item.desc = entry[1];
  }
}

// Feste Texte in index.html: data-i18n (Text), data-i18n-title, data-i18n-aria
function applyStaticTexts() {
  document.documentElement.lang = LANG;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); });
  document.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
}

function setLanguage(code) {
  if (!LANGS.includes(code) || code === LANG) return;
  try { localStorage.setItem(LANG_KEY, code); } catch (e) { /* egal */ }
  saveGame();
  location.reload();
}
