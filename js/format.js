// Zahlen- und Zeitformatierung in der gewählten Sprache (Tausender-/Dezimalzeichen und Zahlwörter aus dem Sprachpaket).

const SUFFIXES = TX.suffixes;
const LOCALE = TX.locale;

// Wissenschaftlich, z. B. 1,23e9 (Einstellung „Zahlen“)
function fmtScientific(n) {
  let exp = Math.floor(Math.log10(n));
  let mant = n / Math.pow(10, exp);
  if (mant >= 9.995) { mant /= 10; exp++; } // 9,999… würde sonst als „10,00e6“ angezeigt statt „1,00e7“
  return mant.toLocaleString(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + 'e' + exp;
}

function fmt(n, decimals = 0) {
  if (!isFinite(n)) return '∞';
  if (n < 0) return '-' + fmt(-n, decimals);
  if (n >= 1e6 && typeof Settings !== 'undefined' && Settings.numberFormat === 'scientific') return fmtScientific(n);
  if (n < 1e6) {
    return n.toLocaleString(LOCALE, { maximumFractionDigits: n < 100 ? decimals : 0 });
  }
  let tier = Math.floor(Math.log10(n) / 3) - 2; // 1e6 -> 0 (Mio.)
  let value = n / Math.pow(10, (tier + 2) * 3);
  if (value >= 999.995) { tier++; value /= 1000; } // 999,999… würde sonst als "1.000,00 Mio." statt "1,00 Mrd." angezeigt
  if (tier >= SUFFIXES.length) return n.toExponential(2).replace('.', (0.5).toLocaleString(LOCALE)[1]);
  return value.toLocaleString(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + SUFFIXES[tier];
}

// Feste Nachkommastellen, z. B. 0,04 / 0.04
function fmtDec(n, digits = 2) {
  return n.toLocaleString(LOCALE, { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function fmtTime(seconds) {
  seconds = Math.floor(seconds);
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h} h ${m} min`;
  if (m > 0) return `${m} min ${s} s`;
  return `${s} s`;
}

function fmtKg(kg) {
  return kg.toLocaleString(LOCALE, { maximumFractionDigits: 1 }) + ' kg';
}
