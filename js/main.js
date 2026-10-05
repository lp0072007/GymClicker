// Einstiegspunkt: Laden, Spielschleife, Autosave.

const TICK_MS = 100;
const AUTOSAVE_MS = 15000;

function init() {
  const loaded = loadGame();
  runtime.goldenIn = randomGoldenDelay();
  runtime.preworkoutIn = randomPreworkoutDelay();
  recalc();
  const offline = loaded ? applyOfflineProgress() : null;

  initUI();

  if (state.rebirthPending) openRebirthShop(); // Seite wurde mitten in der Wiedergeburt neu geladen
  else if (offline) showWelcomeBack(offline);
  else if (!loaded) notify('Willkommen bei GymClicker! Klick auf deinen Athleten, um zu trainieren. 💪');

  let last = performance.now();
  setInterval(() => {
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, OFFLINE_MAX);
    last = now;
    tick(dt);
    render();
  }, TICK_MS);

  setInterval(() => { if (saveGame()) flashSaved(); }, AUTOSAVE_MS);
  window.addEventListener('beforeunload', saveGame);

  // Anderer Tab / Fenster minimiert: Das Gym läuft im Hintergrund normal weiter (der Browser bremst nur
  // die Timer, die verpasste Zeit wird beim nächsten Tick nachgeholt). Beim Zurückkommen gibt's eine Zusammenfassung.
  let away = null;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      saveGame();
      away = { at: Date.now(), earned: state.allTimeEarned, xp: state.experienceTotal };
      return;
    }
    if (!away) return;
    const snap = away;
    away = null;
    const elapsed = (Date.now() - snap.at) / 1000;
    if (elapsed < 60) return;
    // kurz warten, bis der nächste Tick die Zeit im Hintergrund nachgeholt hat
    setTimeout(() => showAwaySummary({
      elapsed,
      gained: state.allTimeEarned - snap.earned,
      xp: state.experienceTotal - snap.xp,
    }), 300);
  });
}

init();
