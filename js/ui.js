// Darstellung: DOM-Aufbau, Rendering, Modals, Toasts.

const $ = id => document.getElementById(id);
const UI = { buildingEls: {}, upgradeKey: null, achKey: null, charKey: null, levelKey: null, repFrame: 0, repTimers: [], compPhase: null, goldenEl: null, statsAt: 0 };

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
  UI.repFrame = 1;
  UI.repTimers = [
    setTimeout(() => { UI.repFrame = 0.5; drawCharacter(); }, 90),
    setTimeout(() => { UI.repFrame = 0; drawCharacter(); }, 180),
  ];

  render();
}

function drawCharacter() {
  const s = D.strength;
  const legs = legMode();
  const key = `${s.exercise}|${s.muscle}|${UI.repFrame}|${legs}`;
  if (key === UI.charKey) return;
  UI.charKey = key;
  renderPixelCharacter($('character'), s.exercise, s.muscle, UI.repFrame, legs);
}

// --- Rendering ------------------------------------------------------------

function render() {
  const gainsText = fmt(Math.floor(state.gains));
  $('gainsCount').textContent = gainsText;
  $('gpsCount').textContent = `${fmt(D.gps, 1)} pro Sekunde`;
  $('clickPowerInfo').textContent = `${fmt(D.clickPower, 1)} Gains pro Wiederholung`;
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
    };
  }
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
      el.icon.textContent = b.icon;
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
      el.icon.textContent = b.icon;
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
      el.icon.textContent = '❓';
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
          <span class="u-icon">${u.icon}</span>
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
  }
  UI.levelKey = levelKey;
  drawCharacter();
}

function renderBuff() {
  const b = runtime.buff, el = $('buffBar');
  el.hidden = !b;
  if (b) el.textContent = `🍫 ${b.name}: Gains ×${b.mult} · noch ${Math.ceil(b.timeLeft)} s`;
}

function renderCompetition() {
  const c = runtime.comp, el = $('competitionBox');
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
         <p>Schaffe <b>${c.required}</b> Wiederholungen in <b>${c.duration} Sekunden</b> und gewinne <b>${trophies}</b>!</p>
         <button class="btn btn-gold" data-comp-start>Antreten!</button>
         <small class="muted">Anmeldung schließt in <span id="compTime"></span> s</small>`
      : `<div class="comp-title">🔥 ${c.name} läuft!</div>
         <div class="bar"><div id="compBar" class="bar-fill gold"></div></div>
         <p><b id="compClicks"></b> / ${c.required} Wiederholungen · noch <span id="compTime"></span> s</p>`;
  }
  if (c.phase === 'offer') {
    $('compTime').textContent = Math.ceil(c.timeLeft);
  } else {
    $('compTime').textContent = Math.max(0, c.timeLeft).toFixed(1);
    $('compClicks').textContent = c.clicks;
    $('compBar').style.width = Math.min(100, c.clicks / c.required * 100) + '%';
  }
}

function renderPrestige() {
  const gain = prestigeGain();
  const xp = experienceGain();
  const prog = prestigeProgress();
  $('prestigeInfo').innerHTML =
    `<span class="nowrap">Du würdest <b>${fmt(gain)} 🏆</b> + <b>${fmt(xp)} ⭐</b> erhalten.</span>` +
    `<br><span class="small nowrap">Nächste Trophäe in ${fmt(Math.ceil(prog.remaining))} Gains</span>` +
    `<br><span class="small nowrap">⭐ Erfahrung gesamt: ${fmt(state.experienceTotal)} (+${fmt(state.experienceTotal * XP_BONUS * 100)} % Gains)</span>`;
  $('prestigeBar').style.width = (prog.fraction * 100).toFixed(1) + '%';
  // Wiedergeburt geht immer – golden wird der Button, sobald es Trophäen oder Erfahrung gibt
  $('btnPrestige').classList.toggle('btn-gold', gain >= 1 || xp >= 1);
}

function renderAchievements() {
  const key = state.achievements.join(',');
  if (key === UI.achKey) return;
  UI.achKey = key;
  $('achCount').textContent = `${state.achievements.length}/${ACHIEVEMENTS.length}`;
  $('achievements').innerHTML = ACHIEVEMENTS.map(a => {
    const got = state.achievements.includes(a.id);
    return `<div class="ach ${got ? 'got' : ''}" title="${got ? `${a.name}: ${a.desc}` : '???'}">${got ? a.icon : '🔒'}</div>`;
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
    ['Wettkämpfe gew.', fmt(state.competitionsWon)],
    ['Rundenzeit', fmtTime(state.runTime)],
    ['Spielzeit', fmtTime(state.playTime)],
  ];
  $('stats').innerHTML = rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
}

function renderGolden() {
  if (runtime.golden && !UI.goldenEl) {
    const el = document.createElement('button');
    el.className = 'golden-bar';
    el.textContent = '🍫';
    el.title = 'Goldener Proteinriegel!';
    el.style.left = (8 + Math.random() * 80) + 'vw';
    el.style.top = (15 + Math.random() * 65) + 'vh';
    el.addEventListener('click', () => {
      Sound.golden();
      notify(claimGolden(), 'gold');
      render();
    });
    document.body.appendChild(el);
    UI.goldenEl = el;
  } else if (!runtime.golden && UI.goldenEl) {
    UI.goldenEl.remove();
    UI.goldenEl = null;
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
      $('bubbleIcon').textContent = b.icon;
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
function renderTrophyShop(el, rerender, withHeader = true) {
  el.innerHTML = `
    ${withHeader ? `<h2>🏆 Trophäen-Shop</h2>
    <p class="muted">Du hast <b>${fmt(state.trophies)} Trophäen</b>. Jede <b>nicht ausgegebene</b> Trophäe gibt
      +${trophyBonusText()} auf alle Gains – überleg dir also gut, was du kaufst. Gekauftes bleibt bei jeder Wiedergeburt erhalten.</p>` : ''}
    <div class="tshop">
      ${TROPHY_UPGRADES.map(t => {
        const owned = hasTU(t.id);
        const can = !owned && state.trophies >= t.cost;
        return `
          <div class="tcard ${owned ? 'owned' : ''}">
            <div class="tcard-icon">${t.icon}</div>
            <div class="tcard-main"><b>${t.name}</b><small class="muted">${t.desc}</small></div>
            <button class="btn ${can ? 'btn-gold' : ''}" data-tu="${t.id}" ${can ? '' : 'disabled'}>
              ${owned ? '✓ Gekauft' : `${t.cost} 🏆`}
            </button>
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
}

// Schritt 1: Bestätigen – geht immer, warnt aber, wenn es weder Trophäen noch Erfahrung gibt
function openPrestige() {
  const gain = prestigeGain();
  const xp = experienceGain();
  const prog = prestigeProgress();
  const worth = gain >= 1 || xp >= 1;
  const xpText = `<b>+${fmt(xp)} ⭐ Erfahrung</b> (dauerhaft +${fmt(xp * XP_BONUS * 100)} % Gains)`;
  let intro;
  if (gain >= 1) {
    intro = `<p>Du beendest deine aktuelle Karriere und erhältst <b>${fmt(gain)} 🏆 ${gain === 1 ? 'Trophäe' : 'Trophäen'}</b>
      und ${xpText}.</p>`;
  } else if (xp >= 1) {
    intro = `<div class="note">💡 Noch keine Trophäen (nächste in <b>${fmt(Math.ceil(prog.remaining))} Gains</b>),
      aber du bekommst ${xpText} – dein nächster Durchlauf geht also ein bisschen schneller.</div>`;
  } else {
    intro = `<div class="warn">⚠️ <b>Lohnt sich noch nicht:</b> Du bekommst weder Trophäen noch Erfahrung.
      Erfahrung gibt es ab <b>${fmt(XP_MIN)} Gains</b> in dieser Runde (noch ${fmt(Math.ceil(XP_MIN - state.runEarned))}).</div>`;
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
    <p>${got.trophies || got.xp ? `<b class="gold-text">+${fmt(got.trophies)} 🏆 · +${fmt(got.xp)} ⭐ erhalten!</b><br>` : ''}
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
    const label = {
      owned: '✓ Gewählt',
      blocked: '🔒 Andere Seite gewählt',
      needs: '🔒 Erst Stufe 1',
      poor: `${k.cost} ⭐`,
      available: `${k.cost} ⭐ wählen`,
    }[st];
    return `
      <div class="skill ${st}">
        <div class="skill-head"><span class="skill-icon">${k.icon}</span><b>${k.name}</b></div>
        <small>${k.desc}</small>
        <button class="btn ${st === 'available' ? 'btn-gold' : ''}" data-skill="${k.id}" ${st === 'available' ? '' : 'disabled'}>${label}</button>
      </div>`;
  };

  el.innerHTML = `
    ${withHeader ? `<h2>🌳 Skill-Tree: Trainingsstil</h2>
    <p class="muted">Du hast <b>${fmt(state.experience)} ⭐ Erfahrung</b> (gibt's bei jeder Wiedergeburt ab 1 Mio. Gains).
      In jedem Ast entscheidest du dich für <b>eine</b> Seite – die andere wird gesperrt.
      Umentscheiden kannst du dich nur bei einer <b>Wiedergeburt</b>, dann bekommst du alle Erfahrung zurück.</p>` : ''}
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
    runtime.comp = null;
    runtime.golden = null;
    runtime.goldenIn = randomGoldenDelay();
    recalc();
    saveGame();
    closeModal();
    refreshAll();
    notify('Spielstand gelöscht. Neuer Start!');
  });
}

function showWelcomeBack(offline) {
  openModal(`
    <h2>👋 Willkommen zurück!</h2>
    <p>Du warst <b>${fmtTime(offline.elapsed)}</b> weg.</p>
    <p>Dein Team hat in der Zeit <b>${fmt(offline.gained)} Gains</b> für dich verdient
      <span class="muted">(${Math.round(offline.rate * 100)} % Offline-Effizienz)</span>.</p>
    <div class="modal-actions"><button class="btn btn-gold" onclick="closeModal()">Weiter trainieren 💪</button></div>`);
}
