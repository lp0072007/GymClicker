// Mini-Spiele als Events: Rhythmus-Satz (Takt anhören und nachklicken) und Max-Versuch (Timing-Balken).
// Angeboten werden sie von game.js (tickEvents), gespielt wird hier – mit echter Zeit (performance.now)
// und eigenem Bild-Takt, damit sich Treffer genau anfühlen. Klicks gehen dabei ganz normal aufs Gym.

const MG = { raf: null };
const nowSec = () => performance.now() / 1000;

// Mitmachen (Knopf im Angebot)
function acceptEvent() {
  const e = runtime.event;
  if (!e || e.phase !== 'offer') return;
  e.phase = 'play';
  if (e.type === 'rhythm') startRhythm(e);
  else startMaxAttempt(e);
  loopMinigame();
}

// Stand des laufenden Mini-Spiels aus der Uhrzeit berechnen und anzeigen. Läuft per requestAnimationFrame
// (flüssig) und zusätzlich bei jedem Spiel-Tick – rAF pausiert, wenn das Fenster nicht sichtbar ist.
function updateMinigame() {
  const e = runtime.event;
  if (!e || e.phase !== 'play') return;
  if (e.rhythm) updateRhythm(e);
  else if (e.max) updateMax(e);
}

function loopMinigame() {
  cancelAnimationFrame(MG.raf);
  const step = () => {
    if (!runtime.event || runtime.event.phase !== 'play') return;
    updateMinigame();
    MG.raf = requestAnimationFrame(step);
  };
  MG.raf = requestAnimationFrame(step);
}

// Vom Gym-Klick aufgerufen: zählt als Schlag bzw. als Versuch (vorher den aktuellen Stand ausrechnen)
function minigameTap() {
  updateMinigame();
  const e = runtime.event;
  if (!e || e.phase !== 'play') return;
  if (e.rhythm) rhythmTap(e);
  else if (e.max) maxTap(e);
}

function endMinigame() {
  cancelAnimationFrame(MG.raf);
  $('eventBox').classList.remove('wide');
  finishEvent();
  render();
}

// --- Rhythmus-Satz -----------------------------------------------------------
// Ein Muster aus 10 Feldern à 0,6 s (= 6 Sekunden) mit 4–5 Schlägen. Nie zwei Schläge direkt
// hintereinander und keiner auf dem ersten Feld – so bleibt Zeit zwischen den Pumpern.
// Ablauf: anhören → „Du bist dran in 3, 2, 1“ → nachklicken.

// Drei Schwierigkeiten, zufällig beim Angebot gewählt (siehe offerEvent in game.js):
//   step = Länge eines Felds (s), slots = Felder im Takt, beats = [min, max] Schläge,
//   spacing = Mindestabstand zwischen Schlägen in Feldern (2 = nie direkt hintereinander),
//   perfect/good = ± Sekunden Toleranz, maxMult = Flow-Boost bei 100 % Genauigkeit
const RHYTHM_LEVELS = {
  easy:   { step: 0.6,  slots: 11, beats: [4, 5], spacing: 2, perfect: 0.10, good: 0.22, maxMult: 6 },
  medium: { step: 0.45, slots: 14, beats: [5, 6], spacing: 2, perfect: 0.09, good: 0.18, maxMult: 8 },
  hard:   { step: 0.4,  slots: 14, beats: [6, 8], spacing: 1, perfect: 0.07, good: 0.14, maxMult: 10 },
};
const RHYTHM_LEAD = 1.0;       // Vorlauf, bevor das Muster startet
const RHYTHM_GAP = 3;          // Countdown zwischen Anhören und Nachmachen (3 – 2 – 1)
const FLOW_TIME = 20;

// Zufälliges Muster mit garantiertem Mindestabstand: k Plätze aus den „gestauchten“ Feldern ziehen und
// danach jeden Schlag um (spacing − 1) × seine Nummer nach hinten schieben. Feld 0 bleibt immer frei.
// (Einfach nacheinander zufällig setzen kann sich festfahren, wenn kein passendes Feld mehr übrig ist.)
function makeRhythmPattern(lv) {
  const count = lv.beats[0] + Math.floor(Math.random() * (lv.beats[1] - lv.beats[0] + 1));
  const room = (lv.slots - 1) - (count - 1) * (lv.spacing - 1); // Felder 1 … slots−1, gestaucht
  const picks = [];
  while (picks.length < count) {
    const p = Math.floor(Math.random() * room);
    if (!picks.includes(p)) picks.push(p);
  }
  return picks.sort((a, b) => a - b).map((p, i) => 1 + p + i * (lv.spacing - 1));
}

function startRhythm(e) {
  const lv = RHYTHM_LEVELS[e.difficulty] || RHYTHM_LEVELS.easy;
  const len = lv.slots * lv.step;
  const listen = nowSec() + RHYTHM_LEAD;
  e.rhythm = {
    lv,
    pattern: makeRhythmPattern(lv),
    listen, repeat: listen + len + RHYTHM_GAP, len,
    taps: [],            // { at, beat (Index oder -1), rating: 'perfect' | 'good' | 'miss' }
    lastSlot: null, stage: 'listen', resultUntil: 0,
  };
  const r = e.rhythm;
  const ticks = Array.from({ length: lv.slots }, (_, i) => `<span class="rh-tick" style="left:${i / lv.slots * 100}%"></span>`).join('');
  const beats = r.pattern.map((slot, i) => `<span class="rh-beat" data-beat="${i}" style="left:${slot / lv.slots * 100}%"></span>`).join('');
  $('eventBox').classList.add('wide');
  $('eventBox').innerHTML = pix(`
    <div class="comp-title">${t('evRhythmTitle')} ${difficultyBadge(e.difficulty)}</div>
    <p id="mgHint">${t('evListen')}</p>
    <div id="mgCount" class="comp-countdown rh-count" hidden></div>
    <div class="rh-bar">${ticks}${beats}<span id="mgTaps"></span><span class="rh-head" id="mgHead"></span></div>
    <small id="mgResult" class="muted"></small>`);
}

function updateRhythm(e) {
  const r = e.rhythm;
  const now = nowSec();
  const head = $('mgHead');
  const slotLen = r.lv.step;

  // Ergebnis anzeigen, dann fertig
  if (r.stage === 'result') {
    if (now >= r.resultUntil) endMinigame();
    return;
  }

  const inListen = now >= r.listen && now < r.listen + r.len;
  const inRepeat = now >= r.repeat && now < r.repeat + r.len + r.lv.good;
  const start = inRepeat || now >= r.repeat ? r.repeat : r.listen;
  const pos = Math.min(1, Math.max(0, (now - start) / r.len));
  head.style.left = (pos * 100) + '%';
  head.classList.toggle('idle', !inListen && !inRepeat);

  // Metronom auf jedem Feld, beim Anhören zusätzlich ein Ton auf jedem Schlag (Punkte leuchten auf)
  if (inListen || (inRepeat && now < r.repeat + r.len)) {
    const slot = Math.floor((now - start) / slotLen);
    const key = `${inListen ? 'L' : 'R'}${slot}`;
    if (r.lastSlot !== key) {
      r.lastSlot = key;
      const beatIdx = r.pattern.indexOf(slot);
      if (inListen && beatIdx >= 0) {
        Sound.tone(880, { dur: 0.12, vol: 0.06 });
        const dot = document.querySelector(`[data-beat="${beatIdx}"]`);
        if (dot) { dot.classList.add('on'); setTimeout(() => dot.classList.remove('on'), 220); }
      } else {
        Sound.tone(330, { dur: 0.03, vol: 0.02 }); // leises Metronom
      }
    }
  }

  if (now >= r.listen + r.len && r.stage === 'listen') { // auch wenn das Update erst später kommt
    r.stage = 'gap';
    $('mgHint').textContent = t('evYourTurnIn');
    $('mgCount').hidden = false;
  }
  // Countdown „Du bist dran in 3 – 2 – 1“, jede Sekunde ein Ton
  if (r.stage === 'gap') {
    const n = Math.max(1, Math.ceil(r.repeat - now));
    if (r.countShown !== n) {
      r.countShown = n;
      const el = $('mgCount');
      el.textContent = n;
      el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; // jede Zahl ploppt neu auf
      Sound.countdown();
    }
  }
  if (now >= r.repeat && r.stage === 'gap') {
    r.stage = 'repeat';
    $('mgCount').hidden = true;
    $('mgHint').textContent = t('evYourTurn');
    Sound.compGo();
  }
  if (r.stage === 'repeat' && now >= r.repeat + r.len + r.lv.good) finishRhythm(e);
}

function rhythmTap(e) {
  const r = e.rhythm;
  if (r.stage !== 'repeat') return;
  const at = nowSec() - r.repeat;
  // nächsten noch nicht getroffenen Schlag suchen
  let best = -1, bestDelta = Infinity;
  r.pattern.forEach((slot, i) => {
    if (r.taps.some(tp => tp.beat === i)) return;
    const d = Math.abs(at - slot * r.lv.step);
    if (d < bestDelta) { bestDelta = d; best = i; }
  });
  const rating = bestDelta <= r.lv.perfect ? 'perfect' : bestDelta <= r.lv.good ? 'good' : 'miss';
  const tap = { at, beat: rating === 'miss' ? -1 : best, rating };
  r.taps.push(tap);
  const pos = Math.min(1, Math.max(0, at / r.len)) * 100;
  $('mgTaps').insertAdjacentHTML('beforeend', `<span class="rh-tap ${rating}" style="left:${pos}%"></span>`);
  if (tap.beat >= 0) document.querySelector(`[data-beat="${best}"]`)?.classList.add('hit');
}

function finishRhythm(e) {
  const r = e.rhythm;
  const perfect = r.taps.filter(tp => tp.rating === 'perfect').length;
  const good = r.taps.filter(tp => tp.rating === 'good').length;
  const missed = r.pattern.length - perfect - good;
  const extra = r.taps.filter(tp => tp.rating === 'miss').length;
  const accuracy = Math.max(0, (perfect + good * 0.6) / r.pattern.length - extra * 0.15);
  r.stage = 'result';
  r.resultUntil = nowSec() + 2.5;
  $('mgHint').textContent = t('evRhythmResult', { p: perfect, g: good, m: missed + extra });
  if (missed === 0 && extra === 0) state.rhythmClean++;
  if (accuracy >= 0.5) {
    const mult = Math.round(2 + (r.lv.maxMult - 2) * accuracy); // schwerer = höherer Boost möglich
    // Ein laufender stärkerer Boost (z. B. Pre-Workout) wird nicht überschrieben
    if (!runtime.clickBuff || runtime.clickBuff.mult <= mult) {
      runtime.clickBuff = { name: t('flowName'), mult, timeLeft: FLOW_TIME };
      recalc();
    }
    $('mgResult').textContent = t('flowMsg', { mult, s: FLOW_TIME });
    notify(t('flowMsg', { mult, s: FLOW_TIME }), 'gold', ['clock']);
    Sound.golden();
  } else {
    $('mgResult').textContent = t('rhythmFail');
    Sound.lose();
  }
}

// Kleines farbiges Schild mit der Schwierigkeit
const difficultyName = d => (d === 'hard' ? t('diffHard') : d === 'medium' ? t('diffMedium') : t('diffEasy'));
const difficultyBadge = d => `<span class="diff-badge diff-${d}">${difficultyName(d)}</span>`;

// --- Max-Versuch ---------------------------------------------------------------
// Drei Versuche, das Gewicht steigt. Ein Zeiger pendelt über den Balken – Klick im grünen Feld = geschafft.
// Jeder Versuch: kleineres Feld, schnellerer Zeiger. Daneben = Ende.
// Drei Schwierigkeiten (zufällig beim Angebot): weight = Anteil am normalen Übungsgewicht,
// zone = Breite des grünen Felds (Anteil am Balken), speed = Zeiger-Durchgänge pro Sekunde,
// reward = Faktor auf die Gains-Belohnung.
const MAX_LEVELS = {
  easy: { reward: 1, lifts: [
    { weight: 1.05, zone: 0.26, speed: 0.8 },
    { weight: 1.15, zone: 0.20, speed: 1.0 },
    { weight: 1.25, zone: 0.14, speed: 1.3 },
  ] },
  medium: { reward: 1.5, lifts: [
    { weight: 1.10, zone: 0.20, speed: 1.0 },
    { weight: 1.25, zone: 0.14, speed: 1.35 },
    { weight: 1.40, zone: 0.09, speed: 1.7 },
  ] },
  hard: { reward: 2.5, lifts: [
    { weight: 1.20, zone: 0.14, speed: 1.3 },
    { weight: 1.40, zone: 0.09, speed: 1.7 },
    { weight: 1.60, zone: 0.06, speed: 2.2 },
  ] },
};
const MAX_TIMEOUT = 8; // Sekunden pro Versuch, dann zählt es als nicht geschafft

// Gewicht des i-ten Versuchs: unter 20 kg in 0,5-kg-Schritten (Kurzhanteln), sonst 2,5 kg (Scheiben).
// Jeder Versuch ist mindestens einen Schritt schwerer als der vorige – sonst rundet es bei leichten Gewichten gleich.
function maxLiftKg(lv, i) {
  const base = EXERCISES[D.strength.exercise].kg(D.strength.mass);
  const step = base < 20 ? 0.5 : 2.5;
  let kg = 0;
  for (let k = 0; k <= i; k++) kg = Math.max(kg + step, Math.round(base * lv.lifts[k].weight / step) * step);
  return kg;
}

// Belohnung je geschafftem Versuch: Gains für 1, 2 bzw. 4 Minuten (plus ein paar Klicks, damit es früh auch zählt),
// mal dem Faktor der Schwierigkeit
const maxLiftReward = (i, lv) => (D.gpsBase * 60 + D.clickPower * 30) * Math.pow(2, i) * lv.reward;

const currentLift = e => e.max.lv.lifts[e.max.lift];

function startMaxAttempt(e) {
  const lv = MAX_LEVELS[e.difficulty] || MAX_LEVELS.easy;
  e.max = { lv, lift: 0, made: 0, gained: 0, stage: 'aim', start: nowSec(), zoneAt: 0, until: 0 };
  $('eventBox').classList.add('wide');
  newMaxLift(e);
}

function newMaxLift(e) {
  const m = e.max;
  const lift = currentLift(e);
  m.stage = 'aim';
  m.start = nowSec();
  m.zoneAt = lift.zone / 2 + Math.random() * (1 - lift.zone); // Mitte des grünen Felds
  $('eventBox').innerHTML = pix(`
    <div class="comp-title">${t('evMaxTitle')} ${difficultyBadge(e.difficulty)}</div>
    <p>${t('evMaxLift', { n: m.lift + 1, kg: fmtKg(maxLiftKg(m.lv, m.lift)) })}</p>
    <div class="mx-bar"><span class="mx-zone" style="left:${(m.zoneAt - lift.zone / 2) * 100}%; width:${lift.zone * 100}%"></span><span class="mx-needle" id="mgNeedle"></span></div>
    <small id="mgResult" class="muted">${t('evMaxHint')}</small>`);
}

// Zeiger pendelt gleichmäßig hin und her (0 … 1)
function maxNeedle(e) {
  const lift = currentLift(e);
  const phase = ((nowSec() - e.max.start) * lift.speed) % 2;
  return phase < 1 ? phase : 2 - phase;
}

function updateMax(e) {
  const m = e.max;
  const now = nowSec();
  if (m.stage === 'aim') {
    $('mgNeedle').style.left = (maxNeedle(e) * 100) + '%';
    if (now - m.start > MAX_TIMEOUT) resolveMaxLift(e, false);
  } else if (m.stage === 'shown' && now >= m.until) {
    if (m.failed || m.lift >= m.lv.lifts.length - 1) finishMax(e);
    else { m.lift++; newMaxLift(e); }
  } else if (m.stage === 'done' && now >= m.until) {
    endMinigame();
  }
}

function maxTap(e) {
  if (e.max.stage !== 'aim') return;
  const lift = currentLift(e);
  resolveMaxLift(e, Math.abs(maxNeedle(e) - e.max.zoneAt) <= lift.zone / 2);
}

function resolveMaxLift(e, success) {
  const m = e.max;
  m.stage = 'shown';
  m.until = nowSec() + 1.1;
  m.failed = !success;
  const res = $('mgResult');
  res.classList.toggle('mx-hit', success);
  res.classList.toggle('mx-miss', !success);
  if (success) {
    const g = maxLiftReward(m.lift, m.lv);
    m.made++;
    m.gained += g;
    addGains(g);
    res.textContent = `${t('evMaxHit')} +${fmt(g)} Gains`;
    Sound.upgrade();
    confetti(14);
  } else {
    res.textContent = t('evMaxMiss');
    Sound.denied();
  }
}

function finishMax(e) {
  const m = e.max;
  m.stage = 'done';
  m.until = nowSec() + 1.5;
  const all = m.made === m.lv.lifts.length;
  if (all) state.maxRecords++;
  notify(t('maxResult', { n: m.made, g: fmt(m.gained) }), m.made ? 'gold' : '', ['dumbbell']);
  if (all) Sound.win();
}
