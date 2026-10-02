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
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveGame(); });
}

init();
