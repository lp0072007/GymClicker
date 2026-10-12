// Anzeige-Einstellungen pro Browser (nicht Teil des Spielstands): Zahlenformat und Animationen.
// Die Lautstärke speichert sound.js selbst, Sprache und Hell/Dunkel haben eigene Schlüssel.

const SETTINGS_KEY = 'gymclicker-settings';

const Settings = {
  numberFormat: 'short',   // 'short' = 1,23 Mio. · 'scientific' = 1,23e6
  reducedMotion: false,    // weniger Animationen (kein Konfetti, keine fliegenden Zahlen)

  load() {
    const prefersLess = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.reducedMotion = prefersLess;
    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
      if (saved.numberFormat === 'short' || saved.numberFormat === 'scientific') this.numberFormat = saved.numberFormat;
      if (typeof saved.reducedMotion === 'boolean') this.reducedMotion = saved.reducedMotion;
    } catch (e) { /* kein Speicher → Standardwerte */ }
  },

  set(key, value) {
    this[key] = value;
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ numberFormat: this.numberFormat, reducedMotion: this.reducedMotion }));
    } catch (e) { /* dann nur für diesen Besuch */ }
    this.apply();
  },

  apply() {
    if (typeof document !== 'undefined') document.documentElement.classList.toggle('reduce-motion', this.reducedMotion);
  },
};

Settings.load();
Settings.apply();
