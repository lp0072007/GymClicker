// Sprechblasen unter dem Gym: Jedes gekaufte Gebäude hat eigene Sprüche (Motivation, Werbung, Unsinn).
// Je mehr verschiedene Gebäude man besitzt, desto abwechslungsreicher wird es.
// Platzhalter: {count} = wie viele man von dem Gebäude hat

const GYM_ANNOUNCEMENTS = {
  name: 'Gym-Durchsage',
  lines: [
    'Bitte die Hanteln nach dem Training zurücklegen. Danke!',
    'Heute ist kein Leg Day? Heute ist IMMER Leg Day.',
    'Wer seinen Schweiß nicht wegwischt, putzt heute die Duschen.',
    'Die erste Wiederholung ist die schwerste. Die zweite auch.',
    'Kostenloses WLAN – Passwort: noPainNoGain',
    'Das Squat Rack ist kein Curl-Rack. Wir sehen dich.',
  ],
};

const BUBBLES = {
  partner: [
    'Komm schon, weiter so!',
    'Noch eine! NOCH EINE!',
    'Ich hab nur zwei Finger dran – das ist alles du!',
    'Wir sind schon {count} Leute – Gruppenfoto nach dem Training?',
    'Leg Day heute? … Oh, ich muss leider dringend weg.',
  ],
  shaker: [
    'NEU: Schoko-Erdnuss! 32 g Protein · 2 g Zucker · 0 Ausreden – nur 2,99 €',
    'Vanille-Traum: 180 kcal, 30 g Eiweiß. Heute 2 für 1!',
    'Erdbeer-Banane: schmeckt wie Sommer, wirkt wie Winterbulk. 3,49 €',
    'Shake it, Baby! Heute jeder dritte Shake gratis.',
    'Schon {count} Mixer laufen gleichzeitig. Der Strom kostet mehr als das Pulver.',
  ],
  bench: [
    'How much do you bench, bro?',
    'Bitte nicht auf mir schlafen. Danke.',
    'Ich hab mehr Schweiß gesehen als ein Saunaofen.',
    'Montag ist internationaler Bankdrück-Tag. Ich hab keinen Urlaub.',
  ],
  squat: [
    'Ich bin KEIN Curl-Rack!',
    'Tief runter, Brust raus – Po zum Boden!',
    'Knie raus, Rücken gerade, Gesicht rot. Perfekt.',
  ],
  trainer: [
    'Saubere Technik vor schwerem Gewicht!',
    'Trinkst du genug Wasser? Ich seh dich nicht trinken.',
    'Noch drei Sätze. Dann noch drei.',
    'Mein Stundensatz: 80 €. Deine Ausreden: unbezahlbar.',
    'Das Brennen ist nur die Schwäche, die deinen Körper verlässt!',
  ],
  homegym: [
    'Keine Wartezeit am Rack – nur der Hund schaut komisch.',
    'Garage gegen Gains getauscht. Bester Deal ever.',
    'Die Nachbarn haben sich wieder über die fallenden Gewichte beschwert.',
  ],
  lab: [
    'NEU: Pre-Workout „Herzrasen Deluxe“ – jetzt mit noch mehr Koffein!',
    'Kreatin: wissenschaftlich getestet. Der Rest unseres Sortiments: eher nicht.',
    'Nebenwirkungen? Gains.',
    'BCAAs mit Blaubeer-Geschmack – heute 20 % billiger!',
  ],
  legstation: [
    'Wir haben {count} Beinpressen und niemand benutzt sie.',
    'Nur für Leute, die keine Hühnerbeine wollen.',
    'Fußplatte ist frisch geputzt. Bitte Schuhe anlassen.',
  ],
  studio: [
    'Neujahrs-Special: 1 Monat gratis! (Kündigungsfrist: 24 Monate)',
    'Sauna kaputt? Nein, das ist der Cardio-Bereich.',
    '{count} Studios und immer noch kein freies Squat Rack.',
  ],
  influencer: [
    'Link in Bio! Mit dem Code GAINS 10 % auf alles!',
    'Was ich an einem Tag esse: Hähnchen. Reis. Hähnchen.',
    'Smash den Like-Button für mehr Gains!',
    'Natty oder nicht? Das verrate ich im nächsten Video.',
  ],
  chain: [
    'Jetzt mit {count} Standorten! Dein Mitgliedsausweis gilt überall.',
    'Neuer Standort eröffnet: direkt neben dem alten.',
  ],
  olympia: [
    'Hier trainieren Weltmeister – und du.',
    'Dopingkontrolle in 5 Minuten. Bitte Becher bereithalten.',
  ],
  genlab: [
    'Wir haben ein Gen für Bizeps gefunden. Und eins für Ausreden – das löschen wir.',
    'Testobjekt #42 kann jetzt 400 kg curlen. Und hat drei Arme.',
  ],
  space: [
    'In der Schwerelosigkeit ist jeder Bankdrück-Rekord gleich viel wert.',
    'Countdown zum Leg Day: 3 … 2 … 1 …',
  ],
  multiverse: [
    'In einem anderen Universum hast du heute schon trainiert.',
    'Version #8.142 von dir hat gerade einen neuen Rekord aufgestellt.',
    'Alle {count} Multiversen sind sich einig: mehr Gains.',
  ],
  timegym: [
    'Morgen hast du schon trainiert. Glaub mir, ich war dort.',
    'Wir haben die Leg Days aus der Vergangenheit gelöscht. Hoppla.',
    'Zurück in die Zukunft – diesmal mit Bizeps.',
  ],
  godgym: [
    'Zeus macht heute Brust. Bitte nicht stören.',
    'Herkules sucht einen Spotter. Mutige vor!',
    'Ambrosia-Shakes: 9000 g Protein pro Portion.',
  ],
  blackhole: [
    'Hier wiegt eine 5-kg-Hantel ungefähr eine Million Tonnen.',
    'Wer dem Rack zu nahe kommt, kommt nicht mehr zurück.',
  ],
  bigbang: [
    'Vor 13,8 Mrd. Jahren: der erste Satz. Seitdem keine Pause.',
    'Alles, was es gibt, entstand aus einem einzigen Pump.',
  ],
};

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
