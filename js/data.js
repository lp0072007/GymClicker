// Alle Spielinhalte: Gebäude, Upgrades, Trophäen-Shop, Gym-Hintergründe, Skill-Tree, Erfolge.
// Namen und Beschreibungen kommen aus dem Sprachpaket (js/lang/*.js) – hier stehen nur Zahlen und Regeln.
// icon = Emoji (für Meldungen), px = Pixel-Icon [Motiv, Farbe] (siehe js/icons.js)

// Jedes weitere Gebäude derselben Sorte kostet 18 % mehr (Cookie Clicker: 15 %).
const COST_GROWTH = 1.18;

const BUILDINGS = [
  { id: 'partner',    icon: '🧍', baseCost: 15,     gps: 0.1 },
  { id: 'shaker',     icon: '🥤', baseCost: 120,    gps: 0.8 },
  { id: 'bench',      icon: '🪑', baseCost: 1100,   gps: 5 },
  { id: 'squat',      icon: '🦵', baseCost: 4500,   gps: 18, legs: true },
  { id: 'trainer',    icon: '🏋️', baseCost: 10000,  gps: 30 },
  { id: 'homegym',    icon: '🏠', baseCost: 95000,  gps: 170 },
  { id: 'lab',        icon: '💊', baseCost: 9e5,    gps: 950 },
  { id: 'legstation', icon: '🦿', baseCost: 3.5e6,  gps: 2900, legs: true },
  { id: 'studio',     icon: '🏢', baseCost: 8.5e6,  gps: 5200 },
  { id: 'influencer', icon: '📱', baseCost: 8e7,    gps: 29000 },
  { id: 'chain',      icon: '🌍', baseCost: 7.5e8,  gps: 160000 },
  { id: 'olympia',    icon: '🏟️', baseCost: 7e9,    gps: 9e5 },
  { id: 'genlab',     icon: '🧬', baseCost: 6.5e10, gps: 5e6 },
  { id: 'space',      icon: '🚀', baseCost: 6e11,   gps: 2.8e7 },
  { id: 'multiverse', icon: '🌀', baseCost: 5.5e12, gps: 1.6e8 },
  { id: 'timegym',    icon: '⏳', baseCost: 5e13,   gps: 9e8 },
  { id: 'godgym',     icon: '⚡', baseCost: 4.5e14, gps: 5e9 },
  { id: 'blackhole',  icon: '🕳️', baseCost: 4e15,   gps: 2.8e10 },
  { id: 'bigbang',    icon: '💥', baseCost: 3.5e16, gps: 1.6e11 },
  { id: 'simulation', icon: '🖥️', baseCost: 5e17,   gps: 5e11 },
  { id: 'quantum',    icon: '⚛️', baseCost: 1e19,   gps: 1.6e12 },
  { id: 'galaxy',     icon: '🌌', baseCost: 2e20,   gps: 5e12 },
  { id: 'dimension',  icon: '🔮', baseCost: 4e21,   gps: 1.6e13 },
  { id: 'infinity',   icon: '♾️', baseCost: 8e22,   gps: 5e13 },
];
applyTexts(BUILDINGS, 'buildings');

// --- Upgrades -------------------------------------------------------------
// effect.type: 'building' (Gebäude ×mult), 'click' (Klick ×mult), 'clickGps' (Klick + pct der Gains/s),
//              'global' (alles ×mult), 'synergy' (Gebäude target +pct je Gebäude source)
// legs: true → wird durch den Skill "Skip Leg Day" gesperrt

const TIER_REQS  = [1, 10, 25, 50, 100, 150, 200, 250];
const TIER_COSTS = [10, 50, 500, 5000, 5e4, 5e5, 5e6, 5e7];

const UPGRADES = [
  // Klick-Upgrades
  { id: 'gloves',     icon: '🧤', px: ['glove', '#8a5cff'],   cost: 100,    effect: { type: 'click', mult: 2 },        unlock: s => s.runClicks >= 25 },
  { id: 'chalk',      icon: '✋', px: ['glove', '#eeeeee'],   cost: 600,    effect: { type: 'click', mult: 2 },        unlock: s => s.runClicks >= 100 },
  { id: 'preworkout', icon: '⚡', px: ['bolt', '#ffd34d'],    cost: 8000,   effect: { type: 'click', mult: 2 },        unlock: s => s.runClicks >= 300 },
  { id: 'belt',       icon: '🥋', px: ['belt', '#8a5a2b'],    cost: 60000,  effect: { type: 'clickGps', pct: 0.01 },   unlock: s => s.runClicks >= 600 },
  { id: 'wraps',      icon: '🩹', px: ['bandage', '#e8c39e'], cost: 6e6,    effect: { type: 'clickGps', pct: 0.01 },   unlock: s => s.runClicks >= 1500, legs: true },
  { id: 'mmc',        icon: '🧠', px: ['brain', '#ff9ec1'],   cost: 6e8,    effect: { type: 'clickGps', pct: 0.01 },   unlock: s => s.runClicks >= 3000 },
  { id: 'straps',     icon: '🪢', px: ['rope', '#c9a227'],    cost: 6e10,   effect: { type: 'clickGps', pct: 0.02 },   unlock: s => s.runClicks >= 5000 },
  { id: 'liftshoes',  icon: '👟', px: ['foot', '#4aa3df'],    cost: 6e14,   effect: { type: 'clickGps', pct: 0.02 },   unlock: s => s.runClicks >= 8000 },
  { id: 'playlist',   icon: '🎧', px: ['mic', '#ff7a1a'],     cost: 6e18,   effect: { type: 'clickGps', pct: 0.03 },   unlock: s => s.runClicks >= 12000 },

  // Globale Upgrades
  { id: 'mealprep',   icon: '🍱', px: ['bento'],              cost: 20000,  effect: { type: 'global', mult: 1.10 }, unlock: s => s.runEarned >= 5000 },
  { id: 'legday',     icon: '📅', px: ['calendar'],           cost: 2.5e5,  effect: { type: 'global', mult: 1.10 }, unlock: s => s.runEarned >= 6e4, legs: true },
  { id: 'sleep',      icon: '😴', px: ['moon', '#ffe08a'],    cost: 4e5,    effect: { type: 'global', mult: 1.10 }, unlock: s => s.runEarned >= 1e5 },
  { id: 'calves',     icon: '🦶', px: ['foot'],               cost: 1.2e8,  effect: { type: 'global', mult: 1.15 }, unlock: s => s.runEarned >= 3e7, legs: true },
  { id: 'creatine',   icon: '🧪', px: ['flask', '#7fd3ff'],   cost: 1.5e7,  effect: { type: 'global', mult: 1.15 }, unlock: s => s.runEarned >= 4e6 },
  { id: 'nutrition',  icon: '🥗', px: ['leaf', '#3fa56f'],    cost: 2e9,    effect: { type: 'global', mult: 1.20 }, unlock: s => s.runEarned >= 5e8 },
  { id: 'science',    icon: '🔬', px: ['dna'],                cost: 4e11,   effect: { type: 'global', mult: 1.25 }, unlock: s => s.runEarned >= 1e11 },
  { id: 'halloffame', icon: '🏛️', px: ['pillar', '#d9d2c0'],  cost: 1e14,   effect: { type: 'global', mult: 1.30 }, unlock: s => s.runEarned >= 2e13 },
  { id: 'cosmos',     icon: '🌌', px: ['star', '#c77dff'],    cost: 1e17,   effect: { type: 'global', mult: 1.35 }, unlock: s => s.runEarned >= 2e16 },
  { id: 'mobility',   icon: '🧘', px: ['heart', '#4cd18a'],   cost: 1e19,   effect: { type: 'global', mult: 1.40 }, unlock: s => s.runEarned >= 2e18 },
  { id: 'perfectform', icon: '📐', px: ['target', '#7fe8ff'], cost: 1e21,   effect: { type: 'global', mult: 1.45 }, unlock: s => s.runEarned >= 2e20 },
  { id: 'endlesspump', icon: '♾️', px: ['flame', '#c77dff'],  cost: 1e23,   effect: { type: 'global', mult: 1.50 }, unlock: s => s.runEarned >= 2e22 },
];
applyTexts(UPGRADES, 'upgrades');

// Pro Gebäude automatisch 8 Stufen-Upgrades (je ×2)
for (const b of BUILDINGS) {
  TIER_REQS.forEach((req, i) => {
    UPGRADES.push({
      id: `b_${b.id}_${i}`,
      name: t('tierUpName', { building: b.name, tier: TX.tierNames[i] }),
      icon: b.icon,
      px: { building: b.id, tier: i },
      cost: b.baseCost * TIER_COSTS[i],
      desc: t('tierUpDesc', { building: b.name, req }),
      effect: { type: 'building', target: b.id, mult: 2 },
      unlock: s => s.buildings[b.id] >= req,
      legs: !!b.legs,
    });
  });
}

// Synergien: ein Gebäude macht ein anderes stärker – so bleiben auch alte Gebäude im späten Spiel wichtig
const SYNERGIES = [
  { id: 'syn_group',      target: 'partner',    source: 'trainer',    pct: 0.02 },
  { id: 'syn_formula',    target: 'shaker',     source: 'lab',        pct: 0.02 },
  { id: 'syn_shakebar',   target: 'shaker',     source: 'studio',     pct: 0.02 },
  { id: 'syn_garage',     target: 'homegym',    source: 'chain',      pct: 0.02 },
  { id: 'syn_viral',      target: 'studio',     source: 'influencer', pct: 0.01 },
  { id: 'syn_scouting',   target: 'olympia',    source: 'chain',      pct: 0.01 },
  { id: 'syn_serum',      target: 'lab',        source: 'genlab',     pct: 0.02 },
  { id: 'syn_zerog',      target: 'olympia',    source: 'space',      pct: 0.01 },
  { id: 'syn_paradox',    target: 'multiverse', source: 'timegym',    pct: 0.01 },
  { id: 'syn_divine',     target: 'bench',      source: 'godgym',     pct: 0.05 },
  { id: 'syn_horizon',    target: 'space',      source: 'blackhole',  pct: 0.01 },
  { id: 'syn_origin',     target: 'partner',    source: 'bigbang',    pct: 0.10 },
  { id: 'syn_matrix',     target: 'trainer',    source: 'simulation', pct: 0.05 },
  { id: 'syn_superpos',   target: 'multiverse', source: 'quantum',    pct: 0.01 },
  { id: 'syn_cosmicleague', target: 'olympia',  source: 'galaxy',     pct: 0.02 },
  { id: 'syn_portal',     target: 'chain',      source: 'dimension',  pct: 0.02 },
  { id: 'syn_forever',    target: 'timegym',    source: 'infinity',   pct: 0.01 },
];
for (const syn of SYNERGIES) {
  const tb = BUILDINGS.find(b => b.id === syn.target);
  const src = BUILDINGS.find(b => b.id === syn.source);
  UPGRADES.push({
    id: syn.id,
    name: TX.synergies[syn.id], // das grüne Pixel-Icon zeigt, dass es eine Synergie ist
    icon: '🔗',
    px: { building: tb.id, synergy: true },
    cost: Math.max(tb.baseCost, src.baseCost) * 25,
    desc: t('synDesc', { target: tb.name, source: src.name, pct: Math.round(syn.pct * 100) }),
    effect: { type: 'synergy', target: tb.id, source: src.id, pct: syn.pct },
    unlock: s => s.buildings[tb.id] >= 15 && s.buildings[src.id] >= 5,
    legs: !!(tb.legs || src.legs),
  });
}

// --- Trophäen-Shop (bleibt nach der Wiedergeburt) --------------------------

const TROPHY_UPGRADES = [
  { id: 'memory',     icon: '🧠', px: ['brain', '#ff9ec1'],     cost: 1 },
  { id: 'regular',    icon: '🧍', px: { building: 'partner' },  cost: 2 },
  { id: 'talent',     icon: '⚡', px: ['bolt', '#ffd34d'],      cost: 3 },
  { id: 'network',    icon: '🤝', px: ['link', '#9aa1ab'],      cost: 5 },
  { id: 'discipline', icon: '🌙', px: ['moon', '#ffe08a'],      cost: 8 },
  { id: 'lucky',      icon: '🍫', px: ['bar'],                  cost: 12 },
  { id: 'veteran',    icon: '🎖️', px: ['medal'],                cost: 20 },
  { id: 'legacy',     icon: '👑', px: ['crown'],                cost: 40 },
  { id: 'coach',      icon: '📣', px: ['medal', '#4cd18a'],       cost: 60 },
  { id: 'caffeine',   icon: '☕', px: ['tub', '#4aa3df'],       cost: 100 },
  { id: 'sponsor',    icon: '💼', px: ['bag'],                  cost: 150 },
  { id: 'franchise',  icon: '🏢', px: { building: 'bench' },    cost: 250 },
  { id: 'mentor',     icon: '🎓', px: ['star', '#7fe8ff'],      cost: 400 },
  { id: 'hibernate',  icon: '🐻', px: ['moon', '#7fd3ff'],      cost: 600 },
  { id: 'immortal',   icon: '🔱', px: ['trophy', '#c77dff'],    cost: 1000 },
];
applyTexts(TROPHY_UPGRADES, 'trophyUpgrades');

// --- Gym-Hintergründe (im Trophäen-Shop) ------------------------------------
// Jeder gekaufte Hintergrund gibt dauerhaft einen kleinen Bonus – auch wenn gerade ein anderer aktiv ist.

const GYM_THEMES = [
  { id: 'classic',  icon: '🏋️', cost: 0,  bonus: 0 },
  { id: 'basement', icon: '🧱', cost: 2,  bonus: 0.02 },
  { id: 'beach',    icon: '🏖️', cost: 6,  bonus: 0.04 },
  { id: 'arena',    icon: '🏟️', cost: 15, bonus: 0.06 },
  { id: 'station',  icon: '🛰️', cost: 35, bonus: 0.10 },
];
applyTexts(GYM_THEMES, 'themes');

// --- Skill-Tree "Hantel" (kostet ⭐ Erfahrung) -----------------------------
// Die Skills liegen wie eine Hantel auf einem Raster (x = Spalte 0–10, y = Zeile 0–4):
//   Scheiben links (x 0–1) · Stange mit Verschluss (x 2–8, y 2) · Scheiben rechts (x 9–10)
// Man startet in der Mitte (x 5) und kann jeden Skill kaufen, der direkt neben einem gekauften liegt.
// Je weiter außen, desto teurer und stärker. Irgendwann hat man alle!
// Links: Kraft & Masse · Rechts: Ausdauer & Beine.
// Zurücksetzen geht nur bei einer Wiedergeburt – dann gibt's alle Erfahrung zurück.

const SKILL_COLS = 11, SKILL_ROWS = 5;

const SKILLS = [
  { id: 'core',          x: 5,  y: 2, cost: 1, icon: '🔥', px: ['flame'] },
  // Stange links / rechts
  { id: 'grip',          x: 4,  y: 2, cost: 1, icon: '✊', px: ['glove', '#eeeeee'] },
  { id: 'spotter',       x: 3,  y: 2, cost: 2, icon: '🤝', px: ['link', '#ffd34d'] },
  { id: 'focus',         x: 2,  y: 2, cost: 3, icon: '🎯', px: ['target'] },
  { id: 'routine',       x: 6,  y: 2, cost: 1, icon: '🔁', px: ['arrows', '#ffd34d'] },
  { id: 'recovery',      x: 7,  y: 2, cost: 2, icon: '🛌', px: ['moon', '#c77dff'] },
  { id: 'superset',      x: 8,  y: 2, cost: 3, icon: '⏱️', px: ['clock'] },
  // Scheiben links: Kraft & Masse
  { id: 'style_power',   x: 1,  y: 2, cost: 4, icon: '💪', px: ['dumbbell'] },
  { id: 'legs_skip',     x: 1,  y: 1, cost: 5, icon: '🐔', px: ['chicken'] },
  { id: 'diet_bulk',     x: 1,  y: 3, cost: 5, icon: '🍔', px: ['burger'] },
  { id: 'legs_skip2',    x: 1,  y: 0, cost: 7, icon: '🦾', px: ['arm'] },
  { id: 'diet_bulk2',    x: 1,  y: 4, cost: 7, icon: '🥩', px: ['bento'] },
  { id: 'style_power2',  x: 0,  y: 2, cost: 7, icon: '🏆', px: ['trophy'] },
  { id: 'ego',           x: 0,  y: 1, cost: 9, icon: '😤', px: ['flame', '#ff4d6d'] },
  { id: 'goldenera',     x: 0,  y: 3, cost: 9, icon: '🌟', px: ['star', '#ffd34d'] },
  // Scheiben rechts: Ausdauer & Beine
  { id: 'style_cardio',  x: 9,  y: 2, cost: 4, icon: '🏃', px: ['heart', '#ff4d6d'] },
  { id: 'legs_love',     x: 9,  y: 1, cost: 5, icon: '🦵', px: ['foot'] },
  { id: 'diet_cut',      x: 9,  y: 3, cost: 5, icon: '🥦', px: ['leaf', '#3fa56f'] },
  { id: 'legs_love2',    x: 9,  y: 0, cost: 7, icon: '🗿', px: ['pillar', '#9aa1ab'] },
  { id: 'diet_cut2',     x: 9,  y: 4, cost: 7, icon: '✨', px: ['star', '#ffe08a'] },
  { id: 'style_cardio2', x: 10, y: 2, cost: 7, icon: '🏅', px: ['medal'] },
  { id: 'hiit',          x: 10, y: 1, cost: 9, icon: '⚡', px: ['bolt', '#ff7a1a'] },
  { id: 'mealplan',      x: 10, y: 3, cost: 9, icon: '📋', px: ['calendar'] },
];
applyTexts(SKILLS, 'skills');

// --- Erfolge (je +1 % auf alle Gains) ---------------------------------------
// hidden: true → versteckter Erfolg, Name und Ziel bleiben geheim, bis man ihn hat

const hourNow = () => new Date().getHours();

const ACHIEVEMENTS = [
  { id: 'click1',     icon: 'Ⅰ',  px: ['roman1'],               check: s => s.allTimeClicks >= 1 },
  { id: 'click1k',    icon: '💪', px: ['arm'],                  check: s => s.allTimeClicks >= 1000 },
  { id: 'click10k',   icon: '🔥', px: ['flame'],                check: s => s.allTimeClicks >= 1e4 },
  { id: 'click100k',  icon: '🦍', px: ['flame', '#4aa3df'],     check: s => s.allTimeClicks >= 1e5 },
  { id: 'earn1k',     icon: '🪙', px: ['coin'],                 check: s => s.allTimeEarned >= 1000 },
  { id: 'earn1m',     icon: '💰', px: ['bag'],                  check: s => s.allTimeEarned >= 1e6 },
  { id: 'earn1b',     icon: '🏦', px: ['pillar', '#ffd34d'],    check: s => s.allTimeEarned >= 1e9 },
  { id: 'earn1t',     icon: '🗿', px: ['trophy', '#9aa1ab'],    check: s => s.allTimeEarned >= 1e12 },
  { id: 'earn1qi',    icon: '🌠', px: ['star', '#7fe8ff'],      check: s => s.allTimeEarned >= 1e18 },
  { id: 'gps10',      icon: '⏱️', px: ['clock'],                check: (s, d) => d.gps >= 10 },
  { id: 'gps1k',      icon: '⚙️', px: ['gear'],                 check: (s, d) => d.gps >= 1000 },
  { id: 'gps1m',      icon: '🏭', px: ['factory'],              check: (s, d) => d.gps >= 1e6 },
  { id: 'gps1t',      icon: '🌌', px: ['gear', '#c77dff'],      check: (s, d) => d.gps >= 1e12 },
  { id: 'build1',     icon: '🏗️', px: ['dumbbell'],             check: s => BUILDINGS.some(b => s.buildings[b.id] > 0) },
  { id: 'partner50',  icon: '👥', px: { building: 'partner' },  check: s => s.buildings.partner >= 50 },
  { id: 'allb',       icon: '🏢', px: { building: 'studio' },   check: s => BUILDINGS.filter(b => !b.legs).slice(0, 7).every(b => s.buildings[b.id] > 0) },
  { id: 'bigbang1',   icon: '💥', px: { building: 'bigbang' },  check: s => s.buildings.bigbang >= 1 },
  { id: 'infinity1',  icon: '♾️', px: { building: 'infinity' }, check: s => s.buildings.infinity >= 1 },
  { id: 'syn5',       icon: '🔗', px: ['link', '#4cd18a'],      check: s => s.upgrades.filter(id => id.startsWith('syn_')).length >= 5 },
  { id: 'chicken',    icon: '🐔', px: ['chicken'],              check: s => s.skills.includes('legs_skip') },
  { id: 'treeall',    icon: '🌳', px: ['tree'],                 check: s => s.skills.length >= 10 },
  { id: 'treefull',   icon: '🏋️', px: ['dumbbell', '#ffd34d'],  check: s => SKILLS.every(k => s.skills.includes(k.id)) },
  { id: 'prestige1',  icon: '🔄', px: ['arrows'],               check: s => s.prestigeCount >= 1 },
  { id: 'prestige5',  icon: '♻️', px: ['arrows', '#4cd18a'],    check: s => s.prestigeCount >= 5 },
  { id: 'prestige10', icon: '🌀', px: ['arrows', '#c77dff'],    check: s => s.prestigeCount >= 10 },
  { id: 'tshopall',   icon: '🛒', px: ['crown'],                check: s => TROPHY_UPGRADES.every(u => s.trophyUpgrades.includes(u.id)) },
  { id: 'theme1',     icon: '🎨', px: ['brush'],                check: s => s.themes.length >= 2 },
  { id: 'golden1',    icon: '🍫', px: ['bar'],                  check: s => s.goldenClicks >= 1 },
  { id: 'golden25',   icon: '🎯', px: ['target'],               check: s => s.goldenClicks >= 25 },
  { id: 'pre1',       icon: '🔥', px: ['tub'],                  check: s => s.preworkoutClicks >= 1 },
  { id: 'comp1',      icon: '🎤', px: ['mic'],                  check: s => s.competitionsWon >= 1 },
  { id: 'comp5',      icon: '🥇', px: ['medal'],                check: s => s.competitionsWon >= 5 },
  { id: 'rhythm1',    icon: '🎵', px: ['clock'],                check: s => s.rhythmClean >= 1 },
  { id: 'max3',       icon: '🏋️', px: ['dumbbell', '#d83a3a'],  check: s => s.maxRecords >= 1 },
  { id: 'str10',      icon: '🦾', px: ['arm', '#ffd34d'],       check: (s, d) => d.strength.level >= 10 },
  { id: 'maxmuscle',  icon: '🏆', px: ['trophy'],               check: (s, d) => d.strength.muscle >= MAX_MUSCLE },
  { id: 'tutorial',   icon: '🎓', px: ['star', '#4cd18a'],      check: s => s.tutorialFinished },

  // Versteckte Erfolge
  { id: 'nightowl',   hidden: true, icon: '🦉', px: ['owl'],                check: () => { const h = hourNow(); return h >= 2 && h < 4 && clickedRecently(60); } },
  { id: 'earlybird',  hidden: true, icon: '🌅', px: ['sun'],                check: () => hourNow() === 5 && clickedRecently(60) },
  { id: 'patience',   hidden: true, icon: '⏳', px: ['hourglass'],          check: () => idleSeconds() >= 600 },
  { id: 'frenzy',     hidden: true, icon: '⚡', px: ['bolt', '#ff7a1a'],    check: () => clicksInLast(2) >= 15 },
  { id: 'shakes100',  hidden: true, icon: '🥤', px: { building: 'shaker' }, check: s => s.buildings.shaker >= 100 },
  { id: 'loser3',     hidden: true, icon: '😤', px: ['medal', '#9aa1ab'],   check: s => s.competitionsLost >= 3 },
  { id: 'broke',      hidden: true, icon: '💸', px: ['coin', '#9aa1ab'],    check: s => s.gains < 1 && s.runEarned >= 1e6 },
  { id: 'pre10',      hidden: true, icon: '☕', px: ['tub', '#4aa3df'],     check: s => s.preworkoutClicks >= 10 },
  { id: 'pointless',  hidden: true, icon: '🙃', px: ['arrows', '#ff4d6d'],  check: s => s.pointlessRebirths >= 1 },
  { id: 'legbalance', hidden: true, icon: '⚖️', px: ['foot', '#ffd34d'],    check: s => s.skills.includes('legs_skip') && s.skills.includes('legs_love') },
];
applyTexts(ACHIEVEMENTS, 'achievements');

// Tutorial: Schritt-Nummer im Spielstand, ab TUTORIAL_DONE ist es fertig (oder übersprungen)
const TUTORIAL_DONE = 99;

const BUILDING_MAP = Object.fromEntries(BUILDINGS.map(b => [b.id, b]));
const UPGRADE_MAP = Object.fromEntries(UPGRADES.map(u => [u.id, u]));
const TU_MAP = Object.fromEntries(TROPHY_UPGRADES.map(t => [t.id, t]));
const SKILL_MAP = Object.fromEntries(SKILLS.map(k => [k.id, k]));
const THEME_MAP = Object.fromEntries(GYM_THEMES.map(t => [t.id, t]));
