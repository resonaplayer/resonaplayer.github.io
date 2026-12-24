# Resona-Webseite

Quelle von <https://resonaplayer.github.io>. Kein Build-Schritt: Ein Push auf `main` stellt die
Seite über GitHub Pages online. Lokal ansehen: `python3 -m http.server`, dann <http://localhost:8000>.

- `index.html`, `style.css`: Aufbau und Aussehen, dazu die gezeichneten Cover als SVG-Symbole
- `songs.js`: erfundene Songs, Songtexte und Wortzeiten
- `audio.js`: erzeugt die Musik im Browser (Begleitung, Rhythmus und Stimme getrennt)
- `player.js`: gemeinsamer Player-Zustand für alle Geräte auf der Seite
- `phone.js`: das bedienbare Resona im Handydisplay
- `page.js`: alles drumherum (Rundgang, Equalizer, Sync, Icons, Downloads)
- `icons/`: App-Icons aus [Resona](https://github.com/jackderganove-sudo/Resona) (`ResonaIcons/svg`)
- `fonts/`: Poppins (SIL Open Font License 1.1), auf lateinische Zeichen gekürzt

Android-, Desktop- und iPad-Versionen holt die Seite selbst. Von Hand anpassen bei neuen
Versionen: der Abschnitt „Neu in Version …“ und die Dateigrößen in `index.html`.
