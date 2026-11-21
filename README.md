# GymClicker
An incremental web clicker game in the style of Cookie Clicker – with a gym theme.

## Spielprinzip
- **Klicken** = eine Wiederholung → bringt **💪 Gains**
- **🌐 Drei Sprachen**: Deutsch, Englisch und Italienisch – oben über 🌐 umschaltbar (wird beim ersten Start automatisch erkannt)
- **🎓 Tutorial**: Fünf kurze Tipps für den Anfang (in ⚙️ neu startbar)
- **☀️/🌙 Heller und dunkler Modus**: oben umschaltbar (oder in den Einstellungen), beim ersten Start nach Systemeinstellung
- **Pixel-Icons statt Emojis**: Im Spiel gibt es keine Emojis – Währungen (Trophäen, Erfahrung, Gains), Knöpfe und Meldungen nutzen Pixel-Icons im Stil des Athleten (`js/icons.js`)
- **Gebäude** (Trainingspartner, Shake-Mixer, … Unendlichkeits-Gym – 24 Stück) produzieren Gains automatisch
- **Upgrades** verstärken Klicks, einzelne Gebäude oder alles
- **Kraft-Level**: Jede Wiederholung zählt. Jedes Level schaltet die nächste Übung frei:
  Curls → Bankdrücken → Latzug → Beinpresse → Trizeps → wieder Curls …
  Jedes Upgrade der aktuellen Runde trainiert passiv mit (+0,02 Wdh./s)
- **Muskelmasse**: Der Athlet wird stufenlos immer größer – zu 60 % durch deinen Fortschritt (alle je verdienten Gains) und zu 40 % durch deine Wiederholungen. Wer mehr klickt, ist unterwegs deutlich muskulöser; ganz ausgewachsen (Bodybuilder, Stufe 10) ist man erst gegen Spielende. Die Übungsgewichte wachsen mit: Auf der Stange liegen erst eine kleine grüne Scheibe, später gelbe, blaue und rote Scheiben hintereinander (bis zu vier), und an den Kabeltürmen steckt der Stift immer tiefer im Gewichtsblock (1 bis 10 Platten)
- **🔄 Wiedergeburt**: Geht jederzeit, lohnt sich aber erst ab 1 Mrd. verdienten Gains – dann gibt es **🏆 Trophäen**. Danach folgt ein fester Ablauf: **1. Skill-Tree** (nur wenn es Erfahrung zum Ausgeben gibt) → **2. Trophäen-Shop** mit Gym-Hintergründen → „Wiedergeburt abschließen“. Nur dort kann man Trophäen und Erfahrung ausgeben. Jede nicht ausgegebene Trophäe gibt +1 % Gains. Trophäen insgesamt = ∛(Gains / 1 Mrd.), ab 1.000 Trophäen wächst es langsamer (8. Wurzel), damit sich das späte Spiel nicht hochschaukelt
- **🛒 Trophäen-Shop**: 15 dauerhafte Verbesserungen von 1 bis 1.000 🏆 – z. B. Wettkampf-Coach, Sponsorenvertrag (Upgrades −10 %), Mentor (⭐-Ziele nur ×3) und Unsterbliche Legende (alles ×2)
- **⭐ Erfahrung**: gibt es schon während der Runde, sobald du ein Ziel erreichst – danach wird das nächste Ziel 4× größer (z. B. 1 Mio., 4 Mio., 16 Mio. … Gains in der Runde). Nach einer Wiedergeburt fangen die Ziele wieder von vorne an – das erste Ziel wächst aber mit deinen Trophäen (1 Mio. × (1 + Trophäen)), damit es nicht zu einfach wird. Jede je verdiente ⭐ gibt +1 % Gains, und man gibt sie im Skill-Tree aus, ohne den Bonus zu verlieren
- **🏋️ Skill-Tree „die Hantel“**: 23 Skills, angeordnet wie eine Hantel. Man startet in der Mitte und kann jeden Skill kaufen, der neben einem gekauften liegt – links Kraft & Masse, rechts Ausdauer & Beine, außen die teuersten und stärksten. Irgendwann hat man alle. Z. B. **🐔 Skip Leg Day**: Klicks ×2, aber Bein-Gebäude gesperrt und Hühnerbeine – bis man auch **Leg Day Lover** hat. Zurücksetzen nur bei einer Wiedergeburt (alle Erfahrung zurück)
- **🔗 Synergien & spätes Spiel**: Nach dem Urknall-Studio kommen Simulations-Gym, Quanten-Gym, Galaxie-Liga, Dimensionsportal und Unendlichkeits-Gym. Dazu 17 Synergie-Upgrades (ein Gebäude verstärkt ein anderes), eine 8. Upgrade-Stufe pro Gebäude (ab 250 Stück) und neue Klick- und Global-Upgrades
- **🎨 Gym-Hintergründe**: Im Trophäen-Shop gibt es Kellergym, Muscle Beach (Tag/Nacht), Profi-Arena und Raumstation – jeder gekaufte gibt dauerhaft einen kleinen Bonus
- **🔥 Pre-Workout**: Alle paar Minuten fliegt eine Pre-Workout-Dose über den Bildschirm – anklicken gibt 30 s lang ×5 auf Klicks, und der Athlet schwitzt
- **🏆 Wettkämpfe**: Als Mini-Spiel gegen einen Gegner auf der Bühne – Alle 20–40 Minuten – schaffst du genug Wiederholungen in 20 Sekunden, gewinnst du Trophäen
- **🍫 Goldener Proteinriegel**: Taucht zufällig auf – anklicken für einen Bonus
- **🎵 Rhythmus-Satz** (Event): Ein Takt wird vorgespielt, dann klickst du ihn nach – jeder Klick wird als perfekt/gut/daneben bewertet. Je genauer, desto stärker der Flow-Boost (Klicks bis ×6 für 20 s)
- **🏋️ Max-Versuch** (Event): Drei Versuche mit steigendem Gewicht – klick, wenn der pendelnde Zeiger im grünen Feld ist. Das Feld wird kleiner, der Zeiger schneller; jeder geschaffte Versuch bringt Gains
- Events kommen alle 5–9 Minuten abwechselnd und lassen sich wie Wettkämpfe **absagen**. Wettkämpfe warnen 10 s vor Anmeldeschluss und starten mit einem Countdown
- **🔔 Meldungsverlauf** (Glocke oben) und **Einstellungen** für Zahlenformat (kurz/wissenschaftlich), weniger Animationen und Lautstärke
- **Info-Karten**: Antippen von Erfolgen oder dem Info-Knopf eines Gebäudes zeigt Beschreibung, Produktion und Anteil an den Gains/s (auch am Handy)
- **Erfolge**: Jeder bringt +1 % Gains – manche sind versteckt
- **Pixel-Look**: Upgrades, Erfolge, Shop, Skill-Tree und Bonus-Objekte haben Pixel-Icons; Konfetti beim Level-up
- **Gebäude-Vitrinen**: Jedes gekaufte Gebäude erscheint als Pixel-Sprite im Kauf-Button
- **💬 Sprechblasen**: Unter dem Gym reden deine Gebäude – Trainingspartner motivieren, Shake-Mixer machen Werbung … je mehr verschiedene Gebäude, desto mehr Sprüche (Klick = nächster)
- **🔊 8-Bit-Sounds**: direkt im Browser erzeugt, oben ein-/ausschaltbar
- **👋 Anderer Tab / offline**: Das Gym trainiert im Hintergrund weiter. Kommst du nach über einer Minute zurück, siehst du, was in der Zwischenzeit verdient wurde (ab 10 Minuten als eigenes Fenster). Bei geschlossenem Tab gibt es Offline-Gains
- **🕕 Lebendiges Gym**: Die Uhr im Gym zeigt die echte Uhrzeit. Um 18 Uhr ist es am vollsten, nachts fast leer, vormittags trainieren eher Ältere
- **🏗️ Das Gym wächst mit**: Am Rundenanfang stehen nur ein paar Kettlebells herum. Jede gekaufte Gebäudeart bringt ein Gerät mit (Laufband, Boxsack, Hantelbank, Ergometer, Ringlicht, Hantelregal, Shake-Theke, Squat Rack, Beinpresse), spätere Gebäude stehen als Ausstellungsstücke auf Sockeln an der Wand. Je weiter ausgebaut, desto mehr Leute trainieren. Jede Ansicht hat eigene Extras (Reifen im Keller, Surfbrett am Strand, Podest in der Arena, schwebende Hantel in der Raumstation)

## Starten
Kein Build nötig – nur HTML, CSS und JavaScript.

```bash
python tools/dev-server.py
```

Dann <http://localhost:5173> öffnen. Der Server schaltet den Browser-Cache ab, damit Änderungen nach F5 sofort sichtbar sind.

## Balancing nachrechnen
```bash
node tools/balance-sim.js
```
Spielt das Spiel mit den echten Spieldateien automatisch durch (aktiver und entspannter Spieler) und zeigt, wann man welche Meilensteine erreicht. Aktuell: durchgespielt nach ca. 30 h (entspannt) bis 42 h (aktiv) reiner Spielzeit.

## Übersetzungen prüfen
```bash
node tools/i18n-check.js
```
Vergleicht Englisch und Italienisch mit Deutsch: fehlende Texte, Platzhalter `{…}`, HTML-Tags, übrig gebliebene deutsche Wörter und einheitliche Spielbegriffe.

```bash
node tools/i18n-backtranslate.js
```
Übersetzt alle englischen und italienischen Texte mit Google Translate zurück ins Deutsche und schreibt einen Vergleich nach `tools/i18n-backtranslation.md` – so fallen Verwechslungen auf (braucht Internet).

Der Spielstand wird automatisch im Browser (`localStorage`) gespeichert. Über ⚙️ kann man ihn exportieren/importieren.

## Veröffentlichen: Impressum, Datenschutz, Sicherheit

**Vor dem Veröffentlichen** in `impressum.html` und `datenschutz.html` alle rot markierten Platzhalter `[ … ]` ersetzen
(Name, Adresse, E-Mail, Hosting-Anbieter, Datum). Kommen später Werbung, Statistik-Tools oder Zahlungen dazu, muss die
Datenschutzerklärung erweitert werden, und es braucht ein Einwilligungs-Banner.

Sicherheit (statische Seite, kein Server, kein Login):
- **Content Security Policy**: Nur eigene Dateien werden geladen, keine fremden und keine Inline-Skripte – eingeschleuster Code läuft nicht. Steht als `<meta>` in den HTML-Dateien und zusätzlich als HTTP-Header in `_headers`.
- **Sicherheits-Header** in `_headers` (Netlify und Cloudflare Pages lesen die Datei automatisch): HSTS (nur HTTPS), `nosniff`, Schutz vor Einbetten in fremde Seiten (Clickjacking), sparsamer Referrer, keine Kamera/Mikrofon/Standort. Soll das Spiel auf einem Spieleportal per iframe laufen, dessen Domain bei `frame-ancestors` ergänzen.
- **Spielstand-Prüfung**: Geladene und importierte Spielstände werden streng geprüft (Typen, Zahlenbereiche, nur bekannte IDs, Größenlimit) – ein manipulierter Spielstand kann weder Code einschleusen noch das Spiel kaputt machen.
- **Keine Daten nach außen**: keine Cookies, kein Tracking, Schriften lokal. Externe Links mit `rel="noopener noreferrer"`.
- Nur diese Dateien gehören auf den Webserver: `index.html`, `impressum.html`, `datenschutz.html`, `_headers`, `css/`, `js/`, `fonts/` (nicht `tools/`, `.git/`).
- Der Dev-Server schickt dieselben Header (ohne HSTS) und lauscht nur auf `127.0.0.1`.

## Projektstruktur
| Datei | Inhalt |
|---|---|
| `index.html` | Seitenaufbau |
| `css/style.css` | Design |
| `js/lang/de.js`, `en.js`, `it.js` | **Alle Texte** in Deutsch, Englisch, Italienisch |
| `js/i18n.js` | Sprache erkennen/umschalten, `t('schlüssel')` |
| `fonts/` | Lokale Schriften (Inter, Bebas Neue – SIL Open Font License) |
| `js/format.js` | Zahlenformatierung je Sprache (1,23 Mio. / 1.23 M / 1,23 Mln) |
| `js/data.js` | **Alle Spielinhalte** – Gebäude, Upgrades, Trophäen-Shop, Skill-Tree, Erfolge (hier balancen!) |
| `js/state.js` | Spielstand, Speichern/Laden, Export/Import |
| `js/character.js` | Der Pixel-Art-Athlet und die Übungs-Szenen |
| `js/background.js` | Animiertes Pixel-Gym im Hintergrund |
| `js/buildingSprites.js` | Pixel-Sprites der Gebäude für die Vitrinen |
| `js/sound.js` | 8-Bit-Soundeffekte (WebAudio) |
| `js/bubbles.js` | Auswahl der Sprüche für die Sprechblasen (Texte im Sprachpaket) |
| `js/icons.js` | Pixel-Icons für Upgrades, Erfolge, Shop und Skill-Tree |
| `js/game.js` | Spiellogik (Produktion, Käufe, Wiedergeburt, Events) |
| `js/ui.js` | Darstellung, Fenster, Benachrichtigungen, Tutorial, Info-Karten |
| `js/minigames.js` | Mini-Spiele Rhythmus-Satz und Max-Versuch |
| `js/settings.js` | Anzeige-Einstellungen (Zahlenformat, Animationen) |
| `js/main.js` | Start, Spielschleife, Autosave |
| `tools/dev-server.py` | Lokaler Server ohne Cache, mit Sicherheits-Headern |
| `impressum.html`, `datenschutz.html`, `css/legal.css` | Rechtliche Pflichtseiten (Platzhalter ausfüllen!) |
| `_headers` | Sicherheits-Header fürs Hosting |
| `js/theme-init.js` | Hell/Dunkel vor dem Laden setzen |
| `tools/balance-sim.js` | Balancing-Simulation |
| `tools/i18n-check.js` | Prüft die Sprachpakete |
| `tools/i18n-backtranslate.js` | Rückübersetzung zur Kontrolle |
