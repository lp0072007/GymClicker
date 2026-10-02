// Alle Spielinhalte: Gebäude, Upgrades, Trophäen-Shop, Gym-Hintergründe, Skill-Tree, Erfolge.
// icon = Emoji (für Meldungen), px = Pixel-Icon [Motiv, Farbe] (siehe js/icons.js)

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
  { id: 'timegym',    name: 'Zeitreise-Gym',      icon: '⏳', baseCost: 5e13,   gps: 9e8,    desc: 'Trainiert gestern, damit du heute stärker bist.' },
  { id: 'godgym',     name: 'Gym der Götter',     icon: '⚡', baseCost: 4.5e14, gps: 5e9,    desc: 'Zeus spottet dich persönlich.' },
  { id: 'blackhole',  name: 'Schwarzes-Loch-Gym', icon: '🕳️', baseCost: 4e15,   gps: 2.8e10, desc: 'Hier ist die Schwerkraft wirklich schwer.' },
  { id: 'bigbang',    name: 'Urknall-Studio',     icon: '💥', baseCost: 3.5e16, gps: 1.6e11, desc: 'Hier fing alles an – auch dein erster Satz.' },
];

// --- Upgrades -------------------------------------------------------------
// effect.type: 'building' (Gebäude ×mult), 'click' (Klick ×mult), 'clickGps' (Klick + pct der Gains/s),
//              'global' (alles ×mult), 'synergy' (Gebäude target +pct je Gebäude source)
// legs: true → wird durch den Skill "Skip Leg Day" gesperrt

const TIER_REQS  = [1, 10, 25, 50, 100, 150, 200];
const TIER_COSTS = [10, 50, 500, 5000, 5e4, 5e5, 5e6];
const TIER_NAMES = ['Saubere Technik', 'Progressive Overload', 'Periodisierung', 'Deload-Woche', 'Elite-Programm', 'Weltklasse-Coaching', 'Legendärer Status'];

const UPGRADES = [
  // Klick-Upgrades
  { id: 'gloves',     name: 'Gewichtheber-Handschuhe', icon: '🧤', px: ['glove', '#8a5cff'],  cost: 100,    desc: 'Klicks bringen doppelt so viel.',            effect: { type: 'click', mult: 2 },       unlock: s => s.runClicks >= 25 },
  { id: 'chalk',      name: 'Kreidepulver',            icon: '✋', px: ['glove', '#eeeeee'],  cost: 600,    desc: 'Klicks bringen doppelt so viel.',            effect: { type: 'click', mult: 2 },       unlock: s => s.runClicks >= 100 },
  { id: 'preworkout', name: 'Pre-Workout',             icon: '⚡', px: ['bolt', '#ffd34d'],   cost: 8000,   desc: 'Klicks bringen doppelt so viel.',            effect: { type: 'click', mult: 2 },       unlock: s => s.runClicks >= 300 },
  { id: 'belt',       name: 'Gewichthebergürtel',      icon: '🥋', px: ['belt', '#8a5a2b'],   cost: 60000,  desc: 'Klicks bringen zusätzlich 1 % deiner Gains/s.', effect: { type: 'clickGps', pct: 0.01 }, unlock: s => s.runClicks >= 600 },
  { id: 'wraps',      name: 'Kniebandagen',            icon: '🩹', px: ['bandage', '#e8c39e'], cost: 6e6,   desc: 'Klicks bringen zusätzlich 1 % deiner Gains/s.', effect: { type: 'clickGps', pct: 0.01 }, unlock: s => s.runClicks >= 1500, legs: true },
  { id: 'mmc',        name: 'Mind-Muscle-Connection',  icon: '🧠', px: ['brain', '#ff9ec1'],  cost: 6e8,    desc: 'Klicks bringen zusätzlich 1 % deiner Gains/s.', effect: { type: 'clickGps', pct: 0.01 }, unlock: s => s.runClicks >= 3000 },
  { id: 'straps',     name: 'Zughilfen',               icon: '🪢', px: ['rope', '#c9a227'],   cost: 6e10,   desc: 'Klicks bringen zusätzlich 2 % deiner Gains/s.', effect: { type: 'clickGps', pct: 0.02 }, unlock: s => s.runClicks >= 5000 },

  // Globale Upgrades
  { id: 'mealprep',   name: 'Meal Prep',             icon: '🍱', px: ['bento'],              cost: 20000,  desc: 'Alle Gains +10 %.', effect: { type: 'global', mult: 1.10 }, unlock: s => s.runEarned >= 5000 },
  { id: 'legday',     name: 'Leg Day Pflicht',       icon: '📅', px: ['calendar'],           cost: 2.5e5,  desc: 'Alle Gains +10 %.', effect: { type: 'global', mult: 1.10 }, unlock: s => s.runEarned >= 6e4, legs: true },
  { id: 'sleep',      name: '8 Stunden Schlaf',      icon: '😴', px: ['moon', '#ffe08a'],    cost: 4e5,    desc: 'Alle Gains +10 %.', effect: { type: 'global', mult: 1.10 }, unlock: s => s.runEarned >= 1e5 },
  { id: 'calves',     name: 'Wadenmaschine',         icon: '🦶', px: ['foot'],               cost: 1.2e8,  desc: 'Alle Gains +15 %.', effect: { type: 'global', mult: 1.15 }, unlock: s => s.runEarned >= 3e7, legs: true },
  { id: 'creatine',   name: 'Kreatin',               icon: '🧪', px: ['flask', '#7fd3ff'],   cost: 1.5e7,  desc: 'Alle Gains +15 %.', effect: { type: 'global', mult: 1.15 }, unlock: s => s.runEarned >= 4e6 },
  { id: 'nutrition',  name: 'Ernährungsberater',     icon: '🥗', px: ['leaf', '#3fa56f'],    cost: 2e9,    desc: 'Alle Gains +20 %.', effect: { type: 'global', mult: 1.20 }, unlock: s => s.runEarned >= 5e8 },
  { id: 'science',    name: 'Sportwissenschaft',     icon: '🔬', px: ['dna'],                cost: 4e11,   desc: 'Alle Gains +25 %.', effect: { type: 'global', mult: 1.25 }, unlock: s => s.runEarned >= 1e11 },
  { id: 'halloffame', name: 'Hall of Fame',          icon: '🏛️', px: ['pillar', '#d9d2c0'],  cost: 1e14,   desc: 'Alle Gains +30 %.', effect: { type: 'global', mult: 1.30 }, unlock: s => s.runEarned >= 2e13 },
  { id: 'cosmos',     name: 'Kosmisches Bewusstsein', icon: '🌌', px: ['star', '#c77dff'],   cost: 1e17,   desc: 'Alle Gains +35 %.', effect: { type: 'global', mult: 1.35 }, unlock: s => s.runEarned >= 2e16 },
];

// Pro Gebäude automatisch 7 Stufen-Upgrades (je ×2)
for (const b of BUILDINGS) {
  TIER_REQS.forEach((req, i) => {
    UPGRADES.push({
      id: `b_${b.id}_${i}`,
      name: `${b.name}: ${TIER_NAMES[i]}`,
      icon: b.icon,
      px: { building: b.id, tier: i },
      cost: b.baseCost * TIER_COSTS[i],
      desc: `${b.name} produzieren doppelt so viel. (ab ${req} Stück)`,
      effect: { type: 'building', target: b.id, mult: 2 },
      unlock: s => s.buildings[b.id] >= req,
      legs: !!b.legs,
    });
  });
}

// Synergien: ein Gebäude macht ein anderes stärker – so bleiben auch alte Gebäude im späten Spiel wichtig
const SYNERGIES = [
  { id: 'syn_group',      name: 'Gruppentraining',     target: 'partner',    source: 'trainer',    pct: 0.02 },
  { id: 'syn_formula',    name: 'Geheimrezeptur',      target: 'shaker',     source: 'lab',        pct: 0.02 },
  { id: 'syn_shakebar',   name: 'Shake-Bar',           target: 'shaker',     source: 'studio',     pct: 0.02 },
  { id: 'syn_garage',     name: 'Garagen-Franchise',   target: 'homegym',    source: 'chain',      pct: 0.02 },
  { id: 'syn_viral',      name: 'Viral gehen',         target: 'studio',     source: 'influencer', pct: 0.01 },
  { id: 'syn_scouting',   name: 'Talentscouts',        target: 'olympia',    source: 'chain',      pct: 0.01 },
  { id: 'syn_serum',      name: 'Super-Serum',         target: 'lab',        source: 'genlab',     pct: 0.02 },
  { id: 'syn_zerog',      name: 'Schwerelos-Training', target: 'olympia',    source: 'space',      pct: 0.01 },
  { id: 'syn_paradox',    name: 'Zeitparadox',         target: 'multiverse', source: 'timegym',    pct: 0.01 },
  { id: 'syn_divine',     name: 'Göttlicher Segen',    target: 'bench',      source: 'godgym',     pct: 0.05 },
  { id: 'syn_horizon',    name: 'Ereignishorizont',    target: 'space',      source: 'blackhole',  pct: 0.01 },
  { id: 'syn_origin',     name: 'Ursprung aller Gains', target: 'partner',   source: 'bigbang',    pct: 0.10 },
];
for (const syn of SYNERGIES) {
  const t = BUILDINGS.find(b => b.id === syn.target);
  const src = BUILDINGS.find(b => b.id === syn.source);
  UPGRADES.push({
    id: syn.id,
    name: `🔗 ${syn.name}`,
    icon: '🔗',
    px: { building: t.id, synergy: true },
    cost: Math.max(t.baseCost, src.baseCost) * 25,
    desc: `${t.name} produzieren +${Math.round(syn.pct * 100)} % pro ${src.name}. (ab 15 ${t.name} & 5 ${src.name})`,
    effect: { type: 'synergy', target: t.id, source: src.id, pct: syn.pct },
    unlock: s => s.buildings[t.id] >= 15 && s.buildings[src.id] >= 5,
    legs: !!(t.legs || src.legs),
  });
}

// --- Trophäen-Shop (bleibt nach der Wiedergeburt) --------------------------

const TROPHY_UPGRADES = [
  { id: 'memory',     name: 'Muskelgedächtnis',     icon: '🧠', px: ['brain', '#ff9ec1'],  cost: 1,  desc: 'Starte jede neue Runde mit 1.000 Gains.' },
  { id: 'regular',    name: 'Stammkunde',           icon: '🧍', px: { building: 'partner' }, cost: 2, desc: 'Starte jede neue Runde mit 10 Trainingspartnern.' },
  { id: 'talent',     name: 'Naturtalent',          icon: '⚡', px: ['bolt', '#ffd34d'],   cost: 3,  desc: 'Klicks bringen dauerhaft 3× so viel.' },
  { id: 'network',    name: 'Coach-Netzwerk',       icon: '🤝', px: ['link', '#9aa1ab'],   cost: 5,  desc: 'Alle Gebäude kosten 10 % weniger.' },
  { id: 'discipline', name: 'Disziplin',            icon: '🌙', px: ['moon', '#ffe08a'],   cost: 8,  desc: 'Offline-Fortschritt steigt von 10 % auf 50 %.' },
  { id: 'lucky',      name: 'Proteinriegel-Magnet', icon: '🍫', px: ['bar'],               cost: 12, desc: 'Goldene Proteinriegel erscheinen doppelt so oft.' },
  { id: 'veteran',    name: 'Wettkampf-Veteran',    icon: '🎖️', px: ['medal'],             cost: 20, desc: 'Gewonnene Wettkämpfe geben +1 Trophäe extra.' },
  { id: 'legacy',     name: 'Vermächtnis',          icon: '👑', px: ['crown'],             cost: 40, desc: 'Jede Trophäe gibt +1,5 % statt +1 % Gains.' },
];

// --- Gym-Hintergründe (im Trophäen-Shop) ------------------------------------
// Jeder gekaufte Hintergrund gibt dauerhaft einen kleinen Bonus – auch wenn gerade ein anderer aktiv ist.

const GYM_THEMES = [
  { id: 'classic',  name: 'Fitnessstudio', icon: '🏋️', cost: 0,  bonus: 0,    desc: 'Das klassische Studio mit Spiegel und Ziegelwand.' },
  { id: 'basement', name: 'Kellergym',     icon: '🧱', cost: 2,  bonus: 0.02, desc: 'Nackte Glühbirnen, Beton und Graffiti – Old School!' },
  { id: 'beach',    name: 'Muscle Beach',  icon: '🏖️', cost: 6,  bonus: 0.04, desc: 'Training unter freiem Himmel mit Meer und Palmen – tagsüber Sonne, nachts Mond.' },
  { id: 'arena',    name: 'Profi-Arena',   icon: '🏟️', cost: 15, bonus: 0.06, desc: 'Holzboden, Scheinwerfer und Siegerbanner.' },
  { id: 'station',  name: 'Raumstation',   icon: '🛰️', cost: 35, bonus: 0.10, desc: 'Trainieren mit Blick auf die Erde.' },
];

// --- Skill-Tree "Trainingsstil" (kostet ⭐ Erfahrung) ----------------------
// Pro Ast entscheidest du dich für eine Seite (side 0 oder 1), die andere wird gesperrt.
// Zurücksetzen geht nur bei einer Wiedergeburt – dann gibt's alle Erfahrung zurück.

const SKILL_BRANCHES = [
  { id: 'legs',  name: 'Beine',        icon: '🦵' },
  { id: 'diet',  name: 'Ernährung',    icon: '🍽️' },
  { id: 'style', name: 'Trainingsart', icon: '🏋️' },
];

const SKILLS = [
  { id: 'legs_skip',    branch: 'legs',  side: 0, tier: 1, cost: 2, icon: '🐔', px: ['chicken'], name: 'Skip Leg Day',
    desc: 'Klicks ×2. Die Beinpresse fliegt aus deinem Training, deine Muskeln wachsen schneller. ⚠️ Alle Bein-Gebäude und Bein-Upgrades werden gesperrt. Hühnerbeine inklusive.' },
  { id: 'legs_love',    branch: 'legs',  side: 1, tier: 1, cost: 2, icon: '🦵', px: ['foot'], name: 'Leg Day Lover',
    desc: 'Bein-Gebäude produzieren 3× so viel. Neue Übung: Kniebeugen. Riesige Beine – aber der Oberkörper wächst langsamer.' },
  { id: 'legs_skip2',   branch: 'legs',  side: 0, tier: 2, cost: 5, icon: '🦾', px: ['arm'], name: 'Nur noch Bizeps', requires: 'legs_skip',
    desc: 'Klicks bringen zusätzlich 2 % deiner Gains/s.' },
  { id: 'legs_love2',   branch: 'legs',  side: 1, tier: 2, cost: 5, icon: '🗿', px: ['pillar', '#9aa1ab'], name: 'Quad-Gott', requires: 'legs_love',
    desc: 'Bein-Gebäude nochmal ×2 und alle Gains +10 %.' },

  { id: 'diet_bulk',    branch: 'diet',  side: 0, tier: 1, cost: 2, icon: '🍔', px: ['burger'], name: 'Dirty Bulk',
    desc: 'Gebäude produzieren +50 %, aber Klicks bringen −25 %.' },
  { id: 'diet_cut',     branch: 'diet',  side: 1, tier: 1, cost: 2, icon: '🥦', px: ['leaf', '#3fa56f'], name: 'Clean Cut',
    desc: 'Klicks ×2 und goldene Proteinriegel kommen öfter, aber Gebäude produzieren −10 %.' },
  { id: 'diet_bulk2',   branch: 'diet',  side: 0, tier: 2, cost: 5, icon: '🥩', px: ['bento'], name: 'Masse-Phase', requires: 'diet_bulk',
    desc: 'Gebäude produzieren nochmal +25 % und kosten 5 % weniger.' },
  { id: 'diet_cut2',    branch: 'diet',  side: 1, tier: 2, cost: 5, icon: '✨', px: ['star', '#ffe08a'], name: 'Shredded', requires: 'diet_cut',
    desc: 'Der Pump vom goldenen Riegel ist ×10 statt ×7 und hält 100 statt 77 Sekunden.' },

  { id: 'style_power',  branch: 'style', side: 0, tier: 1, cost: 2, icon: '💪', px: ['dumbbell'], name: 'Powerlifter',
    desc: 'Jede Wiederholung zählt doppelt fürs Kraft-Level, aber Wettkämpfe brauchen 25 % mehr Wiederholungen.' },
  { id: 'style_cardio', branch: 'style', side: 1, tier: 1, cost: 2, icon: '🏃', px: ['heart', '#ff4d6d'], name: 'Cardio',
    desc: '100 % Offline-Fortschritt und 30 statt 20 Sekunden bei Wettkämpfen, aber das Kraft-Level steigt 25 % langsamer.' },
  { id: 'style_power2', branch: 'style', side: 0, tier: 2, cost: 5, icon: '🏆', px: ['trophy'], name: '1RM-Jäger', requires: 'style_power',
    desc: 'Jedes Kraft-Level gibt +6 % statt +3 % Klick-Stärke.' },
  { id: 'style_cardio2', branch: 'style', side: 1, tier: 2, cost: 5, icon: '🏅', px: ['medal'], name: 'Marathon', requires: 'style_cardio',
    desc: 'Offline-Fortschritt bis zu 24 statt 12 Stunden und gewonnene Wettkämpfe geben +1 Trophäe.' },
];

// --- Erfolge (je +1 % auf alle Gains) ---------------------------------------
// hidden: true → versteckter Erfolg, Name und Ziel bleiben geheim, bis man ihn hat

const hourNow = () => new Date().getHours();

const ACHIEVEMENTS = [
  { id: 'click1',     icon: '👆', px: ['finger'],             name: 'Erste Wiederholung',     desc: 'Klicke zum ersten Mal.',                 check: s => s.allTimeClicks >= 1 },
  { id: 'click1k',    icon: '💪', px: ['arm'],                name: 'Warm-up erledigt',       desc: '1.000 Wiederholungen insgesamt.',        check: s => s.allTimeClicks >= 1000 },
  { id: 'click10k',   icon: '🔥', px: ['flame'],              name: 'Muskelkater',            desc: '10.000 Wiederholungen insgesamt.',       check: s => s.allTimeClicks >= 1e4 },
  { id: 'click100k',  icon: '🦍', px: ['flame', '#4aa3df'],   name: 'Eiserner Wille',         desc: '100.000 Wiederholungen insgesamt.',      check: s => s.allTimeClicks >= 1e5 },
  { id: 'earn1k',     icon: '🪙', px: ['coin'],               name: 'Erste Gains',            desc: '1.000 Gains verdient.',                  check: s => s.allTimeEarned >= 1000 },
  { id: 'earn1m',     icon: '💰', px: ['bag'],                name: 'Muskel-Millionär',       desc: '1 Mio. Gains verdient.',                 check: s => s.allTimeEarned >= 1e6 },
  { id: 'earn1b',     icon: '🏦', px: ['pillar', '#ffd34d'],  name: 'Masse-Monster',          desc: '1 Mrd. Gains verdient.',                 check: s => s.allTimeEarned >= 1e9 },
  { id: 'earn1t',     icon: '🗿', px: ['trophy', '#9aa1ab'],  name: 'Titan',                  desc: '1 Bio. Gains verdient.',                 check: s => s.allTimeEarned >= 1e12 },
  { id: 'gps10',      icon: '⏱️', px: ['clock'],              name: 'Läuft von allein',       desc: '10 Gains pro Sekunde.',                  check: (s, d) => d.gps >= 10 },
  { id: 'gps1k',      icon: '⚙️', px: ['gear'],               name: 'Maschine',               desc: '1.000 Gains pro Sekunde.',               check: (s, d) => d.gps >= 1000 },
  { id: 'gps1m',      icon: '🏭', px: ['factory'],            name: 'Gains-Fabrik',           desc: '1 Mio. Gains pro Sekunde.',              check: (s, d) => d.gps >= 1e6 },
  { id: 'build1',     icon: '🏗️', px: ['dumbbell'],           name: 'Erste Investition',      desc: 'Kaufe dein erstes Gebäude.',             check: s => BUILDINGS.some(b => s.buildings[b.id] > 0) },
  { id: 'partner50',  icon: '👥', px: { building: 'partner' }, name: 'Ganze Trainingsgruppe', desc: 'Besitze 50 Trainingspartner.',           check: s => s.buildings.partner >= 50 },
  { id: 'allb',       icon: '🏢', px: { building: 'studio' }, name: 'Volles Studio',          desc: 'Besitze die ersten 7 Gebäudearten (ohne Bein-Gebäude).', check: s => BUILDINGS.filter(b => !b.legs).slice(0, 7).every(b => s.buildings[b.id] > 0) },
  { id: 'bigbang1',   icon: '💥', px: { building: 'bigbang' }, name: 'Am Anfang war der Urknall', desc: 'Besitze ein Urknall-Studio.',         check: s => s.buildings.bigbang >= 1 },
  { id: 'syn5',       icon: '🔗', px: ['link', '#4cd18a'],    name: 'Teamplayer',             desc: 'Kaufe 5 Synergie-Upgrades.',             check: s => s.upgrades.filter(id => id.startsWith('syn_')).length >= 5 },
  { id: 'chicken',    icon: '🐔', px: ['chicken'],            name: 'Hühnerbeine',            desc: 'Wähle Skip Leg Day.',                    check: s => s.skills.includes('legs_skip') },
  { id: 'treeall',    icon: '🌳', px: ['tree'],               name: 'Baumkletterer',          desc: 'Wähle in allen drei Ästen einen Skill.', check: s => SKILL_BRANCHES.every(br => SKILLS.some(k => k.branch === br.id && s.skills.includes(k.id))) },
  { id: 'prestige1',  icon: '🔄', px: ['arrows'],             name: 'Neuanfang',              desc: 'Mach deine erste Wiedergeburt mit Trophäen-Gewinn.', check: s => s.prestigeCount >= 1 },
  { id: 'prestige5',  icon: '♻️', px: ['arrows', '#4cd18a'],  name: 'Ewiger Kreislauf',       desc: 'Mach 5 Wiedergeburten mit Trophäen-Gewinn.',         check: s => s.prestigeCount >= 5 },
  { id: 'theme1',     icon: '🎨', px: ['brush'],              name: 'Innenarchitekt',         desc: 'Kaufe einen neuen Gym-Hintergrund.',     check: s => s.themes.length >= 2 },
  { id: 'golden1',    icon: '🍫', px: ['bar'],                name: 'Süße Belohnung',         desc: 'Klicke einen goldenen Proteinriegel.',   check: s => s.goldenClicks >= 1 },
  { id: 'golden25',   icon: '🎯', px: ['target'],             name: 'Riegel-Jäger',           desc: 'Klicke 25 goldene Proteinriegel.',       check: s => s.goldenClicks >= 25 },
  { id: 'pre1',       icon: '🔥', px: ['tub'],                name: 'Erster Booster',         desc: 'Fang eine fliegende Pre-Workout-Dose.',  check: s => s.preworkoutClicks >= 1 },
  { id: 'comp1',      icon: '🎤', px: ['mic'],                name: 'Auf der Bühne',          desc: 'Gewinne einen Wettkampf.',               check: s => s.competitionsWon >= 1 },
  { id: 'comp5',      icon: '🥇', px: ['medal'],              name: 'Seriensieger',           desc: 'Gewinne 5 Wettkämpfe.',                  check: s => s.competitionsWon >= 5 },
  { id: 'str10',      icon: '🦾', px: ['arm', '#ffd34d'],     name: 'Stark wie ein Bär',      desc: 'Erreiche Kraft-Level 10.',               check: (s, d) => d.strength.level >= 10 },
  { id: 'maxmuscle',  icon: '🏆', px: ['trophy'],             name: 'Mr. Pixel',              desc: 'Erreiche die maximale Muskelstufe.',     check: (s, d) => d.strength.muscle >= MAX_MUSCLE },

  // Versteckte Erfolge
  { id: 'nightowl',   hidden: true, icon: '🦉', px: ['owl'],       name: 'Nachteule',          desc: 'Trainiere zwischen 2 und 4 Uhr nachts.',          check: () => { const h = hourNow(); return h >= 2 && h < 4 && clickedRecently(60); } },
  { id: 'earlybird',  hidden: true, icon: '🌅', px: ['sun'],       name: 'Frühaufsteher',      desc: 'Trainiere zwischen 5 und 6 Uhr morgens.',         check: () => hourNow() === 5 && clickedRecently(60) },
  { id: 'patience',   hidden: true, icon: '⏳', px: ['hourglass'], name: 'Geduld',             desc: 'Lass das Spiel 10 Minuten offen, ohne zu klicken.', check: () => idleSeconds() >= 600 },
  { id: 'frenzy',     hidden: true, icon: '⚡', px: ['bolt', '#ff7a1a'], name: 'Klick-Gewitter', desc: '15 Wiederholungen in 2 Sekunden.',              check: () => clicksInLast(2) >= 15 },
  { id: 'shakes100',  hidden: true, icon: '🥤', px: { building: 'shaker' }, name: 'Shake-Sammler', desc: 'Besitze 100 Proteinshake-Mixer.',          check: s => s.buildings.shaker >= 100 },
  { id: 'loser3',     hidden: true, icon: '😤', px: ['medal', '#9aa1ab'], name: 'Zweiter ist der erste Verlierer', desc: 'Verliere 3 Wettkämpfe.', check: s => s.competitionsLost >= 3 },
  { id: 'broke',      hidden: true, icon: '💸', px: ['coin', '#9aa1ab'], name: 'Alles investiert',  desc: 'Hab weniger als 1 Gain, nachdem du schon 1 Mio. verdient hast.', check: s => s.gains < 1 && s.runEarned >= 1e6 },
  { id: 'pre10',      hidden: true, icon: '☕', px: ['tub', '#4aa3df'], name: 'Koffein-Junkie',  desc: 'Fang 10 Pre-Workout-Dosen.',                     check: s => s.preworkoutClicks >= 10 },
  { id: 'pointless',  hidden: true, icon: '🙃', px: ['arrows', '#ff4d6d'], name: 'Neustart ohne Grund', desc: 'Mach eine Wiedergeburt, die dir gar nichts bringt.', check: s => s.pointlessRebirths >= 1 },
];

const BUILDING_MAP = Object.fromEntries(BUILDINGS.map(b => [b.id, b]));
const UPGRADE_MAP = Object.fromEntries(UPGRADES.map(u => [u.id, u]));
const TU_MAP = Object.fromEntries(TROPHY_UPGRADES.map(t => [t.id, t]));
const SKILL_MAP = Object.fromEntries(SKILLS.map(k => [k.id, k]));
const THEME_MAP = Object.fromEntries(GYM_THEMES.map(t => [t.id, t]));
