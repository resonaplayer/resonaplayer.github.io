# Resona-Webseite

Quelle von <https://resonaplayer.github.io>. Kein Build-Schritt: Ein Push auf `main` stellt die
Seite über GitHub Pages online. Lokal ansehen: `python3 -m http.server`, dann <http://localhost:8000>.

- `index.html`, `style.css`: Aufbau und Aussehen, dazu die gezeichneten Cover als SVG-Symbole
- `songs.js`: Songs mit Quelle, Lizenz, Songtext und Wortzeiten
- `hits.js`: feste Auswahl bekannter Songs für die Displays, mit den Farben aus dem Cover. Sie laufen ohne Ton
- `covers/`: die Album-Cover dazu (Rechte bei den Inhabern, Abruf über das Cover Art Archive)
- `music/`: je Song die Begleitung und, falls es Gesang gibt, der Gesang als eigene MP3
- `audio.js`: lädt und spielt beide Spuren, dazu Equalizer und Pegel
- `player.js`: gemeinsamer Player-Zustand für alle Geräte auf der Seite
- `phone.js`: das bedienbare Resona im Handydisplay
- `page.js`: alles drumherum (Rundgang, Equalizer, Sync, Icons, Downloads)
- `app/`: echte Aufnahmen aus der Android-App (stumm, ohne private Angaben), Videos mit Standbild
- `icons/`: App-Icons aus [Resona](https://github.com/jackderganove-sudo/Resona) (`ResonaIcons/svg`)
- `fonts/`: Poppins (SIL Open Font License 1.1), auf lateinische Zeichen gekürzt

Android-, Desktop- und iPad-Versionen holt die Seite selbst. Von Hand anpassen bei neuen
Versionen: der Abschnitt „Neu in Version …“ und die Dateigrößen in `index.html`.

## Musik

Alle Songs stehen unter CC BY. Es sind Ausschnitte von etwa einer Minute, ein- und ausgeblendet und
in der Lautstärke angeglichen. Der Gesang liegt in einer eigenen Spur: bei Josh Woodward aus der
Differenz zu seiner Instrumentalversion, bei Cellophane Sam mit dem Trennmodell UVR-MDX-NET 9482.
Die Texte sind nach Gehör aufgeschrieben. Wer Songs tauscht, prüft die Lizenz an der Quelle und
trägt sie in `songs.js` ein, die Seite zeigt sie dann am Player und in der Fußzeile an.

| Song | Künstler | Lizenz |
|---|---|---|
| [Stars Collide](https://freemusicarchive.org/music/Josh_Woodward/Breadcrumbs/JoshWoodward-Breadcrumbs-06-StarsCollide/) | Josh Woodward | CC BY 3.0 |
| [Every Cowboy](https://freemusicarchive.org/music/Cellophane_Sam/Desire/Cellophane_Sam_01_Every_Cowboy/) | Cellophane Sam | CC BY 4.0 |
| [Go](https://freemusicarchive.org/music/Josh_Woodward/The_Simple_Life_Part_1/JoshWoodward-TheSimpleLife-102-Go/) | Josh Woodward | CC BY 3.0 |
| [Enthusiast](https://freemusicarchive.org/music/Tours/Enthusiast/Tours_-_Enthusiast/) | Tours | CC BY 3.0 |
| [I'm Letting Go](https://freemusicarchive.org/music/Josh_Woodward/The_Simple_Life_Part_1/JoshWoodward-TheSimpleLife-107-ImLettingGo/) | Josh Woodward | CC BY 3.0 |
| [Glide (Instrumental)](https://freemusicarchive.org/music/lemon-knife/event-horizon-1/glide-instrumental/) | Lemon Knife | CC BY 4.0 |
| [Swansong](https://freemusicarchive.org/music/Josh_Woodward/Breadcrumbs/JoshWoodward-Breadcrumbs-01-Swansong/) | Josh Woodward | CC BY 3.0 |
| [Border Blaster](https://freemusicarchive.org/music/Josh_Woodward/Breadcrumbs/JoshWoodward-Breadcrumbs-03-BorderBlaster/) | Josh Woodward | CC BY 3.0 |
