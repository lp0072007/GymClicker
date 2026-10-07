// Sprechblasen unter dem Gym: Jedes gekaufte Gebäude hat eigene Sprüche (Motivation, Werbung, Unsinn).
// Je mehr verschiedene Gebäude man besitzt, desto abwechslungsreicher wird es.
// Platzhalter: {count} = wie viele man von dem Gebäude hat

// Die Sprüche selbst stehen im Sprachpaket (js/lang/*.js → announce, bubbles).
const GYM_ANNOUNCEMENTS = { name: TX.announceName, lines: TX.announce };
const BUBBLES = TX.bubbles;

// Alle Sprüche, die gerade möglich sind (Gym-Durchsagen + besessene, nicht gesperrte Gebäude)
function bubblePool() {
  const pool = GYM_ANNOUNCEMENTS.lines.map(text => ({ px: ['mic'], name: GYM_ANNOUNCEMENTS.name, text }));
  for (const b of BUILDINGS) {
    const count = state.buildings[b.id];
    if (!count || isLegLocked(b) || !BUBBLES[b.id]) continue;
    for (const line of BUBBLES[b.id]) {
      pool.push({ px: { building: b.id }, name: b.name, text: line.replace('{count}', fmt(count)) });
    }
  }
  return pool;
}

// Zufälliger Spruch, der nicht unter den zuletzt gezeigten ist
function nextBubble(recent) {
  const pool = bubblePool();
  const fresh = pool.filter(p => !recent.includes(p.name + p.text));
  const list = fresh.length ? fresh : pool;
  return list[Math.floor(Math.random() * list.length)];
}
