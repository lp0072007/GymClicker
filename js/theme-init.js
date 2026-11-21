// Hell/Dunkel sofort setzen (gespeicherte Wahl, sonst Systemeinstellung), damit beim Laden nichts aufblitzt.
// Eigene Datei statt Inline-Skript, damit die Content Security Policy keine Inline-Skripte erlauben muss.
// Wird auch von impressum.html und datenschutz.html genutzt.
(function () {
  var mode = 'dark';
  try {
    mode = localStorage.getItem('gymclicker-ui-theme');
    if (mode !== 'light' && mode !== 'dark') mode = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  } catch (e) { /* kein Speicher → dunkel */ }
  document.documentElement.dataset.theme = mode;
})();
