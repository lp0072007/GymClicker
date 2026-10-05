// Darstellung: DOM-Aufbau, Rendering, Modals, Toasts.

const $ = id => document.getElementById(id);
const UI = {
  buildingEls: {}, upgradeKey: null, achKey: null, charKey: null, oppKey: null, levelKey: null,
  repFrame: 0, repTimers: [], manualUntil: 0, compPhase: null, goldenEl: null, preworkoutEl: null, statsAt: 0,
  passiveAcc: 0, passiveRepStart: 0, lastPassiveAt: 0,
};

function initUI() {
  buildBuildingRows();
  startGymBackground($('gymBg'), $('stage'));
  startBubbles();

  const clicker = $('clicker');
  clicker.addEventListener('click', onClickerClick);
  clicker.addEventListener('keydown', e => { if (e.repeat) e.preventDefault(); }); // kein Dauerfeuer mit gedrückter Taste

  document.querySelectorAll('[data-buy]').forEach(btn => btn.addEventListener('click', () => {
    state.buyAmount = btn.dataset.buy === 'max' ? 'max' : Number(btn.dataset.buy);
    render();
  }));

  $('upgrades').addEventListener('click', e => {
    const card = e.target.closest('[data-upgrade]');
    if (!card) return;
    if (buyUpgrade(card.dataset.upgrade)) { Sound.upgrade(); render(); }
    else Sound.denied();
  });
  $('competitionBox').addEventListener('click', e => {
    if (e.target.closest('[data-comp-start]')) { startCompetition(); render(); }
  });

  $('btnSave').addEventListener('click', () => { saveGame(); flashSaved(); });
  $('btnSettings').addEventListener('click', openSettings);
  $('btnTrophyShop').addEventListener('click', openTrophyShop);
  $('btnSkillTree').addEventListener('click', openSkillTree);
  $('btnSound').addEventListener('click', () => {
    Sound.setMuted(!Sound.muted);
    updateSoundButton();
    Sound.buy();
  });
  updateSoundButton();
  $('btnPrestige').addEventListener('click', openPrestige);

  $('modalClose').addEventListener('click', closeModal);
  $('modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

  refreshAll();
}

function updateSoundButton() {
  $('btnSound').textContent = Sound.muted ? '🔇' : '🔊';
  $('btnSound').title = Sound.muted ? 'Ton einschalten' : 'Ton ausschalten';
}

// Nach Laden/Import/Reset alles neu aufbauen.
function refreshAll() {
  UI.upgradeKey = UI.achKey = UI.charKey = UI.levelKey = UI.compPhase = null;
  UI.statsAt = 0;
  render();
}

// --- Klicken --------------------------------------------------------------

function onClickerClick(e) {
  const amount = doClick();
  Sound.click();
  const clicker = $('clicker');
  const box = clicker.getBoundingClientRect();
  let x = e.clientX - box.left, y = e.clientY - box.top;
  if (!e.clientX && !e.clientY) { x = box.width / 2; y = box.height / 3; } // Tastatur-Klick

  const f = document.createElement('div');
  f.className = 'float';
  f.textContent = '+' + fmt(amount, 1);
  f.style.left = x + 'px';
  f.style.top = y + 'px';
  f.addEventListener('animationend', () => f.remove());
  clicker.appendChild(f);

  // Wiederholung animieren: oben → halb → unten
  UI.repTimers.forEach(clearTimeout);
  UI.manualUntil = performance.now() + 220;
  UI.passiveRepStart = 0; // eine laufende passive Wiederholung wird vom Klick abgelöst
  UI.repFrame = 1;
  UI.repTimers = [
    setTimeout(() => { UI.repFrame = 0.5; drawCharacter(); }, 90),
    setTimeout(() => { UI.repFrame = 0; drawCharacter(); }, 180),
  ];

  render();
}

// Der Athlet schwitzt beim Pre-Workout-Boost und wenn man schnell klickt
function isSweating() {
  return !!runtime.clickBuff || clicksInLast(1) >= 5;
}

// Passive Wiederholungen (durch Upgrades) als langsame, ruhige Bewegung:
// Sobald eine passive Wiederholung "voll" ist, macht der Athlet eine Wiederholung über PASSIVE_REP_MS.
// Bei sehr vielen passiven Wdh. trainiert er einfach durchgehend in diesem Tempo – nie hektisch.
const PASSIVE_REP_MS = 2400;

function passiveRepFrame(now) {
  const rate = passiveRepsPerSecond() * strengthPerClick();
  const dt = UI.lastPassiveAt ? Math.min(1, (now - UI.lastPassiveAt) / 1000) : 0;
  UI.lastPassiveAt = now;
  if (rate <= 0) {
    UI.passiveAcc = 0;
    UI.passiveRepStart = 0;
    return 0;
  }
  UI.passiveAcc = Math.min(1, UI.passiveAcc + rate * dt); // kein Rückstau, wenn es schneller ginge
  if (!UI.passiveRepStart && UI.passiveAcc >= 1) {
    UI.passiveAcc = 0;
    UI.passiveRepStart = now;
  }
  if (!UI.passiveRepStart) return 0;
  const t = (now - UI.passiveRepStart) / PASSIVE_REP_MS;
  if (t >= 1) {
    UI.passiveRepStart = 0;
    return 0;
  }
  return Math.round(Math.sin(Math.PI * t) * 8) / 8; // weich hoch und runter, in 8 Pixel-Stufen
}

function drawCharacter() {
  const now = performance.now();
  const s = D.strength;
  const legs = legMode();
  const passiveF = passiveRepFrame(now);
  const f = now < UI.manualUntil ? UI.repFrame : passiveF; // eigene Klicks haben Vorrang
  const sweat = isSweating() ? Math.floor(now / 150) % 4 : null;
  const key = `${s.exercise}|${s.muscle}|${f}|${legs}|${sweat}`;
  if (key !== UI.charKey) {
    UI.charKey = key;
    renderPixelCharacter($('character'), s.exercise, s.muscle, f, legs, { sweat });
  }
  drawOpponent();
}

// Gegner beim Wettkampf: macht dieselbe Übung im gleichmäßigen Tempo, das man zum Sieg braucht
function drawOpponent() {
  const c = runtime.comp;
  if (!c || c.phase !== 'active') return;
  const s = D.strength;
  const done = c.required * (1 - Math.max(0, c.timeLeft) / c.duration);
  const f = [0, 0.5, 1, 0.5][Math.floor((done % 1) * 4)];
  const muscle = Math.min(MAX_MUSCLE, s.muscle + 1);
  const key = `${s.exercise}|${muscle}|${f}`;
  if (key === UI.oppKey) return;
  UI.oppKey = key;
  renderPixelCharacter($('opponent'), s.exercise, muscle, f, 'normal', { pal: OPPONENT_PAL, sweat: Math.floor(done) % 4 });
}

// Pixel-Konfetti über der Bühne
function confetti(count = 28) {
  const stage = $('stage');
  const colors = ['#ff7a1a', '#ffd34d', '#4cd18a', '#4aa3df', '#ff4d6d', '#c77dff'];
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'confetti';
    p.style.left = Math.random() * 100 + '%';
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = Math.random() * 0.4 + 's';
    p.style.setProperty('--drift', (Math.random() * 80 - 40) + 'px');
    p.addEventListener('animationend', () => p.remove());
    stage.appendChild(p);
  }
}

// --- Rendering ------------------------------------------------------------

function render() {
  const gainsText = fmt(Math.floor(state.gains));
  $('gainsCount').textContent = gainsText;
  $('gpsCount').textContent = `${fmt(D.gps, 1)} pro Sekunde`;
  const passive = passiveRepsPerSecond() * strengthPerClick();
  $('clickPowerInfo').textContent = `${fmt(D.clickPower, 1)} Gains pro Wiederholung` +
    (passive > 0 ? ` · +${passive.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Wdh./s durch Upgrades` : '');
  $('trophyCount').textContent = fmt(state.trophies);
  $('xpCount').textContent = fmt(state.experience);
  document.title = `${gainsText} Gains – GymClicker`;

  document.querySelectorAll('[data-buy]').forEach(btn => {
    btn.classList.toggle('active', String(state.buyAmount) === btn.dataset.buy);
  });

  renderBuildings();
  renderUpgrades();
  renderStrength();
  renderBuff();
  renderCompetition();
  renderPrestige();
  renderAchievements();
  renderGolden();
  if (performance.now() - UI.statsAt > 500) {
    UI.statsAt = performance.now();
    renderStats();
  }
}

function buildBuildingRows() {
  const wrap = $('buildings');
  wrap.innerHTML = '';
  for (const b of BUILDINGS) {
    const row = document.createElement('button');
    row.className = 'building';
    row.innerHTML = `
      <span class="b-left">
        <span class="b-icon"></span>
        <span class="b-main">
          <span class="b-name"></span>
          <span class="b-cost"></span>
          <span class="b-info"></span>
        </span>
        <span class="b-owned"></span>
      </span>
      <canvas class="b-strip" height="${STRIP_H}"></canvas>`;
    row.addEventListener('click', () => {
      if (row.classList.contains('mystery') || row.classList.contains('locked')) return;
      if (buyBuilding(b.id)) { Sound.buy(); render(); }
      else Sound.denied();
    });
    wrap.appendChild(row);
    UI.buildingEls[b.id] = {
      row,
      icon: row.querySelector('.b-icon'),
      name: row.querySelector('.b-name'),
      cost: row.querySelector('.b-cost'),
      info: row.querySelector('.b-info'),
      owned: row.querySelector('.b-owned'),
      strip: row.querySelector('.b-strip'),
      stripKey: null,
      iconKey: null,
    };
  }
}

// Icon im Gebäude-Button nur neu setzen, wenn es sich ändert (sonst flackert das Bild)
function setBuildingIcon(el, px) {
  const key = iconKey(px);
  if (el.iconKey === key) return;
  el.iconKey = key;
  el.icon.innerHTML = iconHTML(px);
}

// Vitrine im Gebäude-Button: pro gekauftem Gebäude ein Pixel-Sprite
function updateStrip(b, el, locked) {
  const cssWidth = el.strip.clientWidth;
  if (!cssWidth) return;
  const width = Math.max(SPRITE_W, Math.floor(cssWidth / STRIP_SCALE));
  const owned = state.buildings[b.id];
  const key = `${owned}|${width}|${locked}`;
  if (key === el.stripKey) return;
  el.stripKey = key;
  drawBuildingStrip(el.strip, b, owned, width, locked);
}

function renderBuildings() {
  let prevVisible = true;
  for (const b of BUILDINGS) {
    const el = UI.buildingEls[b.id];
    const owned = state.buildings[b.id];
    const visible = isBuildingVisible(b);

    if (visible && isLegLocked(b)) {
      el.row.hidden = false;
      el.row.classList.remove('mystery', 'affordable');
      el.row.classList.add('locked');
      el.row.title = 'Gesperrt durch den Skill „Skip Leg Day“';
      setBuildingIcon(el, { building: b.id });
      el.name.textContent = b.name;
      el.cost.textContent = '🔒 Gesperrt';
      el.info.textContent = '🐔 Skip Leg Day – hier wird nicht trainiert';
      el.owned.textContent = state.buildings[b.id] || '';
      el.strip.hidden = false;
      updateStrip(b, el, true);
    } else if (visible) {
      el.strip.hidden = false;
      updateStrip(b, el, false);
      el.row.classList.remove('locked');
      const n = purchaseCount(b);
      const cost = buildingCost(b, owned, Math.max(n, 1));
      el.row.hidden = false;
      el.row.classList.remove('mystery');
      el.row.classList.toggle('affordable', n >= 1 && state.gains >= cost);
      el.row.title = b.desc;
      setBuildingIcon(el, { building: b.id });
      el.name.textContent = b.name;
      el.cost.textContent = `💪 ${fmt(cost)}` + (n > 1 ? `  (×${n})` : '');
      el.info.textContent = `je ${fmt(D.perBuilding[b.id], 1)}/s` + (owned ? ` · gesamt ${fmt(D.perBuilding[b.id] * owned, 1)}/s` : '');
      el.owned.textContent = owned || '';
    } else if (prevVisible) {
      // Das nächste unbekannte Gebäude als "???" zeigen
      el.row.hidden = false;
      el.row.classList.add('mystery');
      el.row.classList.remove('affordable', 'locked');
      el.row.title = '';
      setBuildingIcon(el, ['question']);
      el.name.textContent = '???';
      el.cost.textContent = `💪 ${fmt(buildingCost(b, 0, 1))}`;
      el.info.textContent = 'Noch nicht entdeckt';
      el.owned.textContent = '';
      el.strip.hidden = true;
    } else {
      el.row.hidden = true;
    }
    prevVisible = visible;
  }
}

function renderUpgrades() {
  const list = availableUpgrades();
  const key = list.map(u => u.id).join(',');
  const wrap = $('upgrades');

  if (key !== UI.upgradeKey) {
    UI.upgradeKey = key;
    if (list.length === 0) {
      wrap.innerHTML = '<p class="muted small">Noch keine Upgrades verfügbar – trainiere weiter!</p>';
    } else {
      wrap.innerHTML = list.map(u => `
        <button class="upgrade" data-upgrade="${u.id}" data-cost="${u.cost}">
          <span class="u-icon">${iconHTML(u.px || ['question'])}</span>
          <span class="u-main">
            <span class="u-name">${u.name}</span>
            <span class="u-desc">${u.desc}</span>
          </span>
          <span class="u-cost">💪 ${fmt(u.cost)}</span>
        </button>`).join('');
    }
  }
  wrap.querySelectorAll('[data-upgrade]').forEach(card => {
    card.classList.toggle('affordable', state.gains >= Number(card.dataset.cost));
  });
}

function renderStrength() {
  const s = D.strength;
  const ex = EXERCISES[s.exercise];
  $('strLevel').textContent = s.level;
  $('exerciseInfo').textContent = `${ex.icon} ${ex.name}` + (ex.kg ? ` · ${fmtKg(ex.kg(s.muscle))}` : '');
  $('strBar').style.width = (s.progress * 100).toFixed(1) + '%';
  $('strNext').textContent = s.nextIsGrowth
    ? 'Als Nächstes: Muskeln wachsen 💪'
    : `Als Nächstes: ${EXERCISES[s.nextExercise].name}`;
  $('strRemain').textContent = `noch ${fmt(s.clicksToNext)} Wdh.`;

  const levelKey = `${s.exercise}|${s.muscle}`;
  if (UI.levelKey !== null && levelKey !== UI.levelKey) {
    const oldMuscle = Number(UI.levelKey.split('|')[1]);
    if (s.muscle > oldMuscle) notify(`💪 Deine Muskeln sind gewachsen! (Stufe ${s.muscle})`, 'gold');
    else notify(`${ex.icon} Neue Übung: ${ex.name}!`, 'gold');
    Sound.levelUp();
    confetti();
  }
  UI.levelKey = levelKey;
  drawCharacter();
}

function renderBuff() {
  const parts = [];
  if (runtime.buff) parts.push(`🍫 ${runtime.buff.name}: Gains ×${runtime.buff.mult} · ${Math.ceil(runtime.buff.timeLeft)} s`);
  if (runtime.clickBuff) parts.push(`🔥 ${runtime.clickBuff.name}: Klicks ×${runtime.clickBuff.mult} · ${Math.ceil(runtime.clickBuff.timeLeft)} s`);
  const el = $('buffBar');
  el.hidden = parts.length === 0;
  el.textContent = parts.join('   ');
}

function renderCompetition() {
  const c = runtime.comp, el = $('competitionBox');
  const versus = !!(c && c.phase === 'active') || !!runtime.compResult;
  $('stage').classList.toggle('versus', versus);
  if (!versus) UI.oppKey = null;

  // Ergebnis nach dem Wettkampf groß über der Bühne
  const res = runtime.compResult;
  $('compResult').hidden = !res;
  if (res) {
    $('compResult').className = `comp-result ${res.won ? 'won' : 'lost'}`;
    $('compResult').textContent = res.won ? '🏆 SIEG!' : '😤 VERLOREN';
    if (!UI.resultShown) { UI.resultShown = true; if (res.won) confetti(50); }
  } else {
    UI.resultShown = false;
  }

  if (!c) {
    el.hidden = true;
    UI.compPhase = null;
    return;
  }
  el.hidden = false;

  // Struktur nur beim Phasenwechsel neu bauen, damit der Button klickbar bleibt
  if (UI.compPhase !== c.phase) {
    UI.compPhase = c.phase;
    el.classList.toggle('active', c.phase === 'active'); // während des Wettkampfs gehen Klicks durch zum Gym
    const trophies = `${c.reward} ${c.reward === 1 ? 'Trophäe' : 'Trophäen'}`;
    el.innerHTML = c.phase === 'offer'
      ? `<div class="comp-title">🏆 ${c.name}</div>
         <p>Tritt gegen einen Gegner an: Schaffe <b>${c.required}</b> Wiederholungen in <b>${c.duration} Sekunden</b> und gewinne <b>${trophies}</b>!</p>
         <button class="btn btn-gold" data-comp-start>Antreten!</button>
         <small class="muted">Anmeldung schließt in <span id="compTime"></span> s</small>`
      : `<div class="comp-title">🔥 ${c.name}</div>
         <div class="vs-row"><span class="vs-name">Du</span><div class="bar"><div id="compBar" class="bar-fill"></div></div><b id="compClicks"></b></div>
         <div class="vs-row"><span class="vs-name">Gegner</span><div class="bar"><div id="oppBar" class="bar-fill red"></div></div><b id="oppClicks"></b></div>
         <small class="muted">Ziel: ${c.required} Wdh. · noch <span id="compTime"></span> s</small>`;
  }
  if (c.phase === 'offer') {
    $('compTime').textContent = Math.ceil(c.timeLeft);
  } else {
    const opp = opponentReps(c);
    $('compTime').textContent = Math.max(0, c.timeLeft).toFixed(1);
    $('compClicks').textContent = c.clicks;
    $('oppClicks').textContent = opp;
    $('compBar').style.width = Math.min(100, c.clicks / c.required * 100) + '%';
    $('oppBar').style.width = Math.min(100, opp / c.required * 100) + '%';
  }
}

function renderPrestige() {
  const gain = prestigeGain();
  const xp = state.xpMilestonesRun;
  const prog = prestigeProgress();
  const xpProg = xpProgress();
  $('prestigeInfo').innerHTML =
    `<span class="nowrap">Du würdest <b>${fmt(gain)} 🏆</b> erhalten.</span>` +
    `<br><span class="small nowrap">Nächste Trophäe in ${fmt(Math.ceil(prog.remaining))} Gains</span>`;
  $('prestigeBar').style.width = (prog.fraction * 100).toFixed(1) + '%';
  $('xpInfo').innerHTML =
    `<span class="nowrap">⭐ In dieser Runde: <b>${fmt(xp)}</b></span>` +
    `<br><span class="small nowrap">Nächste ⭐ bei ${fmt(xpProg.next)} Gains (Runde)</span>` +
    `<br><span class="small nowrap">Gesamt ${fmt(state.experienceTotal)} ⭐ → +${fmt(state.experienceTotal * XP_BONUS * 100)} % Gains</span>`;
  $('xpBar').style.width = (xpProg.fraction * 100).toFixed(1) + '%';
  // Wiedergeburt geht immer – golden wird der Button, sobald es Trophäen gibt oder man in der Runde ⭐ gesammelt hat
  $('btnPrestige').classList.toggle('btn-gold', gain >= 1 || xp >= 1);
}

function renderAchievements() {
  const key = state.achievements.join(',');
  if (key === UI.achKey) return;
  UI.achKey = key;
  $('achCount').textContent = `${state.achievements.length}/${ACHIEVEMENTS.length}`;
  $('achievements').innerHTML = ACHIEVEMENTS.map(a => {
    const got = state.achievements.includes(a.id);
    // Noch nicht geschaffte Erfolge zeigen ihr Ziel – außer die versteckten
    let px, title;
    if (got) { px = a.px; title = `${a.name}: ${a.desc}`; }
    else if (a.hidden) { px = ['question']; title = 'Versteckter Erfolg – finde selbst heraus, wie du ihn bekommst!'; }
    else { px = ['lock']; title = `Noch nicht geschafft – ${a.name}: ${a.desc}`; }
    return `<div class="ach ${got ? 'got' : ''} ${a.hidden ? 'hidden-ach' : ''}" title="${title}">${iconHTML(px)}</div>`;
  }).join('');
  $('achBonus').textContent = `Jeder Erfolg: +1 % Gains (aktuell +${state.achievements.length} %)`;
}

function renderStats() {
  const totalBuildings = BUILDINGS.reduce((sum, b) => sum + state.buildings[b.id], 0);
  const rows = [
    ['Gains (Runde)', fmt(state.runEarned)],
    ['Gains (gesamt)', fmt(state.allTimeEarned)],
    ['Wdh. (Runde)', fmt(state.runClicks)],
    ['Wdh. (gesamt)', fmt(state.allTimeClicks)],
    ['Durch Klicks', fmt(state.clickEarned)],
    ['Gebäude', fmt(totalBuildings)],
    ['Wiedergeburten', fmt(state.rebirths)],
    ['Erfahrung (gesamt)', `${fmt(state.experienceTotal)} ⭐`],
    ['Trophäen-Bonus', `+${fmt((D.trophyMult - 1) * 100, 1)} %`],
    ['Goldene Riegel', fmt(state.goldenClicks)],
    ['Pre-Workouts', fmt(state.preworkoutClicks)],
    ['Wettkämpfe gew.', fmt(state.competitionsWon)],
    ['Rundenzeit', fmtTime(state.runTime)],
    ['Spielzeit', fmtTime(state.playTime)],
  ];
  $('stats').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
}

// Fliegende Bonus-Objekte als Pixel-Sprites: goldener Proteinriegel (schwebt an einer Stelle)
// und Pre-Workout-Dose (fliegt quer über den Bildschirm)
function renderGolden() {
  renderFlyer('goldenEl', runtime.golden, () => {
    const el = document.createElement('button');
    el.className = 'flyer golden-bar';
    el.title = 'Goldener Proteinriegel!';
    el.innerHTML = `<img src="${iconURL(['bar'])}" alt="Goldener Proteinriegel">`;
    el.style.left = (8 + Math.random() * 80) + 'vw';
    el.style.top = (15 + Math.random() * 65) + 'vh';
    el.addEventListener('click', () => {
      Sound.golden();
      notify(claimGolden(), 'gold');
      render();
    });
    return el;
  });
  renderFlyer('preworkoutEl', runtime.preworkout, () => {
    const el = document.createElement('button');
    el.className = 'flyer preworkout';
    el.title = 'Pre-Workout-Booster!';
    el.innerHTML = `<img src="${iconURL(['tub'])}" alt="Pre-Workout-Dose">`;
    el.style.top = (18 + Math.random() * 55) + 'vh';
    el.style.animationDuration = `${runtime.preworkout.life}s`;
    el.addEventListener('click', () => {
      Sound.golden();
      notify(claimPreworkout(), 'gold');
      render();
    });
    return el;
  });
}

function renderFlyer(slot, active, create) {
  if (active && !UI[slot]) {
    UI[slot] = create();
    document.body.appendChild(UI[slot]);
  } else if (!active && UI[slot]) {
    UI[slot].remove();
    UI[slot] = null;
  }
}

// --- Sprechblasen ---------------------------------------------------------

const BUBBLE_MS = 7000;

function startBubbles() {
  const recent = [];
  let timer = null;
  const show = () => {
    const b = nextBubble(recent);
    recent.push(b.name + b.text);
    if (recent.length > 6) recent.shift();
    const row = $('bubbleRow');
    row.classList.add('fade');
    setTimeout(() => {
      $('bubbleIcon').innerHTML = iconHTML(b.px);
      $('bubbleName').textContent = b.name;
      $('bubbleText').textContent = b.text;
      row.classList.remove('fade');
    }, 250);
    clearTimeout(timer);
    timer = setTimeout(show, BUBBLE_MS);
  };
  $('bubbleRow').addEventListener('click', show);
  show();
}

// --- Toasts ---------------------------------------------------------------

function notify(text, kind = '') {
  const wrap = $('toasts');
  const t = document.createElement('div');
  t.className = `toast ${kind}`;
  t.textContent = text;
  wrap.appendChild(t);
  while (wrap.children.length > 5) wrap.firstChild.remove();
  setTimeout(() => {
    t.classList.add('out');
    setTimeout(() => t.remove(), 400);
  }, 4000);
}

function flashSaved() {
  const el = $('saveIndicator');
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
}

// --- Modals ---------------------------------------------------------------

function openModal(html, wide = false) {
  $('modalBody').innerHTML = html;
  $('modal').querySelector('.modal-card').classList.toggle('wide', wide);
  $('modal').hidden = false;
  return $('modalBody');
}

// Während der Wiedergeburt lässt sich das Fenster nur über "Neu starten" schließen
function closeModal(force = false) {
  if (state.rebirthPending && force !== true) return;
  $('modal').hidden = true;
  $('modalBody').innerHTML = '';
  $('modalClose').hidden = false;
}

const trophyBonusText = () => fmt(trophyBonus() * 100, 1) + ' %';

function openTrophyShop() {
  const body = openModal('');
  const rerender = () => renderTrophyShop(body, rerender);
  rerender();
}

// el: Ziel-Element, rerender: wird nach einem Kauf aufgerufen, withHeader: Überschrift anzeigen
// Hinweis, wenn man außerhalb einer Wiedergeburt nur schauen, aber nicht kaufen kann
const SHOP_CLOSED_NOTE = `<div class="note">👀 Hier kannst du dich umschauen und planen –
  <b>kaufen</b> kannst du erst bei deiner nächsten <b>🔄 Wiedergeburt</b>.</div>`;

function renderTrophyShop(el, rerender, withHeader = true) {
  el.innerHTML = `
    ${withHeader ? `<h2>🏆 Trophäen-Shop</h2>
    <p class="muted">Du hast <b>${fmt(state.trophies)} Trophäen</b>. Jede <b>nicht ausgegebene</b> Trophäe gibt
      +${trophyBonusText()} auf alle Gains – überleg dir also gut, was du kaufst. Gekauftes bleibt bei jeder Wiedergeburt erhalten.</p>` : ''}
    ${shopOpen() ? '' : SHOP_CLOSED_NOTE}
    <div class="tshop">
      ${TROPHY_UPGRADES.map(t => {
        const owned = hasTU(t.id);
        const can = shopOpen() && !owned && state.trophies >= t.cost;
        return `
          <div class="tcard ${owned ? 'owned' : ''}">
            <div class="tcard-icon">${iconHTML(t.px)}</div>
            <div class="tcard-main"><b>${t.name}</b><small class="muted">${t.desc}</small></div>
            <button class="btn ${can ? 'btn-gold' : ''}" data-tu="${t.id}" ${can ? '' : 'disabled'}>
              ${owned ? '✓ Gekauft' : `${t.cost} 🏆`}
            </button>
          </div>`;
      }).join('')}
    </div>

    <h3 class="shop-section">🎨 Gym-Hintergründe</h3>
    <p class="muted small">Jeder gekaufte Hintergrund gibt dauerhaft seinen Bonus – egal, welchen du gerade aktiv hast.</p>
    <div class="themes">
      ${GYM_THEMES.map(t => {
        const owned = state.themes.includes(t.id);
        const active = state.theme === t.id;
        const can = shopOpen() && !owned && state.trophies >= t.cost;
        const label = active ? '✓ Aktiv' : owned ? 'Auswählen' : shopOpen() ? `${t.cost} 🏆 kaufen` : `${t.cost} 🏆`;
        return `
          <div class="theme-card ${active ? 'active' : ''} ${owned ? 'owned' : ''}">
            <img class="theme-preview" src="${themePreviewURL(t.id)}" alt="">
            <b>${t.name}</b>
            <small class="muted">${t.desc}</small>
            ${t.bonus ? `<small class="gold-text">+${Math.round(t.bonus * 100)} % Gains</small>` : '<small class="muted">Standard</small>'}
            <button class="btn ${can ? 'btn-gold' : ''}" data-theme="${t.id}" ${active || (!owned && !can) ? 'disabled' : ''}>${label}</button>
          </div>`;
      }).join('')}
    </div>`;
  el.querySelectorAll('[data-tu]').forEach(btn => btn.addEventListener('click', () => {
    if (buyTrophyUpgrade(btn.dataset.tu)) {
      Sound.upgrade();
      notify(`${TU_MAP[btn.dataset.tu].icon} ${TU_MAP[btn.dataset.tu].name} gekauft!`, 'gold');
      rerender();
      render();
    }
  }));
  el.querySelectorAll('[data-theme]').forEach(btn => btn.addEventListener('click', () => {
    const t = THEME_MAP[btn.dataset.theme];
    const owned = state.themes.includes(t.id);
    if (owned ? setTheme(t.id) : buyTheme(t.id)) {
      Sound.upgrade();
      if (!owned) notify(`${t.icon} Neuer Hintergrund: ${t.name}!`, 'gold');
      refreshGymBackground();
      rerender();
      render();
    }
  }));
}

// Kleines Vorschaubild eines Gym-Hintergrunds (einmal berechnet, dann gemerkt)
const THEME_PREVIEWS = {};
function themePreviewURL(id) {
  if (!THEME_PREVIEWS[id]) {
    const L = gymLayout(120);
    const c = document.createElement('canvas');
    c.width = 120;
    c.height = BG_H;
    const ctx = c.getContext('2d');
    ctx.drawImage(buildGymBack(L, id, false), 0, 0);
    ctx.drawImage(buildGymFront(L), 0, 0);
    THEME_PREVIEWS[id] = c.toDataURL();
  }
  return THEME_PREVIEWS[id];
}

// Schritt 1: Bestätigen – geht immer, warnt aber, wenn es weder Trophäen noch Erfahrung gibt
function openPrestige() {
  const gain = prestigeGain();
  const xp = state.xpMilestonesRun;
  const prog = prestigeProgress();
  const worth = gain >= 1 || xp >= 1;
  const xpText = xp >= 1 ? ` In dieser Runde hast du schon <b>${fmt(xp)} ⭐</b> gesammelt.` : '';
  let intro;
  if (gain >= 1) {
    intro = `<p>Du beendest deine aktuelle Karriere und erhältst <b>${fmt(gain)} 🏆 ${gain === 1 ? 'Trophäe' : 'Trophäen'}</b>.${xpText}</p>`;
  } else if (xp >= 1) {
    intro = `<div class="note">💡 Noch keine Trophäen (nächste in <b>${fmt(Math.ceil(prog.remaining))} Gains</b>).${xpText}
      In der neuen Runde fangen die ⭐-Ziele wieder von vorne an (erstes Ziel: <b>${fmt(XP_MIN * (1 + state.trophiesClaimed + state.trophiesWon + gain))} Gains</b>).</div>`;
  } else {
    intro = `<div class="warn">⚠️ <b>Lohnt sich noch nicht:</b> Du bekommst keine Trophäen und hast in dieser Runde noch keine ⭐.
      Die erste ⭐ gibt es bei <b>${fmt(xpThreshold(0))} Gains</b> in dieser Runde (noch ${fmt(Math.ceil(xpThreshold(0) - state.runEarned))}).</div>`;
  }
  const body = openModal(`
    <h2>🔄 Wiedergeburt</h2>
    ${intro}
    <div class="two-col">
      <div><h3>❌ Wird zurückgesetzt</h3><ul><li>Gains</li><li>Gebäude</li><li>Upgrades</li></ul></div>
      <div><h3>✅ Bleibt erhalten</h3><ul><li>Trophäen &amp; Trophäen-Shop</li><li>⭐ Erfahrung</li><li>Erfolge</li><li>Kraft-Level &amp; Muskeln</li><li>Skill-Tree (kannst du gleich zurücksetzen)</li></ul></div>
    </div>
    <p class="muted small">Danach kannst du deine Trophäen im Trophäen-Shop und Skill-Tree ausgeben – musst du aber nicht.</p>
    <div class="modal-actions">
      <button class="btn" id="prestigeCancel">Abbrechen</button>
      <button class="btn ${worth ? 'btn-gold' : 'btn-danger'}" id="prestigeConfirm">${worth ? 'Weiter →' : 'Trotzdem neu starten →'}</button>
    </div>`);
  body.querySelector('#prestigeCancel').addEventListener('click', () => closeModal());
  body.querySelector('#prestigeConfirm').addEventListener('click', () => {
    const got = startRebirth();
    if (got.trophies || got.xp) Sound.win();
    refreshAll();
    openRebirthShop(got);
  });
}

// Schritt 2: Einkaufen vor dem Neustart (Trophäen-Shop & Skill-Tree)
function openRebirthShop(got = { trophies: 0, xp: 0 }) {
  UI.rebirthTab = UI.rebirthTab || 'shop';
  const body = openModal('', true);
  $('modalClose').hidden = true;
  const rerender = () => renderRebirthShop(body, got, rerender);
  rerender();
}

function renderRebirthShop(body, got, rerender) {
  const spent = skillXpSpent();
  body.innerHTML = `
    <h2>🔄 Neue Karriere vorbereiten</h2>
    <p>${got.trophies || got.xp ? `<b class="gold-text">+${fmt(got.trophies)} 🏆 erhalten · ${fmt(got.xp)} ⭐ in der letzten Runde gesammelt</b><br>` : ''}
      Du hast <b>${fmt(state.trophies)} 🏆</b> für den Trophäen-Shop und <b>${fmt(state.experience)} ⭐</b> für den Skill-Tree.
      <span class="muted">Nicht ausgegebene Trophäen bringen je +${trophyBonusText()} Gains – Erfahrung kannst du ohne Nachteil ausgeben.</span></p>
    <div class="tabs">
      <button class="tab ${UI.rebirthTab === 'shop' ? 'active' : ''}" data-tab="shop">🏆 Trophäen-Shop</button>
      <button class="tab ${UI.rebirthTab === 'tree' ? 'active' : ''}" data-tab="tree">🌳 Skill-Tree</button>
    </div>
    <div id="rebirthContent"></div>
    <div class="modal-actions">
      ${spent > 0 ? `<button class="btn" id="rebirthResetSkills">🌳 Skill-Tree zurücksetzen (+${spent} ⭐)</button>` : ''}
      <button class="btn btn-gold" id="rebirthStart">💪 Neu starten</button>
    </div>`;

  const content = body.querySelector('#rebirthContent');
  if (UI.rebirthTab === 'shop') renderTrophyShop(content, rerender, false);
  else renderSkillTree(content, rerender, false);

  body.querySelectorAll('[data-tab]').forEach(btn => btn.addEventListener('click', () => {
    UI.rebirthTab = btn.dataset.tab;
    rerender();
  }));
  const resetBtn = body.querySelector('#rebirthResetSkills');
  if (resetBtn) resetBtn.addEventListener('click', () => {
    const refund = resetSkillTree();
    Sound.buy();
    notify(`🌳 Skill-Tree zurückgesetzt: +${refund} ⭐`, 'gold');
    UI.levelKey = null;
    rerender();
    render();
  });
  body.querySelector('#rebirthStart').addEventListener('click', () => {
    finishRebirth();
    closeModal(true);
    refreshAll();
    Sound.levelUp();
    notify('💪 Neue Karriere gestartet – auf ein Neues!', 'gold');
  });
}

function openSkillTree() {
  const body = openModal('', true);
  const rerender = () => renderSkillTree(body, rerender);
  rerender();
}

function renderSkillTree(el, rerender, withHeader = true) {
  const card = k => {
    const st = skillStatus(k);
    const buyable = st === 'available' && shopOpen();
    const label = {
      owned: '✓ Gewählt',
      blocked: '🔒 Andere Seite gewählt',
      needs: '🔒 Erst Stufe 1',
      poor: `${k.cost} ⭐`,
      available: buyable ? `${k.cost} ⭐ wählen` : `${k.cost} ⭐`,
    }[st];
    return `
      <div class="skill ${st}">
        <div class="skill-head"><span class="skill-icon">${iconHTML(k.px)}</span><b>${k.name}</b></div>
        <small>${k.desc}</small>
        <button class="btn ${buyable ? 'btn-gold' : ''}" data-skill="${k.id}" ${buyable ? '' : 'disabled'}>${label}</button>
      </div>`;
  };

  el.innerHTML = `
    ${withHeader ? `<h2>🌳 Skill-Tree: Trainingsstil</h2>
    <p class="muted">Du hast <b>${fmt(state.experience)} ⭐ Erfahrung</b> (gibt's während jeder Runde: das erste Ziel wächst mit deinen Trophäen, jedes weitere ×4).
      In jedem Ast entscheidest du dich für <b>eine</b> Seite – die andere wird gesperrt.
      Umentscheiden kannst du dich nur bei einer <b>Wiedergeburt</b>, dann bekommst du alle Erfahrung zurück.</p>` : ''}
    ${shopOpen() ? '' : SHOP_CLOSED_NOTE}
    <div class="tree">
      ${SKILL_BRANCHES.map(br => {
        const ks = SKILLS.filter(k => k.branch === br.id);
        const get = (side, tier) => ks.find(k => k.side === side && k.tier === tier);
        return `
          <section class="branch">
            <h3>${br.icon} ${br.name}</h3>
            <div class="branch-grid">
              ${card(get(0, 1))}${card(get(1, 1))}
              <div class="connector"></div><div class="connector"></div>
              ${card(get(0, 2))}${card(get(1, 2))}
            </div>
          </section>`;
      }).join('')}
    </div>`;

  el.querySelectorAll('[data-skill]').forEach(btn => btn.addEventListener('click', () => {
    const k = SKILL_MAP[btn.dataset.skill];
    if (buySkill(k.id)) {
      Sound.upgrade();
      notify(`${k.icon} Skill gewählt: ${k.name}`, 'gold');
      UI.levelKey = null; // Übungs-Zyklus kann sich geändert haben – keine falsche "Neue Übung"-Meldung
      rerender();
      render();
    }
  }));
}

function openSettings() {
  const body = openModal(`
    <h2>⚙️ Einstellungen</h2>
    <h3>Spielstand exportieren</h3>
    <p class="muted small">Kopier diesen Text als Backup oder um auf einem anderen Gerät weiterzuspielen.</p>
    <textarea id="exportText" readonly rows="3"></textarea>
    <button class="btn" id="copyExport">📋 Kopieren</button>

    <h3>Spielstand importieren</h3>
    <textarea id="importText" rows="3" placeholder="Exportierten Spielstand hier einfügen…"></textarea>
    <button class="btn" id="doImport">📥 Importieren</button>

    <h3>Gefahrenzone</h3>
    <button class="btn btn-danger" id="doReset">🗑️ Spielstand komplett löschen</button>`);

  const exportText = body.querySelector('#exportText');
  exportText.value = exportSave();
  body.querySelector('#copyExport').addEventListener('click', async () => {
    exportText.select();
    try { await navigator.clipboard.writeText(exportText.value); } catch (e) { document.execCommand('copy'); }
    notify('📋 Spielstand kopiert');
  });
  body.querySelector('#doImport').addEventListener('click', () => {
    try {
      importSave(body.querySelector('#importText').value);
      recalc();
      saveGame();
      closeModal();
      refreshAll();
      notify('📥 Spielstand importiert!', 'gold');
    } catch (e) {
      notify('❌ Import fehlgeschlagen: ungültiger Spielstand');
    }
  });
  body.querySelector('#doReset').addEventListener('click', () => {
    if (!confirm('Wirklich ALLES löschen? Das kann nicht rückgängig gemacht werden.')) return;
    wipeSave();
    runtime.buff = null;
    runtime.clickBuff = null;
    runtime.comp = null;
    runtime.compResult = null;
    runtime.golden = null;
    runtime.goldenIn = randomGoldenDelay();
    runtime.preworkout = null;
    runtime.preworkoutIn = randomPreworkoutDelay();
    recalc();
    saveGame();
    closeModal();
    refreshAll();
    refreshGymBackground();
    notify('Spielstand gelöscht. Neuer Start!');
  });
}

// Zurück aus einem anderen Tab: kurze Meldung, ab 10 Minuten ein eigenes Fenster
function showAwaySummary({ elapsed, gained, xp }) {
  const xpText = xp > 0 ? ` und ${fmt(xp)} ⭐` : '';
  if (elapsed < 600 || !$('modal').hidden) {
    notify(`👋 Willkommen zurück! In ${fmtTime(elapsed)} hat dein Gym +${fmt(gained)} Gains${xpText} verdient.`, 'gold');
    return;
  }
  openModal(`
    <h2>👋 Willkommen zurück!</h2>
    <p>Du warst <b>${fmtTime(elapsed)}</b> in einem anderen Tab.</p>
    <p>Dein Gym hat in der Zeit ganz normal weitertrainiert und <b>${fmt(gained)} Gains</b>${xp > 0 ? ` und <b>${fmt(xp)} ⭐</b>` : ''} für dich verdient.</p>
    <div class="modal-actions"><button class="btn btn-gold" onclick="closeModal()">Weiter trainieren 💪</button></div>`);
}

function showWelcomeBack(offline) {
  openModal(`
    <h2>👋 Willkommen zurück!</h2>
    <p>Du warst <b>${fmtTime(offline.elapsed)}</b> weg.</p>
    <p>Dein Team hat in der Zeit <b>${fmt(offline.gained)} Gains</b> für dich verdient
      <span class="muted">(${Math.round(offline.rate * 100)} % Offline-Effizienz)</span>.</p>
    <div class="modal-actions"><button class="btn btn-gold" onclick="closeModal()">Weiter trainieren 💪</button></div>`);
}
