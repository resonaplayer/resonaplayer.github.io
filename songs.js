// Erfundene Songs. Aus jeder Textzeile (zwei Takte) entstehen die Wortzeiten und die Melodie.
const raw = [
  {id:'blau', title:'Blaue Stunde', artist:'Hafenlicht', src:'YouTube Music', mood:['Ruhig'], bpm:84, root:57, minor:1, swing:.12, bright:900, lead:'triangle', chords:[[0,'m'],[8,'M'],[3,'M'],[10,'M']], arp:[0,1,2,4,2,1,0,-1], kick:'x...x...', bass:'0..00...',
   text:['Der Hafen schläft, das Licht bleibt an','Wir zählen Schiffe bis um vier','Und jedes Wort, das ich noch kann','Kommt mit der nächsten Welle hier']},
  {id:'orange', title:'Mandarinen', artist:'Küchentanz', src:'YouTube Music', mood:['Gute Laune','Energie'], bpm:112, root:60, minor:0, swing:.18, bright:1500, lead:'square', chords:[[0,'M'],[9,'m'],[5,'M'],[7,'M']], arp:[0,-1,2,1,-1,2,4,-1], kick:'x..xx...', bass:'0..8.0.8',
   text:['Schalen auf dem Küchentisch','Radio an und Fenster auf','Deine Hände riechen frisch','Und wir tanzen einfach drauf']},
  {id:'pink', title:'Letzter Nachtbus', artist:'Linie 9', src:'YouTube Music', mood:['Energie'], bpm:104, root:54, minor:1, swing:0, bright:1300, lead:'sawtooth', chords:[[0,'m'],[3,'M'],[8,'M'],[10,'M']], arp:[0,2,4,2,0,2,5,2], kick:'x.x.x.x.', bass:'08080808',
   text:['Letzte Reihe, Fensterplatz','Alle Ampeln stehen grün','Und dein Kopf auf meiner Schulter','Lässt die Stadt vorüberziehn']},
  {id:'farn', title:'Unter Farnen', artist:'Moosgrund', src:'YouTube Music', mood:['Ruhig'], bpm:76, root:55, minor:0, swing:.1, bright:800, lead:'sine', chords:[[0,'M'],[4,'m'],[5,'M'],[0,'M']], arp:[0,2,1,2,4,2,1,2], kick:'x....x..', bass:'0...0...',
   text:['Leise wächst der Wald um uns','Regen hängt im hohen Gras','Bleib noch eine Stunde hier','Bis ich weiß, was ich vergaß']},
  {id:'gold', title:'Papierdrachen', artist:'Oktoberkinder', src:'YouTube Music', mood:['Gute Laune'], bpm:96, root:58, minor:0, swing:.15, bright:1200, lead:'triangle', chords:[[0,'M'],[7,'M'],[9,'m'],[5,'M']], arp:[0,1,2,-1,4,2,1,-1], kick:'x..x.x..', bass:'0..0.0..',
   text:['Halt die Schnur und lass mich los','Unten wird das Feld ganz klein','Heute ist der Wind so groß','Morgen holst du mich dann ein']},
  {id:'violett', title:'Seite B', artist:'Kassettenkind', src:'SoundCloud', mood:['Ruhig'], bpm:92, root:56, minor:1, swing:.22, bright:950, lead:'square', chords:[[0,'m'],[5,'m'],[10,'M'],[3,'M']], arp:[-1,2,-1,4,-1,2,1,-1], kick:'x...x.x.', bass:'0...0.8.',
   text:['Dreh mich um und spul zurück','Zwischen uns ein Rest vom Band','Rauschen war das halbe Glück','Und dein Name drauf von Hand']},
  {id:'petrol', title:'Polarlicht', artist:'Nordnordost', src:'YouTube Music', mood:['Energie'], bpm:120, root:52, minor:1, swing:0, bright:1600, lead:'sawtooth', chords:[[0,'m'],[8,'M'],[10,'M'],[0,'m']], arp:[0,4,2,4,1,4,2,4], kick:'x.x.x.x.', bass:'.8.8.8.8',
   text:['Zieh dir deine Stiefel an','Heute Nacht bleibt keiner drin','Grüner Himmel, weiter Weg','Und ich weiß nicht mal, wohin']},
  {id:'rot', title:'Kirschkerne', artist:'Freibad Süd', src:'SoundCloud', mood:['Gute Laune','Energie'], bpm:124, root:59, minor:0, swing:0, bright:1700, lead:'triangle', chords:[[0,'M'],[5,'M'],[9,'m'],[7,'M']], arp:[4,2,1,2,4,2,1,0], kick:'x.x.x.x.', bass:'0.80.80.',
   text:['Kirschen klauen hinterm Zaun','Barfuß über heißen Stein','Wer am weitsten spucken kann','Darf als Erster unten sein']},
];
const V = {au:'a',äu:'o',eu:'o',ei:'a',ai:'a',ie:'i',y:'ü'};
const SHAPE = [[2,3,4,4,3,2,3,2,1,2],[2,3,4,5,4,3,4,3,2,3],[4,5,6,5,4,5,4,3,4,3],[4,3,2,3,2,1,2,1,0,0]];
export const LOOPS = 4;

export const songs = raw.map((s, n) => {
  const e = 30 / s.bpm, loop = e * 64, line = e * 16;
  s.syl = [];
  s.lines = s.text.map((t, li) => {
    const words = t.split(' ').map(w => ({w, v: (w.toLowerCase().match(/au|äu|eu|ei|ai|ie|[aeiouäöüy]/g) || ['a'])}));
    const N = words.reduce((a, w) => a + w.v.length, 0), at = k => Math.floor(k * 13 / N) * e; let k = 0;
    for (const w of words) {
      w.t = at(k);
      for (const v of w.v) {
        const t = at(k), d = k === N - 1 ? 2.6 * e : at(k + 1) - t;
        s.syl.push({t: li * line + t, d, v: V[v] || v, note: SHAPE[li][(k + (n % 3 === 1 ? 1 : 0)) % 10]}); k++;
      }
      w.end = k === N ? at(N - 1) + 2.6 * e : at(k);
    }
    return words;
  });
  return Object.assign(s, {n, loop, line, beat: 2 * e, dur: loop * LOOPS, drop: loop * 2});
});
export const byId = Object.fromEntries(songs.map(s => [s.id, s]));

// Welche Zeile und welches Wort klingt an Stelle pos?
export function where(s, pos) {
  const l = Math.min(Math.floor(pos / s.line), LOOPS * 4 - 1), t = pos - l * s.line, ws = s.lines[l % 4];
  let w = ws.length - 1; while (w > 0 && ws[w].t > t) w--;
  return {l, w: t > ws.at(-1).end ? ws.length : w};
}
export const clock = t => { t = Math.max(0, Math.floor(t)); return `${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`; };
