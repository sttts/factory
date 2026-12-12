# Grafik in Factory

- Keine Klotzgrafik im Spiel, auch nicht als Platzhalter. Fahrzeuge, Maschinen und andere Spielobjekte brauchen eine eigene, ausgearbeitete Silhouette, erkennbare Materialien und liebevolle Details im illustrierten Retro-Stil. Die Drahtgitter im Konstruktionsmodus umgeben das echte Objekt.
- Die drei isometrischen Achsen stehen jeweils 120° zueinander. Nutze die Projektion aus `game/draw.js` für Position, Bewegung, Kontaktpunkte und Schatten. Auf geraden Straßen verlaufen Radstand und Fahrbewegung parallel zur Straßenkante bei ±30°.
- Prüfe Änderungen an Fahrzeugen im laufenden Spiel in beiden Fahrtrichtungen, beim Abbiegen und bei unterschiedlichem Zoom. Bei Transportern gehören beladene und leere Fahrt dazu. Die Referenzgrafiken liegen in `game/sprites/`, der Browsertest in `tests/freight.py`.
