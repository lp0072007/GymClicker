// Spiellogik: Berechnungen, Käufe, Wiedergeburt, Events.

// Abgeleitete Werte – werden von recalc() aus dem Spielstand berechnet.
const D = { gps: 0, gpsBase: 0, clickPower: 1, perBuilding: {}, trophyMult: 1, achMult: 1, strength: null };

// Laufzeit-Zustand, der nicht gespeichert wird.
const runtime = {
  buff: null, goldenIn: 0, golden: null,                 // goldener Proteinriegel → Pump (Gains/s)
  clickBuff: null, preworkoutIn: 0, preworkout: null,    // fliegende Pre-Workout-Dose → Klick-Boost
  comp: null, compResult: null,                          // Wettkampf
  achTimer: 0, lastClickAt: 0, clickTimes: [],
};

const hasUpgrade = id => state.upgrades.includes(id);
const hasTU = id => state.trophyUpgrades.includes(id);
const hasSkill = id => state.skills.includes(id);

// Bein-Sachen sind mit "Skip Leg Day" gesperrt
const legsLocked = () => hasSkill('legs_skip');
const isLegLocked = item => !!item.legs && legsLocked();

function legMode() {
  if (hasSkill('legs_skip')) return 'chicken';
  if (hasSkill('legs_love')) return 'big';
  return 'normal';
}

// --- Kraft-Level (Athlet wird mit allen Klicks sehr langsam stärker) -------
// Jedes Level schaltet die nächste Übung im Zyklus frei:
// Level 0 = Curls, 1 = Bankdrücken, 2 = Latzug, 3 = Beinpresse, 4 = Trizeps,
// 5 = Curls mit mehr Muskeln (nach jedem kompletten Durchgang wachsen die Muskeln), …
// Skip Leg Day streicht die Beinpresse, Leg Day Lover fügt Kniebeugen hinzu.

const STRENGTH_STEP = 60; // Level L braucht 60 × L² Wiederholungen insgesamt

function exerciseCycle() {
  if (hasSkill('legs_skip')) return EXERCISE_CYCLE.filter(e => e !== 'legpress');
  if (hasSkill('legs_love')) return EXERCISE_CYCLE.flatMap(e => e === 'legpress' ? ['legpress', 'squat'] : [e]);
  return EXERCISE_CYCLE;
}

function strengthInfo(points) {
  const level = Math.floor(Math.sqrt(points / STRENGTH_STEP));
  const cur = STRENGTH_STEP * level * level;
  const next = STRENGTH_STEP * (level + 1) * (level + 1);
  const cycle = exerciseCycle();
  const n = cycle.length;
  return {
    level,
    exercise: cycle[level % n],
    nextExercise: cycle[(level + 1) % n],
    nextIsGrowth: (level + 1) % n === 0, // nach dem nächsten Level wachsen die Muskeln
    muscle: Math.floor(level / n),
    progress: (points - cur) / (next - cur),
    clicksToNext: Math.ceil((next - points) / strengthPerClick()),
  };
}

function strengthPerClick() {
  if (hasSkill('style_power')) return 2;
  if (hasSkill('style_cardio')) return 0.75;
  return 1;
}

// Passive Wiederholungen: Jedes Upgrade der aktuellen Runde trainiert ein bisschen von selbst mit
const PASSIVE_REPS_PER_UPGRADE = 0.02;

function passiveRepsPerSecond() {
  return state.upgrades.length * PASSIVE_REPS_PER_UPGRADE;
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

  // Skill-Tree
  let allBuildings = 1, legBuildings = 1;
  if (hasSkill('legs_skip'))  clickMult *= 2;
  if (hasSkill('legs_skip2')) clickGpsPct += 0.02;
  if (hasSkill('legs_love'))  legBuildings *= 3;
  if (hasSkill('legs_love2')) { legBuildings *= 2; globalMult *= 1.1; }
  if (hasSkill('diet_bulk'))  { allBuildings *= 1.5; clickMult *= 0.75; }
  if (hasSkill('diet_bulk2')) allBuildings *= 1.25;
  if (hasSkill('diet_cut'))   { clickMult *= 2; allBuildings *= 0.9; }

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
  return (hasTU('network') ? 0.9 : 1) * (hasSkill('diet_bulk2') ? 0.95 : 1);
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

function availableUpgrades() {
  return UPGRADES
    .filter(u => !hasUpgrade(u.id) && !isLegLocked(u) && u.unlock(state))
    .sort((a, b) => a.cost - b.cost);
}

function buyUpgrade(id) {
  const u = UPGRADE_MAP[id];
  if (!u || hasUpgrade(id) || isLegLocked(u) || !u.unlock(state) || state.gains < u.cost) return false;
  state.gains -= u.cost;
  state.upgrades.push(id);
  recalc();
  return true;
}

// --- Wiedergeburt ---------------------------------------------------------
// Trophäen insgesamt = ⌊ ∛(alle verdienten Gains / 1 Mrd.) ⌋
// → 1 Mrd. = 1, 8 Mrd. = 2, 1 Bio. = 10, 1 Brd. = 100
// (Balancing per tools/balance-sim.js: erste Trophäe nach ~1,5 h, durchgespielt nach ~1 Tag Spielzeit)

const PRESTIGE_BASE = 1e9;

function prestigeTotalFor(allTime) {
  return Math.floor(Math.cbrt(allTime / PRESTIGE_BASE));
}

function prestigeGain() {
  return Math.max(0, prestigeTotalFor(state.allTimeEarned) - state.trophiesClaimed);
}

// Fortschritt zur nächsten Trophäe, die man noch NICHT bekommen hat
function prestigeProgress() {
  const exact = Math.cbrt(state.allTimeEarned / PRESTIGE_BASE);
  const nextTotal = Math.max(Math.floor(exact), state.trophiesClaimed) + 1;
  const from = Math.pow(nextTotal - 1, 3) * PRESTIGE_BASE;
  const to = Math.pow(nextTotal, 3) * PRESTIGE_BASE;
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
const XP_STEP = 4;
const XP_BONUS = 0.01; // +1 % Gains je Punkt

// Erstes ⭐-Ziel einer neuen Runde – wird beim Rundenstart festgelegt
function xpBaseForNewRun() {
  return XP_MIN * (1 + state.trophiesClaimed + state.trophiesWon);
}

// Gains in dieser Runde, die man für die n-te ⭐ der Runde braucht (n = 0 → erste)
function xpThreshold(n) {
  return state.xpRunBase * Math.pow(XP_STEP, n);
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
    notify(`⭐ +1 Erfahrung! Nächste bei ${fmt(xpThreshold(state.xpMilestonesRun))} Gains in dieser Runde`, 'gold');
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

// Die andere Seite desselben Asts ist schon gewählt
function isSkillBlocked(k) {
  return SKILLS.some(o => o.branch === k.branch && o.side !== k.side && hasSkill(o.id));
}

function skillStatus(k) {
  if (hasSkill(k.id)) return 'owned';
  if (isSkillBlocked(k)) return 'blocked';
  if (k.requires && !hasSkill(k.requires)) return 'needs';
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
  return delay;
}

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
  if (runtime.goldenIn <= 0) runtime.golden = { life: 13 };
}

function claimGolden() {
  runtime.golden = null;
  runtime.goldenIn = randomGoldenDelay();
  state.goldenClicks++;
  if (Math.random() < 0.5) {
    const shredded = hasSkill('diet_cut2');
    runtime.buff = { name: 'Pump', mult: shredded ? 10 : 7, timeLeft: shredded ? 100 : 77 };
    recalc();
    return `🍫 Pump! Alle Gains ×${runtime.buff.mult} für ${runtime.buff.timeLeft} Sekunden!`;
  }
  const bonus = Math.min(state.gains * 0.15, D.gpsBase * 900) + 13;
  addGains(bonus);
  return `🍫 Glückstreffer! +${fmt(bonus)} Gains`;
}

// --- Fliegende Pre-Workout-Dose -------------------------------------------
// Taucht alle 4–8 Minuten auf und fliegt quer über den Bildschirm. Wer sie erwischt,
// bekommt 30 Sekunden lang ×5 auf Klicks – und der Athlet schwitzt.

const PREWORKOUT_MULT = 5;
const PREWORKOUT_TIME = 30;

function randomPreworkoutDelay() {
  return 240 + Math.random() * 240;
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
  runtime.clickBuff = { name: 'Pre-Workout', mult: PREWORKOUT_MULT, timeLeft: PREWORKOUT_TIME };
  recalc();
  return `🔥 Pre-Workout! Klicks ×${PREWORKOUT_MULT} für ${PREWORKOUT_TIME} Sekunden!`;
}

// --- Wettkämpfe (selten, bringen Trophäen) --------------------------------

const COMP_NAMES = ['Stadtmeisterschaft', 'Landesmeisterschaft', 'Staatsmeisterschaft', 'Europameisterschaft', 'Weltmeisterschaft', 'Mr. Olympia'];
const COMP_UNLOCK = 1e5;

function randomCompDelay() {
  return 20 * 60 + Math.random() * 20 * 60; // 20–40 Minuten
}

function tickCompetition(dt) {
  const c = runtime.comp;
  if (!c) {
    if (state.allTimeEarned < COMP_UNLOCK) return;
    state.competitionTimer -= dt;
    if (state.competitionTimer <= 0) offerCompetition();
    return;
  }
  c.timeLeft -= dt;
  if (c.timeLeft > 0) return;

  if (c.phase === 'offer') {
    notify(`Die ${c.name} hat ohne dich stattgefunden.`);
  } else if (c.clicks >= c.required) {
    state.trophies += c.reward;
    state.trophiesWon += c.reward;
    state.competitionsWon++;
    recalc();
    Sound.win();
    runtime.compResult = { won: true, timeLeft: 4 };
    notify(`🏆 Du hast die ${c.name} gewonnen! +${c.reward} ${c.reward === 1 ? 'Trophäe' : 'Trophäen'}`, 'gold');
  } else {
    state.competitionsLost++;
    Sound.lose();
    runtime.compResult = { won: false, timeLeft: 4 };
    notify(`😤 Knapp verloren: ${c.clicks} / ${c.required} Wiederholungen. Nächstes Mal!`);
  }
  runtime.comp = null;
  state.competitionTimer = randomCompDelay();
}

function offerCompetition() {
  const tier = Math.min(Math.floor(state.prestigeCount / 2), COMP_NAMES.length - 1);
  runtime.comp = {
    phase: 'offer',
    name: COMP_NAMES[tier],
    required: Math.round((60 + 10 * tier) * (hasSkill('style_power') ? 1.25 : 1)), // max. ~5,5 Klicks/s (Powerlifter ~7)
    duration: hasSkill('style_cardio') ? 30 : 20,
    reward: 1 + tier + (hasTU('veteran') ? 1 : 0) + (hasSkill('style_cardio2') ? 1 : 0),
    timeLeft: 60,
    clicks: 0,
  };
  notify(`🏆 Neuer Wettkampf: ${runtime.comp.name}!`, 'gold');
  Sound.compOffer();
}

function startCompetition() {
  const c = runtime.comp;
  if (!c || c.phase !== 'offer') return;
  c.phase = 'active';
  c.timeLeft = c.duration;
  c.clicks = 0;
}

// Der Gegner schafft genau so viele Wiederholungen, wie man zum Sieg braucht – gleichmäßig verteilt
function opponentReps(c) {
  return Math.min(c.required, Math.floor(c.required * (1 - Math.max(0, c.timeLeft) / c.duration)));
}

// --- Erfolge --------------------------------------------------------------

function checkAchievements() {
  let changed = false;
  for (const a of ACHIEVEMENTS) {
    if (!state.achievements.includes(a.id) && a.check(state, D)) {
      state.achievements.push(a.id);
      notify(`${a.icon} Erfolg freigeschaltet: ${a.name}`, 'achievement');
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
  runtime.achTimer -= dt;
  if (runtime.achTimer <= 0) {
    runtime.achTimer = 1;
    checkAchievements();
  }
}

const OFFLINE_MAX = 12 * 3600;

function applyOfflineProgress() {
  const maxTime = hasSkill('style_cardio2') ? 24 * 3600 : OFFLINE_MAX;
  const elapsed = Math.min((Date.now() - state.lastSave) / 1000, maxTime);
  if (elapsed < 60) return null;
  recalc();
  const rate = hasSkill('style_cardio') ? 1 : hasTU('discipline') ? 0.5 : 0.1;
  const gained = D.gpsBase * elapsed * rate;
  addGains(gained);
  // Passive Wiederholungen laufen offline im gleichen Verhältnis weiter
  state.strengthClicks += passiveRepsPerSecond() * strengthPerClick() * elapsed * rate;
  return { elapsed, gained, rate };
}
