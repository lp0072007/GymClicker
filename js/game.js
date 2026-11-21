// Spiellogik: Berechnungen, Käufe, Wiedergeburt, Events.

// Abgeleitete Werte – werden von recalc() aus dem Spielstand berechnet.
const D = { gps: 0, gpsBase: 0, clickPower: 1, perBuilding: {}, trophyMult: 1, achMult: 1, strength: null };

// Laufzeit-Zustand, der nicht gespeichert wird.
const runtime = {
  buff: null, goldenIn: 0, golden: null,                 // goldener Proteinriegel → Pump (Gains/s)
  clickBuff: null, preworkoutIn: 0, preworkout: null,    // fliegende Pre-Workout-Dose → Klick-Boost
  comp: null, compResult: null,                          // Wettkampf
  event: null,                                           // Mini-Event (Rhythmus-Satz / Max-Versuch)
  achTimer: 0, lastClickAt: 0, clickTimes: [],
};

const hasUpgrade = id => state.upgrades.includes(id);
const hasTU = id => state.trophyUpgrades.includes(id);
const hasSkill = id => state.skills.includes(id);

// Bein-Sachen sind mit "Skip Leg Day" gesperrt – außer man hat auch "Leg Day Lover"
const legsLocked = () => hasSkill('legs_skip') && !hasSkill('legs_love');
const isLegLocked = item => !!item.legs && legsLocked();

function legMode() {
  if (hasSkill('legs_love')) return 'big';
  if (hasSkill('legs_skip')) return 'chicken';
  return 'normal';
}

// --- Kraft-Level (Athlet wird mit allen Klicks sehr langsam stärker) -------
// Jedes Level schaltet die nächste Übung im Zyklus frei:
// Level 0 = Curls, 1 = Bankdrücken, 2 = Latzug, 3 = Beinpresse, 4 = Trizeps, 5 = wieder Curls …
// Skip Leg Day streicht die Beinpresse, Leg Day Lover fügt Kniebeugen hinzu.

const STRENGTH_STEP = 60; // Level L braucht 60 × L² Wiederholungen insgesamt

function exerciseCycle() {
  if (hasSkill('legs_love')) return EXERCISE_CYCLE.flatMap(e => e === 'legpress' ? ['legpress', 'squat'] : [e]);
  if (hasSkill('legs_skip')) return EXERCISE_CYCLE.filter(e => e !== 'legpress');
  return EXERCISE_CYCLE;
}

// --- Muskelmasse (stufenlos 0 … MAX_MUSCLE) --------------------------------
// Wächst mit dem Fortschritt im Spiel (alle je verdienten Gains, logarithmisch) UND mit den
// Wiederholungen (Kraft-Level). Wer mehr klickt, ist unterwegs deutlich größer – ganz ausgewachsen
// ist man aber erst gegen Ende des Spiels (Balancing per tools/balance-sim.js).
const MUSCLE_PROGRESS_SHARE = 0.6;                 // Anteil Fortschritt, der Rest kommt von den Wiederholungen
const MUSCLE_LOG_START = 2, MUSCLE_LOG_END = 24;   // 100 Gains … 10^24 Gains (ungefähr das Spielende)
const MUSCLE_LEVEL_END = 90;                       // ab diesem Kraft-Level ist der Wiederholungs-Anteil voll

const clamp01 = v => Math.min(1, Math.max(0, v));

function muscleMass(exactLevel) {
  const gainsLog = Math.log10(Math.max(1, state.allTimeEarned));
  const progress = clamp01((gainsLog - MUSCLE_LOG_START) / (MUSCLE_LOG_END - MUSCLE_LOG_START));
  const reps = clamp01(exactLevel * (hasSkill('legs_skip') ? 1.25 : 1) / MUSCLE_LEVEL_END); // Skip Leg Day: wächst schneller
  return MAX_MUSCLE * (MUSCLE_PROGRESS_SHARE * progress + (1 - MUSCLE_PROGRESS_SHARE) * reps);
}

function strengthInfo(points) {
  const exactLevel = Math.sqrt(points / STRENGTH_STEP);
  const level = Math.floor(exactLevel);
  const cur = STRENGTH_STEP * level * level;
  const next = STRENGTH_STEP * (level + 1) * (level + 1);
  const cycle = exerciseCycle();
  const n = cycle.length;
  const mass = muscleMass(exactLevel);
  return {
    level,
    exercise: cycle[level % n],
    nextExercise: cycle[(level + 1) % n],
    mass,                                        // stufenlos – bestimmt, wie der Athlet aussieht
    muscle: Math.floor(mass + 1e-9),             // ganze Muskelstufe (für Meldungen & Erfolge)
    progress: (points - cur) / (next - cur),
    clicksToNext: Math.ceil((next - points) / strengthPerClick()),
  };
}

function strengthPerClick() {
  return (hasSkill('style_power') ? 2 : 1) * (hasSkill('style_cardio') ? 0.75 : 1);
}

// Passive Wiederholungen: Jedes Upgrade der aktuellen Runde trainiert ein bisschen von selbst mit
const PASSIVE_REPS_PER_UPGRADE = 0.02;

function passiveRepsPerSecond() {
  return state.upgrades.length * PASSIVE_REPS_PER_UPGRADE * (hasSkill('routine') ? 2 : 1);
}

// --- Berechnung -----------------------------------------------------------

function recalc() {
  const buildingMult = {};
  for (const b of BUILDINGS) buildingMult[b.id] = 1;
  let clickMult = 1, clickGpsPct = 0, globalMult = 1;

  for (const id of state.upgrades) {
    const u = UPGRADE_MAP[id];
    if (!u || isLegLocked(u)) continue;
    const e = u.effect;
    if (e.type === 'building') buildingMult[e.target] *= e.mult;
    else if (e.type === 'click') clickMult *= e.mult;
    else if (e.type === 'clickGps') clickGpsPct += e.pct;
    else if (e.type === 'global') globalMult *= e.mult;
    else if (e.type === 'synergy') buildingMult[e.target] *= 1 + e.pct * state.buildings[e.source];
  }
  globalMult *= 1 + themeBonus();
  if (hasTU('talent')) clickMult *= 3;
  if (hasTU('immortal')) globalMult *= 2;

  // Skill-Tree
  let allBuildings = 1, legBuildings = 1;
  if (hasSkill('legs_skip'))  clickMult *= 2;
  if (hasSkill('legs_skip2')) clickGpsPct += 0.02;
  if (hasSkill('legs_love'))  legBuildings *= 3;
  if (hasSkill('legs_love2')) { legBuildings *= 2; globalMult *= 1.1; }
  if (hasSkill('diet_bulk'))  { allBuildings *= 1.5; clickMult *= 0.75; }
  if (hasSkill('diet_bulk2')) allBuildings *= 1.25;
  if (hasSkill('diet_cut'))   { clickMult *= 2; allBuildings *= 0.9; }
  if (hasSkill('core'))       globalMult *= 1.05;
  if (hasSkill('grip'))       clickMult *= 1.5;
  if (hasSkill('ego'))        clickGpsPct += 0.03;
  if (hasSkill('goldenera'))  globalMult *= 1.25;
  if (hasSkill('mealplan'))   globalMult *= 1.15;

  D.trophyMult = 1 + state.trophies * trophyBonus();
  D.achMult = 1 + 0.01 * state.achievements.length;
  D.xpMult = 1 + XP_BONUS * state.experienceTotal; // zählt alle je verdiente Erfahrung – Ausgeben kostet keinen Bonus
  D.globalMult = globalMult * D.trophyMult * D.achMult * D.xpMult;

  let gps = 0;
  for (const b of BUILDINGS) {
    const legFactor = b.legs ? (legsLocked() ? 0 : legBuildings) : 1;
    const per = b.gps * buildingMult[b.id] * allBuildings * legFactor * D.globalMult;
    D.perBuilding[b.id] = per;
    gps += per * state.buildings[b.id];
  }
  D.gpsBase = gps;
  D.gps = gps * (runtime.buff ? runtime.buff.mult : 1);

  D.strength = strengthInfo(state.strengthClicks);
  const perLevel = hasSkill('style_power2') ? 0.06 : 0.03;
  D.clickBuffMult = runtime.clickBuff ? runtime.clickBuff.mult : 1;
  D.clickPower = (clickMult * (1 + perLevel * D.strength.level) * D.trophyMult * D.achMult * D.xpMult + D.gps * clickGpsPct) * D.clickBuffMult;
}

// Bonus pro nicht ausgegebener Trophäe
function trophyBonus() {
  return hasTU('legacy') ? 0.015 : 0.01;
}

function addGains(amount) {
  state.gains += amount;
  state.runEarned += amount;
  state.allTimeEarned += amount;
}

// --- Klicken --------------------------------------------------------------

// Für versteckte Erfolge: wann wurde zuletzt / wie oft in letzter Zeit geklickt?
const PAGE_OPENED = performance.now();
const clickedRecently = sec => runtime.lastClickAt > 0 && performance.now() - runtime.lastClickAt < sec * 1000;
const idleSeconds = () => (performance.now() - Math.max(runtime.lastClickAt, PAGE_OPENED)) / 1000;
const clicksInLast = sec => runtime.clickTimes.filter(t => performance.now() - t < sec * 1000).length;

function doClick() {
  const now = performance.now();
  runtime.lastClickAt = now;
  runtime.clickTimes.push(now);
  if (runtime.clickTimes.length > 30) runtime.clickTimes.shift();
  const amount = D.clickPower;
  state.runClicks++;
  state.allTimeClicks++;
  state.strengthClicks += strengthPerClick();
  state.clickEarned += amount;
  addGains(amount);
  if (runtime.comp && runtime.comp.phase === 'active') runtime.comp.clicks++;
  recalc();
  return amount;
}

// --- Gebäude --------------------------------------------------------------

function costMult() {
  return (hasTU('network') ? 0.9 : 1) * (hasSkill('diet_bulk2') ? 0.95 : 1) * (hasSkill('mealplan') ? 0.95 : 1);
}

function buildingCost(b, owned, n = 1) {
  const g = COST_GROWTH;
  return Math.ceil(b.baseCost * costMult() * Math.pow(g, owned) * (Math.pow(g, n) - 1) / (g - 1));
}

function maxAffordable(b) {
  const g = COST_GROWTH;
  const owned = state.buildings[b.id];
  const first = b.baseCost * costMult() * Math.pow(g, owned);
  let n = Math.floor(Math.log(state.gains * (g - 1) / first + 1) / Math.log(g));
  while (n > 0 && buildingCost(b, owned, n) > state.gains) n--;
  return Math.max(0, n);
}

function purchaseCount(b) {
  return state.buyAmount === 'max' ? maxAffordable(b) : state.buyAmount;
}

function isBuildingVisible(b) {
  return state.buildings[b.id] > 0 || state.runEarned >= b.baseCost * 0.4;
}

function buyBuilding(id) {
  const b = BUILDING_MAP[id];
  if (isLegLocked(b)) return false;
  const n = purchaseCount(b);
  if (n < 1) return false;
  const cost = buildingCost(b, state.buildings[id], n);
  if (state.gains < cost) return false;
  state.gains -= cost;
  state.buildings[id] += n;
  recalc();
  return true;
}

// --- Upgrades -------------------------------------------------------------

// Preis eines Upgrades (mit Sponsorenvertrag 10 % billiger)
function upgradeCost(u) {
  return Math.ceil(u.cost * (hasTU('sponsor') ? 0.9 : 1));
}

function availableUpgrades() {
  return UPGRADES
    .filter(u => !hasUpgrade(u.id) && !isLegLocked(u) && u.unlock(state))
    .sort((a, b) => a.cost - b.cost);
}

function buyUpgrade(id) {
  const u = UPGRADE_MAP[id];
  if (!u || hasUpgrade(id) || isLegLocked(u) || !u.unlock(state) || state.gains < upgradeCost(u)) return false;
  state.gains -= upgradeCost(u);
  state.upgrades.push(id);
  recalc();
  return true;
}

// --- Wiedergeburt ---------------------------------------------------------
// Trophäen insgesamt = ⌊ ∛(alle verdienten Gains / 1 Mrd.) ⌋
// → 1 Mrd. = 1, 8 Mrd. = 2, 1 Bio. = 10, 1 Brd. = 100, 1 Trio. = 1.000
// Ab 1.000 Trophäen wächst es nur noch mit der 8. Wurzel – sonst schaukeln sich Trophäen-Bonus
// und Trophäen gegenseitig hoch und das späte Spiel wäre in Minuten vorbei.
// (Balancing per tools/balance-sim.js)

const PRESTIGE_BASE = 1e9;
const PRESTIGE_SOFT = 1000;                                  // ab hier langsamer
const PRESTIGE_SOFT_GAINS = Math.pow(PRESTIGE_SOFT, 3) * PRESTIGE_BASE; // = 1 Trio. Gains

// Exakte (nicht gerundete) Trophäen für so viele verdiente Gains
function prestigeExact(allTime) {
  if (allTime <= PRESTIGE_SOFT_GAINS) return Math.cbrt(allTime / PRESTIGE_BASE);
  return PRESTIGE_SOFT * Math.pow(allTime / PRESTIGE_SOFT_GAINS, 1 / 8);
}

// Umkehrung: so viele Gains braucht man insgesamt für total Trophäen
function prestigeGainsFor(total) {
  if (total <= PRESTIGE_SOFT) return Math.pow(total, 3) * PRESTIGE_BASE;
  return PRESTIGE_SOFT_GAINS * Math.pow(total / PRESTIGE_SOFT, 8);
}

function prestigeTotalFor(allTime) {
  return Math.floor(prestigeExact(allTime) + 1e-9);
}

function prestigeGain() {
  return Math.max(0, prestigeTotalFor(state.allTimeEarned) - state.trophiesClaimed);
}

// Fortschritt zur nächsten Trophäe, die man noch NICHT bekommen hat
function prestigeProgress() {
  const nextTotal = Math.max(prestigeTotalFor(state.allTimeEarned), state.trophiesClaimed) + 1;
  const from = prestigeGainsFor(nextTotal - 1);
  const to = prestigeGainsFor(nextTotal);
  return {
    fraction: Math.min(1, Math.max(0, (state.allTimeEarned - from) / (to - from))),
    remaining: to - state.allTimeEarned,
  };
}

// ⭐ Erfahrung: gibt es schon WÄHREND der Runde, sobald man ein Ziel erreicht – danach wird das
// nächste Ziel größer (×4). Jede Runde fängt wieder beim ersten Ziel an (wiederholbar), aber das
// erste Ziel wächst mit den Trophäen: 1 Mio. × (1 + alle je bekommenen Trophäen) – so wird es nie zu leicht.
// Erfahrung macht dauerhaft schneller (+1 % je je verdienter ⭐) und ist die Währung für den Skill-Tree.
const XP_MIN = 1e6;
const XP_BONUS = 0.01; // +1 % Gains je Punkt
const xpStep = () => hasTU('mentor') ? 3 : 4; // so viel größer wird jedes weitere Ziel

// Erstes ⭐-Ziel einer neuen Runde – wird beim Rundenstart festgelegt
function xpBaseForNewRun() {
  return XP_MIN * (1 + state.trophiesClaimed + state.trophiesWon);
}

// Gains in dieser Runde, die man für die n-te ⭐ der Runde braucht (n = 0 → erste)
function xpThreshold(n) {
  return state.xpRunBase * Math.pow(xpStep(), n);
}

function xpProgress() {
  const n = state.xpMilestonesRun;
  const from = n === 0 ? 0 : xpThreshold(n - 1);
  const to = xpThreshold(n);
  return { next: to, fraction: Math.min(1, Math.max(0, (state.runEarned - from) / (to - from))) };
}

function checkXpMilestones() {
  while (state.runEarned >= xpThreshold(state.xpMilestonesRun)) {
    state.xpMilestonesRun++;
    state.experience++;
    state.experienceTotal++;
    recalc();
    notify(t('xpGained', { n: fmt(xpThreshold(state.xpMilestonesRun)) }), 'gold');
    Sound.achievement();
  }
}

// Die Wiedergeburt läuft in zwei Schritten:
// 1. startRebirth(): Trophäen gutschreiben, Runde zurücksetzen → danach kann man einkaufen
// 2. finishRebirth(): Start-Boni anwenden und neue Runde beginnen
// Wiedergeburt geht immer – ohne Trophäen und ohne ⭐ in der Runde lohnt sie sich nur nicht.

function startRebirth() {
  const gain = prestigeGain();
  const xp = state.xpMilestonesRun; // ⭐ dieser Runde – schon gutgeschrieben, nur zur Anzeige
  state.trophies += gain;
  state.trophiesClaimed += gain;
  if (gain >= 1) state.prestigeCount++; // zählt für Erfolge & Wettkampf-Stufe nur, wenn es Trophäen gab
  if (gain === 0 && xp === 0) state.pointlessRebirths++;
  state.rebirths++;
  state.xpMilestonesRun = 0;

  state.gains = 0;
  state.runEarned = 0;
  state.runClicks = 0;
  state.runTime = 0;
  state.upgrades = [];
  for (const b of BUILDINGS) state.buildings[b.id] = 0;
  runtime.buff = null;
  runtime.clickBuff = null;
  runtime.comp = null;
  runtime.event = null;

  state.rebirthPending = true;
  recalc();
  saveGame();
  return { trophies: gain, xp };
}

// Skill-Tree zurücksetzen geht nur während einer Wiedergeburt
function resetSkillTree() {
  if (!state.rebirthPending) return 0;
  const refund = skillXpSpent();
  state.experience += refund;
  state.skills = [];
  recalc();
  saveGame();
  return refund;
}

function finishRebirth() {
  if (!state.rebirthPending) return;
  state.rebirthPending = false;
  state.xpRunBase = xpBaseForNewRun();
  applyStartBonuses();
  recalc();
  saveGame();
}

function applyStartBonuses() {
  if (hasTU('memory')) state.gains += 1000;
  if (hasTU('regular')) state.buildings.partner += 10;
  if (hasTU('franchise')) { state.buildings.bench += 10; state.buildings.trainer += 5; }
}

// Trophäen-Shop, Hintergründe und Skill-Tree kann man jederzeit anschauen,
// aber nur während einer Wiedergeburt einkaufen
const shopOpen = () => state.rebirthPending;

function buyTrophyUpgrade(id) {
  const t = TU_MAP[id];
  if (!shopOpen() || !t || hasTU(id) || state.trophies < t.cost) return false;
  state.trophies -= t.cost;
  state.trophyUpgrades.push(id);
  recalc();
  return true;
}

// --- Gym-Hintergründe (mit Trophäen kaufen) -------------------------------

// Jeder gekaufte Hintergrund gibt dauerhaft seinen Bonus – egal welcher gerade aktiv ist
function themeBonus() {
  return state.themes.reduce((sum, id) => sum + (THEME_MAP[id] ? THEME_MAP[id].bonus : 0), 0);
}

function buyTheme(id) {
  const t = THEME_MAP[id];
  if (!shopOpen() || !t || state.themes.includes(id) || state.trophies < t.cost) return false;
  state.trophies -= t.cost;
  state.themes.push(id);
  state.theme = id;
  recalc();
  saveGame();
  return true;
}

function setTheme(id) {
  if (!state.themes.includes(id)) return false;
  state.theme = id;
  saveGame();
  return true;
}

// --- Skill-Tree (bezahlt mit ⭐ Erfahrung) ----------------------------------

function skillXpSpent() {
  return state.skills.reduce((sum, id) => sum + (SKILL_MAP[id] ? SKILL_MAP[id].cost : 0), 0);
}

// Nachbarn auf dem Hantel-Raster (oben, unten, links, rechts)
function skillNeighbors(k) {
  return SKILLS.filter(o => Math.abs(o.x - k.x) + Math.abs(o.y - k.y) === 1);
}

// Kaufbar ist die Mitte und alles, was direkt neben einem gekauften Skill liegt
function isSkillReachable(k) {
  return k.id === 'core' || skillNeighbors(k).some(o => hasSkill(o.id));
}

function skillStatus(k) {
  if (hasSkill(k.id)) return 'owned';
  if (!isSkillReachable(k)) return 'locked';
  if (state.experience < k.cost) return 'poor';
  return 'available';
}

function buySkill(id) {
  const k = SKILL_MAP[id];
  if (!shopOpen() || !k || skillStatus(k) !== 'available') return false;
  state.experience -= k.cost;
  state.skills.push(id);
  recalc();
  saveGame();
  return true;
}

// --- Goldener Proteinriegel -----------------------------------------------

function randomGoldenDelay() {
  let delay = 180 + Math.random() * 240; // 3–7 Minuten
  if (hasTU('lucky')) delay /= 2;
  if (hasSkill('diet_cut')) delay /= 1.5;
  if (hasSkill('focus')) delay /= 1.25;
  return delay;
}

const goldenLife = () => hasSkill('focus') ? 26 : 13; // so lange bleibt der Riegel sichtbar

function tickGolden(dt) {
  if (runtime.golden) {
    runtime.golden.life -= dt;
    if (runtime.golden.life <= 0) {
      runtime.golden = null;
      runtime.goldenIn = randomGoldenDelay();
    }
    return;
  }
  if (state.runEarned < 50) return;
  runtime.goldenIn -= dt;
  if (runtime.goldenIn <= 0) runtime.golden = { life: goldenLife() };
}

function claimGolden() {
  runtime.golden = null;
  runtime.goldenIn = randomGoldenDelay();
  state.goldenClicks++;
  if (Math.random() < 0.5) {
    const shredded = hasSkill('diet_cut2');
    runtime.buff = { name: t('pump'), mult: shredded ? 10 : 7, timeLeft: shredded ? 100 : 77 };
    recalc();
    return t('pumpMsg', { mult: runtime.buff.mult, s: runtime.buff.timeLeft });
  }
  const bonus = Math.min(state.gains * 0.15, D.gpsBase * 900) + 13;
  addGains(bonus);
  return t('luckyMsg', { n: fmt(bonus) });
}

// --- Fliegende Pre-Workout-Dose -------------------------------------------
// Taucht alle 4–8 Minuten auf und fliegt quer über den Bildschirm. Wer sie erwischt,
// bekommt 30 Sekunden lang ×5 auf Klicks – und der Athlet schwitzt.

const PREWORKOUT_MULT = 5;

// 30 Sekunden, je +15 durch "Supersatz" (Skill) und "Koffein-Toleranz" (Trophäen-Shop)
function preworkoutTime() {
  return 30 + (hasSkill('superset') ? 15 : 0) + (hasTU('caffeine') ? 15 : 0);
}

function randomPreworkoutDelay() {
  return (240 + Math.random() * 240) / (hasSkill('hiit') ? 2 : 1);
}

function tickPreworkout(dt) {
  if (runtime.clickBuff) {
    runtime.clickBuff.timeLeft -= dt;
    if (runtime.clickBuff.timeLeft <= 0) runtime.clickBuff = null;
  }
  if (runtime.preworkout) {
    runtime.preworkout.life -= dt;
    if (runtime.preworkout.life <= 0) {
      runtime.preworkout = null;
      runtime.preworkoutIn = randomPreworkoutDelay();
    }
    return;
  }
  if (state.runClicks < 30) return; // erst wenn man schon ein bisschen trainiert hat
  runtime.preworkoutIn -= dt;
  if (runtime.preworkoutIn <= 0) runtime.preworkout = { life: 9 };
}

function claimPreworkout() {
  runtime.preworkout = null;
  runtime.preworkoutIn = randomPreworkoutDelay();
  state.preworkoutClicks++;
  runtime.clickBuff = { name: t('preworkoutName'), mult: PREWORKOUT_MULT, timeLeft: preworkoutTime() };
  recalc();
  return t('preMsg', { mult: PREWORKOUT_MULT, s: runtime.clickBuff.timeLeft });
}

// --- Wettkämpfe (selten, bringen Trophäen) --------------------------------

const COMP_NAMES = TX.comps;
const COMP_UNLOCK = 1e5;

function randomCompDelay() {
  return 20 * 60 + Math.random() * 20 * 60; // 20–40 Minuten
}

function tickCompetition(dt) {
  const c = runtime.comp;
  if (!c) {
    if (state.allTimeEarned < COMP_UNLOCK) return;
    state.competitionTimer -= dt;
    if (state.competitionTimer <= 0 && !runtime.event) offerCompetition(); // läuft gerade ein Mini-Event → danach
    return;
  }
  c.timeLeft -= dt;
  // 10 Sekunden vor Anmeldeschluss: Ton und Meldung, damit man ihn nicht verpasst
  if (c.phase === 'offer' && !c.warned && c.timeLeft <= COMP_WARN_AT) {
    c.warned = true;
    notify(t('compClosing', { name: c.name }), 'gold', ['trophy']);
    Sound.compOffer();
  }
  if (c.timeLeft > 0) return;

  // Countdown vorbei → es geht los
  if (c.phase === 'countdown') {
    c.phase = 'active';
    c.timeLeft = c.duration;
    c.clicks = 0;
    Sound.compGo();
    return;
  }

  if (c.phase === 'offer') {
    notify(t('compMissed', { name: c.name }));
  } else if (c.clicks >= c.required) {
    state.trophies += c.reward;
    state.trophiesWon += c.reward;
    state.competitionsWon++;
    recalc();
    Sound.win();
    runtime.compResult = { won: true, timeLeft: 4 };
    notify(t('compWon', { name: c.name, reward: tn(c.reward, 'trophy') }), 'gold');
  } else {
    state.competitionsLost++;
    Sound.lose();
    runtime.compResult = { won: false, timeLeft: 4 };
    notify(t('compLost', { c: Math.floor(c.clicks), r: c.required }));
  }
  runtime.comp = null;
  state.competitionTimer = randomCompDelay();
}

// Powerlifter brauchen mehr Wiederholungen, Spotter und Wettkampf-Coach weniger
function compRepsFactor() {
  return (hasSkill('style_power') ? 1.25 : 1) * (hasSkill('spotter') ? 0.9 : 1) * (hasTU('coach') ? 0.85 : 1);
}

function offerCompetition() {
  const tier = Math.min(Math.floor(state.prestigeCount / 2), COMP_NAMES.length - 1);
  runtime.comp = {
    phase: 'offer',
    name: COMP_NAMES[tier],
    required: Math.round((60 + 10 * tier) * compRepsFactor()), // max. ~5,5 Klicks/s (Powerlifter ~7)
    duration: hasSkill('style_cardio') ? 30 : 20,
    reward: 1 + tier + (hasTU('veteran') ? 1 : 0) + (hasSkill('style_cardio2') ? 1 : 0),
    timeLeft: 60,
    clicks: 0,
  };
  notify(t('compNew', { name: runtime.comp.name }), 'gold');
  Sound.compOffer();
}

// Antreten: erst 3 Sekunden Countdown (Klicks zählen noch nicht), dann läuft die Zeit
const COMP_COUNTDOWN = 3;
const COMP_WARN_AT = 10;

function startCompetition() {
  const c = runtime.comp;
  if (!c || c.phase !== 'offer') return;
  c.phase = 'countdown';
  c.timeLeft = COMP_COUNTDOWN;
  c.clicks = 0;
}

// Keine Lust gerade? Absagen – der nächste Wettkampf kommt später wieder
function declineCompetition() {
  const c = runtime.comp;
  if (!c || c.phase !== 'offer') return;
  runtime.comp = null;
  state.competitionTimer = randomCompDelay();
  notify(t('compDeclined', { name: c.name }));
}

// Der Gegner schafft genau so viele Wiederholungen, wie man zum Sieg braucht – gleichmäßig verteilt
function opponentReps(c) {
  return Math.min(c.required, Math.floor(c.required * (1 - Math.max(0, c.timeLeft) / c.duration)));
}

// --- Mini-Events: Rhythmus-Satz und Max-Versuch ------------------------------
// Alle 5–9 Minuten wird abwechselnd eins angeboten (nie gleichzeitig mit einem Wettkampf).
// Man kann mitmachen oder absagen; gespielt wird in js/minigames.js.
const EVENT_OFFER_TIME = 30;
const randomEventDelay = () => 300 + Math.random() * 240;
const eventName = type => t(type === 'rhythm' ? 'evRhythmTitle' : 'evMaxTitle');
const eventIcon = type => (type === 'rhythm' ? ['clock'] : ['dumbbell']);

function tickEvents(dt) {
  const e = runtime.event;
  if (!e) {
    if (state.runClicks < 50 || runtime.comp) return;
    state.eventTimer -= dt;
    if (state.eventTimer <= 0) offerEvent();
    return;
  }
  if (e.phase !== 'offer') return;
  e.timeLeft -= dt;
  if (e.timeLeft <= 0) {
    finishEvent();
    notify(t('evMissed', { name: eventName(e.type) }));
  }
}

// Schwierigkeit zufällig: leicht 45 %, mittel 35 %, schwer 20 %
function randomDifficulty() {
  const r = Math.random();
  return r < 0.45 ? 'easy' : r < 0.8 ? 'medium' : 'hard';
}

function offerEvent() {
  state.lastEventType = state.lastEventType === 'rhythm' ? 'max' : 'rhythm';
  runtime.event = { type: state.lastEventType, phase: 'offer', timeLeft: EVENT_OFFER_TIME, difficulty: randomDifficulty() };
  notify(t('evNew', { name: eventName(runtime.event.type) }), 'gold', eventIcon(runtime.event.type));
  Sound.compOffer();
}

function declineEvent() {
  const e = runtime.event;
  if (!e || e.phase !== 'offer') return;
  finishEvent();
  notify(t('evDeclined', { name: eventName(e.type) }));
}

function finishEvent() {
  runtime.event = null;
  state.eventTimer = randomEventDelay();
}

// --- Erfolge --------------------------------------------------------------

function checkAchievements() {
  let changed = false;
  for (const a of ACHIEVEMENTS) {
    if (!state.achievements.includes(a.id) && a.check(state, D)) {
      state.achievements.push(a.id);
      notify(t('achUnlocked', { name: a.name }), 'achievement', a.px);
      changed = true;
    }
  }
  if (changed) {
    recalc();
    Sound.achievement();
  }
}

// --- Spielschleife --------------------------------------------------------

function tick(dt) {
  state.playTime += dt;
  state.runTime += dt;
  if (runtime.buff) {
    runtime.buff.timeLeft -= dt;
    if (runtime.buff.timeLeft <= 0) runtime.buff = null;
  }
  if (runtime.compResult) {
    runtime.compResult.timeLeft -= dt;
    if (runtime.compResult.timeLeft <= 0) runtime.compResult = null;
  }
  tickPreworkout(dt);
  state.strengthClicks += passiveRepsPerSecond() * strengthPerClick() * dt;
  recalc();
  addGains(D.gps * dt);
  checkXpMilestones();
  tickGolden(dt);
  tickCompetition(dt);
  tickEvents(dt);
  runtime.achTimer -= dt;
  if (runtime.achTimer <= 0) {
    runtime.achTimer = 1;
    checkAchievements();
  }
}

const OFFLINE_MAX = 12 * 3600;

// Offline: normal 12 h, je +12 h durch "Marathon" (Skill) und "Winterschlaf" (Trophäen-Shop)
function offlineMaxTime() {
  return OFFLINE_MAX + (hasSkill('style_cardio2') ? 12 * 3600 : 0) + (hasTU('hibernate') ? 12 * 3600 : 0);
}

// Anteil der Gains/s, den das Gym offline verdient
function offlineRate() {
  const base = hasSkill('style_cardio') ? 1 : hasTU('discipline') ? 0.5 : 0.1;
  return Math.min(1, base + (hasSkill('recovery') ? 0.15 : 0));
}

function applyOfflineProgress() {
  const elapsed = Math.min((Date.now() - state.lastSave) / 1000, offlineMaxTime());
  if (elapsed < 60) return null;
  recalc();
  const rate = offlineRate();
  const gained = D.gpsBase * elapsed * rate;
  addGains(gained);
  // Passive Wiederholungen laufen offline im gleichen Verhältnis weiter
  state.strengthClicks += passiveRepsPerSecond() * strengthPerClick() * elapsed * rate;
  return { elapsed, gained, rate };
}
