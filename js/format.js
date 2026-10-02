// Zahlen- und Zeitformatierung (deutsch).

const SUFFIXES = ['Mio.', 'Mrd.', 'Bio.', 'Brd.', 'Trio.', 'Trd.', 'Quadr.', 'Quadrd.', 'Quint.', 'Quintd.', 'Sext.', 'Sextd.'];

function fmt(n, decimals = 0) {
  if (!isFinite(n)) return '∞';
  if (n < 0) return '-' + fmt(-n, decimals);
  if (n < 1e6) {
    return n.toLocaleString('de-DE', { maximumFractionDigits: n < 100 ? decimals : 0 });
  }
  let tier = Math.floor(Math.log10(n) / 3) - 2; // 1e6 -> 0 (Mio.)
  let value = n / Math.pow(10, (tier + 2) * 3);
  if (value >= 1000) { tier++; value /= 1000; } // Rundungsfehler von log10 abfangen
  if (tier >= SUFFIXES.length) return n.toExponential(2).replace('.', ',');
  return value.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + SUFFIXES[tier];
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
  return kg.toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' kg';
}
