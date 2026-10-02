# GymClicker
An incremental web clicker game in the style of Cookie Clicker – with a gym theme.

## Spielprinzip
- **Klicken** = eine Wiederholung → bringt **💪 Gains**
- **Gebäude** (Trainingspartner, Shake-Mixer, … Multiversum-Gym) produzieren Gains automatisch
- **Upgrades** verstärken Klicks, einzelne Gebäude oder alles
- **Kraft-Level**: Dein Pixel-Art-Athlet wird mit allen Klicks *sehr langsam* stärker. Jedes Level schaltet den nächsten Schritt frei:
  Curls → Bankdrücken → Latzug → Beinpresse → Trizeps → **Muskeln wachsen** → wieder Curls …
- **🔄 Wiedergeburt**: Geht jederzeit, lohnt sich aber erst ab 1 Mrd. verdienten Gains – dann gibt es **🏆 Trophäen**. Danach landest du immer im Trophäen-Shop/Skill-Tree und kannst einkaufen (musst aber nicht). Jede nicht ausgegebene Trophäe gibt +1 % Gains
- **⭐ Erfahrung**: Jede Wiedergeburt macht dich dauerhaft ein bisschen schneller – auch ohne Trophäen. 1 Mio. Gains in der Runde = 1 ⭐, 10 Mio. = 2 ⭐, 100 Mio. = 3 ⭐ … (unter 1 Mio. gibt's nichts). Jede je verdiente ⭐ gibt +1 % Gains, und man gibt sie im Skill-Tree aus, ohne den Bonus zu verlieren
- **🌳 Skill-Tree „Trainingsstil“**: Mit ⭐ Erfahrung wählst du in drei Ästen (Beine, Ernährung, Trainingsart) jeweils eine von zwei Seiten, die andere wird gesperrt. Z. B. **🐔 Skip Leg Day**: Klicks ×2 und schnelleres Muskelwachstum, aber alle Bein-Gebäude/-Upgrades gesperrt und Hühnerbeine. Zurücksetzen nur bei einer Wiedergeburt (alle Erfahrung zurück)
- **🏆 Wettkämpfe**: Alle 20–40 Minuten – schaffst du genug Wiederholungen in 20 Sekunden, gewinnst du Trophäen
- **🍫 Goldener Proteinriegel**: Taucht zufällig auf – anklicken für einen Bonus
- **Erfolge**: Jeder bringt +1 % Gains
- **Gebäude-Vitrinen**: Jedes gekaufte Gebäude erscheint als Pixel-Sprite im Kauf-Button
- **💬 Sprechblasen**: Unter dem Gym reden deine Gebäude – Trainingspartner motivieren, Shake-Mixer machen Werbung … je mehr verschiedene Gebäude, desto mehr Sprüche (Klick = nächster)
- **🔊 8-Bit-Sounds**: direkt im Browser erzeugt, oben ein-/ausschaltbar
- **🕕 Lebendiges Gym**: Die Uhr im Gym zeigt die echte Uhrzeit. Um 18 Uhr ist es am vollsten, nachts fast leer, vormittags trainieren eher Ältere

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
Spielt das Spiel mit den echten Spieldateien automatisch durch (aktiver und entspannter Spieler) und zeigt, wann man welche Meilensteine erreicht. Aktuell: durchgespielt nach ca. 16 h (aktiv) bzw. 46 h (entspannt) reiner Spielzeit.

Der Spielstand wird automatisch im Browser (`localStorage`) gespeichert. Über ⚙️ kann man ihn exportieren/importieren.

## Projektstruktur
| Datei | Inhalt |
|---|---|
| `index.html` | Seitenaufbau |
| `css/style.css` | Design |
| `js/format.js` | Zahlenformatierung (1,23 Mio. usw.) |
| `js/data.js` | **Alle Spielinhalte** – Gebäude, Upgrades, Trophäen-Shop, Erfolge (hier balancen!) |
| `js/state.js` | Spielstand, Speichern/Laden, Export/Import |
| `js/character.js` | Der Pixel-Art-Athlet und die Übungs-Szenen |
| `js/background.js` | Animiertes Pixel-Gym im Hintergrund |
| `js/buildingSprites.js` | Pixel-Sprites der Gebäude für die Vitrinen |
| `js/sound.js` | 8-Bit-Soundeffekte (WebAudio) |
| `js/bubbles.js` | Sprüche der Gebäude für die Sprechblasen |
| `js/game.js` | Spiellogik (Produktion, Käufe, Wiedergeburt, Events) |
| `js/ui.js` | Darstellung, Fenster, Benachrichtigungen |
| `js/main.js` | Start, Spielschleife, Autosave |
| `tools/dev-server.py` | Lokaler Server ohne Cache |
| `tools/balance-sim.js` | Balancing-Simulation |
