// Alle Spielinhalte: Gebäude, Upgrades, Trophäen-Shop, Erfolge.

// Jedes weitere Gebäude derselben Sorte kostet 18 % mehr (Cookie Clicker: 15 %).
const COST_GROWTH = 1.18;

const BUILDINGS = [
  { id: 'partner',    name: 'Trainingspartner',   icon: '🧍', baseCost: 15,     gps: 0.1,    desc: 'Zählt deine Wiederholungen mit und spornt dich an.' },
  { id: 'shaker',     name: 'Proteinshake-Mixer', icon: '🥤', baseCost: 120,    gps: 0.8,    desc: 'Frischer Shake nach jedem Satz.' },
  { id: 'bench',      name: 'Hantelbank',         icon: '🪑', baseCost: 1100,   gps: 5,      desc: 'Bankdrücken rund um die Uhr.' },
  { id: 'squat',      name: 'Squat Rack',         icon: '🦵', baseCost: 4500,   gps: 18,     desc: 'Kniebeugen bis die Beine zittern.', legs: true },
  { id: 'trainer',    name: 'Personal Trainer',   icon: '🏋️', baseCost: 10000,  gps: 30,     desc: 'Schreibt dir den perfekten Trainingsplan.' },
  { id: 'homegym',    name: 'Home Gym',           icon: '🏠', baseCost: 95000,  gps: 170,    desc: 'Trainieren, ohne das Haus zu verlassen.' },
  { id: 'lab',        name: 'Supplement-Labor',   icon: '💊', baseCost: 9e5,    gps: 950,    desc: 'Entwickelt das ultimative Pre-Workout.' },
  { id: 'legstation', name: 'Beinpresse-Station', icon: '🦿', baseCost: 3.5e6,  gps: 2900,   desc: 'Eine ganze Halle nur für Beine.', legs: true },
  { id: 'studio',     name: 'Fitnessstudio',      icon: '🏢', baseCost: 8.5e6,  gps: 5200,   desc: 'Hunderte Mitglieder pumpen für dich.' },
  { id: 'influencer', name: 'Fitness-Influencer', icon: '📱', baseCost: 8e7,    gps: 29000,  desc: 'Millionen Follower machen deine Übungen nach.' },
  { id: 'chain',      name: 'Gym-Kette',          icon: '🌍', baseCost: 7.5e8,  gps: 160000, desc: 'Ein Studio in jeder Stadt der Welt.' },
  { id: 'olympia',    name: 'Olympia-Zentrum',    icon: '🏟️', baseCost: 7e9,    gps: 9e5,    desc: 'Hier trainieren die Besten der Besten.' },
  { id: 'genlab',     name: 'Gen-Labor',          icon: '🧬', baseCost: 6.5e10, gps: 5e6,    desc: 'Muskelfasern direkt aus dem Reagenzglas.' },
  { id: 'space',      name: 'Weltraum-Gym',       icon: '🚀', baseCost: 6e11,   gps: 2.8e7,  desc: 'Schwerelos? Nicht mit diesen Gewichten.' },
  { id: 'multiverse', name: 'Multiversum-Gym',    icon: '🌀', baseCost: 5.5e12, gps: 1.6e8,  desc: 'Unendlich viele Versionen von dir trainieren gleichzeitig.' },
];

// --- Upgrades -------------------------------------------------------------
// effect.type: 'building' (Gebäude ×mult), 'click' (Klick ×mult),
//              'clickGps' (Klick + pct der Gains/s), 'global' (alles ×mult)
// legs: true → wird durch den Skill "Skip Leg Day" gesperrt

const TIER_REQS  = [1, 10, 25, 50, 100, 150, 200];
const TIER_COSTS = [10, 50, 500, 5000, 5e4, 5e5, 5e6];
const TIER_NAMES = ['Saubere Technik', 'Progressive Overload', 'Periodisierung', 'Deload-Woche', 'Elite-Programm', 'Weltklasse-Coaching', 'Legendärer Status'];

const UPGRADES = [
  // Klick-Upgrades
  { id: 'gloves',     name: 'Gewichtheber-Handschuhe', icon: '🧤', cost: 100,    desc: 'Klicks bringen doppelt so viel.',            effect: { type: 'click', mult: 2 },       unlock: s => s.runClicks >= 25 },
  { id: 'chalk',      name: 'Kreidepulver',            icon: '✋', cost: 600,    desc: 'Klicks bringen doppelt so viel.',            effect: { type: 'click', mult: 2 },       unlock: s => s.runClicks >= 100 },
  { id: 'preworkout', name: 'Pre-Workout',             icon: '⚡', cost: 8000,   desc: 'Klicks bringen doppelt so viel.',            effect: { type: 'click', mult: 2 },       unlock: s => s.runClicks >= 300 },
  { id: 'belt',       name: 'Gewichthebergürtel',      icon: '🥋', cost: 60000,  desc: 'Klicks bringen zusätzlich 1 % deiner Gains/s.', effect: { type: 'clickGps', pct: 0.01 }, unlock: s => s.runClicks >= 600 },
  { id: 'wraps',      name: 'Kniebandagen',            icon: '🩹', cost: 6e6,    desc: 'Klicks bringen zusätzlich 1 % deiner Gains/s.', effect: { type: 'clickGps', pct: 0.01 }, unlock: s => s.runClicks >= 1500, legs: true },
  { id: 'mmc',        name: 'Mind-Muscle-Connection',  icon: '🧠', cost: 6e8,    desc: 'Klicks bringen zusätzlich 1 % deiner Gains/s.', effect: { type: 'clickGps', pct: 0.01 }, unlock: s => s.runClicks >= 3000 },
  { id: 'straps',     name: 'Zughilfen',               icon: '🪢', cost: 6e10,   desc: 'Klicks bringen zusätzlich 2 % deiner Gains/s.', effect: { type: 'clickGps', pct: 0.02 }, unlock: s => s.runClicks >= 5000 },

  // Globale Upgrades
  { id: 'mealprep',   name: 'Meal Prep',          icon: '🍱', cost: 20000,  desc: 'Alle Gains +10 %.', effect: { type: 'global', mult: 1.10 }, unlock: s => s.runEarned >= 5000 },
  { id: 'legday',     name: 'Leg Day Pflicht',    icon: '📅', cost: 2.5e5,  desc: 'Alle Gains +10 %.', effect: { type: 'global', mult: 1.10 }, unlock: s => s.runEarned >= 6e4, legs: true },
  { id: 'sleep',      name: '8 Stunden Schlaf',   icon: '😴', cost: 4e5,    desc: 'Alle Gains +10 %.', effect: { type: 'global', mult: 1.10 }, unlock: s => s.runEarned >= 1e5 },
  { id: 'calves',     name: 'Wadenmaschine',      icon: '🦶', cost: 1.2e8,  desc: 'Alle Gains +15 %.', effect: { type: 'global', mult: 1.15 }, unlock: s => s.runEarned >= 3e7, legs: true },
  { id: 'creatine',   name: 'Kreatin',            icon: '🧪', cost: 1.5e7,  desc: 'Alle Gains +15 %.', effect: { type: 'global', mult: 1.15 }, unlock: s => s.runEarned >= 4e6 },
  { id: 'nutrition',  name: 'Ernährungsberater',  icon: '🥗', cost: 2e9,    desc: 'Alle Gains +20 %.', effect: { type: 'global', mult: 1.20 }, unlock: s => s.runEarned >= 5e8 },
  { id: 'science',    name: 'Sportwissenschaft',  icon: '🔬', cost: 4e11,   desc: 'Alle Gains +25 %.', effect: { type: 'global', mult: 1.25 }, unlock: s => s.runEarned >= 1e11 },
  { id: 'halloffame', name: 'Hall of Fame',       icon: '🏛️', cost: 1e14,   desc: 'Alle Gains +30 %.', effect: { type: 'global', mult: 1.30 }, unlock: s => s.runEarned >= 2e13 },
];

// Pro Gebäude automatisch 7 Stufen-Upgrades (je ×2)
for (const b of BUILDINGS) {
  TIER_REQS.forEach((req, i) => {
    UPGRADES.push({
      id: `b_${b.id}_${i}`,
      name: `${b.name}: ${TIER_NAMES[i]}`,
      icon: b.icon,
      cost: b.baseCost * TIER_COSTS[i],
      desc: `${b.name} produzieren doppelt so viel. (ab ${req} Stück)`,
      effect: { type: 'building', target: b.id, mult: 2 },
      unlock: s => s.buildings[b.id] >= req,
      legs: !!b.legs,
    });
  });
}

// --- Trophäen-Shop (bleibt nach der Wiedergeburt) --------------------------

const TROPHY_UPGRADES = [
  { id: 'memory',     name: 'Muskelgedächtnis',     icon: '🧠', cost: 1,  desc: 'Starte jede neue Runde mit 1.000 Gains.' },
  { id: 'regular',    name: 'Stammkunde',           icon: '🧍', cost: 2,  desc: 'Starte jede neue Runde mit 10 Trainingspartnern.' },
  { id: 'talent',     name: 'Naturtalent',          icon: '⚡', cost: 3,  desc: 'Klicks bringen dauerhaft 3× so viel.' },
  { id: 'network',    name: 'Coach-Netzwerk',       icon: '🤝', cost: 5,  desc: 'Alle Gebäude kosten 10 % weniger.' },
  { id: 'discipline', name: 'Disziplin',            icon: '🌙', cost: 8,  desc: 'Offline-Fortschritt steigt von 10 % auf 50 %.' },
  { id: 'lucky',      name: 'Proteinriegel-Magnet', icon: '🍫', cost: 12, desc: 'Goldene Proteinriegel erscheinen doppelt so oft.' },
  { id: 'veteran',    name: 'Wettkampf-Veteran',    icon: '🎖️', cost: 20, desc: 'Gewonnene Wettkämpfe geben +1 Trophäe extra.' },
  { id: 'legacy',     name: 'Vermächtnis',          icon: '👑', cost: 40, desc: 'Jede Trophäe gibt +1,5 % statt +1 % Gains.' },
];

// --- Skill-Tree "Trainingsstil" (kostet Trophäen) --------------------------
// Pro Ast entscheidest du dich für eine Seite (side 0 oder 1), die andere wird gesperrt.
// Zurücksetzen geht nur bei einer Wiedergeburt – dann gibt's alle Trophäen zurück.

const SKILL_BRANCHES = [
  { id: 'legs',  name: 'Beine',        icon: '🦵' },
  { id: 'diet',  name: 'Ernährung',    icon: '🍽️' },
  { id: 'style', name: 'Trainingsart', icon: '🏋️' },
];

const SKILLS = [
  { id: 'legs_skip',    branch: 'legs',  side: 0, tier: 1, cost: 2, icon: '🐔', name: 'Skip Leg Day',
    desc: 'Klicks ×2. Die Beinpresse fliegt aus deinem Training, deine Muskeln wachsen schneller. ⚠️ Alle Bein-Gebäude und Bein-Upgrades werden gesperrt. Hühnerbeine inklusive.' },
  { id: 'legs_love',    branch: 'legs',  side: 1, tier: 1, cost: 2, icon: '🦵', name: 'Leg Day Lover',
    desc: 'Bein-Gebäude produzieren 3× so viel. Neue Übung: Kniebeugen. Riesige Beine – aber der Oberkörper wächst langsamer.' },
  { id: 'legs_skip2',   branch: 'legs',  side: 0, tier: 2, cost: 5, icon: '🦾', name: 'Nur noch Bizeps', requires: 'legs_skip',
    desc: 'Klicks bringen zusätzlich 2 % deiner Gains/s.' },
  { id: 'legs_love2',   branch: 'legs',  side: 1, tier: 2, cost: 5, icon: '🗿', name: 'Quad-Gott', requires: 'legs_love',
    desc: 'Bein-Gebäude nochmal ×2 und alle Gains +10 %.' },

  { id: 'diet_bulk',    branch: 'diet',  side: 0, tier: 1, cost: 2, icon: '🍔', name: 'Dirty Bulk',
    desc: 'Gebäude produzieren +50 %, aber Klicks bringen −25 %.' },
  { id: 'diet_cut',     branch: 'diet',  side: 1, tier: 1, cost: 2, icon: '🥦', name: 'Clean Cut',
    desc: 'Klicks ×2 und goldene Proteinriegel kommen öfter, aber Gebäude produzieren −10 %.' },
  { id: 'diet_bulk2',   branch: 'diet',  side: 0, tier: 2, cost: 5, icon: '🥩', name: 'Masse-Phase', requires: 'diet_bulk',
    desc: 'Gebäude produzieren nochmal +25 % und kosten 5 % weniger.' },
  { id: 'diet_cut2',    branch: 'diet',  side: 1, tier: 2, cost: 5, icon: '✨', name: 'Shredded', requires: 'diet_cut',
    desc: 'Der Pump vom goldenen Riegel ist ×10 statt ×7 und hält 100 statt 77 Sekunden.' },

  { id: 'style_power',  branch: 'style', side: 0, tier: 1, cost: 2, icon: '💪', name: 'Powerlifter',
    desc: 'Jede Wiederholung zählt doppelt fürs Kraft-Level, aber Wettkämpfe brauchen 25 % mehr Wiederholungen.' },
  { id: 'style_cardio', branch: 'style', side: 1, tier: 1, cost: 2, icon: '🏃', name: 'Cardio',
    desc: '100 % Offline-Fortschritt und 30 statt 20 Sekunden bei Wettkämpfen, aber das Kraft-Level steigt 25 % langsamer.' },
  { id: 'style_power2', branch: 'style', side: 0, tier: 2, cost: 5, icon: '🏆', name: '1RM-Jäger', requires: 'style_power',
    desc: 'Jedes Kraft-Level gibt +6 % statt +3 % Klick-Stärke.' },
  { id: 'style_cardio2', branch: 'style', side: 1, tier: 2, cost: 5, icon: '🏅', name: 'Marathon', requires: 'style_cardio',
    desc: 'Offline-Fortschritt bis zu 24 statt 12 Stunden und gewonnene Wettkämpfe geben +1 Trophäe.' },
];

// --- Erfolge (je +1 % auf alle Gains) ---------------------------------------

const ACHIEVEMENTS = [
  { id: 'click1',     icon: '👆', name: 'Erste Wiederholung',     desc: 'Klicke zum ersten Mal.',                 check: s => s.allTimeClicks >= 1 },
  { id: 'click1k',    icon: '💪', name: 'Warm-up erledigt',       desc: '1.000 Wiederholungen insgesamt.',        check: s => s.allTimeClicks >= 1000 },
  { id: 'click10k',   icon: '🔥', name: 'Muskelkater',            desc: '10.000 Wiederholungen insgesamt.',       check: s => s.allTimeClicks >= 1e4 },
  { id: 'click100k',  icon: '🦍', name: 'Eiserner Wille',         desc: '100.000 Wiederholungen insgesamt.',      check: s => s.allTimeClicks >= 1e5 },
  { id: 'earn1k',     icon: '🪙', name: 'Erste Gains',            desc: '1.000 Gains verdient.',                  check: s => s.allTimeEarned >= 1000 },
  { id: 'earn1m',     icon: '💰', name: 'Muskel-Millionär',       desc: '1 Mio. Gains verdient.',                 check: s => s.allTimeEarned >= 1e6 },
  { id: 'earn1b',     icon: '🏦', name: 'Masse-Monster',          desc: '1 Mrd. Gains verdient.',                 check: s => s.allTimeEarned >= 1e9 },
  { id: 'earn1t',     icon: '🗿', name: 'Titan',                  desc: '1 Bio. Gains verdient.',                 check: s => s.allTimeEarned >= 1e12 },
  { id: 'gps10',      icon: '⏱️', name: 'Läuft von allein',       desc: '10 Gains pro Sekunde.',                  check: (s, d) => d.gps >= 10 },
  { id: 'gps1k',      icon: '⚙️', name: 'Maschine',               desc: '1.000 Gains pro Sekunde.',               check: (s, d) => d.gps >= 1000 },
  { id: 'gps1m',      icon: '🏭', name: 'Gains-Fabrik',           desc: '1 Mio. Gains pro Sekunde.',              check: (s, d) => d.gps >= 1e6 },
  { id: 'build1',     icon: '🏗️', name: 'Erste Investition',      desc: 'Kaufe dein erstes Gebäude.',             check: s => BUILDINGS.some(b => s.buildings[b.id] > 0) },
  { id: 'partner50',  icon: '👥', name: 'Ganze Trainingsgruppe',  desc: 'Besitze 50 Trainingspartner.',           check: s => s.buildings.partner >= 50 },
  { id: 'allb',       icon: '🏢', name: 'Volles Studio',          desc: 'Besitze die ersten 7 Gebäudearten (ohne Bein-Gebäude).', check: s => BUILDINGS.filter(b => !b.legs).slice(0, 7).every(b => s.buildings[b.id] > 0) },
  { id: 'chicken',    icon: '🐔', name: 'Hühnerbeine',            desc: 'Wähle Skip Leg Day.',                    check: s => s.skills.includes('legs_skip') },
  { id: 'treeall',    icon: '🌳', name: 'Baumkletterer',          desc: 'Wähle in allen drei Ästen einen Skill.', check: s => SKILL_BRANCHES.every(br => SKILLS.some(k => k.branch === br.id && s.skills.includes(k.id))) },
  { id: 'prestige1',  icon: '🔄', name: 'Neuanfang',              desc: 'Mach deine erste Wiedergeburt mit Trophäen-Gewinn.', check: s => s.prestigeCount >= 1 },
  { id: 'prestige5',  icon: '♻️', name: 'Ewiger Kreislauf',       desc: 'Mach 5 Wiedergeburten mit Trophäen-Gewinn.',         check: s => s.prestigeCount >= 5 },
  { id: 'golden1',    icon: '🍫', name: 'Süße Belohnung',         desc: 'Klicke einen goldenen Proteinriegel.',   check: s => s.goldenClicks >= 1 },
  { id: 'golden25',   icon: '🎯', name: 'Riegel-Jäger',           desc: 'Klicke 25 goldene Proteinriegel.',       check: s => s.goldenClicks >= 25 },
  { id: 'comp1',      icon: '🎤', name: 'Auf der Bühne',          desc: 'Gewinne einen Wettkampf.',               check: s => s.competitionsWon >= 1 },
  { id: 'str10',      icon: '🦾', name: 'Stark wie ein Bär',      desc: 'Erreiche Kraft-Level 10.',               check: (s, d) => d.strength.level >= 10 },
];

const BUILDING_MAP = Object.fromEntries(BUILDINGS.map(b => [b.id, b]));
const UPGRADE_MAP = Object.fromEntries(UPGRADES.map(u => [u.id, u]));
const TU_MAP = Object.fromEntries(TROPHY_UPGRADES.map(t => [t.id, t]));
const SKILL_MAP = Object.fromEntries(SKILLS.map(k => [k.id, k]));
