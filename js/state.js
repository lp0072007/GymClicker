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
    playTime: 0,
    runTime: 0,
    goldenClicks: 0,
    preworkoutClicks: 0,
    pointlessRebirths: 0,
    competitionsWon: 0,
    competitionsLost: 0,
    competitionTimer: 20 * 60,
    buyAmount: 1,
    createdAt: Date.now(),
    lastSave: Date.now(),
  };
}

let state = defaultState();

// Fügt einen geladenen Spielstand in die Standardwerte ein,
// damit neue Felder aus späteren Versionen nicht fehlen.
function mergeSave(data) {
  const s = defaultState();
  for (const key of Object.keys(s)) {
    if (key in data) s[key] = data[key];
  }
  s.buildings = { ...defaultState().buildings, ...(data.buildings || {}) };
  if (!('strengthClicks' in data)) s.strengthClicks = s.allTimeClicks; // alte Spielstände
  if (!('rebirths' in data)) s.rebirths = s.prestigeCount;
  if (!('xpRunBase' in data)) s.xpRunBase = 1e6 * (1 + s.trophiesClaimed + s.trophiesWon);
  // Früher hat der Skill-Tree Trophäen gekostet → die bekommt man zurück, der Baum startet leer
  if (!('experienceTotal' in data)) {
    s.experienceTotal = s.experience;
    s.trophies += s.skills.reduce((sum, id) => sum + (SKILL_MAP[id] ? SKILL_MAP[id].cost : 0), 0);
    s.skills = [];
  }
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

function importSave(text) {
  const data = JSON.parse(decodeURIComponent(escape(atob(text.trim()))));
  if (typeof data !== 'object' || data === null || data.version == null) {
    throw new Error('Kein gültiger GymClicker-Spielstand');
  }
  state = mergeSave(data);
}

function wipeSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* egal */ }
  state = defaultState();
}
