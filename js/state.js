// Spielstand: Standardwerte, Speichern/Laden im localStorage, Export/Import.

const SAVE_KEY = 'gymclicker-save-v1';

function defaultState() {
  return {
    version: 1,
    gains: 0,
    runEarned: 0,        // in dieser Runde verdient (seit der letzten Wiedergeburt)
    allTimeEarned: 0,    // insgesamt verdient – bestimmt die Trophäen
    runClicks: 0,
    allTimeClicks: 0,
    strengthClicks: 0,   // bestimmt das Kraft-Level (Powerlifter/Cardio zählen anders)
    clickEarned: 0,
    buildings: Object.fromEntries(BUILDINGS.map(b => [b.id, 0])),
    upgrades: [],
    trophies: 0,         // nicht ausgegebene Trophäen
    trophiesClaimed: 0,  // durch Wiedergeburt erhaltene Trophäen (gesamt)
    trophiesWon: 0,      // durch Wettkämpfe gewonnene Trophäen (gesamt)
    trophyUpgrades: [],
    skills: [],          // Skill-Tree – bleibt bis zur nächsten Wiedergeburt
    themes: ['classic'], // gekaufte Gym-Hintergründe
    theme: 'classic',    // aktiver Gym-Hintergrund
    achievements: [],
    prestigeCount: 0,    // Wiedergeburten mit Trophäen-Gewinn
    rebirths: 0,         // alle Wiedergeburten
    experience: 0,       // ⭐ Erfahrung zum Ausgeben (Skill-Tree)
    experienceTotal: 0,  // ⭐ je verdiente Erfahrung – je Punkt dauerhaft +1 % Gains
    xpMilestonesRun: 0,  // wie viele ⭐-Ziele in dieser Runde schon erreicht sind
    xpRunBase: 1e6,      // erstes ⭐-Ziel dieser Runde (wächst mit den Trophäen)
    rebirthPending: false, // gerade im Einkaufs-Schritt der Wiedergeburt
    skillTreeV: 2,       // 2 = Skill-Tree als Hantel (ältere Spielstände bekommen ihre ⭐ zurück)
    tutorialStep: 0,     // aktueller Tutorial-Schritt (TUTORIAL_DONE = fertig oder übersprungen)
    tutorialFinished: false, // Tutorial bis zum Ende gemacht (für den Erfolg)
    playTime: 0,
    runTime: 0,
    goldenClicks: 0,
    preworkoutClicks: 0,
    pointlessRebirths: 0,
    competitionsWon: 0,
    competitionsLost: 0,
    competitionTimer: 20 * 60,
    eventTimer: 4 * 60,      // bis zum nächsten Mini-Event (Rhythmus-Satz / Max-Versuch)
    lastEventType: 'max',    // abwechselnd – das erste Event ist ein Rhythmus-Satz
    rhythmClean: 0,          // Rhythmus-Sätze ganz ohne Fehler
    maxRecords: 0,           // Max-Versuche mit allen drei Versuchen geschafft
    buyAmount: 1,
    createdAt: Date.now(),
    lastSave: Date.now(),
  };
}

let state = defaultState();

// Meldungen aus dem Laden (z. B. Umstellungen), die nach dem Start angezeigt werden
const pendingNotices = [];

// Kosten im alten Skill-Tree: Stufe 1 = 2, Stufe 2 (ids mit "2" am Ende) = 5
const OLD_SKILL_COST = id => /2$/.test(id) ? 5 : 2;

// Fügt einen geladenen Spielstand in die Standardwerte ein,
// damit neue Felder aus späteren Versionen nicht fehlen.
// Ein geladener oder importierter Spielstand kommt von außen (Import-Textfeld, bearbeiteter Speicher)
// und wird deshalb streng geprüft: Jeder Wert muss den Typ des Standardwerts haben, Zahlen müssen
// endlich und ≥ 0 sein, Listen dürfen nur bekannte IDs enthalten. Alles andere fällt auf den Standard
// zurück. So kann ein manipulierter Spielstand weder das Spiel kaputt machen noch Code einschleusen.
const isCount = v => typeof v === 'number' && isFinite(v) && v >= 0;
const MAX_LIST = 500;

function cleanIdList(list, known) {
  if (!Array.isArray(list)) return [];
  return [...new Set(list.filter(id => typeof id === 'string' && known.has(id)))].slice(0, MAX_LIST);
}

function sanitizeSave(data) {
  const def = defaultState();
  const out = {};
  for (const [key, val] of Object.entries(def)) {
    if (!(key in data)) continue;
    const v = data[key];
    if (typeof val === 'number') { if (isCount(v)) out[key] = v; }
    else if (typeof val === 'boolean') { if (typeof v === 'boolean') out[key] = v; }
    else if (typeof val === 'string') { if (typeof v === 'string' && v.length <= 40) out[key] = v; }
  }
  const ids = list => new Set(list.map(x => x.id));
  if ('upgrades' in data) out.upgrades = cleanIdList(data.upgrades, ids(UPGRADES));
  if ('trophyUpgrades' in data) out.trophyUpgrades = cleanIdList(data.trophyUpgrades, ids(TROPHY_UPGRADES));
  if ('skills' in data) out.skills = cleanIdList(data.skills, new Set([...ids(SKILLS), ...OLD_SKILL_IDS]));
  if ('achievements' in data) out.achievements = cleanIdList(data.achievements, ids(ACHIEVEMENTS));
  if ('themes' in data) out.themes = cleanIdList(data.themes, ids(GYM_THEMES));
  if (!(out.themes || []).includes('classic')) out.themes = ['classic', ...(out.themes || [])];
  if (out.theme && !out.themes.includes(out.theme)) delete out.theme;
  if ('lastEventType' in out && !['rhythm', 'max'].includes(out.lastEventType)) delete out.lastEventType;
  // Kaufmenge: 1, 10, 100 oder 'max'
  if ([1, 10, 100, 'max'].includes(data.buyAmount)) out.buyAmount = data.buyAmount; else delete out.buyAmount;
  out.buildings = {};
  if (data.buildings && typeof data.buildings === 'object') {
    for (const b of BUILDINGS) if (isCount(data.buildings[b.id])) out.buildings[b.id] = Math.floor(data.buildings[b.id]);
  }
  return out;
}

// Skill-IDs aus dem alten Skill-Tree (vor der Hantel) – nur damit alte Spielstände ihre ⭐ zurückbekommen
const OLD_SKILL_IDS = ['legs_skip', 'legs_love', 'legs_skip2', 'legs_love2', 'diet_bulk', 'diet_cut', 'diet_bulk2', 'diet_cut2',
  'style_power', 'style_cardio', 'style_power2', 'style_cardio2'];

function mergeSave(raw) {
  const data = sanitizeSave(raw);
  const s = defaultState();
  for (const key of Object.keys(s)) {
    if (key in data) s[key] = data[key];
  }
  s.buildings = { ...defaultState().buildings, ...data.buildings };
  if (!('strengthClicks' in data)) s.strengthClicks = s.allTimeClicks; // alte Spielstände
  if (!('rebirths' in data)) s.rebirths = s.prestigeCount;
  if (!('xpRunBase' in data)) s.xpRunBase = 1e6 * (1 + s.trophiesClaimed + s.trophiesWon);
  // Wer schon gespielt hat, bekommt das Tutorial nicht mehr automatisch
  if (!('tutorialStep' in data)) s.tutorialStep = (data.allTimeClicks || 0) > 50 ? TUTORIAL_DONE : 0;
  // Früher hat der Skill-Tree Trophäen gekostet → die bekommt man zurück, der Baum startet leer
  if (!('experienceTotal' in data)) {
    s.experienceTotal = s.experience;
    s.trophies += s.skills.reduce((sum, id) => sum + OLD_SKILL_COST(id), 0);
    s.skills = [];
  }
  // Alter Skill-Tree (Äste mit Entweder-oder) → neuer Hantel-Baum: alle ⭐ zurück, Baum startet leer
  if (!('skillTreeV' in data) && s.skills.length) {
    const refund = s.skills.reduce((sum, id) => sum + OLD_SKILL_COST(id), 0);
    s.experience += refund;
    s.skills = [];
    pendingNotices.push(t('treeRefund', { n: fmt(refund) }));
  }
  s.skillTreeV = 2;
  return s;
}

function saveGame() {
  state.lastSave = Date.now();
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    return true;
  } catch (e) {
    console.warn('Speichern fehlgeschlagen', e);
    return false;
  }
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    state = mergeSave(JSON.parse(raw));
    return true;
  } catch (e) {
    console.warn('Laden fehlgeschlagen', e);
    return false;
  }
}

function exportSave() {
  return btoa(unescape(encodeURIComponent(JSON.stringify(state))));
}

const MAX_IMPORT_LENGTH = 200000; // ein normaler Spielstand hat ein paar KB

function importSave(text) {
  if (typeof text !== 'string' || text.length > MAX_IMPORT_LENGTH) throw new Error('Spielstand zu groß');
  const data = JSON.parse(decodeURIComponent(escape(atob(text.trim()))));
  if (typeof data !== 'object' || data === null || Array.isArray(data) || data.version == null) {
    throw new Error('Kein gültiger GymClicker-Spielstand');
  }
  state = mergeSave(data);
}

function wipeSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* egal */ }
  state = defaultState();
}
