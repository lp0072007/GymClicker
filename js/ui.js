// Darstellung: DOM-Aufbau, Rendering, Modals, Toasts, Tutorial.
// Alle Texte kommen über t() aus dem Sprachpaket (js/lang/*.js).

const $ = id => document.getElementById(id);

// Pixel-Icons statt Emojis: Diese Zeichen in den Texten werden beim Anzeigen zu kleinen Pixel-Icons
// (Währungen und ein paar Spielobjekte). Alle anderen Emojis gibt es im Spiel nicht.
const PIXEL_MARKS = { '🏆': ['trophy'], '⭐': ['star'], '💪': ['arm'], '🍫': ['bar'], '🔥': ['tub'], '🔒': ['lock'] };
const pixInline = px => `<img class="px-inline" src="${iconURL(px)}" alt="">`;
const pix = text => String(text).replace(/🏆|⭐|💪|🍫|🔥|🔒/gu, m => pixInline(PIXEL_MARKS[m]));

// Platzhalter <span data-px="motiv,farbe"> aus index.html mit Pixel-Icons füllen
function fillPixelSlots(root = document) {
  root.querySelectorAll('[data-px]').forEach(el => { el.innerHTML = pixInline(el.dataset.px.split(',')); });
}

// --- Heller / dunkler Modus ---------------------------------------------------
// index.html setzt data-theme schon beim Laden (gespeicherte Wahl oder Systemeinstellung)
const UI_THEME_KEY = 'gymclicker-ui-theme';
const uiTheme = () => document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';

function setUiTheme(mode) {
  document.documentElement.dataset.theme = mode;
  try { localStorage.setItem(UI_THEME_KEY, mode); } catch (e) { /* dann nur für diesen Besuch */ }
  updateThemeButton();
}

function updateThemeButton() {
  const light = uiTheme() === 'light';
  $('btnTheme').innerHTML = pixInline(light ? ['moon', '#5b6b8a'] : ['sunny']);
  $('btnTheme').title = light ? t('themeToDark') : t('themeToLight');
}
const UI = {
  buildingEls: {}, upgradeKey: null, achKey: null, charKey: null, oppKey: null, levelKey: null,
  repFrame: 0, repTimers: [], manualUntil: 0, compPhase: null, goldenEl: null, preworkoutEl: null, statsAt: 0,
  passiveAcc: 0, passiveRepStart: 0, lastPassiveAt: 0,
  skillSel: 'core', tutKey: null, tutTarget: null,
  log: [], countdownShown: null, infoAnchor: null,
};

function initUI() {
  applyStaticTexts();
  fillPixelSlots();
  $('langCode').textContent = LANG.toUpperCase();
  updateThemeButton();
  $('btnTheme').addEventListener('click', () => setUiTheme(uiTheme() === 'light' ? 'dark' : 'light'));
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
    if (e.target.closest('[data-comp-start]')) { startCompetition(); Sound.countdown(); render(); }
    if (e.target.closest('[data-comp-decline]')) { declineCompetition(); render(); }
  });
  $('btnLog').addEventListener('click', openLog);
  $('eventBox').addEventListener('click', e => {
    if (e.target.closest('[data-ev-join]')) { acceptEvent(); render(); }
    if (e.target.closest('[data-ev-decline]')) { declineEvent(); render(); }
  });
  $('achievements').addEventListener('click', e => {
    const el = e.target.closest('[data-ach]');
    if (el) { e.stopPropagation(); openInfoCard(el, () => achievementInfoHTML(ACHIEVEMENTS.find(a => a.id === el.dataset.ach))); }
  });
  // Info-Karte schließen, wenn man daneben tippt, scrollt oder Escape drückt
  document.addEventListener('click', e => { if (!e.target.closest('#infoCard')) closeInfoCard(); });
  document.addEventListener('scroll', closeInfoCard, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeInfoCard(); });
  $('tutorial').addEventListener('click', e => {
    const btn = e.target.closest('[data-tut]');
    if (!btn) return;
    if (btn.dataset.tut === 'skip') skipTutorial();
    else advanceTutorial();
    render();
  });

  $('btnSave').addEventListener('click', () => { saveGame(); flashSaved(); });
  $('btnSettings').addEventListener('click', openSettings);
  $('btnLang').addEventListener('click', openLanguage);
  $('btnSound').addEventListener('click', () => {
    Sound.setMuted(!Sound.muted);
    updateSoundButton();
    Sound.buy();
  });
  updateSoundButton();
  $('btnPrestige').addEventListener('click', openPrestige);

  $('modalClose').addEventListener('click', closeModal);
  // Knöpfe „Weiter trainieren“ usw. in Fenstern (statt onclick="…", das die Content Security Policy verbietet)
  $('modalBody').addEventListener('click', e => { if (e.target.closest('[data-close-modal]')) closeModal(); });
  $('modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
  window.addEventListener('resize', () => { UI.tutKey = null; });

  refreshAll();
}

function updateSoundButton() {
  $('btnSound').innerHTML = pixInline(Sound.muted ? ['mute'] : ['speaker']);
  $('btnSound').title = Sound.muted ? t('soundOn') : t('soundOff');
}

// Nach Laden/Import/Reset alles neu aufbauen.
function refreshAll() {
  UI.upgradeKey = UI.achKey = UI.charKey = UI.levelKey = UI.compPhase = UI.tutKey = null;
  UI.statsAt = 0;
  render();
}

// --- Klicken --------------------------------------------------------------

function onClickerClick(e) {
  minigameTap(); // Rhythmus-Satz / Max-Versuch: der Klick zählt dort mit (und ist trotzdem eine Wiederholung)
  const amount = doClick();
  Sound.click();
  const clicker = $('clicker');
  const box = clicker.getBoundingClientRect();
  let x = e.clientX - box.left, y = e.clientY - box.top;
  if (!e.clientX && !e.clientY) { x = box.width / 2; y = box.height / 3; } // Tastatur-Klick

  if (Settings.reducedMotion) { render(); repAnimation(); return; }
  const f = document.createElement('div');
  f.className = 'float';
  f.textContent = '+' + fmt(amount, 1);
  f.style.left = x + 'px';
  f.style.top = y + 'px';
  f.addEventListener('animationend', () => f.remove());
  clicker.appendChild(f);

  repAnimation();
  render();
}

// Wiederholung animieren: oben → halb → unten
function repAnimation() {
  UI.repTimers.forEach(clearTimeout);
  UI.manualUntil = performance.now() + 220;
  UI.passiveRepStart = 0; // eine laufende passive Wiederholung wird vom Klick abgelöst
  UI.repFrame = 1;
  UI.repTimers = [
    setTimeout(() => { UI.repFrame = 0.5; drawCharacter(); }, 90),
    setTimeout(() => { UI.repFrame = 0; drawCharacter(); }, 180),
  ];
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
  const tt = (now - UI.passiveRepStart) / PASSIVE_REP_MS;
  if (tt >= 1) {
    UI.passiveRepStart = 0;
    return 0;
  }
  return Math.round(Math.sin(Math.PI * tt) * 8) / 8; // weich hoch und runter, in 8 Pixel-Stufen
}

function drawCharacter() {
  const now = performance.now();
  const s = D.strength;
  const legs = legMode();
  const passiveF = passiveRepFrame(now);
  const f = now < UI.manualUntil ? UI.repFrame : passiveF; // eigene Klicks haben Vorrang
  const sweat = isSweating() ? Math.floor(now / 150) % 4 : null;
  const mass = drawnMass(s.mass);
  const key = `${s.exercise}|${mass}|${f}|${legs}|${sweat}`;
  if (key !== UI.charKey) {
    UI.charKey = key;
    renderPixelCharacter($('character'), s.exercise, mass, f, legs, { sweat });
  }
  drawOpponent();
}

// Muskelmasse zum Zeichnen in Zehntel-Stufen – feiner sieht man es in Pixeln ohnehin nicht,
// und der Athlet muss nicht bei jedem Tick neu gezeichnet werden
const drawnMass = mass => Math.round(mass * 10) / 10;

// Gegner beim Wettkampf: macht dieselbe Übung im gleichmäßigen Tempo, das man zum Sieg braucht
function drawOpponent() {
  const c = runtime.comp;
  if (!c || c.phase !== 'active') return;
  const s = D.strength;
  const done = c.required * (1 - Math.max(0, c.timeLeft) / c.duration);
  const f = [0, 0.5, 1, 0.5][Math.floor((done % 1) * 4)];
  const muscle = Math.min(MAX_MUSCLE, drawnMass(s.mass) + 1); // eine Stufe stärker als du
  const key = `${s.exercise}|${muscle}|${f}`;
  if (key === UI.oppKey) return;
  UI.oppKey = key;
  renderPixelCharacter($('opponent'), s.exercise, muscle, f, 'normal', { pal: OPPONENT_PAL, sweat: Math.floor(done) % 4 });
}

// Pixel-Konfetti über der Bühne
function confetti(count = 28) {
  if (Settings.reducedMotion) return;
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
  $('gpsCount').textContent = t('perSecond', { n: fmt(D.gps, 1) });
  const passive = passiveRepsPerSecond() * strengthPerClick();
  $('clickPowerInfo').textContent = t('perRep', { n: fmt(D.clickPower, 1) }) +
    (passive > 0 ? t('passiveReps', { n: fmtDec(passive) }) : '');
  $('trophyCount').textContent = fmt(state.trophies);
  $('xpCount').textContent = fmt(state.experience);
  document.title = t('docTitle', { n: gainsText });

  document.querySelectorAll('[data-buy]').forEach(btn => {
    btn.classList.toggle('active', String(state.buyAmount) === btn.dataset.buy);
  });

  renderBuildings();
  renderUpgrades();
  renderStrength();
  renderBuff();
  renderCompetition();
  renderEvent();
  renderPrestige();
  renderAchievements();
  renderGolden();
  renderTutorial();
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
        <span class="b-more" role="button" tabindex="0" aria-label="${escapeAttr(t('info'))}">${pixInline(['info'])}</span>
      </span>
      <canvas class="b-strip" height="${STRIP_H}"></canvas>`;
    // Info-Knopf: zeigt die Beschreibung (auf dem Handy gibt es kein Drüberfahren), kauft aber nichts
    const more = row.querySelector('.b-more');
    const showInfo = e => { e.stopPropagation(); e.preventDefault(); openInfoCard(more, () => buildingInfoHTML(b)); };
    more.addEventListener('click', showInfo);
    more.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') showInfo(e); });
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
      el.row.title = t('lockedBySkip');
      setBuildingIcon(el, { building: b.id });
      el.name.textContent = b.name;
      el.cost.innerHTML = pix(t('locked'));
      el.info.textContent = t('skipLegInfo');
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
      el.cost.innerHTML = pix(`💪 ${fmt(cost)}`) + (n > 1 ? `  (×${n})` : '');
      el.info.textContent = t('perEach', { n: fmt(D.perBuilding[b.id], 1) }) +
        (owned ? t('perTotal', { n: fmt(D.perBuilding[b.id] * owned, 1), pct: fmtPct(buildingShare(b)) }) : '');
      el.owned.textContent = owned || '';
    } else if (prevVisible) {
      // Das nächste unbekannte Gebäude als "???" zeigen
      el.row.hidden = false;
      el.row.classList.add('mystery'); // ohne Info-Knopf (CSS) – ist ja noch geheim
      el.row.classList.remove('affordable', 'locked');
      el.row.title = '';
      setBuildingIcon(el, ['question']);
      el.name.textContent = '???';
      el.cost.innerHTML = pix(`💪 ${fmt(buildingCost(b, 0, 1))}`);
      el.info.textContent = t('undiscovered');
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
  const key = list.map(u => u.id).join(',') + '|' + hasTU('sponsor');
  const wrap = $('upgrades');

  if (key !== UI.upgradeKey) {
    UI.upgradeKey = key;
    if (list.length === 0) {
      wrap.innerHTML = `<p class="muted small">${t('noUpgrades')}</p>`;
    } else {
      wrap.innerHTML = list.map(u => `
        <button class="upgrade" data-upgrade="${u.id}" data-cost="${upgradeCost(u)}">
          <span class="u-icon">${iconHTML(u.px || ['question'])}</span>
          <span class="u-main">
            <span class="u-name">${u.name}</span>
            <span class="u-desc">${u.desc}</span>
          </span>
          <span class="u-cost">${pix('💪')} ${fmt(upgradeCost(u))}</span>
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
  // Gewichte wachsen mit der Muskelmasse mit (auf 0,5 kg gerundet)
  $('exerciseInfo').textContent = ex.name + (ex.kg ? ` · ${fmtKg(Math.round(ex.kg(s.mass) * 2) / 2)}` : '');
  $('strBar').style.width = (s.progress * 100).toFixed(1) + '%';
  $('strNext').textContent = t('nextExercise', { name: EXERCISES[s.nextExercise].name });
  $('strRemain').textContent = t('repsLeft', { n: fmt(s.clicksToNext) });
  $('muscleStage').textContent = t('muscleStage', { n: s.muscle, m: MAX_MUSCLE });
  $('muscleBar').style.width = (s.mass / MAX_MUSCLE * 100).toFixed(1) + '%';

  // Neue Übung und Muskelwachstum sind unabhängig voneinander – beides gibt eine Meldung
  const levelKey = `${s.exercise}|${s.muscle}`;
  if (UI.levelKey !== null && levelKey !== UI.levelKey) {
    const [oldExercise, oldMuscle] = UI.levelKey.split('|');
    if (s.muscle > Number(oldMuscle)) notify(t('muscleGrew', { n: s.muscle }), 'gold', ['arm']);
    if (s.exercise !== oldExercise) notify(t('newExercise', { name: ex.name }), 'gold', ['dumbbell']);
    Sound.levelUp();
    confetti();
  }
  UI.levelKey = levelKey;
  drawCharacter();
}

function renderBuff() {
  const parts = [];
  if (runtime.buff) parts.push(t('buffGains', { name: runtime.buff.name, mult: runtime.buff.mult, s: Math.ceil(runtime.buff.timeLeft) }));
  if (runtime.clickBuff) parts.push(t('buffClicks', { name: runtime.clickBuff.name, mult: runtime.clickBuff.mult, s: Math.ceil(runtime.clickBuff.timeLeft) }));
  const el = $('buffBar');
  el.hidden = parts.length === 0;
  el.innerHTML = pix(parts.join('   '));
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
    $('compResult').innerHTML = pix(res.won ? t('compWinBig') : t('compLoseBig'));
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
    const timeSpan = '<span id="compTime"></span>';
    el.innerHTML = pix(c.phase === 'offer'
      ? `<div class="comp-title">${c.name}</div>
         <p>${t('compOffer', { req: c.required, sec: c.duration, reward: tn(c.reward, 'trophy') })}</p>
         <div class="comp-actions">
           <button class="btn btn-gold" data-comp-start>${t('compJoin')}</button>
           <button class="btn" data-comp-decline>${t('compDecline')}</button>
         </div>
         <small class="muted">${t('compCloses', { t: timeSpan })}</small>`
      : c.phase === 'countdown'
      ? `<div class="comp-title">${c.name}</div>
         <p class="muted">${t('compGetReady')}</p>
         <div id="compCountdown" class="comp-countdown"></div>`
      : `<div class="comp-title">${c.name}</div>
         <div class="vs-row"><span class="vs-name">${t('you')}</span><div class="bar"><div id="compBar" class="bar-fill"></div></div><b id="compClicks"></b></div>
         <div class="vs-row"><span class="vs-name">${t('opponent')}</span><div class="bar"><div id="oppBar" class="bar-fill red"></div></div><b id="oppClicks"></b></div>
         <small class="muted">${t('compGoal', { req: c.required, t: timeSpan })}</small>`);
  }
  if (c.phase === 'offer') {
    $('compTime').textContent = Math.ceil(c.timeLeft);
  } else if (c.phase === 'countdown') {
    const n = Math.ceil(c.timeLeft);
    if (UI.countdownShown !== n) { // jede Sekunde ein Ton
      if (UI.countdownShown != null && n > 0) Sound.countdown();
      UI.countdownShown = n;
    }
    $('compCountdown').textContent = n > 0 ? n : t('compGo');
  } else {
    UI.countdownShown = null;
    const opp = opponentReps(c);
    $('compTime').textContent = fmtDec(Math.max(0, c.timeLeft), 1);
    $('compClicks').textContent = Math.floor(c.clicks);
    $('oppClicks').textContent = opp;
    $('compBar').style.width = Math.min(100, c.clicks / c.required * 100) + '%';
    $('oppBar').style.width = Math.min(100, opp / c.required * 100) + '%';
  }
}

// Angebot eines Mini-Events (das Spielen selbst zeichnet js/minigames.js in dieselbe Box)
function renderEvent() {
  const e = runtime.event, el = $('eventBox');
  if (!e) { el.hidden = true; UI.eventPhase = null; return; }
  el.hidden = false;
  el.classList.toggle('active', e.phase === 'play'); // beim Spielen gehen Klicks durch aufs Gym
  if (e.phase !== 'offer') { UI.eventPhase = e.phase; updateMinigame(); return; }
  if (UI.eventPhase !== 'offer') {
    UI.eventPhase = 'offer';
    el.innerHTML = pix(`
      <div class="comp-title">${eventName(e.type)} ${difficultyBadge(e.difficulty)}</div>
      <p>${e.type === 'rhythm' ? t('evRhythmOffer') : t('evMaxOffer')}</p>
      <div class="comp-actions">
        <button class="btn btn-gold" data-ev-join>${t('evJoin')}</button>
        <button class="btn" data-ev-decline>${t('compDecline')}</button>
      </div>
      <small class="muted">${t('evCloses', { t: '<span id="evTime"></span>' })}</small>`);
  }
  $('evTime').textContent = Math.ceil(e.timeLeft);
}

function renderPrestige() {
  const gain = prestigeGain();
  const xp = state.xpMilestonesRun;
  const prog = prestigeProgress();
  const xpProg = xpProgress();
  $('prestigeInfo').innerHTML = pix(
    `<span class="nowrap">${t('wouldGet', { n: fmt(gain) })}</span>` +
    `<br><span class="small nowrap">${t('nextTrophyIn', { n: fmt(Math.ceil(prog.remaining)) })}</span>`);
  $('prestigeBar').style.width = (prog.fraction * 100).toFixed(1) + '%';
  $('xpInfo').innerHTML = pix(
    `<span class="nowrap">${t('xpThisRun', { n: fmt(xp) })}</span>` +
    `<br><span class="small nowrap">${t('nextXpAt', { n: fmt(xpProg.next) })}</span>` +
    `<br><span class="small nowrap">${t('xpTotalBonus', { n: fmt(state.experienceTotal), pct: fmt(state.experienceTotal * XP_BONUS * 100) })}</span>`);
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
    else if (a.hidden) { px = ['question']; title = t('achHidden'); }
    else { px = ['lock']; title = t('achLocked', { name: a.name, desc: a.desc }); }
    return `<div class="ach ${got ? 'got' : ''} ${a.hidden ? 'hidden-ach' : ''}" data-ach="${a.id}" title="${escapeAttr(title)}">${iconHTML(px)}</div>`;
  }).join('');
  $('achBonus').textContent = t('achBonus', { n: state.achievements.length });
}

// Anteil eines Gebäudes an allen Gains/s (ohne Pump)
const buildingShare = b => D.gpsBase > 0 ? D.perBuilding[b.id] * state.buildings[b.id] / D.gpsBase : 0;
const fmtPct = share => fmt(share * 100, share < 0.1 ? 1 : 0);

// --- Info-Karte (Antippen statt Drüberfahren) -------------------------------
// Kleine Karte mit Pfeil am angetippten Element. Schließt beim nächsten Tippen daneben, bei Escape oder beim Scrollen.
// content: Funktion, die das HTML liefert – so sind die Zahlen beim Öffnen aktuell.
function openInfoCard(anchor, content) {
  const card = $('infoCard');
  if (UI.infoAnchor === anchor && !card.hidden) return closeInfoCard(); // nochmal tippen = zu
  UI.infoAnchor = anchor;
  card.innerHTML = pix(content());
  card.hidden = false;
  const r = anchor.getBoundingClientRect();
  const w = card.offsetWidth, h = card.offsetHeight;
  const below = r.bottom + h + 12 < window.innerHeight || r.top < h + 12;
  const left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), document.documentElement.clientWidth - w - 8);
  card.style.left = (left + window.scrollX) + 'px';
  card.style.top = ((below ? r.bottom + 10 : r.top - h - 10) + window.scrollY) + 'px';
  card.classList.toggle('above', !below);
  card.style.setProperty('--arrow-x', Math.min(Math.max(14, r.left + r.width / 2 - left), w - 14) + 'px');
}

function closeInfoCard() {
  $('infoCard').hidden = true;
  UI.infoAnchor = null;
}

function buildingInfoHTML(b) {
  const owned = state.buildings[b.id];
  const lines = [`<b>${b.name}</b>`, `<span class="muted">${b.desc}</span>`];
  if (isLegLocked(b)) lines.push(t('lockedBySkip'));
  else {
    lines.push(t('infoEach', { n: fmt(D.perBuilding[b.id], 1) }));
    if (owned) lines.push(t('infoTotal', { n: fmt(D.perBuilding[b.id] * owned, 1), pct: fmtPct(buildingShare(b)) }));
  }
  lines.push(t('infoOwned', { n: fmt(owned) }));
  return lines.join('<br>');
}

function achievementInfoHTML(a) {
  const got = state.achievements.includes(a.id);
  if (!got && a.hidden) return `<b>???</b><br><span class="muted">${t('achHidden')}</span>`;
  return `<b>${a.name}</b><br><span class="muted">${a.desc}</span><br>${got ? t('achGot') : t('achNotYet')}`;
}

// Für title="…": Anführungszeichen dürfen das Attribut nicht beenden
const escapeAttr = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function renderStats() {
  const totalBuildings = BUILDINGS.reduce((sum, b) => sum + state.buildings[b.id], 0);
  const rows = [
    ['stRunGains', fmt(state.runEarned)],
    ['stAllGains', fmt(state.allTimeEarned)],
    ['stRunReps', fmt(state.runClicks)],
    ['stAllReps', fmt(state.allTimeClicks)],
    ['stClickGains', fmt(state.clickEarned)],
    ['stBuildings', fmt(totalBuildings)],
    ['stRebirths', fmt(state.rebirths)],
    ['stXpTotal', `${fmt(state.experienceTotal)} ⭐`],
    ['stTrophyBonus', `+${fmt((D.trophyMult - 1) * 100, 1)} %`],
    ['stGolden', fmt(state.goldenClicks)],
    ['stPreworkouts', fmt(state.preworkoutClicks)],
    ['stCompsWon', fmt(state.competitionsWon)],
    ['stRunTime', fmtTime(state.runTime)],
    ['stPlayTime', fmtTime(state.playTime)],
  ];
  $('stats').innerHTML = pix(rows.map(([k, v]) => `<dt>${t(k)}</dt><dd>${v}</dd>`).join(''));
}

// Fliegende Bonus-Objekte als Pixel-Sprites: goldener Proteinriegel (schwebt an einer Stelle)
// und Pre-Workout-Dose (fliegt quer über den Bildschirm)
function renderGolden() {
  renderFlyer('goldenEl', runtime.golden, () => {
    const el = document.createElement('button');
    el.className = 'flyer golden-bar';
    el.title = t('goldenTitle');
    el.innerHTML = `<img src="${iconURL(['bar'])}" alt="${escapeAttr(t('goldenTitle'))}">`;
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
    el.title = t('preworkoutTitle');
    el.innerHTML = `<img src="${iconURL(['tub'])}" alt="${escapeAttr(t('preworkoutTitle'))}">`;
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

// --- Tutorial -------------------------------------------------------------
// Kleine Sprechblase mit Pfeil, die auf den nächsten Schritt zeigt.
// Schritte mit done() gehen von selbst weiter, Schritte mit button warten auf "Weiter".

const TUTORIAL = [
  { text: 'tutClick',    target: () => $('clicker'),                       show: () => true,                                  done: () => state.runClicks >= 10 },
  { text: 'tutBuilding', target: () => UI.buildingEls.partner.row,         show: () => isBuildingVisible(BUILDINGS[0]),       done: () => state.buildings.partner >= 1 },
  { text: 'tutUpgrade',  target: () => $('upgrades'),                      show: () => availableUpgrades().length > 0,        done: () => state.upgrades.length >= 1 },
  { text: 'tutStrength', target: () => document.querySelector('.strength'), show: () => true,                                button: 'tutNext' },
  { text: 'tutPrestige', target: () => document.querySelector('.prestige-box'), show: () => state.runEarned >= 2e5 || state.experienceTotal > 0, button: 'tutDone' },
];

function advanceTutorial() {
  state.tutorialStep++;
  if (state.tutorialStep >= TUTORIAL.length) {
    state.tutorialStep = TUTORIAL_DONE;
    state.tutorialFinished = true;
  }
  UI.tutKey = null;
}

function skipTutorial() {
  state.tutorialStep = TUTORIAL_DONE;
  UI.tutKey = null;
}

function setTutorialTarget(target) {
  if (UI.tutTarget === target) return;
  if (UI.tutTarget) UI.tutTarget.classList.remove('tut-target');
  UI.tutTarget = target;
  if (target) target.classList.add('tut-target');
}

function renderTutorial() {
  const el = $('tutorial');
  let step = TUTORIAL[state.tutorialStep];
  while (step && step.done && step.done()) { // schon erledigt → gleich weiter
    advanceTutorial();
    step = TUTORIAL[state.tutorialStep];
  }
  const visible = step && step.show() && $('modal').hidden && !runtime.comp && !runtime.event;
  if (!visible) {
    el.hidden = true;
    setTutorialTarget(null);
    return;
  }
  const target = step.target();
  setTutorialTarget(target);
  el.hidden = false;

  const key = `${state.tutorialStep}`;
  if (UI.tutKey !== key) {
    UI.tutKey = key;
    el.innerHTML = pix(`
      <div class="tut-head"><span>${t('tutStep', { n: state.tutorialStep + 1, m: TUTORIAL.length })}</span>
        <button class="tut-skip" data-tut="skip">${t('tutSkip')}</button></div>
      <p>${t(step.text)}</p>
      ${step.button ? `<button class="btn btn-gold" data-tut="next">${t(step.button)}</button>` : ''}`);
  }

  // Unter das Ziel setzen – oder darüber, wenn unten kein Platz ist
  const r = target.getBoundingClientRect();
  const w = el.offsetWidth, h = el.offsetHeight;
  const below = r.bottom + h + 16 < window.innerHeight || r.top < h + 16;
  const left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), document.documentElement.clientWidth - w - 8);
  const top = below ? r.bottom + 12 : r.top - h - 12;
  el.style.left = (left + window.scrollX) + 'px';
  el.style.top = (top + window.scrollY) + 'px';
  el.classList.toggle('above', !below);
  el.style.setProperty('--arrow-x', Math.min(Math.max(16, r.left + r.width / 2 - left), w - 16) + 'px');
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

// px: optionales Pixel-Icon links neben der Meldung (z. B. das Icon des Erfolgs)
function notify(text, kind = '', px = null) {
  const wrap = $('toasts');
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.innerHTML = (px ? iconHTML(px, 'toast-icon') : '') + `<span>${pix(text)}</span>`;
  UI.log.unshift({ text, px, at: new Date() });
  if (UI.log.length > LOG_MAX) UI.log.pop();
  wrap.appendChild(el);
  while (wrap.children.length > 5) wrap.firstChild.remove();
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 400);
  }, 4000);
}

// Verlauf der Meldungen (nur für diesen Besuch) – zum Nachlesen, wenn eine Meldung zu schnell weg war
const LOG_MAX = 60;

function openLog() {
  const time = d => d.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });
  const rows = UI.log.map(m => `
    <div class="log-row">${m.px ? iconHTML(m.px, 'log-icon') : '<span class="log-icon"></span>'}
      <span class="log-text">${m.text}</span><span class="muted small">${time(m.at)}</span></div>`).join('');
  openModal(`<h2>${t('logTitle')}</h2>${rows || `<p class="muted">${t('logEmpty')}</p>`}`);
}

function flashSaved() {
  const el = $('saveIndicator');
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
}

// --- Modals ---------------------------------------------------------------

function openModal(html, wide = false) {
  $('modalBody').innerHTML = pix(html);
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

// Trophäen-Shop (Schritt 2 der Wiedergeburt). el: Ziel-Element, rerender: wird nach einem Kauf aufgerufen
function renderTrophyShop(el, rerender) {
  el.innerHTML = pix(`
    <h3 class="rs-head">${t('tshopTitle')}</h3>
    <p class="muted">${t('tshopIntro', { n: fmt(state.trophies), pct: trophyBonusText() })}</p>
    <div class="tshop">
      ${TROPHY_UPGRADES.map(u => {
        const owned = hasTU(u.id);
        const can = shopOpen() && !owned && state.trophies >= u.cost;
        return `
          <div class="tcard ${owned ? 'owned' : ''}">
            <div class="tcard-icon">${iconHTML(u.px)}</div>
            <div class="tcard-main"><b>${u.name}</b><small class="muted">${u.desc}</small></div>
            <button class="btn ${can ? 'btn-gold' : ''}" data-tu="${u.id}" ${can ? '' : 'disabled'}>
              ${owned ? t('bought') : `${fmt(u.cost)} 🏆`}
            </button>
          </div>`;
      }).join('')}
    </div>

    <h3 class="shop-section">${t('themesTitle')}</h3>
    <p class="muted small">${t('themesIntro')}</p>
    <div class="themes">
      ${GYM_THEMES.map(th => {
        const owned = state.themes.includes(th.id);
        const active = state.theme === th.id;
        const can = shopOpen() && !owned && state.trophies >= th.cost;
        const label = active ? t('themeActive') : owned ? t('themeSelect') : shopOpen() ? t('themeBuy', { n: th.cost }) : `${th.cost} 🏆`;
        return `
          <div class="theme-card ${active ? 'active' : ''} ${owned ? 'owned' : ''}">
            <img class="theme-preview" src="${themePreviewURL(th.id)}" alt="">
            <b>${th.name}</b>
            <small class="muted">${th.desc}</small>
            ${th.bonus ? `<small class="gold-text">${t('themeBonus', { n: Math.round(th.bonus * 100) })}</small>` : `<small class="muted">${t('themeStandard')}</small>`}
            <button class="btn ${can ? 'btn-gold' : ''}" data-theme="${th.id}" ${active || (!owned && !can) ? 'disabled' : ''}>${label}</button>
          </div>`;
      }).join('')}
    </div>`);
  el.querySelectorAll('[data-tu]').forEach(btn => btn.addEventListener('click', () => {
    const u = TU_MAP[btn.dataset.tu];
    if (buyTrophyUpgrade(u.id)) {
      Sound.upgrade();
      notify(t('boughtMsg', { name: u.name }), 'gold', u.px);
      UI.upgradeKey = null; // z. B. Sponsorenvertrag ändert die Preise
      rerender();
      render();
    }
  }));
  el.querySelectorAll('[data-theme]').forEach(btn => btn.addEventListener('click', () => {
    const th = THEME_MAP[btn.dataset.theme];
    const owned = state.themes.includes(th.id);
    if (owned ? setTheme(th.id) : buyTheme(th.id)) {
      Sound.upgrade();
      if (!owned) notify(t('newTheme', { name: th.name }), 'gold', ['brush']);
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
  const xpText = xp >= 1 ? t('prXp', { n: fmt(xp) }) : '';
  let intro;
  if (gain >= 1) {
    intro = `<p>${t('prGain', { trophies: tn(gain, 'trophy'), xp: xpText })}</p>`;
  } else if (xp >= 1) {
    const first = XP_MIN * (1 + state.trophiesClaimed + state.trophiesWon + gain);
    intro = `<div class="note">${t('prNoTrophies', { n: fmt(Math.ceil(prog.remaining)), xp: xpText, first: fmt(first) })}</div>`;
  } else {
    intro = `<div class="warn">${t('prNotWorth', { first: fmt(xpThreshold(0)), left: fmt(Math.ceil(xpThreshold(0) - state.runEarned)) })}</div>`;
  }
  const li = keys => keys.map(k => `<li>${t(k)}</li>`).join('');
  const body = openModal(`
    <h2>${t('prTitle')}</h2>
    ${intro}
    <div class="two-col">
      <div><h3>${t('prReset')}</h3><ul>${li(['liGains', 'liBuildings', 'liUpgrades'])}</ul></div>
      <div><h3>${t('prKeep')}</h3><ul>${li(['liTrophies', 'liXp', 'liAch', 'liStrength', 'liSkills'])}</ul></div>
    </div>
    <p class="muted small">${t('prAfter')}</p>
    <div class="modal-actions">
      <button class="btn" id="prestigeCancel">${t('cancel')}</button>
      <button class="btn ${worth ? 'btn-gold' : 'btn-danger'}" id="prestigeConfirm">${worth ? t('next') : t('restartAnyway')}</button>
    </div>`);
  body.querySelector('#prestigeCancel').addEventListener('click', () => closeModal());
  body.querySelector('#prestigeConfirm').addEventListener('click', () => {
    const got = startRebirth();
    if (got.trophies || got.xp) Sound.win();
    refreshAll();
    openRebirthShop(got);
  });
}

// Schritt 2: Einkaufen vor dem Neustart – ein fester Ablauf, den man nicht wegklicken kann:
//   1. Skill-Tree (nur wenn es Erfahrung zum Ausgeben gibt oder schon Skills gekauft sind)
//   2. Trophäen-Shop mit Gym-Hintergründen
//   → „Wiedergeburt abschließen“ startet die neue Runde.
const rebirthSteps = () => (state.experience > 0 || state.skills.length > 0 ? ['tree', 'shop'] : ['shop']);

function openRebirthShop(got = { trophies: 0, xp: 0 }) {
  UI.rebirthStep = rebirthSteps()[0];
  const body = openModal('', true);
  $('modalClose').hidden = true;
  const rerender = () => renderRebirthShop(body, got, rerender);
  rerender();
}

function renderRebirthShop(body, got, rerender) {
  const steps = rebirthSteps();
  if (!steps.includes(UI.rebirthStep)) UI.rebirthStep = steps[0];
  const step = UI.rebirthStep;
  const idx = steps.indexOf(step);
  const spent = skillXpSpent();
  const stepName = s => (s === 'tree' ? t('tabTree') : t('tabShop'));
  const isLast = idx === steps.length - 1;

  body.innerHTML = pix(`
    <h2>${t('rsTitle')}</h2>
    <div class="rs-steps">
      ${steps.map((s, i) => `<span class="rs-step ${i === idx ? 'active' : i < idx ? 'done' : ''}">${i + 1}. ${stepName(s)}</span>`).join('<span class="rs-arrow">→</span>')}
      <span class="rs-arrow">→</span><span class="rs-step">${t('rsFinishShort')}</span>
    </div>
    <p>${got.trophies || got.xp ? `<b class="gold-text">${t('rsGot', { t: fmt(got.trophies), x: fmt(got.xp) })}</b><br>` : ''}
      ${t('rsHave', { t: fmt(state.trophies), x: fmt(state.experience) })}
      <span class="muted">${t('rsHint', { pct: trophyBonusText() })}</span></p>
    <div id="rebirthContent"></div>
    <div class="modal-actions">
      ${idx > 0 ? `<button class="btn rs-back" id="rebirthBack">${t('rsBack', { name: stepName(steps[idx - 1]) })}</button>` : ''}
      ${step === 'tree' && spent > 0 ? `<button class="btn" id="rebirthResetSkills">${t('resetTree', { n: spent })}</button>` : ''}
      ${isLast
        ? `<button class="btn btn-gold" id="rebirthStart">${t('rsFinish')}</button>`
        : `<button class="btn btn-gold" id="rebirthNext">${t('rsNext', { name: stepName(steps[idx + 1]) })}</button>`}
    </div>`);

  const content = body.querySelector('#rebirthContent');
  if (step === 'tree') renderSkillTree(content, rerender);
  else renderTrophyShop(content, rerender);

  const go = s => { UI.rebirthStep = s; rerender(); $('modal').querySelector('.modal-card').scrollTop = 0; };
  body.querySelector('#rebirthBack')?.addEventListener('click', () => go(steps[idx - 1]));
  body.querySelector('#rebirthNext')?.addEventListener('click', () => go(steps[idx + 1]));
  body.querySelector('#rebirthResetSkills')?.addEventListener('click', () => {
    const refund = resetSkillTree();
    Sound.buy();
    notify(t('treeResetMsg', { n: refund }), 'gold', ['tree']);
    UI.levelKey = null;
    rerender();
    render();
  });
  body.querySelector('#rebirthStart')?.addEventListener('click', () => {
    finishRebirth();
    closeModal(true);
    refreshAll();
    Sound.levelUp();
    notify(t('newCareer'), 'gold', ['arrows']);
  });
}

// Skill-Tree (Schritt 1 der Wiedergeburt)
function renderSkillTree(el, rerender) {
  const vertical = window.innerWidth < 720;
  const place = (x, y) => vertical ? [y, x] : [x, y]; // [Spalte, Zeile]
  const area = (x0, x1, y0, y1, cls) => {
    const [c0, r0] = place(x0, y0), [c1, r1] = place(x1, y1);
    return `<div class="db-${cls}" style="grid-column:${c0 + 1} / ${c1 + 2}; grid-row:${r0 + 1} / ${r1 + 2}"></div>`;
  };
  const sel = SKILL_MAP[UI.skillSel] || SKILL_MAP.core;
  const owned = SKILLS.filter(k => hasSkill(k.id)).length;

  const nodes = SKILLS.map(k => {
    const st = skillStatus(k);
    const [c, r] = place(k.x, k.y);
    return `<button class="sk-node ${st} ${k === sel ? 'selected' : ''}" data-skill="${k.id}"
      style="grid-column:${c + 1}; grid-row:${r + 1}" title="${escapeAttr(k.name)}">
      ${iconHTML(k.px)}<span class="sk-cost">${st === 'owned' ? '✓' : `${k.cost}⭐`}</span></button>`;
  }).join('');

  const st = skillStatus(sel);
  const buyable = st === 'available' && shopOpen();
  const label = {
    owned: t('skOwned'),
    locked: t('skLocked'),
    poor: t('skNeedXp', { n: sel.cost - state.experience }),
    available: buyable ? t('skBuy', { n: sel.cost }) : t('skCost', { n: sel.cost }),
  }[st];

  el.innerHTML = pix(`
    <h3 class="rs-head">${t('treeTitle')}</h3>
    <p class="muted">${t('treeIntro', { n: fmt(state.experience) })}</p>
    <div class="db-sides ${vertical ? 'vertical' : ''}"><span>${t('sideStrength')}</span><span class="muted small">${t('treeProgress', { n: owned, m: SKILLS.length })}</span><span>${t('sideEndurance')}</span></div>
    <div class="db-wrap">
      <div class="dumbbell ${vertical ? 'vertical' : ''}"
        style="grid-template-columns: repeat(${vertical ? SKILL_ROWS : SKILL_COLS}, var(--sk-cell)); grid-template-rows: repeat(${vertical ? SKILL_COLS : SKILL_ROWS}, var(--sk-cell))">
        ${area(1, 9, 2, 2, 'bar')}
        ${area(1, 1, 0, 4, 'plate')}${area(9, 9, 0, 4, 'plate')}
        ${area(0, 0, 1, 3, 'plate small')}${area(10, 10, 1, 3, 'plate small')}
        ${nodes}
      </div>
    </div>
    <div class="sk-detail ${st}">
      <span class="skill-icon">${iconHTML(sel.px)}</span>
      <div class="sk-detail-main"><b>${sel.name}</b><small>${sel.desc}</small></div>
      <button class="btn ${buyable ? 'btn-gold' : ''}" data-buy-skill="${sel.id}" ${buyable ? '' : 'disabled'}>${label}</button>
    </div>`);

  el.querySelectorAll('[data-skill]').forEach(btn => btn.addEventListener('click', () => {
    UI.skillSel = btn.dataset.skill;
    rerender();
  }));
  const buyBtn = el.querySelector('[data-buy-skill]');
  buyBtn.addEventListener('click', () => {
    const k = SKILL_MAP[buyBtn.dataset.buySkill];
    if (buySkill(k.id)) {
      Sound.upgrade();
      notify(t('skillBought', { name: k.name }), 'gold', k.px);
      UI.levelKey = null; // Übungs-Zyklus kann sich geändert haben – keine falsche "Neue Übung"-Meldung
      rerender();
      render();
    }
  });
}

// --- Sprache & Einstellungen ------------------------------------------------

const languageButtons = () => LANGS.map(code => `
  <button class="btn ${code === LANG ? 'btn-gold' : ''}" data-lang="${code}">${LANG_PACKS[code].label}</button>`).join('');

function bindLanguageButtons(body) {
  body.querySelectorAll('[data-lang]').forEach(btn => btn.addEventListener('click', () => setLanguage(btn.dataset.lang)));
}

function openLanguage() {
  const body = openModal(`
    <h2>${t('setLang')}</h2>
    <div class="lang-row">${languageButtons()}</div>
    <p class="muted small">${t('setLangHint')}</p>`);
  bindLanguageButtons(body);
}

function openSettings() {
  const body = openModal(`
    <h2>${t('setTitle')}</h2>
    <h3>${t('setLang')}</h3>
    <div class="lang-row">${languageButtons()}</div>
    <p class="muted small">${t('setLangHint')}</p>

    <h3>${t('setAppearance')}</h3>
    <div class="lang-row">
      <button class="btn ${uiTheme() === 'light' ? 'btn-gold' : ''}" data-ui-theme="light">${pixInline(['sunny'])} ${t('themeLight')}</button>
      <button class="btn ${uiTheme() === 'dark' ? 'btn-gold' : ''}" data-ui-theme="dark">${pixInline(['moon', '#5b6b8a'])} ${t('themeDark')}</button>
    </div>

    <h3>${t('setNumbers')}</h3>
    <div class="lang-row">
      <button class="btn ${Settings.numberFormat === 'short' ? 'btn-gold' : ''}" data-num="short">${t('numShort')}</button>
      <button class="btn ${Settings.numberFormat === 'scientific' ? 'btn-gold' : ''}" data-num="scientific">${t('numScientific')}</button>
    </div>

    <h3>${t('setMotion')}</h3>
    <div class="lang-row">
      <button class="btn ${!Settings.reducedMotion ? 'btn-gold' : ''}" data-motion="full">${t('motionFull')}</button>
      <button class="btn ${Settings.reducedMotion ? 'btn-gold' : ''}" data-motion="reduced">${t('motionReduced')}</button>
    </div>

    <h3>${t('setVolume')}</h3>
    <div class="volume-row">
      <input type="range" id="volumeRange" min="0" max="100" step="5" value="${Math.round(Sound.volume * 100)}" aria-label="${escapeAttr(t('setVolume'))}">
      <span id="volumeValue">${Math.round(Sound.volume * 100)} %</span>
    </div>

    <h3>${t('setTutorial')}</h3>
    <button class="btn" id="restartTutorial">${t('tutorialRestart')}</button>

    <h3>${t('setExport')}</h3>
    <p class="muted small">${t('setExportHint')}</p>
    <textarea id="exportText" readonly rows="3"></textarea>
    <button class="btn" id="copyExport">${t('copy')}</button>

    <h3>${t('setImport')}</h3>
    <textarea id="importText" rows="3" placeholder="${escapeAttr(t('importPlaceholder'))}"></textarea>
    <button class="btn" id="doImport">${t('import')}</button>

    <h3>${t('legalTitle')}</h3>
    <div class="lang-row">
      <a class="btn" href="impressum.html">${t('impressum')}</a>
      <a class="btn" href="datenschutz.html">${t('privacy')}</a>
    </div>

    <h3>${t('danger')}</h3>
    <button class="btn btn-danger" id="doReset">${t('wipe')}</button>`);

  bindLanguageButtons(body);
  body.querySelectorAll('[data-ui-theme]').forEach(btn => btn.addEventListener('click', () => {
    setUiTheme(btn.dataset.uiTheme);
    body.querySelectorAll('[data-ui-theme]').forEach(b => b.classList.toggle('btn-gold', b === btn));
  }));
  const toggleGroup = (attr, apply) => body.querySelectorAll(`[${attr}]`).forEach(btn => btn.addEventListener('click', () => {
    apply(btn.getAttribute(attr));
    body.querySelectorAll(`[${attr}]`).forEach(b => b.classList.toggle('btn-gold', b === btn));
    refreshAll();
  }));
  toggleGroup('data-num', v => Settings.set('numberFormat', v));
  toggleGroup('data-motion', v => Settings.set('reducedMotion', v === 'reduced'));
  const range = body.querySelector('#volumeRange');
  range.addEventListener('input', () => {
    Sound.setVolume(range.value / 100);
    body.querySelector('#volumeValue').textContent = `${range.value} %`;
  });
  range.addEventListener('change', () => { if (Sound.muted) { Sound.setMuted(false); updateSoundButton(); } Sound.buy(); });
  body.querySelector('#restartTutorial').addEventListener('click', () => {
    state.tutorialStep = 0;
    UI.tutKey = null;
    closeModal();
    render();
  });
  const exportText = body.querySelector('#exportText');
  exportText.value = exportSave();
  body.querySelector('#copyExport').addEventListener('click', async () => {
    exportText.select();
    try { await navigator.clipboard.writeText(exportText.value); } catch (e) { document.execCommand('copy'); }
    notify(t('copied'));
  });
  body.querySelector('#doImport').addEventListener('click', () => {
    try {
      importSave(body.querySelector('#importText').value);
      recalc();
      saveGame();
      closeModal();
      refreshAll();
      notify(t('imported'), 'gold');
    } catch (e) {
      notify(t('importFail'));
    }
  });
  body.querySelector('#doReset').addEventListener('click', () => {
    if (!confirm(t('wipeConfirm'))) return;
    wipeSave();
    runtime.buff = null;
    runtime.clickBuff = null;
    runtime.comp = null;
    runtime.compResult = null;
    runtime.event = null;
    runtime.golden = null;
    runtime.goldenIn = randomGoldenDelay();
    runtime.preworkout = null;
    runtime.preworkoutIn = randomPreworkoutDelay();
    recalc();
    saveGame();
    closeModal();
    refreshAll();
    refreshGymBackground();
    notify(t('wiped'));
  });
}

// Zurück aus einem anderen Tab: kurze Meldung, ab 10 Minuten ein eigenes Fenster
function showAwaySummary({ elapsed, gained, xp }) {
  if (elapsed < 600 || !$('modal').hidden) {
    notify(t('awayToast', { t: fmtTime(elapsed), g: fmt(gained), xp: xp > 0 ? t('awayToastXp', { n: fmt(xp) }) : '' }), 'gold');
    return;
  }
  openModal(`
    <h2>${t('welcomeBack')}</h2>
    <p>${t('awayTab', { t: fmtTime(elapsed) })}</p>
    <p>${t('awayEarned', { g: fmt(gained), xp: xp > 0 ? t('awayEarnedXp', { n: fmt(xp) }) : '' })}</p>
    <div class="modal-actions"><button class="btn btn-gold" data-close-modal>${t('keepTraining')}</button></div>`);
}

function showWelcomeBack(offline) {
  openModal(`
    <h2>${t('welcomeBack')}</h2>
    <p>${t('offlineAway', { t: fmtTime(offline.elapsed) })}</p>
    <p>${t('offlineEarned', { g: fmt(offline.gained), pct: Math.round(offline.rate * 100) })}</p>
    <div class="modal-actions"><button class="btn btn-gold" data-close-modal>${t('keepTraining')}</button></div>`);
}
