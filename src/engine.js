/* ===== Spielregeln: reine Logik ohne Grafik ===== */
/* Spielfeldgröße; setSize stellt alles um, was davon abhängt */
let W = 13, H = 11, N = W * H, SPIRAL = [];
const SIZES = { k: [11, 9, 'Klein'], n: [13, 11, 'Normal'], g: [15, 13, 'Groß'] };
const FUSE = 2.6, FLAME = 0.5;
const DIR = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
const OPP = { u: 'd', d: 'u', l: 'r', r: 'l' };
const BELT = { '<': 'l', '>': 'r', '^': 'u', 'v': 'd' };
/* Zeichen: . Boden  # fest  x Kiste  ? Zufallskiste  k Pulverfass  i Eis  <>^v Förderband  o Portal  T Tunnel  (=) n|u Katapult-Wippe, drei Felder lang, Mitte fest  L R U D Pfeil für Bomben  j Trampolin  s Schalter  d/e Schaltertür offen/zu  c Bröckelboden  t Bodenklappe  X Stahlkiste  h Loch  m Schlamm  g/G Tor offen/zu  r Gleis  y Dampfventil  1-5 Start */
const MAPS = [
  { id: 'wiese', name: 'Klassisch', theme: 'std', hint: 'Nur feste Blöcke und Wände', rows: [
    '1.?????????.2', '.#?#?#?#?#?#.', '?????????????', '?#?#?#?#?#?#?', '????.....????', '?#?#.#5#.#?#?', '????.....????', '?#?#?#?#?#?#?', '?????????????', '.#?#?#?#?#?#.', '4.?????????.3'],
    small: ['1.???????.2', '.#?#?#?#?#.', '???????????', '?#?#.#.#?#?', '???..5..???', '?#?#.#.#?#?', '???????????', '.#?#?#?#?#.', '4.???????.3'],
    large: ['1.???????????.2', '.#?#?#?#?#?#?#.', '???????????????', '?#?#?#?#?#?#?#?', '???????????????', '?#?#?#.#.#?#?#?', '?????..5..?????', '?#?#?#.#.#?#?#?', '???????????????', '?#?#?#?#?#?#?#?', '???????????????', '.#?#?#?#?#?#?#.', '4.???????????.3'] },
  { id: 'strand', name: 'Offenes Feld', theme: 'std', hint: 'Viel Platz, wenig Deckung', rows: [
    '1..??.?.??..2', '.#?.?#.#?.?#.', '?.??.???.??.?', '?..#?.?.?#..?', '.??.......??.', '?#?..#5#..?#?', '.??.......??.', '?..#?.?.?#..?', '?.??.???.??.?', '.#?.?#.#?.?#.', '4..??.?.??..3'],
    small: ['1..??.??..2', '.#?.?#?.?#.', '?.??.?.??.?', '?..#...#..?', '.??..5..??.', '?..#...#..?', '?.??.?.??.?', '.#?.?#?.?#.', '4..??.??..3'],
    large: ['1..??.???.??..2', '.#?.?#...#?.?#.', '?.??.??.??.??.?', '?..#?.?#?.?#..?', '.??.??.?.??.??.', '?#?..#...#..?#?', '??.??..5..??.??', '?#?..#...#..?#?', '.??.??.?.??.??.', '?..#?.?#?.?#..?', '?.??.??.??.??.?', '.#?.?#...#?.?#.', '4..??.???.??..3'] },
  { id: 'fabrik', name: 'Förderbänder 1', theme: 'std', hint: 'Die Bahnen laufen gegeneinander', rows: [
    '1.?????????.2', '.#?#?#?#?#?#.', '??>>>>>>>>>??', '?#?#?#?#?#?#?', '?<<<.....<<<?', '?#?#.#5#.#?#?', '?>>>.....>>>?', '?#?#?#?#?#?#?', '??<<<<<<<<<??', '.#?#?#?#?#?#.', '4.?????????.3'],
    small: ['1.???????.2', '.#?#?#?#?#.', '??>>>>>>>??', '?#?#.#.#?#?', '?<<..5..<<?', '?#?#.#.#?#?', '??<<<<<<<??', '.#?#?#?#?#.', '4.???????.3'],
    large: ['1.???????????.2', '.#?#?#?#?#?#?#.', '??>>>>>>>>>>>??', '?#?#?#?#?#?#?#?', '?<<<<?????<<<<?', '?#?#?#.#.#?#?#?', '?????..5..?????', '?#?#?#.#.#?#?#?', '?>>>>?????>>>>?', '?#?#?#?#?#?#?#?', '??<<<<<<<<<<<??', '.#?#?#?#?#?#?#.', '4.???????????.3'] },
  { id: 'band2', name: 'Förderbänder 2', theme: 'std', hint: 'Alle Bänder ziehen zur Mitte', rows: [
    '1.?????????.2', '.#?#?#v#?#?#.', '??????v??????', '?#?#?#v#?#?#?', '????.....????', '?>>>.#5#.<<<?', '????.....????', '?#?#?#^#?#?#?', '??????^??????', '.#?#?#^#?#?#.', '4.?????????.3'],
    small: ['1.???????.2', '.#?#?v?#?#.', '?????v?????', '?#?#.#.#?#?', '?>>..5..<<?', '?#?#.#.#?#?', '?????^?????', '.#?#?^?#?#.', '4.???????.3'],
    large: ['1.???????????.2', '.#?#?#?v?#?#?#.', '???????v???????', '?#?#?#?v?#?#?#?', '???????v???????', '?#?#?#.#.#?#?#?', '?>>>>..5..<<<<?', '?#?#?#.#.#?#?#?', '???????^???????', '?#?#?#?^?#?#?#?', '???????^???????', '.#?#?#?^?#?#?#.', '4.???????????.3'] },
  { id: 'band3', name: 'Förderbänder 3', theme: 'std', hint: 'Zwei Kreisel links und rechts', rows: [
    '1.?????????.2', '.#?#?#?#?#?#.', '?????????????', '?#?#?#?#?#?#?', '??>>v...v<<??', '?#^#v#5#v#^#?', '??^<<...>>^??', '?#?#?#?#?#?#?', '?????????????', '.#?#?#?#?#?#.', '4.?????????.3'],
    small: ['1.???????.2', '.#?#?#?#?#.', '??>>v?v<<??', '?#^#v#v#^#?', '??^#v5v#^??', '?#^#v#v#^#?', '??^<<?>>^??', '.#?#?#?#?#.', '4.???????.3'],
    large: ['1.???????????.2', '.#?#?#?#?#?#?#.', '???????????????', '?#?#?#?#?#?#?#?', '??>>v?????v<<??', '?#^#v#.#.#v#^#?', '??^#v..5..v#^??', '?#^#v#.#.#v#^#?', '??^<<?????>>^??', '?#?#?#?#?#?#?#?', '???????????????', '.#?#?#?#?#?#?#.', '4.???????????.3'] },
  { id: 'gang', name: 'Tunnel 1', theme: 'std', hint: 'Ein großes Kreuz durch die Mitte', rows: [
    '1.????5????.2', '.#?#?#T#?#?#.', '??????T??????', '?#?#?#T#?#?#?', '????..T..????', '??TTTTTTTTT??', '????..T..????', '?#?#?#T#?#?#?', '??????T??????', '.#?#?#T#?#?#.', '4.?????????.3'],
    small: ['1.???5???.2', '.#?#?T?#?#.', '?????T?????', '?#?#.T.#?#?', '??TTTTTTT??', '?#?#.T.#?#?', '?????T?????', '.#?#?T?#?#.', '4.???????.3'],
    large: ['1.?????5?????.2', '.#?#?#?T?#?#?#.', '???????T???????', '?#?#?#?T?#?#?#?', '???????T???????', '?#?#?#.T.#?#?#?', '??TTTTTTTTTTT??', '?#?#?#.T.#?#?#?', '???????T???????', '?#?#?#?T?#?#?#?', '???????T???????', '.#?#?#?T?#?#?#.', '4.???????????.3'] },
  { id: 'gang2', name: 'Tunnel 2', theme: 'std', hint: 'Vier kleine Kreuze', rows: [
    '1.?????????.2', '.#???#?#???#.', '???T?????T???', '??TTT???TTT??', '???T.....T???', '?#?.?#5#?.?#?', '???T.....T???', '??TTT???TTT??', '???T?????T???', '.#???#?#???#.', '4.?????????.3'],
    small: ['1.???????.2', '.#?T?#?T?#.', '??TTT?TTT??', '?#?T.#.T?#?', '???..5..???', '?#?T.#.T?#?', '??TTT?TTT??', '.#?T?#?T?#.', '4.???????.3'],
    large: ['1.???????????.2', '.#?#T#?#?#T#?#.', '????T?????T????', '??TTTTT?TTTTT??', '????T?????T????', '?#?#T#.#.#T#?#?', '?????..5..?????', '?#?#T#.#.#T#?#?', '????T?????T????', '??TTTTT?TTTTT??', '????T?????T????', '.#?#T#?#?#T#?#.', '4.???????????.3'] },
  { id: 'gang3', name: 'Tunnel 3', theme: 'std', hint: 'Zwei Kreuze nebeneinander', rows: [
    '1.?????????.2', '.#???#?#???#.', '???T?????T???', '?#?T?#?#?T?#?', '???T.....T???', '?TTTTT5TTTTT?', '???T.....T???', '?#?T?#?#?T?#?', '???T?????T???', '.#???#?#???#.', '4.?????????.3'],
    small: ['1.???????.2', '.#?#?#?#?#.', '??T?????T??', '?#T#.#.#T#?', '?TTT.5.TTT?', '?#T#.#.#T#?', '??T?????T??', '.#?#?#?#?#.', '4.???????.3'],
    large: ['1.???????????.2', '.#???#?#?#???#.', '???T???????T???', '?#?T?#?#?#?T?#?', '???T???????T???', '?#?T?#.#.#?T?#?', '?TTTTT.5.TTTTT?', '?#?T?#.#.#?T?#?', '???T???????T???', '?#?T?#?#?#?T?#?', '???T???????T???', '.#???#?#?#???#.', '4.???????????.3'] },
  { id: 'klapp', name: 'Klappen 1', theme: 'std', hint: 'Gleiche Farbe gehört zusammen', rows: [
    '1.?????????.2', '.#?#?#?#?#?#.', '??t???????t??', '?#?#?#?#?#?#?', '????.....????', '?#?#.#5#.#?#?', '????.....????', '?#?#?#?#?#?#?', '??t???????t??', '.#?#?#?#?#?#.', '4.?????????.3'],
    small: ['1.???????.2', '.#?#?#?#?#.', '??t?????t??', '?#?#.#.#?#?', '???..5..???', '?#?#.#.#?#?', '??t?????t??', '.#?#?#?#?#.', '4.???????.3'],
    large: ['1.???????????.2', '.#?#?#?#?#?#?#.', '??t?????????t??', '?#?#?#?#?#?#?#?', '???????????????', '?#?#?#.#.#?#?#?', '?????..5..?????', '?#?#?#.#.#?#?#?', '???????????????', '?#?#?#?#?#?#?#?', '??t?????????t??', '.#?#?#?#?#?#?#.', '4.???????????.3'] },
  { id: 'klapp2', name: 'Klappen 2', theme: 'std', hint: 'Klappen von Rand zu Rand', rows: [
    '1.????t????.2', '.#?#?#?#?#?#.', '?????????????', '?#?#?#?#?#?#?', '????t...t????', 't#?#.#5#.#?#t', '????t...t????', '?#?#?#?#?#?#?', '?????????????', '.#?#?#?#?#?#.', '4.????t????.3'],
    small: ['1.???t???.2', '.#?#?#?#?#.', '???????????', '?#?t.#.t?#?', 't??..5..??t', '?#?t.#.t?#?', '???????????', '.#?#?#?#?#.', '4.???t???.3'],
    large: ['1.?????t?????.2', '.#?#?#?#?#?#?#.', '???????????????', '?#?#?#?#?#?#?#?', '???????????????', '?#?#?t.#.t?#?#?', 't????..5..????t', '?#?#?t.#.t?#?#?', '???????????????', '?#?#?#?#?#?#?#?', '???????????????', '.#?#?#?#?#?#?#.', '4.?????t?????.3'] },
  { id: 'klapp3', name: 'Klappen 3', theme: 'std', hint: 'Mehrere Paare rundherum', rows: [
    '1.?????????.2', '.#?#?#?#?#?#.', '????t???t????', '?#?#?#?#?#?#?', '?t??.....??t?', '?#?#.#5#.#?#?', '?t??.....??t?', '?#?#?#?#?#?#?', '????t???t????', '.#?#?#?#?#?#.', '4.?????????.3'],
    small: ['1.???????.2', '.#?#?#?#?#.', '????t?t????', '?#?#.#.#?#?', '?t?..5..?t?', '?#?#.#.#?#?', '????t?t????', '.#?#?#?#?#.', '4.???????.3'],
    large: ['1.???????????.2', '.#?#?#?#?#?#?#.', '????t?????t????', '?#?#?#?#?#?#?#?', '?t???????????t?', '?#?#?#.#.#?#?#?', '?????..5..?????', '?#?#?#.#.#?#?#?', '?t???????????t?', '?#?#?#?#?#?#?#?', '????t?????t????', '.#?#?#?#?#?#?#.', '4.???????????.3'] },
  { id: 'schanze', name: 'Katapulte', theme: 'std', hint: 'Leg etwas auf eine Seite und tritt auf die andere', rows: [
    '1.?????????.2', '.#?#?#?#?#?#.', '?????????????', '?#(=)#?#(=)#?', '?n??.....??n?', '?|?#.#5#.#?|?', '?u??.....??u?', '?#(=)#?#(=)#?', '?????????????', '.#?#?#?#?#?#.', '4.?????????.3'],
    small: ['1.???????.2', '.#?#?#?#?#.', '???????????', '?#(=)#(=)#?', '???..5..???', '?#(=)#(=)#?', '???????????', '.#?#?#?#?#.', '4.???????.3'],
    large: ['1.???????????.2', '.#?#?#?#?#?#?#.', '???????????????', '?#(=)#?#?#(=)#?', '???????????????', '?n?#?#.#.#?#?n?', '?|???..5..???|?', '?u?#?#.#.#?#?u?', '???????????????', '?#(=)#?#?#(=)#?', '???????????????', '.#?#?#?#?#?#?#.', '4.???????????.3'] },
  { id: 'eis', extra: true, name: 'Eis', theme: 'eis', hint: 'Auf Eis rutschst du weiter', rows: [
    '1.?????????.2', '.#?#?#?#?#?#.', '??iiiiiiiii??', '?#i#?#?#?#i#?', '??i?.....?i??', '?#i#.#5#.#i#?', '??i?.....?i??', '?#i#?#?#?#i#?', '??iiiiiiiii??', '.#?#?#?#?#?#.', '4.?????????.3'] },
  { id: 'spuk', extra: true, name: 'Portale', theme: 'spuk', hint: 'Portale bringen dich ans andere Ende', rows: [
    '1.?????????.2', '.#?#?#?#?#?#.', '??o???????o??', '?#?#?#?#?#?#?', '????.....????', '?#?#?#5#?#?#?', '????.....????', '?#?#?#?#?#?#?', '??o???????o??', '.#?#?#?#?#?#.', '4.?????????.3'] },
  { id: 'vulkan', extra: true, name: 'Pulverfässer', theme: 'vulkan', hint: 'Pulverfässer fliegen mit in die Luft', rows: [
    '1.??k???k??.2', '.#?#?#?#?#?#.', '?????????????', '?#k#?#?#?#k#?', '?????...?????', 'k#?#?#5#?#?#k', '?????...?????', '?#k#?#?#?#k#?', '?????????????', '.#?#?#?#?#?#.', '4.??k???k??.3'] },
  { id: 'rummel', extra: true, name: 'Gemischt', theme: 'spuk', hint: 'Tunnel, Katapulte, Portale und Bänder', small: ['1.T???T.2', '.#?(=)?#.', '?o?...?o?', '>>.#5#.<<', '?o?...?o?', '.#?(=)?#.', '4.T???T.3'], large: ['1.????T???T????.2', '.#?#?#T#?#T#?#?#.', '??o???T???T???o??', '?#(=)#?#?#?#(=)#?', '?????????????????', '?#?#?#?#?#?#?#?#?', 'TT????.....????TT', '>>>>.#.#5#.#.<<<<', 'TT????.....????TT', '?#?#?#?#?#?#?#?#?', '?????????????????', '?#(=)#?#?#?#(=)#?', '??o???T???T???o??', '.#?#?#T#?#T#?#?#.', '4.????T???T????.3'], rows: [
    '1.???T?T???.2', '.#?#?T?T?#?#.', '??o??T?T??o??', '?#(=)#?#(=)#?', 'TT??.....??TT', '>>>>.#5#.<<<<', 'TT??.....??TT', '?#(=)#?#(=)#?', '??o??T?T??o??', '.#?#?T?T?#?#.', '4.???T?T???.3'] },
  { id: 'burg', extra: true, name: 'Tore', theme: 'burg', hint: 'Tore gehen auf und zu, Stahlkisten halten zwei Treffer aus', rows: [
    '1.??g???g??.2', '.#?#?#X#?#?#.', '????g???g????', '?#X#?#?#?#X#?', 'gg??.....??gg', '?#?#.#5#.#?#?', 'gg??.....??gg', '?#X#?#?#?#X#?', '????g???g????', '.#?#?#X#?#?#.', '4.??g???g??.3'] },
  { id: 'moor', extra: true, name: 'Schlamm und Löcher', theme: 'moor', hint: 'Schlamm bremst, über Löcher kommt nur Feuer', rows: [
    '1.???mmm???.2', '.h?#?#m#?#?h.', '?????mmm?????', '?#?h?#?#?h?#?', 'mmm?.....?mmm', 'm#m#.h5h.#m#m', 'mmm?.....?mmm', '?#?h?#?#?h?#?', '?????mmm?????', '.h?#?#m#?#?h.', '4.???mmm???.3'] },
  { id: 'bahnhof', extra: true, name: 'Züge', theme: 'bahn', hint: 'Achtung, Zug! Wer auf dem Gleis steht, wird überfahren', rows: [
    '1.?????????.2', '.#?#?#?#?#?#.', 'rrrrrrrrrrrrr', '?#?#?#?#?#?#?', '????.....????', '?#?#?#5#?#?#?', '????.....????', '?#?#?#?#?#?#?', 'rrrrrrrrrrrrr', '.#?#?#?#?#?#.', '4.?????????.3'] },
  { id: 'kessel', extra: true, name: 'Dampf', theme: 'fabrik', hint: 'Aus den Ventilen schießt alle paar Sekunden Feuer', rows: [
    '1.?????????.2', '.#?#?#?#?#?#.', '??y???y???y??', '?#?#?#?#?#?#?', '????.....????', '?#y#?#5#?#y#?', '????.....????', '?#?#?#?#?#?#?', '??y???y???y??', '.#?#?#?#?#?#.', '4.?????????.3'] },
  { id: 'nacht', extra: true, name: 'Dunkelheit', theme: 'burg', hint: 'Es ist dunkel, du siehst nur deine Umgebung', dark: true, rows: [
    '1.?????????.2', '.#?#?#?#?#?#.', '??T???????T??', '?#?#?#?#?#?#?', '????.....????', '?#?#?#5#?#?#?', '????.....????', '?#?#?#?#?#?#?', '??T???????T??', '.#?#?#?#?#?#.', '4.?????????.3'] },
  { id: 'zucker', extra: true, name: 'Kistenregen', theme: 'suess', hint: 'Ständig fallen neue Kisten vom Himmel', rain: true, rows: [
    '1.?.?.?.?.?.2', '.#.#.#.#.#.#.', '?.?.?.?.?.?.?', '.#.#.#.#.#.#.', '?.?.?...?.?.?', '.#.#.#5#.#.#.', '?.?.?...?.?.?', '.#.#.#.#.#.#.', '?.?.?.?.?.?.?', '.#.#.#.#.#.#.', '4.?.?.?.?.?.3'] },
  { id: 'turbo', extra: true, name: 'Kurze Wände', theme: 'all', hint: 'Viele offene Wege', rows: [
    '1.??#???#??.2', '.???????????.', '??#??#?#??#??', '?????????????', '#???.....???#', '??#?..5..?#??', '#???.....???#', '?????????????', '??#??#?#??#??', '.???????????.', '4.??#???#??.3'] },
  { id: 'irr', extra: true, name: 'Irrgarten', theme: 'dschungel', hint: 'Enge Gänge, viele Sackgassen', rows: [
    '1.?#?????#?.2', '.#?#?###?#?#.', '?#?????????#?', '?###?#?#?###?', '????..#..????', '?#?#..5..#?#?', '????..#..????', '?###?#?#?###?', '?#?????????#?', '.#?#?###?#?#.', '4.?#?????#?.3'] },
  { id: 'rampe', extra: true, name: 'Bänder und Fässer', theme: 'all', hint: 'Bänder führen zur Mitte, dazu Katapulte', small: ['1.k?v?k.2', '.#?#v#?#.', '?n??.??n?', '?|>.5.<|?', '?u??.??u?', '.#?#^#?#.', '4.k?^?k.3'], large: ['1.?????k?k?????.2', '.#?#?#?#v#?#?#?#.', '???????kvk???????', '?#(=)#?#v#?#(=)#?', '????????v????????', '?#?#?#?#v#?#?#?#?', 'k????...v...????k', 'k>>>>>..5..<<<<<k', 'k????...^...????k', '?#?#?#?#^#?#?#?#?', '????????^????????', '?#(=)#?#^#?#(=)#?', '???????k^k???????', '.#?#?#?#^#?#?#?#.', '4.?????k?k?????.3'], rows: [
    '1.???k?k???.2', '.#?#?#v#?#?#.', '?????kvk?????', '?#(=)#v#(=)#?', 'k???..v..???k', 'k>>>..5..<<<k', 'k???..^..???k', '?#(=)#^#(=)#?', '?????k^k?????', '.#?#?#^#?#?#.', '4.???k?k???.3'] },
  { id: 'pfeil', extra: true, name: 'Pfeile', theme: 'fabrik', hint: 'Jeder kann Bomben kicken, Pfeile lenken sie um', kick: true, rows: [
    '1.?????????.2', '.#?#?#?#?#?#.', '??R???????D??', '?#?#?#?#?#?#?', '????D...L????', '?#?#?#5#?#?#?', '????R...U????', '?#?#?#?#?#?#?', '??U???????L??', '.#?#?#?#?#?#.', '4.?????????.3'] },
  { id: 'tramp', extra: true, name: 'Trampoline', theme: 'suess', hint: 'Trampoline lassen dich über Blöcke springen', small: ['1.?????.2', '.#?#?#?#.', '?j?...?j?', '?#?#5#?#?', '?j?...?j?', '.#?#?#?#.', '4.?????.3'], rows: [
    '1.?????????.2', '.#?#?#?#?#?#.', '??j???j???j??', '?#?#?#?#?#?#?', '?j??.....??j?', '?#?#?#5#?#?#?', '?j??.....??j?', '?#?#?#?#?#?#?', '??j???j???j??', '.#?#?#?#?#?#.', '4.?????????.3'] },
  { id: 'schalt', extra: true, name: 'Schalter', theme: 'all', hint: 'Wer auf einen Schalter tritt, öffnet und schließt die Türen', small: ['1.?d?d?.2', '.#?#e#?#.', '?s?...?s?', '?#e#5#e#?', '?s?...?s?', '.#?#e#?#.', '4.?d?d?.3'], rows: [
    '1.?????????.2', '.#?#?#e#?#?#.', '??s?d???d?s??', '?#?#?#?#?#?#?', '?d??e...e??d?', '?#e#.#5#.#e#?', '?d??e...e??d?', '?#?#?#?#?#?#?', '??s?d???d?s??', '.#?#?#e#?#?#.', '4.?????????.3'] },
  { id: 'brock', extra: true, name: 'Bröckelboden', theme: 'vulkan', hint: 'Der Boden bricht weg, sobald du darüber gelaufen bist', rows: [
    '1.?????????.2', '.#?#?#?#?#?#.', '??ccc???ccc??', '?#c#?#?#?#c#?', '??c?.....?c??', 'c#?#.#5#.#?#c', '??c?.....?c??', '?#c#?#?#?#c#?', '??ccc???ccc??', '.#?#?#?#?#?#.', '4.?????????.3'] },
].filter(m => !m.extra); /* extra: fertige Karten mit ungewöhnlichen Regeln, zurzeit nicht im Spiel */
/* Es spielen höchstens vier. Ältere Maps hatten einen fünften Startplatz, daraus wird Boden */
const no5 = m => { const o = { ...m }; for (const k of ['rows', 'small', 'large']) if (Array.isArray(o[k])) o[k] = o[k].map(r => String(r).replace(/5/g, '.')); return o; };
MAPS.forEach((m, i) => { MAPS[i] = no5(m); });
/* Wände mit festgelegtem Extra: Zeichen in der Map -> Extra (Q, weil G schon das Tor ist) */
const WI = { B: 'B', F: 'F', S: 'S', K: 'K', P: 'P', Q: 'G', b: 'b', f: 'f', Z: 's' }, FI = { C: 'B', E: 'F', H: 'S', I: 'K', J: 'P', M: 'G', N: 'b', O: 'f', Y: 's' }, /* offen auf dem Boden */
  floorOf = Object.fromEntries(Object.keys(WI).map(w => [w, Object.keys(FI).find(f => FI[f] === WI[w])])), wiCount = s => [...s].filter(c => WI[c] || FI[c]).length;
/* Startausrüstung einer Map, auf gültige Werte gebracht. null: keine eigene */
function fixGear(g) { if (!g || typeof g !== 'object') return null; const n = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.round(+v) || lo)); return { bombs: n(g.bombs, 1, 15), range: n(g.range, 1, 15), spd: n(g.spd, 0, 19), kick: g.kick === true, kind: g.kind === 'P' || g.kind === 'G' ? g.kind : '' }; }
const ITEMS = { B: 'Mehr Bomben', F: 'Mehr Reichweite', S: 'Schneller', K: 'Bomben kicken', P: 'Stachelbomben', G: 'Gummibomben', b: 'Eine Bombe weniger', f: 'Weniger Reichweite', s: 'Langsamer' };
const ITEM_BAG = 'BBBBBBBBFFFFFFFFSSSSSKKKPPPGGGbbffss';
/* So viele Figuren gibt es (CREW in art.js). Nummern aus dem Netz landen immer in diesem Bereich */
const FIGS = 20, figOf = n => ((n | 0) % FIGS + FIGS) % FIGS;
/* Fähigkeiten als Buchstaben, damit sie auch übers Netz passen */
const BAD = 'bfs'; /* schlechte Extras */
const ABIL = { K: 'kick', G: 'rubber', P: 'pierce' };

const at = (x, y) => y * W + x;
const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
/* Katapult-Wippe: jede Seite kennt den Weg zur anderen */
const SAW = { '(': ['r', ')'], ')': ['l', '('], n: ['d', 'u'], u: ['u', 'n'] };
function sawOther(g, c) { const q = SAW[g[c]]; if (!q) return -1; const [dx, dy] = DIR[q[0]], x = c % W + dx * 2, y = (c / W | 0) + dy * 2; return inside(x, y) && g[at(x, y)] === q[1] && g[at(x - dx, y - dy)] === (dx ? '=' : '|') ? at(x, y) : -1; }
const ARW = { L: 'l', R: 'r', U: 'u', D: 'd' };
const solid = ch => ch === '=' || ch === '|' || ch === 'e' || ch === '#' || ch === 'x' || ch === 'b' || ch === 'k' || ch === 'X' || ch === 'h' || ch === 'G';

/* Reihenfolge der fallenden Blöcke: Spirale von außen nach innen */
function makeSpiral() {
  const out = []; let l = 0, t = 0, r = W - 1, b = H - 1;
  while (l <= r && t <= b) {
    for (let x = l; x <= r; x++) out.push(at(x, t)); t++;
    for (let y = t; y <= b; y++) out.push(at(r, y)); r--;
    if (t <= b) for (let x = r; x >= l; x--) out.push(at(x, b)); b--;
    if (l <= r) for (let y = b; y >= t; y--) out.push(at(l, y)); l++;
  }
  return out;
}
function setSize(w, h) { if (w === W && h === H && SPIRAL.length) return; W = w; H = h; N = w * h; SPIRAL = makeSpiral(); }
setSize(13, 11);
/* fn mit der Größe dieser Karte ausführen, danach zurückstellen */
function sized(map, fn) { const w = W, h = H; setSize(map.rows[0].length, map.rows.length); try { return fn(); } finally { setSize(w, h); } }
/* Fertige Fassung in der gewünschten Größe. Eigene Maps können auf eine Größe beschränkt sein (only), dann steht sie in rows */
function fitMap(m, size) { const r = size === 'k' ? m.small : size === 'g' ? m.large : null, [w, h] = SIZES[size] || SIZES.n; return r && r.length === h && r[0].length === w ? { ...m, rows: r } : m; }
const SD_STEP = 0.27, SD_PAUSE = 20;
/* In der Mitte bleibt erst ein Raum mit fünf Reihen frei, dort läuft das Finale. Nach der Pause fällt auch der Rest */
const sdHold = () => N - (W - (H - 5)) * 5;

function newRound(map, slots, opt = {}, rnd = Math.random) {
  setSize(map.rows[0].length, map.rows.length);
  const bag = opt.curses === false ? ITEM_BAG.replace(/[bfs]/g, '') : ITEM_BAG;
  const src = map.rows.join(''), grid = [], hidden = {}, fixed = {}, lying = {}, spawns = [];
  for (let i = 0; i < N; i++) {
    let ch = src[i];
    if (ch >= '1' && ch <= '4') { spawns[ch - 1] = i; ch = '.'; } if (ch === '5') ch = '.'; if (WI[ch]) { fixed[i] = WI[ch]; ch = 'x'; } if (FI[ch]) { lying[i] = FI[ch]; ch = '.'; }
    if (ch === 'A') ch = '.'; /* altes Katapult aus früheren Kartencodes */
    if (ch === '?') ch = rnd() < 0.78 ? 'x' : '.';
    grid.push(ch);
  }
  for (const s of spawns) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = s % W + dx, y = (s / W | 0) + dy;
    if (inside(x, y) && 'xkXG'.includes(grid[at(x, y)])) grid[at(x, y)] = '.';
  }
  for (let i = 0; i < N; i++) if ((grid[i] === 'x' || grid[i] === 'X') && !map.dry && rnd() < [0, 0.24, 0.42, 0.66][opt.extras || 2]) hidden[i] = bag[rnd() * bag.length | 0];
  for (const i in fixed) if (grid[i] === 'x') hidden[i] = fixed[i]; /* unabhängig von der eingestellten Menge */
  const order = [0, 1, 2, 3];
  if (opt.shuffle) for (let i = order.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [order[i], order[j]] = [order[j], order[i]]; }
  const players = slots.map((s, i) => {
    const c = spawns[order[i]];
    return { i, c: s.c, team: s.team === undefined ? -1 - i : s.team, bot: s.kind === 'bot' ? (s.lvl || 2) : 0, x: c % W, y: c / W | 0, dir: 'd', mv: false, alive: true, dead: 0,
      bombs: 1, range: 1, spd: 0, z: 0, air: null, stun: 0, want: 0, ct: 0, box: false, pad: -1, kick: false, pierce: false, shield: false, curse: 0, inv: 0, port: false, ai: { t: rnd() * 0.3 } };
  });
  const gear = { bombs: 1, range: 1, spd: 0, kick: false, pierce: false, rubber: false, ...opt.gear }; for (const p of players) Object.assign(p, gear);
  if (map.boost) for (const p of players) { p.bombs = 4; p.range = 4; p.spd = 2; p.kick = true; }
  if (map.kick) for (const p of players) p.kick = true;
  return { gear, theme: map.theme, kick: !!map.kick, doors: {}, swt: 0, tr: {}, crk: {}, holes: {}, dark: !!map.dark, rain: map.rain ? 4 : 0, end: opt.end !== false, draw: false, bag, grid, hidden, items: lying, flames: {}, burn: {}, bombs: [], players, time: opt.time || 120, t: 0, sd: -1, sdt: 0, kegs: [], ev: [], evn: 0, rnd, over: 0, rev: opt.rev !== false && opt.rev !== 0, back: opt.rev === 2 };
}

function fire(G, type, x, y, a) { G.ev.push([++G.evn, type, +(+x).toFixed(1), +(+y).toFixed(1), a === undefined ? 0 : a]); if (G.ev.length > 14) G.ev.shift(); }
const cellOf = p => at(Math.round(p.x), Math.round(p.y));
const bombAt = (G, c) => G.bombs.find(b => !b.air && cellOf(b) === c);
const SLOWEST = -4;
const speedOf = p => p.curse > 0 && p.ct === 2 ? 1.7 : p.curse > 0 && p.ct === 3 ? 8 : 3.3 + Math.min(p.spd, 6) * (p.spd < 0 ? 0.35 : 0.45) + Math.max(0, p.spd - 6) * 0.23; /* eingesammelt geht es bis 6, als Startwert bis 19. Unter 0 wird man langsamer als am Anfang, bei SLOWEST ist Schluss: dann sind es noch 1,9 Felder pro Sekunde */
const noStand = ch => solid(ch) || ch === 'o' || ch === 'j';

/* Tunnel haben feste Seitenwände: hinein und hinaus geht es nur an den Enden, wo der Tunnel geradeaus weiterläuft */
function tunnelWall(g, x, y, X, Y) {
  const a = g[at(x, y)] === 'T', b = g[at(X, Y)] === 'T'; if (a === b) return false;
  const bx = a ? 2 * x - X : 2 * X - x, by = a ? 2 * y - Y : 2 * Y - y; return !(inside(bx, by) && g[at(bx, by)] === 'T');
}
function blastCells(G, c, range, pierce) {
  const out = [[c, 'c']], cx = c % W, cy = c / W | 0;
  for (const d of 'udlr') {
    const [dx, dy] = DIR[d];
    for (let k = 1; k <= range; k++) {
      const x = cx + dx * k, y = cy + dy * k;
      if (!inside(x, y) || tunnelWall(G.grid, x - dx, y - dy, x, y)) break;
      const i = at(x, y), ch = G.grid[i];
      if (ch === '#' || ch === 'G' || ch === 'e' || ch === '=' || ch === '|') break;
      out.push([i, k === range ? d : (dx ? 'h' : 'v')]);
      if (ch === 'k' || ch === 'X' || ((ch === 'x' || ch === 'b') && !pierce)) { out[out.length - 1][1] = d; break; }
    }
  }
  return out;
}

function explode(G, c, range, pierce, own, box = false) {
  fire(G, 'boom', c % W, c / W | 0, own);
  const cells = blastCells(G, c, range, pierce);
  for (const [i, s] of cells) {
    const ch = G.grid[i];
    if (ch === 'x') { G.grid[i] = 'b'; G.burn[i] = FLAME; continue; }
    if (ch === 'X') { G.grid[i] = 'x'; fire(G, 'clank', i % W, i / W | 0); continue; }
    if (ch === 'b') continue;
    if (ch === 'k') { G.kegs.push({ c: i, t: 0.09, own }); G.grid[i] = '.'; continue; }
    if (G.items[i]) delete G.items[i];
    const f = G.flames[i];
    const shape = f && f.t > FLAME - 0.05 && f.s !== s ? 'c' : s;
    G.flames[i] = { t: FLAME, s: shape, o: own, box };
    const b = bombAt(G, i); if (b && b.fuse > 0.06) { b.fuse = 0.06; }
  }
}

function placeBomb(G, p) {
  const c = cellOf(p);
  if (!(p.alive || p.box) || (p.curse > 0 && p.ct === 4) || G.bombs.filter(b => b.o === p.i).length >= p.bombs || bombAt(G, c) || noStand(G.grid[c])) return false;
  G.bombs.push({ x: c % W, y: c / W | 0, o: p.i, fuse: FUSE, range: p.curse > 0 && p.ct === 6 ? 1 : p.range, pierce: p.pierce, rub: !!p.rubber, box: !p.alive, vx: 0, vy: 0, z: 0, air: null });
  fire(G, 'put', p.x, p.y, p.i);
  return true;
}

/* Bombe fliegt n Felder weit, am Rand kommt sie gegenüber wieder herein */
function toss(G, b, d, n) { b.vx = b.vy = 0; b.air = { t: 0, d: 0.13 + n * 0.09, x0: Math.round(b.x), y0: Math.round(b.y), dx: DIR[d][0], dy: DIR[d][1], n, dir: d, hops: b.air ? b.air.hops + 1 : 0 }; }
const wrap = (v, n) => ((v + 0.5) % n + n) % n - 0.5;
function flyBomb(G, b, dt) {
  const a = b.air; a.t += dt; const k = Math.min(1, a.t / a.d), X = a.x0 + a.dx * a.n * k, Y = a.y0 + a.dy * a.n * k;
  const out = X < -0.5 || Y < -0.5 || X > W - 0.5 || Y > H - 0.5, entering = a.x0 < 0 || a.y0 < 0 || a.x0 >= W || a.y0 >= H;
  b.x = out && !entering ? wrap(X, W) : X; b.y = out && !entering ? wrap(Y, H) : Y; b.z = Math.sin(k * Math.PI) * (a.n > 1 ? 1.1 : 0.45);
  if (k < 1) return;
  b.x = Math.round(wrap(X, W)) % W; b.y = Math.round(wrap(Y, H)) % H; b.z = 0; const c = at(b.x, b.y);
  const hit = G.players.find(p => p.alive && !p.air && cellOf(p) === c); if (hit && !(hit.inv > 0)) { hit.stun = 0.8; hit.ai.path = null; fire(G, 'bonk', b.x, b.y); }
  if (a.hops > 40) { G.bombs.splice(G.bombs.indexOf(b), 1); return; }
  if (hit || noStand(G.grid[c]) || G.bombs.some(o => o !== b && !o.air && cellOf(o) === c)) toss(G, b, a.dir, 1); else { b.air = null; fire(G, 'put', b.x, b.y); }
}
/* Tritt jemand auf eine Seite der Wippe, fliegt alles von der anderen Seite nach außen weg: Figuren, Kästchen und Bomben */
function stepSaw(G, p, c) {
  const o = sawOther(G.grid, c); if (o < 0) return; const d = SAW[G.grid[c]][0]; let n = 0;
  for (const q of G.players) if (q !== p && (q.alive || q.box) && !q.air && cellOf(q) === o) { launch(G, q, d); n++; }
  const b = bombAt(G, o); if (b) { toss(G, b, d, 4); n++; }
  if (n) fire(G, 'jump', o % W, o / W | 0);
}
/* Figur fliegt bis zu vier Felder weit auf ein freies Feld */
function launch(G, p, dir, far = [4, 3, 5, 2, 6, 1]) {
  const c = cellOf(p), x = c % W, y = c / W | 0;
  for (const d of [dir, ...'urdl'.split('').filter(q => q !== dir && q !== OPP[dir]), OPP[dir]]) for (const n of far) {
    const X = x + DIR[d][0] * n, Y = y + DIR[d][1] * n; if (!inside(X, Y) || noStand(G.grid[at(X, Y)]) || bombAt(G, at(X, Y))) continue;
    p.dir = d; p.air = { t: 0, d: 0.28 + n * 0.08, x0: x, y0: y, x1: X, y1: Y }; p.ai.path = null; p.ai.goal = -1; return;
  }
}
/* Wo eine Bombe landet, die von Seite c weggeschleudert wird */
function sawLand(G, c) {
  const o = sawOther(G.grid, c); if (o < 0) return -1; const [dx, dy] = DIR[SAW[G.grid[o]][0]]; let x = c % W, y = c / W | 0;
  for (let k = 0, n = 4; k < 12; k++, n = 1) { x = (x + dx * n + W * 9) % W; y = (y + dy * n + H * 9) % H; const l = at(x, y); if (!noStand(G.grid[l]) && !bombAt(G, l)) return l; }
  return -1;
}
/* Rache: Wer raus ist, läuft als Kästchen im Feld weiter und legt kleine Bomben. Es zählt nicht als Überlebender und sammelt nichts ein */
function becomeBox(G, p) {
  let best = -1, bd = 1e9; for (let i = 0; i < N; i++) { if (noStand(G.grid[i]) || bombAt(G, i)) continue; const d = Math.hypot(i % W - p.x, (i / W | 0) - p.y); if (d < bd) { bd = d; best = i; } }
  if (best < 0) return false;
  Object.assign(p, { box: true, x: best % W, y: best / W | 0, z: 0, air: null, stun: 0, want: 0, inv: 0, bombs: 1, range: 1, spd: 0, curse: 0, shield: false, pierce: false, pad: -1, ai: { t: 0.5 } });
  for (const k in ABIL) p[ABIL[k]] = false; return true;
}

/* Bewegung mit Eckenhilfe; auch vom Online-Gast zur Vorhersage benutzt */
function movePlayer(G, p, d, dist, canKick) {
  const [dx, dy] = DIR[d], cx = Math.round(p.x), cy = Math.round(p.y);
  const free = (x, y, fx = cx, fy = cy) => { if (!inside(x, y) || tunnelWall(G.grid, fx, fy, x, y)) return false; const ch = G.grid[at(x, y)]; return !solid(ch) && !bombAt(G, at(x, y)); };
  const nx = cx + dx, ny = cy + dy, perp = dx ? 'y' : 'x', main = dx ? 'x' : 'y', s = dx || dy;
  const pc = dx ? cy : cx, mc = dx ? cx : cy, off = p[perp] - pc;
  if (free(nx, ny)) {
    const a = Math.min(Math.abs(off), dist);
    p[perp] -= Math.sign(off) * a;
    p[main] += s * Math.max(dist - a, dist * 0.35);
    return true;
  }
  const gap = (mc - p[main]) * s;
  if (gap > 0.001) { p[main] += s * Math.min(gap, dist); return true; }
  if (canKick && inside(nx, ny) && !tunnelWall(G.grid, cx, cy, nx, ny)) {
    const b = bombAt(G, at(nx, ny));
    if (b && !b.vx && !b.vy) { b.vx = dx * 8; b.vy = dy * 8; b.kb = p.i; fire(G, 'kick', b.x, b.y); return false; }
  }
  if (Math.abs(off) > 0.12) {
    const o = Math.sign(off), sx = dx ? cx : cx + o, sy = dx ? cy + o : cy;
    if (free(sx, sy) && free(sx + dx, sy + dy, sx, sy)) { p[perp] += o * dist; return true; }
  }
  return false;
}

function hurt(G, p) {
  if (!p.alive || p.inv > 0 || p.air) return;
  if (p.shield) { p.shield = false; p.inv = 1.6; fire(G, 'shield', p.x, p.y, p.i); return; }
  kill(G, p);
}
/* Treffer als Kästchen: der Werfer kommt an die Stelle des Getroffenen zurück */
function comeBack(G, p, v) {
  if (!p || p.alive || !p.box || p.team === v.team) return; Object.assign(p, { alive: true, box: false, air: null, z: 0, pad: -1, dead: 0, x: Math.round(v.x), y: Math.round(v.y), dir: 'd', inv: 2.5, bombs: 1, range: 1, spd: 0, curse: 0, shield: false, stun: 0, want: 0, ai: { t: 0 } });
  for (const k in ABIL) p[ABIL[k]] = false; Object.assign(p, G.gear); p.kick = p.kick || G.kick; fire(G, 'back', p.x, p.y, p.i);
}
function kill(G, p) {
  p.alive = false; p.mv = false; p.air = null; p.z = 0; fire(G, 'die', p.x, p.y, p.i);
  const free = []; for (let i = 0; i < N; i++) if (G.grid[i] === '.' && !G.items[i] && !G.flames[i] && !bombAt(G, i)) free.push(i);
  const o = G.gear || { bombs: 1, range: 1, spd: 0 }; let n = Math.min(3, Math.max(0, p.bombs - o.bombs) + Math.max(0, p.range - o.range) + Math.max(0, p.spd - o.spd)); /* nur Gesammeltes fällt heraus */
  while (n-- > 0 && free.length) G.items[free.splice(G.rnd() * free.length | 0, 1)[0]] = 'BFS'[G.rnd() * 3 | 0];
}

/* Züge fahren alle neun Sekunden, vorher blinkt das Gleis. Nur aus der Zeit berechnet, damit alle dasselbe sehen */
function trains(G) {
  const out = []; for (let y = 0; y < H; y++) { let ok = true; for (let x = 0; x < W && ok; x++) ok = G.grid[at(x, y)] === 'r'; if (!ok) continue;
    const ph = (G.t + (y > H / 2 ? 4.5 : 0)) % 9, dir = y > H / 2 ? -1 : 1, k = (ph - 8) * (W + 5) - 3; out.push({ y, dir, warn: ph > 6.2 && ph < 8, run: ph >= 8, x: dir > 0 ? k : W - 1 - k, eta: 8 - ph }); }
  return out;
}
/* Bodenklappen gehören paarweise zusammen: die erste zur letzten, die zweite zur vorletzten und so weiter */
const TRAPT = 0.65, TOPEN = 0.45, IMMUNE = 0.5;
function trapPairs(G) { if (G.tp) return G.tp; const l = [], o = {}; G.grid.forEach((c, i) => { if (c === 't') l.push(i); }); l.forEach((c, k) => { o[c] = { to: l[l.length - 1 - k], n: Math.min(k, l.length - 1 - k) }; }); return G.tp = o; }
const trapTo = (G, c) => { const q = G.grid[c] === 't' && trapPairs(G)[c]; return q && q.to !== c && G.grid[q.to] === 't' ? q.to : -1; };
/* Wer eine Klappe betritt oder eine Bombe darauf legt, löst sie aus. Kurz darauf gehen beide Klappen des Paars auf, und alles darauf wechselt die Seite */
function traps(G, dt) {
  const T = G.tr, on = (o, c) => !o.air && cellOf(o) === c, near = (o, c) => on(o, c) && Math.abs(o.x - c % W) < 0.4 && Math.abs(o.y - (c / W | 0)) < 0.4;
  for (const o of [...G.players.filter(p => p.alive || p.box), ...G.bombs]) { if (o.air) continue; const c = cellOf(o); if (o.trap !== c) o.trap = -1; if (c >= 0 && o.trap < 0 && !(T[c] !== undefined) && trapTo(G, c) >= 0 && near(o, c)) T[c] = TRAPT; }
  for (const k in T) { const c = +k, to = trapTo(G, c), was = T[k]; T[k] -= dt; if (T[k] < -TOPEN || to < 0) { delete T[k]; continue; }
    if (!(was > 0 && T[k] <= 0)) continue;
    fire(G, 'port', c % W, c / W | 0); T[to] = -0.001; T[k] = -0.001;
    const go = (o, a, b) => { o.trap = b; if (o.fuse !== undefined) { o.x = b % W; o.y = b / W | 0; o.vx = o.vy = 0; o.pop = 0.35; } else { o.air = { t: 0, d: IMMUNE, trap: true, x0: a % W, y0: a / W | 0, x1: b % W, y1: b / W | 0 }; o.mv = false; o.ai.path = null; o.ai.goal = -1; } };
    const A = [...G.players.filter(p => p.alive || p.box), ...G.bombs], X = A.filter(o => on(o, c)), Y = A.filter(o => on(o, to)); X.forEach(o => go(o, c, to)); Y.forEach(o => go(o, to, c)); }
  for (const b of G.bombs) if (b.pop > 0) { b.pop -= dt; b.z = b.pop > 0 ? Math.sin(b.pop / 0.35 * Math.PI) * 0.5 : 0; }
}
const ventOff = i => (i % W + (i / W | 0)) % 4 * 0.9;
/* Wie viele Seiten noch im Spiel sind: jede Figur für sich oder jedes Team */
const sides = G => new Set(G.players.filter(p => p.alive).map(p => p.team)).size;
function tick(G, dt, inputs) {
  G.t += dt;
  const alive = sides(G);
  if (alive > 1) G.time = Math.max(0, G.time - dt);
  /* Tore wechseln alle fünf Sekunden; auf besetzten Feldern warten sie */
  const shut = (G.t / 5 | 0) % 2 === 1;
  for (let i = 0; i < N; i++) { if (G.grid[i] === 'G' && !shut) G.grid[i] = 'g'; else if (G.grid[i] === 'g' && shut && !bombAt(G, i) && !G.items[i] && !G.players.some(p => (p.alive || p.box) && Math.abs(p.x - i % W) < 0.95 && Math.abs(p.y - (i / W | 0)) < 0.95)) G.grid[i] = 'G'; }
  /* Schaltertüren: besetzte Felder warten, bis sie frei sind. Bröckelboden: bricht weg, sobald niemand mehr darauf steht, und wächst nach */
  const busy = i => !!bombAt(G, i) || G.players.some(p => (p.alive || p.box) && !p.air && Math.abs(p.x - i % W) < 0.95 && Math.abs(p.y - (i / W | 0)) < 0.95);
  for (const i in G.doors) if ('de'.includes(G.grid[i])) { if (!G.doors[i]) G.grid[i] = 'd'; else if (G.grid[i] === 'd' && !G.items[i] && !busy(+i)) G.grid[i] = 'e'; }
  for (const i in G.crk) { if (G.grid[i] !== 'c') delete G.crk[i]; else if (!bombAt(G, +i) && !G.players.some(p => (p.alive || p.box) && !p.air && Math.abs(p.x - i % W) < 0.6 && Math.abs(p.y - (i / W | 0)) < 0.6)) { delete G.crk[i]; G.grid[i] = 'h'; G.holes[i] = 8; fire(G, 'crate', i % W, i / W | 0); } }
  for (const i in G.holes) if ((G.holes[i] -= dt) <= 0) { delete G.holes[i]; if (G.grid[i] === 'h') G.grid[i] = 'c'; }
  /* Züge: wer auf dem Gleis erwischt wird, ist dran; Bomben gehen hoch */
  for (const z of trains(G)) if (z.run) {
    if (!G.trs) G.trs = {}; const run = G.t / 9 | 0; if (G.trs[z.y] !== run) { G.trs[z.y] = run; fire(G, 'train', (W - 1) / 2, z.y); }
    const hit = o => Math.round(o.y) === z.y && Math.abs(o.x - z.x) < 1.7; for (const p of G.players) if (!p.air && hit(p)) { if (p.alive) hurt(G, p); }
    for (const b of G.bombs) if (!b.air && hit(b) && b.fuse > 0.02) { b.fuse = 0.02; }
  }
  /* Dampfventile */
  for (let i = 0; i < N; i++) if (G.grid[i] === 'y') { const now = (G.t + ventOff(i)) / 6 | 0, old = Math.max(0, G.t - dt + ventOff(i)) / 6 | 0; if (now !== old) { fire(G, 'vent', i % W, i / W | 0);
    for (const [dx, dy, sh] of [[0, 0, 'c'], [1, 0, 'r'], [-1, 0, 'l'], [0, 1, 'd'], [0, -1, 'u']]) { const x = i % W + dx, y = (i / W | 0) + dy; if (!inside(x, y) || solid(G.grid[at(x, y)])) continue; G.flames[at(x, y)] = { t: FLAME, s: sh, o: 9 }; const b = bombAt(G, at(x, y)); if (b) { b.fuse = Math.min(b.fuse, 0.06); } } } }
  /* Kistenregen */
  if (G.rain && G.time > 0 && alive > 1 && (G.rain -= dt) <= 0) {
    G.rain = 2.2; const f = []; for (let i = 0; i < N; i++) if (G.grid[i] === '.' && !G.items[i] && !G.flames[i] && !bombAt(G, i) && !G.players.some(p => p.alive && Math.abs(p.x - i % W) + Math.abs(p.y - (i / W | 0)) < 2.2)) f.push(i);
    if (f.length > N * 0.25) { const c = f[G.rnd() * f.length | 0]; G.grid[c] = 'x'; if (G.rnd() < 0.6) G.hidden[c] = G.bag[G.rnd() * G.bag.length | 0]; fire(G, 'crate', c % W, c / W | 0); }
  }
  if (G.time <= 0 && !G.end && alive > 1) { G.draw = true; G.over += dt; return; }
  /* Endspurt: Blöcke fallen */
  if (G.time <= 0 && alive > 1) {
    if (G.sd < 0) { G.sd = 0; G.sdt = 1; fire(G, 'alarm', 6, 5); }
    G.sdt -= dt;
    while (G.sdt <= 0 && G.sd < SPIRAL.length) {
      G.sdt += SD_STEP; if (G.sd === sdHold() - 1) G.sdt = SD_PAUSE;
      const c = SPIRAL[G.sd++];
      if (G.grid[c] !== '#') {
        G.grid[c] = '#'; delete G.items[c]; delete G.hidden[c]; delete G.burn[c]; delete G.flames[c];
        G.bombs = G.bombs.filter(b => b.air || cellOf(b) !== c);
        fire(G, 'fall', c % W, c / W | 0);
        for (const p of G.players) if (!p.air && cellOf(p) === c) { if (p.alive) kill(G, p); else p.box = false; /* Kästchen taucht daneben wieder auf */ }
      }
    }
  }
  for (const i in G.flames) if ((G.flames[i].t -= dt) <= 0) delete G.flames[i];
  for (const i in G.burn) if ((G.burn[i] -= dt) <= 0) { delete G.burn[i]; G.grid[i] = '.'; if (G.hidden[i]) { G.items[i] = G.hidden[i]; delete G.hidden[i]; } }

  /* Spieler */
  for (const p of G.players) {
    if (!p.alive) { p.dead += dt; if (!G.rev || p.dead <= 1.1 || (!p.box && !becomeBox(G, p))) continue; }
    if (p.air) { const a = p.air; a.t += dt; const k = Math.min(1, a.t / a.d); if (a.trap) { const up = k > 0.5; p.x = up ? a.x1 : a.x0; p.y = up ? a.y1 : a.y0; p.z = up ? Math.sin((k - 0.5) * 2 * Math.PI) * 0.6 : 0; p.sink = up || k >= 1 ? 0 : k * 2; } else { p.x = a.x0 + (a.x1 - a.x0) * k; p.y = a.y0 + (a.y1 - a.y0) * k; p.z = Math.sin(k * Math.PI) * 1.5; } p.mv = false; if (k < 1) continue; p.air = null; p.z = 0; p.x = a.x1; p.y = a.y1; if (solid(G.grid[cellOf(p)])) { if (p.alive) kill(G, p); else p.box = false; continue; } fire(G, 'land', p.x, p.y); }
    p.stun = Math.max(0, p.stun - dt);
    p.inv = Math.max(0, p.inv - dt); p.curse = Math.max(0, p.curse - dt);
    const inp = p.stun > 0 ? {} : p.bot ? botInput(G, p, dt) : (inputs[p.i] || {});
    let d = inp.d || null;
    if (d && p.curse > 0 && p.ct === 1) d = OPP[d];
    const c = cellOf(p), ch = G.grid[c], dist = speedOf(p) * dt * (ch === 'm' ? 0.5 : 1);
    if (d) p.dir = d;
    p.mv = !!d;
    if (d) movePlayer(G, p, d, dist, p.kick);
    else if (ch === 'i') movePlayer(G, p, p.dir, dist * 0.8, false);
    if (BELT[ch]) movePlayer(G, p, BELT[ch], 1.5 * dt, false);
    /* Druck auf die Bombentaste gilt noch kurz weiter: so klappt das Legen aus dem Lauf an jeder Stelle */
    if (inp.b) { p.want = 0.2; }
    if (p.curse > 0 && p.ct === 5 && G.rnd() < dt * 4) p.want = 0.05;
    if (p.want > 0) { p.want -= dt; if (placeBomb(G, p)) p.want = 0; }
    const n = cellOf(p);
    if (!SAW[G.grid[n]]) p.pad = -1; else if (p.pad !== n && Math.abs(p.x - n % W) < 0.3 && Math.abs(p.y - (n / W | 0)) < 0.3) { p.pad = n; stepSaw(G, p, n); }
    if ((G.grid[n] === 'j' || G.grid[n] === 's') && Math.abs(p.x - n % W) < 0.3 && Math.abs(p.y - (n / W | 0)) < 0.3) { if (G.grid[n] === 'j') { launch(G, p, p.dir, [2, 3, 1, 4]); if (p.air) { fire(G, 'jump', p.x, p.y); continue; } }
      else if (p.sw !== n && G.t > G.swt) { p.sw = n; G.swt = G.t + 0.8; fire(G, 'clank', p.x, p.y); for (let i = 0; i < N; i++) if ('de'.includes(G.grid[i])) G.doors[i] = i in G.doors ? !G.doors[i] : G.grid[i] === 'd'; } }
    if (G.grid[n] !== 's') p.sw = -1; if (G.grid[n] === 'c') G.crk[n] = true;
    if (G.grid[n] === 'o') {
      const x = n % W, y = n / W | 0;
      if (!p.port && Math.abs(p.x - x) < 0.18 && Math.abs(p.y - y) < 0.18) {
        const ps = []; for (let i = 0; i < N; i++) if (G.grid[i] === 'o') ps.push(i);
        /* gegenüberliegendes Portal: halbe Liste weiter, damit Hin- und Rückweg zusammenpassen */
        const k = ps.indexOf(n), to = ps.length % 2 ? ps[(k + 1) % ps.length] : ps[ps.length - 1 - k];
        if (to !== n) { fire(G, 'port', x, y); p.x = to % W; p.y = to / W | 0; p.port = true; p.ai.path = null; fire(G, 'port', p.x, p.y); }
      }
    } else p.port = false;
    const m = cellOf(p), it = p.alive && G.items[m];
    if (it) {
      delete G.items[m];
if (it === 'B') p.bombs = Math.max(p.bombs, Math.min(8, p.bombs + 1));
      if (it === 'F') p.range = Math.max(p.range, Math.min(9, p.range + 1));
      if (it === 'b') p.bombs = Math.max(1, p.bombs - 1);
      if (it === 'f') p.range = Math.max(1, p.range - 1);
      if (it === 's') p.spd = Math.max(SLOWEST, p.spd - 1);
      if (it === 'P') p.rubber = false; if (it === 'G') p.pierce = false; /* nur eine besondere Bombenart zugleich */
      if (it === 'S') p.spd = Math.max(p.spd, Math.min(6, p.spd + 1));
      if (ABIL[it]) p[ABIL[it]] = true;
      fire(G, BAD.includes(it) ? 'itch' : 'item', p.x, p.y, it);
    }
  }
  /* Flüche stecken an */
  for (const p of G.players) if (p.alive && p.curse > 0) for (const o of G.players) if (o !== p && o.alive && !(o.curse > 0) && Math.abs(o.x - p.x) + Math.abs(o.y - p.y) < 0.6) { o.curse = p.curse; o.ct = p.ct; }

  /* Bomben */
  for (const b of [...G.bombs]) {
    if (b.air) { flyBomb(G, b, dt); continue; }
    b.fuse -= dt;
    const c = cellOf(b), belt = BELT[G.grid[c]];
    let vx = b.vx, vy = b.vy;
    if (!vx && !vy && belt) { vx = DIR[belt][0] * 1.5; vy = DIR[belt][1] * 1.5; }
    if (vx || vy) {
      const q = G.grid[c], mx = b.x - c % W, my = b.y - (c / W | 0); if (!SAW[q] && !ARW[q] && q !== 'j') b.arw = -1;
      if (b.vx || b.vy) if ((ARW[q] || q === 'j') && b.arw !== c && Math.abs(mx) + Math.abs(my) < 0.16) { b.arw = c; b.x = c % W; b.y = c / W | 0;
        if (q === 'j') { toss(G, b, b.vx > 0 ? 'r' : b.vx < 0 ? 'l' : b.vy < 0 ? 'u' : 'd', 2); fire(G, 'jump', b.x, b.y); continue; }
        vx = b.vx = DIR[ARW[q]][0] * 8; vy = b.vy = DIR[ARW[q]][1] * 8; }
      const sx = Math.sign(vx), sy = Math.sign(vy), cx = Math.round(b.x), cy = Math.round(b.y), n = at(cx + sx, cy + sy);
      const o = bombAt(G, n);
      const blocked = !inside(cx + sx, cy + sy) || tunnelWall(G.grid, cx, cy, cx + sx, cy + sy) || solid(G.grid[n]) || G.grid[n] === 'o' || (o && o !== b) || G.players.some(p => p.alive && !p.air && cellOf(p) === n);
      if (sx) b.y = cy; else b.x = cx;
      b.x += vx * dt; b.y += vy * dt;
      if (blocked && ((b.x - cx) * sx + (b.y - cy) * sy) >= 0) { b.x = cx; b.y = cy; if (b.rub && (b.vx || b.vy)) { b.vx = -b.vx; b.vy = -b.vy; if (G.t - (b.bt || -1) > 0.15) fire(G, 'kick', cx, cy); b.bt = G.t; } else b.vx = b.vy = 0; }
    } else { const cx = Math.round(b.x), cy = Math.round(b.y); b.x += (cx - b.x) * 0.2; b.y += (cy - b.y) * 0.2; }
    if (G.flames[cellOf(b)] && b.fuse > 0.06) { b.fuse = 0.06; }
  }
  traps(G, dt);
  for (const b of G.bombs.filter(b => b.fuse <= 0 && !b.air)) { G.bombs.splice(G.bombs.indexOf(b), 1); explode(G, cellOf(b), b.range, b.pierce, b.o, b.box); }
  for (const k of G.kegs) k.t -= dt;
  for (const k of G.kegs.filter(k => k.t <= 0)) { G.kegs.splice(G.kegs.indexOf(k), 1); explode(G, k.c, 2, false, k.own); }

  for (const p of G.players) if (p.alive) { const f = G.flames[cellOf(p)]; if (f && f.t > 0.12) { hurt(G, p); if (!p.alive && f.box && G.back) comeBack(G, G.players[f.o], p); } }
  if (sides(G) <= 1) G.over += dt; else G.over = 0;
}

/* ===== Computergegner ===== */
function dangerMap(G, extra) {
  const lo = new Float32Array(N).fill(1e9), hi = new Float32Array(N).fill(-1);
  const bs = G.bombs.filter(b => !b.air || b.air.x0 >= 0).map(b => ({ c: b.air ? at(Math.round(wrap(b.air.x0 + b.air.dx * b.air.n, W)) % W, Math.round(wrap(b.air.y0 + b.air.dy * b.air.n, H)) % H) : cellOf(b), f: b.fuse, r: b.range, p: b.pierce }));
  if (extra) bs.push(extra);
  for (const k of G.kegs) bs.push({ c: k.c, f: k.t, r: 2 });
  for (let i = 0; i < N; i++) if (G.grid[i] === 'k') bs.push({ c: i, f: 1e9, r: 2 });
  /* Bomben auf einer Klappe liegen gleich drüben */
  for (const b of bs) { const o = trapTo(G, b.c), w = G.tr && G.tr[b.c]; if (o >= 0 && b.f < 1e8 && (b === extra || w > 0 || (G.tr && G.tr[o] > 0))) b.c = o; }
  for (const b of bs) b.cells = blastCells(G, b.c, b.r, b.p).map(a => a[0]);
  for (let go = true, n = 0; go && n < 12; n++) { go = false;
    for (const a of bs) if (a.f < 1e8) for (const b of bs) if (b.f > a.f + 0.12 && a.cells.includes(b.c)) { b.f = a.f + 0.07; go = true; } }
  for (const b of bs) if (b.f < 1e8) for (const c of b.cells) { lo[c] = Math.min(lo[c], b.f); hi[c] = Math.max(hi[c], b.f); }
  for (const i in G.flames) { lo[i] = 0; hi[i] = Math.max(hi[i], G.flames[i].t - FLAME); }
  for (const z of trains(G)) if (z.run || z.warn) for (let x = 0; x < W; x++) { const i = at(x, z.y); lo[i] = Math.min(lo[i], Math.max(0, z.eta)); hi[i] = Math.max(hi[i], z.eta + 0.7); }
  for (let i = 0; i < N; i++) if (G.grid[i] === 'y') { const w = 6 - (G.t + ventOff(i)) % 6; if (w < 2.2) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i % W + dx, y = (i / W | 0) + dy; if (inside(x, y)) { const c = at(x, y); lo[c] = Math.min(lo[c], w); hi[c] = Math.max(hi[c], w); } } }
  if (G.time < 2 && G.end) { const start = Math.max(0, G.sd), t0 = G.sd < 0 ? G.time + 1 : G.sdt;
    for (let k = 0; k < 13 && start + k < SPIRAL.length; k++) { const c = SPIRAL[start + k], hold = sdHold(); if (t0 + k * SD_STEP + (start < hold && start + k >= hold ? SD_PAUSE : 0) > 3.5) break; lo[c] = Math.min(lo[c], t0 + k * SD_STEP); hi[c] = 1e9; } }
  /* Klappe geht gleich auf, und drüben brennt es bald: vorher herunter */
  for (const k in G.tr || {}) if (G.tr[k] > 0) for (const [a, b] of [[+k, trapTo(G, +k)], [trapTo(G, +k), +k]]) if (a >= 0 && b >= 0 && lo[b] < 2.2) { lo[a] = Math.min(lo[a], G.tr[k]); hi[a] = Math.max(hi[a], G.tr[k] + 0.5); }
  return { lo, hi };
}
/* Wegsuche, die weiß, wann welches Feld brennt */
function reach(G, from, spd, D, pads) {
  const step = 1 / spd, t = new Float32Array(N).fill(-1), prev = new Int16Array(N).fill(-1), q = [from];
  t[from] = 0;
  const blocked = new Uint8Array(N); for (const b of G.bombs) blocked[cellOf(b)] = 1;
  for (let h = 0; h < q.length; h++) {
    const c = q[h], x = c % W, y = c / W | 0;
    for (const d of 'udlr') {
      const nx = x + DIR[d][0], ny = y + DIR[d][1];
      if (!inside(nx, ny) || tunnelWall(G.grid, x, y, nx, ny)) continue;
      const n = at(nx, ny); if (t[n] >= 0 || solid(G.grid[n]) || (G.grid[n] === 'j' && !pads) || blocked[n] || BELT[G.grid[n]] === OPP[d]) continue;
      const a = t[c] + step * (G.grid[c] === 'm' || G.grid[n] === 'm' ? 1.8 : 1);
      if (!(a + step * 0.65 < D.lo[n] - 0.08 || a - step * 0.5 > D.hi[n] + FLAME)) continue;
      t[n] = a; prev[n] = c; q.push(n);
    }
  }
  return { t, prev, q };
}
const calm = (D, c, a) => D.lo[c] > 1e8 || a > D.hi[c] + FLAME;
function pathTo(R, c) { const out = []; while (R.prev[c] >= 0) { out.unshift(c); c = R.prev[c]; } return out; }

function botInput(G, p, dt) {
  const A = p.ai, me = cellOf(p); A.t -= dt; let b = false;
  if (A.t <= 0) { A.t = [0, 0.42, 0.24, 0.05][p.bot] * (0.8 + G.rnd() * 0.4); b = botThink(G, p); }
  let d = null;
  while (A.path && A.path.length) {
    const n = A.path[0], x = n % W, y = n / W | 0;
    if (Math.abs(p.x - x) < 0.1 && Math.abs(p.y - y) < 0.1) { A.path.shift(); continue; }
    if (me !== n && Math.abs(me % W - x) + Math.abs((me / W | 0) - y) !== 1) { A.path = null; A.t = 0; break; }
    if (Math.abs(p.x - x) > Math.abs(p.y - y)) d = p.x < x ? 'r' : 'l'; else d = p.y < y ? 'd' : 'u';
    /* nicht in Flammen laufen */
    if (n !== me && G.flames[n]) d = null;
    break;
  }
  return { d, b };
}
function botThink(G, p) {
  const A = p.ai, me = cellOf(p), spd = speedOf(p), D = dangerMap(G), R = reach(G, me, spd, D, (G.t / 4 + p.i | 0) % 3 === 0);
  const goSafe = (D, R) => { let best = -1, bt = 1e9; for (const c of R.q) { if (c === me && !calm(D, c, 0)) continue; if (calm(D, c, R.t[c]) && G.grid[c] !== 'i' && !SAW[G.grid[c]] && G.grid[c] !== 'j' && G.grid[c] !== 't' && !BELT[G.grid[c]] && R.t[c] < bt) { bt = R.t[c]; best = c; } }
    if (best < 0) for (const c of R.q) if (c !== me && calm(D, c, R.t[c]) && R.t[c] < bt) { bt = R.t[c]; best = c; } return best; };
  /* Bombe liegt auf der Wippe: um die Mitte herum auf die andere Seite laufen und sie wegschleudern */
  if (A.saw >= 0) { const o = sawOther(G.grid, A.saw), q = bombAt(G, A.saw); if (o >= 0 && o !== me && q && R.t[o] >= 0 && R.t[o] < q.fuse - 0.3 && sawLand(G, A.saw) >= 0) { A.path = pathTo(R, o); A.goal = -1; return false; } A.saw = -1; }
  if (!calm(D, me, 0)) {
    if (G.rnd() < [0, 0.3, 0.12, 0][p.bot] && D.lo[me] > [0, 0.7, 1.1, 0][p.bot]) return false; /* schwächere COMs reagieren mal zu spät */
    let s = goSafe(D, R);
    if (s < 0) { let bl = D.lo[me] + 0.3; for (const c of R.q) if (D.lo[c] > bl) { bl = D.lo[c]; s = c; } /* nirgends sicher: dahin, wo es am längsten hält, und nicht kampflos */
      if (G.time <= 0 && G.t - (A.bt || -9) > 1 && G.bombs.filter(b => b.o === p.i).length < p.bombs && !bombAt(G, me)) { A.bt = G.t; A.path = s >= 0 ? pathTo(R, s) : null; return true; } }
    A.path = s >= 0 ? pathTo(R, s) : null; A.goal = -1; return false;
  }
  const pals = G.players.filter(o => o.alive && o !== p && o.team === p.team), foes = G.players.filter(o => o.alive && o.team !== p.team), mine = G.bombs.filter(b => b.o === p.i).length;
  /* Wippe: Lohnt es sich, von Seite c eine Bombe zu schleudern? Leichte COMs denken nicht daran */
  const aim = c => {
    const l = p.bot > 1 && SAW[G.grid[c]] ? sawLand(G, c) : -1; if (l < 0) return 0; let g = 0; const cells = blastCells(G, l, p.range, p.pierce).map(a => a[0]);
    if (cells.includes(sawOther(G.grid, c))) return 0;
    for (const f of foes) if (cells.includes(cellOf(f))) g += p.bot; for (const f of pals) if (cells.includes(cellOf(f))) g -= 3;
    for (const i of cells) if ((G.grid[i] === 'x' || G.grid[i] === 'X') && D.lo[i] > 1e8) g += 0.6; return g;
  };
  const gain = c => Math.max(blast(c), aim(c)), blast = c => {
    let g = 0;
    for (const [i] of blastCells(G, trapTo(G, c) >= 0 ? trapTo(G, c) : c, p.range, p.pierce)) {
      if ((G.grid[i] === 'x' || G.grid[i] === 'X') && D.lo[i] > 1e8) g += 1;
      if (G.grid[i] === 'k') g += 0.4;
      for (const f of pals) if (cellOf(f) === i) g -= 3;
      for (const f of foes) if (cellOf(f) === i) g += [0, 0.6, 2.2, 3][p.bot];
    }
    return g;
  };
  const canBomb = (c, lax) => {
    if (noStand(G.grid[c]) || bombAt(G, c)) return false;
    const E = dangerMap(G, { c, f: FUSE - 0.1, r: p.range, p: p.pierce }), S = reach(G, c, spd * 0.92, E);
    const ways = S.q.filter(q => q !== c && calm(E, q, S.t[q]) && S.t[q] < FUSE).length;
    /* starke Gegner halten sich mehrere Fluchtfelder offen, besonders wenn jemand in der Nähe ist */
    const close = foes.some(f => Math.abs(f.x - c % W) + Math.abs(f.y - (c / W | 0)) < 5);
    return ways >= (p.bot === 3 && close && !lax ? 4 : 1);
  };
  if (mine < p.bombs) {
    const g = gain(me);
    if (g >= 1 && (A.goal === me || g >= 2.2 || G.rnd() < 0.25) && canBomb(me)) {
      A.saw = aim(me) >= 1 ? me : -1; A.path = null; A.goal = -1; A.t = 0.05; return true;
    }
    if (p.bot === 3 && !G.grid.includes('x') || p.bot === 3 && G.rnd() < 0.3) {
      /* Falle: Bombe, wenn ein Gegner danach nicht mehr wegkommt */
      const E = dangerMap(G, { c: me, f: FUSE, r: p.range, p: p.pierce });
      const B = { x: me % W, y: me / W | 0, fuse: FUSE, range: p.range, pierce: p.pierce }; G.bombs.push(B);
      const trap = foes.some(f => { const c = cellOf(f); if (E.lo[c] > 1e8) return false; const S = reach(G, c, speedOf(f), E); return !S.q.some(q => q !== c && calm(E, q, S.t[q])); });
      G.bombs.pop();
      if (trap && canBomb(me)) { A.path = null; A.goal = -1; return true; }
    }
  }
  /* Endphase oder keine Wände mehr: nicht stehen bleiben, sondern Druck machen */
  if (A.mc !== me) { A.mc = me; A.since = G.t; }
  const late = (G.end && G.time < 12) || !(G.grid.includes('x') || G.grid.includes('X')), still = G.t - A.since;
  if (late && mine < p.bombs && G.t - (A.bt || -9) > [0, 2.6, 1.7, 1.1][p.bot] && (still > 0.5 || foes.some(f => Math.abs(f.x - p.x) + Math.abs(f.y - p.y) < 5)) && canBomb(me, true)) { A.path = null; A.goal = -1; A.bt = G.t; A.t = 0.05; return true; }
  /* Zwischen gefallenen Blöcken eingesperrt: lieber alles riskieren als warten */
  if (G.time <= 0 && G.end && still > 1.2 && R.q.length < 5 && mine < p.bombs && !bombAt(G, me)) { A.bt = G.t; A.since = G.t; return true; }
  if (A.goal >= 0 && A.hold > G.t && R.t[A.goal] >= 0 && calm(D, A.goal, R.t[A.goal]) && A.goal !== me) { A.path = pathTo(R, A.goal); return false; }
  const boxes = G.grid.filter(c => c === 'x' || c === 'X').length;
  let best = -1, bv = -1e9; const cand = [];
  for (const c of R.q) {
    if (!calm(D, c, R.t[c]) || (late && c === me && still > 0.5)) continue;
    let v = -R.t[c] * 1.3 + G.rnd() * [0, 1.4, 0.7, 0.35][p.bot], it = G.items[c];
    if (it) v += BAD.includes(it) ? -4 : 3.6;
    if (G.grid[c] === 'i' || BELT[G.grid[c]]) v -= 0.6; if (G.grid[c] === 't') v -= 1;
    if (SAW[G.grid[c]]) { /* steht drüben ein Gegner, der im Feuer landen würde? */
      v -= 0.8; const o = sawOther(G.grid, c), l = o >= 0 && p.bot > 1 && foes.some(f => cellOf(f) === o) ? sawLand(G, o) : -1; if (l >= 0) v += D.lo[l] < 3 ? 5 : 1.5;
    }
    let g = 0; if (mine < p.bombs) { g = gain(c); v += Math.min(g, 4) * 1.5; }
    let near = 99; for (const f of foes) near = Math.min(near, Math.abs(f.x - c % W) + Math.abs(f.y - (c / W | 0)));
    v -= near * (boxes < 12 ? 0.55 : [0, 0.02, 0.1, 0.18][p.bot]);
    if (p.bot === 3) { /* Sackgassen neben Gegnern meiden */
      let ex = 0; for (const d of 'udlr') { const x = c % W + DIR[d][0], y = (c / W | 0) + DIR[d][1]; if (inside(x, y) && !solid(G.grid[at(x, y)]) && !bombAt(G, at(x, y))) ex++; }
      if (ex < 2 && near < 4) v -= 3;
    }
    if (G.time < 12 && G.end) v -= (Math.abs(c % W - (W - 1) / 2) + Math.abs((c / W | 0) - (H - 1) / 2)) * 0.8;
    cand.push([v, c, g, it]);
  }
  cand.sort((a, b) => b[0] - a[0]);
  for (const [, c, g, it] of cand.slice(0, 7)) { if (g >= 1 && !it && !canBomb(c)) continue; best = c; break; }
  if (best >= 0) { A.goal = best; A.hold = G.t + 1.6; A.path = pathTo(R, best); if (best === me) A.path = null; }
  return false;
}

/* ===== Karten prüfen und als Code weitergeben ===== */
function checkMap(map) { return map.rows && map.rows[0] ? sized(map, () => checkRows(map)) : 'Die Map ist beschädigt.'; }
/* Alle Fassungen einer eigenen Map */
const checkAll = m => [m.rows, m.small, m.large].filter(Boolean).map(rows => checkMap({ rows })).find(Boolean) || '';
function checkRows(map) {
  const s = map.rows.join('').replace(/5/g, '.');
  if (s.length !== N || /[^.#x?ki<>^voTAXhmgGry()nu=|LRUDjsdect1-5BFSKPQbfCEHIJMNOYZ]/.test(s)) return 'Die Map ist beschädigt.';
  for (let n = 1; n <= 4; n++) if (s.split(String(n)).length !== 2) return 'Startplatz ' + n + ' fehlt.';
  const g = s.split('').map(c => (c >= '1' && c <= '5') || FI[c] ? '.' : c === '?' || WI[c] ? 'x' : c), G = { grid: g };
  const sp = [1, 2, 3, 4].map(n => s.indexOf(n));
  for (const c of sp) for (const d of 'udlr') { const x = c % W + DIR[d][0], y = (c / W | 0) + DIR[d][1]; if (inside(x, y) && 'xkXG'.includes(g[at(x, y)])) { if (WI[s[at(x, y)]]) return 'Direkt neben Startplatz ' + s[c] + ' ist die Wand beim Start weg. Leg das Extra woandershin.'; g[at(x, y)] = '.'; } }
  for (let n = 0; n < 4; n++) {
    const q = [sp[n]]; for (const c of q) for (const d of 'udlr') { const x = c % W + DIR[d][0], y = (c / W | 0) + DIR[d][1], i = at(x, y); if (inside(x, y) && !solid(g[i]) && !q.includes(i) && !tunnelWall(g, c % W, c / W | 0, x, y)) q.push(i); }
    if (!q.some(b => { const h = blastCells(G, b, 1).map(a => a[0]); return q.some(c => !h.includes(c)); })) return 'Startplatz ' + (n + 1) + ' ist eingesperrt. Lass dort eine Ecke zum Ausweichen frei.';
  }
  if (g.some((ch, i) => (SAW[ch] && sawOther(g, i) < 0) || (ch === '=' && !(i && g[i - 1] === '(' && g[i + 1] === ')')) || (ch === '|' && !(g[i - W] === 'n' && g[i + W] === 'u')))) return 'Ein Katapult braucht drei Felder: Seite, Mitte, Seite.';
  if (s.split('t').length % 2 === 0) return 'Klappen gehören immer zu zweit. Setz noch eine.';
  if (s.split('o').length === 2) return 'Ein einzelnes Portal führt nirgendwohin. Setz ein zweites.';
  /* Tunnel: jedes zusammenhängende Stück braucht zwei offene Enden */
  const seen = new Set(); for (let i = 0; i < N; i++) if (g[i] === 'T' && !seen.has(i)) {
    let open = 0; const q = [i]; seen.add(i); for (const c of q) for (const d of 'udlr') { const cx = c % W, cy = c / W | 0, x = cx + DIR[d][0], y = cy + DIR[d][1], j = at(x, y); if (!inside(x, y)) continue; if (g[j] === 'T') { if (!seen.has(j)) { seen.add(j); q.push(j); } } else if (!tunnelWall(g, cx, cy, x, y) && (!solid(g[j]) || 'xX'.includes(g[j]))) open++; }
    if (open < 2) return 'Ein Tunnel braucht mindestens zwei Felder und zwei offene Enden.';
  }
  /* Sind die Wände weggesprengt, müssen alle zueinander finden */
  const all = [sp[0]], go = i => { if (!all.includes(i)) all.push(i); };
  for (const c of all) { if (g[c] === 't') { const o = trapTo(G, c); if (o >= 0) go(o); } for (const d of 'udlr') { const cx = c % W, cy = c / W | 0, x = cx + DIR[d][0], y = cy + DIR[d][1], i = at(x, y); if (inside(x, y) && (!solid(g[i]) || 'xXkGe'.includes(g[i])) && !tunnelWall(g, cx, cy, x, y)) go(i); } }
  for (let n = 1; n < 4; n++) if (!all.includes(sp[n])) return 'Von Startplatz ' + (n + 1) + ' kommt man nicht zu den anderen. Öffne einen Weg.';
  return '';
}
/* Eine Map in die nächste Größe bringen: zwei Spalten und zwei Reihen einfügen oder herausnehmen. So bleibt das Säulenmuster heil.
   Probiert alle Stellen durch, zuerst die, an denen am wenigsten verloren geht, und nimmt die erste spielbare Fassung */
const flipRows = r => [...r[0]].map((_, x) => r.map(q => q[x]).join(''));
function cutsOf(rows, grow) {
  const w = rows[0].length, out = [], belt = c => '<>^v'.includes(c), run = (a, b) => (a === 'T' && b === 'T') || (belt(a) && belt(b));
  for (let p = 0; p + 1 < w - (grow ? 1 : 0); p++) {
    let cost = Math.abs(p + (grow ? 2 : 1) - w / 2) * 0.2, bad = false, traps = 0;
    const res = rows.map(r => {
      const a = r[p], b = r[p + 1], l = r[p - 1], n = r[p + 2];
      if (grow) { if ((b === '(' && n === '=') || (b === '=' && n === ')')) bad = true; if (run(b, n)) return r.slice(0, p + 2) + b + b + r.slice(p + 2); const keep = c => WI[c] ? 'x' : '.#x?'.includes(c) ? c : '.'; return r.slice(0, p + 2) + keep(a) + keep(b) + r.slice(p + 2); }
      if (/[(=)]/.test(a + b) || /[1-4]/.test(a + b)) bad = true; if (/[n|u]/.test(a + b)) cost += 4; for (const c of a + b) { if (WI[c] || FI[c]) cost += 6; if (c === 't') { traps++; cost += 2; } if ((c === 'T' || belt(c)) && !(run(a, b) && run(l, a) && run(b, n))) cost += 1.5; }
      return r.slice(0, p) + r.slice(p + 2);
    });
    if (!bad && !(traps % 2)) out.push([cost, res]);
  }
  return out;
}
function stepMap(rows, grow) {
  const all = []; for (const [a, r] of cutsOf(rows, grow)) for (const [b, q] of cutsOf(flipRows(r), grow)) all.push([a + b, flipRows(q)]);
  all.sort((a, b) => a[0] - b[0]);
  for (const [, r] of all) if (!checkMap({ rows: r })) return r;
  return null;
}
function adaptMap(rows, size) { const w = SIZES[size][0]; while (rows && rows[0].length !== w) rows = stepMap(rows, rows[0].length < w); return rows; }
const mapCode = m => ['KB2', m.theme, encodeURIComponent(m.name), m.only || '', m.hand || '', m.rows.join(''), (m.small || []).join(''), (m.large || []).join(''), m.gear ? [m.gear.bombs, m.gear.range, m.gear.spd, +m.gear.kick, m.gear.kind].join('.') : '', m.dry ? 1 : ''].join('~');
function parseMap(code) {
  const a = String(code).trim().split('~'), old = a[0] === 'KB1' && a.length === 4; if (!old && !(a[0] === 'KB2' && a.length >= 8 && a.length <= 10)) return null;
  let name = 'Map'; try { name = decodeURIComponent(a[2]).slice(0, 24) || name; } catch (e) {}
  const only = old ? 'n' : a[3], cut = (s, z) => { const [w, h] = SIZES[z]; return typeof s === 'string' && s.length === w * h && !/[^.#x?ki<>^voTAXhmgGry()nu=|LRUDjsdect1-5BFSKPQbfCEHIJMNOYZ]/.test(s) ? Array.from({ length: h }, (_, y) => s.slice(y * w, y * w + w)) : null; };
  /* only: die Größen, für die es die Map gibt, etwa „n“ oder „kn“. Leer heißt alle */
  if (!/^k?n?g?$/.test(only)) return null; const one = only.length === 1, has = z => !one && (!only || only.includes(z)), rows = cut(old ? a[3] : a[5], one ? only : has('n') ? 'n' : only[0]), small = has('k') ? cut(a[6], 'k') : null, large = has('g') ? cut(a[7], 'g') : null; if (!rows || (has('k') && !small) || (has('g') && !large)) return null;
  /* dry: aus Wänden ohne festgelegtes Extra kommt nichts */
  const m = { name, theme: /^(wiese|eis|fabrik|spuk|vulkan|strand|burg|bahn|all|dschungel|suess|moor)$/.test(a[1]) ? a[1] : 'std', rows, hand: old ? 'n' : a[4].replace(/[^kng]/g, '') }; if (a[8]) { const [b, r, s, k, t] = a[8].split('.'); m.gear = fixGear({ bombs: b, range: r, spd: s, kick: k === '1', kind: t }); } if (a[9] === '1') m.dry = true; return no5(only ? { ...m, only, small, large } : { ...m, small, large });
}

/* ===== Spielstand kompakt fürs Netz (unter 4 KB) ===== */
const b36 = (n, l) => Math.max(0, Math.round(n)).toString(36).padStart(l, '0');
function pack(M) {
  const G = M.G; let f = '', it = '', b = '';
  for (const i in G.flames) f += b36(i, 2) + G.flames[i].s + b36(G.flames[i].t * 60, 1) + G.flames[i].o;
  for (const i in G.items) it += b36(i, 2) + G.items[i];
  for (const o of G.bombs) b += b36((o.x + 2) * 40, 2) + b36((o.y + 2) * 40, 2) + b36(o.fuse * 100, 2) + o.o + b36(o.z * 20, 1) + (o.pierce ? 1 : o.rub ? 2 : 0) + (o.air ? 1 : 0);
  return { g: G.grid.join(''), f, it, b, th: G.theme, tm: +G.time.toFixed(1), t: +G.t.toFixed(2), wh: [W, H], tr: G.tr, dk: +G.dark, sd: G.sd, rv: +G.rev, ev: G.ev, ph: M.phase, pt: +M.pt.toFixed(2), w: M.wins, tg: M.target, wn: M.winner, rn: M.round,
    p: G.players.map(p => [p.c, +p.x.toFixed(2), +p.y.toFixed(2), p.dir, +p.mv, +p.alive, +p.dead.toFixed(1), +p.shield, p.curse > 0 ? p.ct : 0, +(p.inv > 0), p.spd, p.bombs, p.range, Object.keys(ABIL).filter(k => p[ABIL[k]]).join(''), +p.z.toFixed(2), +p.box, +(p.stun > 0)]),
    n: M.slots.map(s => s.name) };
}
function unpack(s) {
  if (Array.isArray(s.wh) && s.wh.every(n => n >= 7 && n <= 21)) setSize(s.wh[0], s.wh[1]);
  const G = { grid: s.g.split(''), flames: {}, items: {}, burn: {}, bombs: [], theme: s.th, time: s.tm, t: s.t || 0, dark: !!s.dk, sd: s.sd, rev: !!s.rv, ev: s.ev || [], tr: s.tr || {} };
  for (let k = 0; k + 5 <= s.f.length; k += 5) G.flames[parseInt(s.f.slice(k, k + 2), 36)] = { s: s.f[k + 2], t: parseInt(s.f[k + 3], 36) / 60, o: +s.f[k + 4] };
  for (let k = 0; k + 3 <= s.it.length; k += 3) G.items[parseInt(s.it.slice(k, k + 2), 36)] = s.it[k + 2];
  for (let k = 0; k + 10 <= s.b.length; k += 10) { const n = (a, l) => parseInt(s.b.slice(k + a, k + a + l), 36) || 0; G.bombs.push({ x: n(0, 2) / 40 - 2, y: n(2, 2) / 40 - 2, fuse: n(4, 2) / 100, o: n(6, 1), z: n(7, 1) / 20, pierce: n(8, 1) === 1, rub: n(8, 1) === 2, air: n(9, 1) ? {} : null }); }
  G.players = s.p.map((a, i) => { const p = { i, c: figOf(a[0]), x: a[1], y: a[2], dir: DIR[a[3]] ? a[3] : 'd', mv: !!a[4], alive: !!a[5], dead: a[6], shield: !!a[7], curse: a[8] ? 1 : 0, ct: a[8], inv: a[9], spd: a[10], bombs: a[11], range: a[12], z: +a[14] || 0, box: !!a[15], stun: a[16] ? 1 : 0 }; for (const k in ABIL) p[ABIL[k]] = String(a[13]).includes(k); return p; });
  return { G, phase: s.ph, pt: s.pt, wins: s.w, target: s.tg, winner: s.wn, round: s.rn, slots: s.p.map((a, i) => ({ c: figOf(a[0]), name: String((s.n || [])[i] || '').slice(0, 14) })) };
}
