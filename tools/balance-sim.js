// Balancing-Simulation: spielt GymClicker mit den echten Spieldateien automatisch durch
// und misst, wann man welche Meilensteine erreicht.
//
// Aufruf:  node tools/balance-sim.js
//
// Der simulierte Spieler:
// - klickt mit fester Geschwindigkeit (Klicks pro Sekunde je Szenario)
// - kauft immer das, was sich am schnellsten lohnt (Wartezeit + Amortisation)
// - klickt jeden goldenen Riegel an und tritt bei jedem Wettkampf an
// - macht eine Wiedergeburt, sobald sie seine Trophäen verdoppelt
// - gibt Trophäen nach einem festen Plan im Trophäen-Shop aus und ⭐ im Skill-Tree (von der Mitte nach außen)

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const FILES = ['js/lang/de.js', 'js/i18n.js', 'js/format.js', 'js/data.js', 'js/state.js', 'js/character.js', 'js/game.js'];

const SCENARIOS = [
  {
    name: 'Aktiv (5 Klicks/s)',
    cps: 5,
    plan: ['memory', 'talent', 'regular', 'network', 'discipline', 'lucky', 'veteran', 'legacy',
           'coach', 'caffeine', 'sponsor', 'franchise', 'mentor', 'hibernate', 'immortal',
           'core', 'grip', 'spotter', 'focus', 'style_power', 'legs_skip', 'legs_skip2', 'style_power2', 'diet_bulk',
           'ego', 'goldenera', 'diet_bulk2', 'routine', 'recovery', 'superset', 'style_cardio', 'diet_cut', 'legs_love',
           'legs_love2', 'diet_cut2', 'style_cardio2', 'hiit', 'mealplan'],
  },
  {
    name: 'Entspannt (1 Klick/s)',
    cps: 1,
    plan: ['memory', 'regular', 'network', 'talent', 'discipline', 'lucky', 'veteran', 'legacy',
           'coach', 'caffeine', 'sponsor', 'franchise', 'mentor', 'hibernate', 'immortal',
           'core', 'routine', 'recovery', 'superset', 'style_cardio', 'legs_love', 'diet_cut', 'legs_love2',
           'style_cardio2', 'diet_cut2', 'hiit', 'mealplan', 'grip', 'spotter', 'focus', 'style_power', 'diet_bulk',
           'diet_bulk2', 'legs_skip', 'legs_skip2', 'style_power2', 'ego', 'goldenera'],
  },
];

const MAX_HOURS = 400;
const DT = 2; // Sekunden pro Simulationsschritt

// patches: [[suchen, ersetzen], …] – zum Ausprobieren anderer Balancing-Werte ohne die Spieldateien zu ändern
function createGame(seed, patches = []) {
  const ctx = {
    performance: { now: () => 0 },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    notify: () => {},
    Sound: new Proxy({}, { get: () => () => {} }),
    performance: { now: () => 0 },
  };
  vm.createContext(ctx);
  // Zufall mit festem Startwert → jedes Mal das gleiche Ergebnis
  vm.runInContext(`(() => { let a = ${seed}; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })()`, ctx);
  for (const f of FILES) {
    let src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    for (const [from, to] of patches) src = src.replace(from, to);
    vm.runInContext(src, ctx, { filename: f });
  }
  return ctx;
}

function runScenario(sc, patches = [], maxHours = MAX_HOURS) {
  const game = createGame(42, patches);
  const cfg = { cps: sc.cps, dt: DT, maxT: maxHours * 3600, plan: sc.plan };
  return { game, result: vm.runInContext(`(${simulate})(${JSON.stringify(cfg)})`, game) };
}

// Läuft im Spiel-Kontext (hat Zugriff auf state, recalc, BUILDINGS, …)
function simulate(cfg) {
  const { cps, dt, maxT } = cfg;
  state.buyAmount = 1;
  runtime.goldenIn = randomGoldenDelay();
  recalc();

  let t = 0;
  const ms = [];
  const seen = new Set();
  const mark = (key, label) => { if (!seen.has(key)) { seen.add(key); ms.push({ t, label }); } };
  const checkpoints = [600, 1800, ...[1, 2, 5, 10, 24, 50, 100, 200, 400].map(h => h * 3600)];
  const snaps = [];

  const incomeBase = () => D.gpsBase + D.clickPower * cps;

  function bestPurchase() {
    const I = Math.max(incomeBase(), 1e-9);
    let best = null;
    const consider = (cost, dI, buy, label) => {
      if (dI <= 0) return;
      const score = cost / dI + Math.max(0, cost - state.gains) / I;
      if (!best || score < best.score) best = { score, cost, buy, label };
    };
    for (const b of BUILDINGS) {
      if (isLegLocked(b) || !isBuildingVisible(b)) continue;
      consider(buildingCost(b, state.buildings[b.id], 1), D.perBuilding[b.id], () => buyBuilding(b.id));
    }
    for (const u of availableUpgrades()) {
      state.upgrades.push(u.id); recalc();
      const I2 = incomeBase();
      state.upgrades.pop(); recalc();
      consider(upgradeCost(u), I2 - I, () => buyUpgrade(u.id));
    }
    return best;
  }

  // Trophäen → Trophäen-Shop, Erfahrung → Skill-Tree; pro Währung wird auf das nächste Teil im Plan gespart
  function spendTrophies() {
    const saving = { skill: false, shop: false };
    for (const id of cfg.plan) {
      const isSkill = id in SKILL_MAP;
      const kind = isSkill ? 'skill' : 'shop';
      if (saving[kind] || (isSkill ? hasSkill(id) : hasTU(id))) continue;
      if (!(isSkill ? buySkill(id) : buyTrophyUpgrade(id))) saving[kind] = true;
    }
    // Wenn der Trophäen-Shop fertig ist: Hintergründe der Reihe nach kaufen
    if (!saving.shop && state.trophyUpgrades.length === TROPHY_UPGRADES.length) {
      for (const t of GYM_THEMES) if (!state.themes.includes(t.id) && !buyTheme(t.id)) break;
    }
  }

  const earnMarks = [[1e3, '1.000 Gains'], [1e6, '1 Mio. Gains'], [1e9, '1 Mrd. Gains'], [1e12, '1 Bio. Gains'], [1e15, '1 Brd. Gains'], [1e18, '1 Trio. Gains'], [1e21, '1 Trd. Gains']];
  let done = false;

  while (t < maxT && !done) {
    // Klicken (zusammengefasst pro Schritt)
    const clicks = cps * dt;
    if (clicks > 0) {
      const amount = D.clickPower * clicks;
      state.runClicks += clicks;
      state.allTimeClicks += clicks;
      state.strengthClicks += clicks * strengthPerClick();
      state.clickEarned += amount;
      addGains(amount);
      if (runtime.comp && runtime.comp.phase === 'active') runtime.comp.clicks += clicks;
    }
    tick(dt);
    if (runtime.golden) claimGolden();
    if (runtime.preworkout) claimPreworkout();
    if (runtime.comp && runtime.comp.phase === 'offer') startCompetition();

    for (let i = 0; i < 100; i++) {
      const p = bestPurchase();
      if (!p || state.gains < p.cost) break;
      p.buy();
    }

    const gain = prestigeGain();
    const total = state.trophiesClaimed + state.trophiesWon;
    if (gain >= Math.max(1, total)) {
      startRebirth();
      spendTrophies();
      finishRebirth();
      mark('p' + state.prestigeCount, `${state.prestigeCount}. Wiedergeburt (${state.trophiesClaimed + state.trophiesWon} 🏆 gesamt)`);
    }
    if (t % 60 === 0) spendTrophies();
    t += dt;

    // Meilensteine
    for (const b of BUILDINGS) if (state.buildings[b.id] > 0) mark('b_' + b.id, `Erstes Gebäude: ${b.name}`);
    for (const [v, label] of earnMarks) if (state.allTimeEarned >= v) mark('e' + v, label);
    if (state.competitionsWon >= 1) mark('comp', 'Erster Wettkampf gewonnen');
    const m = D.strength.muscle;
    if (m >= 1) mark('m1', 'Muskeln wachsen zum 1. Mal');
    if (m >= 5) mark('m5', 'Muskelstufe 5');
    if (m >= MAX_MUSCLE) mark('m10', `Maximale Muskeln (Stufe ${MAX_MUSCLE})`);
    if (state.trophyUpgrades.length === TROPHY_UPGRADES.length) mark('tshop', 'Trophäen-Shop komplett');
    if (state.skills.length === SKILLS.length) mark('skills', `Skill-Tree komplett (${SKILLS.length} Skills)`);
    if (state.themes.length === GYM_THEMES.length) mark('themes', 'Alle Gym-Hintergründe gekauft');
    done = state.buildings.infinity > 0 && seen.has('tshop') && seen.has('m10') && seen.has('skills');
    if (done) mark('done', '✅ DURCHGESPIELT');

    if (snaps.length < checkpoints.length && t >= checkpoints[snaps.length]) {
      snaps.push({
        t,
        gps: D.gpsBase,
        click: D.clickPower,
        allTime: state.allTimeEarned,
        buildings: BUILDINGS.reduce((s, b) => s + state.buildings[b.id], 0),
        trophies: state.trophiesClaimed + state.trophiesWon,
        prestiges: state.prestigeCount,
        level: D.strength.level,
        ach: state.achievements.length,
      });
    }
  }
  return {
    ms, snaps, done, t,
    achievements: `${state.achievements.length}/${ACHIEVEMENTS.length}`,
    compWon: state.competitionsWon, compLost: state.competitionsLost, golden: state.goldenClicks,
  };
}

const hms = s => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return h ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min`;
};

module.exports = { SCENARIOS, runScenario, hms };
if (require.main !== module) return;

for (const sc of SCENARIOS) {
  const started = Date.now();
  const { game, result: r } = runScenario(sc);
  const fmt = game.fmt;

  console.log(`\n=== ${sc.name} ===  (Simulation: ${((Date.now() - started) / 1000).toFixed(1)} s)`);
  console.log('\nMeilensteine (reine Spielzeit):');
  for (const m of r.ms) console.log(`  ${hms(m.t).padStart(14)}  ${m.label}`);
  console.log('\nZwischenstände:');
  console.log('  Spielzeit        Gains/s     Klick    insgesamt   Gebäude  🏆   Wiedergeb.  Kraft-Lvl  Erfolge');
  for (const s of r.snaps) {
    console.log(`  ${hms(s.t).padEnd(14)} ${fmt(s.gps, 1).padStart(10)} ${fmt(s.click, 1).padStart(9)} ${fmt(s.allTime).padStart(12)} ${String(s.buildings).padStart(8)} ${String(s.trophies).padStart(4)} ${String(s.prestiges).padStart(11)} ${String(s.level).padStart(10)} ${String(s.ach).padStart(8)}`);
  }
  console.log(`\nErfolge: ${r.achievements} · Wettkämpfe: ${r.compWon} gewonnen / ${r.compLost} verloren · Goldene Riegel: ${r.golden}`);
  console.log(r.done ? `Durchgespielt nach ${hms(r.t)}` : `Nach ${MAX_HOURS} h noch NICHT durchgespielt`);
}
