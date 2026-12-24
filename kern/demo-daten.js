/* Erfundene Namen und einfache Beispielaufgaben, nur zum Ausprobieren. Die echten Aufgaben kommen aus KN_Aufgaben. */
const z = n => String(n).replace('.', '{,}'), M = s => `\\(${s}\\)`;
const geld = m => { const n = +m.toFixed(2); return `${M(z(Number.isInteger(n) ? n : n.toFixed(2)))} €`; };
// erste Option ist richtig, danach falsche; mehrfach: Anzahl richtiger Optionen am Anfang
const A = (gruppe, frage, optionen, weg, ru = "", mehrfach = 1) => ({ gruppe, frage, optionen: [...new Set(optionen)], weg, ru, mehrfach });
const zahl = (r, ...f) => [r, ...f].map(n => M(z(n)));
const euro = (r, ...f) => [r, ...f].map(geld);
const br = (a, b) => M(`\\frac{${a}}{${b}}`);

const POOL = {
  Grundrechenarten: {
    A: [[27, 45, 12, 72, 144], [38, 56, 14, 84, 168]].flatMap(([a, b, d, p, q]) => [
      A('Addieren', `Berechne ${M(`${a} + ${b}`)}.`, zahl(a + b, a + b - 10, a + b + 10, a + b + 1, b - a), `${M(`${a} + ${b} = ${a + b}`)}`, `Вычисли ${M(`${a} + ${b}`)}.`),
      A('Subtrahieren', `Berechne ${M(`${p} - ${a}`)}.`, zahl(p - a, p - a + 10, p - a - 10, p + a, p - a + 1), `${M(`${p} - ${a} = ${p - a}`)}`, `Вычисли ${M(`${p} - ${a}`)}.`),
      A('Multiplizieren', `Berechne ${M(`${d} \\cdot 6`)}.`, zahl(d * 6, d * 6 + 6, d * 6 - 6, d + 6, d * 5 - 1), `${M(`${d} \\cdot 6 = ${d * 6}`)}`, `Вычисли ${M(`${d} \\cdot 6`)}.`),
      A('Dividieren', `Berechne ${M(`${q} : ${d}`)}.`, zahl(12, 11, 13, 14, 10), `${M(`${q} : ${d} = 12`)}`, `Вычисли ${M(`${q} : ${d}`)}.`),
      A('Runden', `Runde ${M(`${a}${b}`)} auf Hunderter.`, zahl(Math.round((a * 100 + b) / 100) * 100, a * 100 + (b < 50 ? 100 : 0), a * 100 + 50, Math.round((a * 100 + b) / 10) * 10, (a + 2) * 100), `Die Zehnerstelle entscheidet: ${M(`${a}${b} \\approx ${Math.round((a * 100 + b) / 100) * 100}`)}`),
      A('Negative Zahlen', `Berechne ${M(`${d} - ${a}`)}.`, zahl(d - a, a - d, -(a + d), d + a, d - a - 1), `${M(`${d} - ${a} = ${d - a}`)}`),
      A('Dezimalzahlen', `Berechne ${M(`${z(d / 10)} + ${z(2.5)}`)}.`, zahl((d + 25) / 10, (d + 15) / 10, (d + 35) / 10, (d + 26) / 10, (d + 5) / 10), `${M(`${z(d / 10)} + 2{,}5 = ${z((d + 25) / 10)}`)}`),
      A('Zehnerpotenzen', `Berechne ${M(`${z(d / 10)} \\cdot 100`)}.`, zahl(d * 10, d, d * 100, d / 10, d * 1000), `Komma um zwei Stellen nach rechts: ${M(`${d * 10}`)}`)]),
    B: [[8, 3, 6], [9, 4, 5]].flatMap(([a, b, c]) => [
      A('Punkt vor Strich', `Berechne ${M(`${a} + ${b} \\cdot ${c}`)}.`, zahl(a + b * c, (a + b) * c, a * b + c, a + b + c, a + b * c + 2), `Zuerst ${M(`${b} \\cdot ${c} = ${b * c}`)}, dann ${M(`${a} + ${b * c} = ${a + b * c}`)}`),
      A('Klammern', `Berechne ${M(`(${a} + ${b}) \\cdot ${c}`)}.`, zahl((a + b) * c, a + b * c, a * c + b, a + b + c, (a + b) * c - c), `${M(`${a + b} \\cdot ${c} = ${(a + b) * c}`)}`),
      A('Einkauf', `${c} Hefte kosten je ${geld(b)}. Bezahlt wird mit ${geld(50)}. Wie viel Rückgeld gibt es?`, euro(50 - b * c, b * c, 50 - b, 50 - c, 50 + b * c), `${M(`50 - ${c} \\cdot ${b} = ${50 - b * c}`)}`),
      A('Aufteilen', `${M(a * 12)} Flaschen kommen in Kisten zu je ${M(12)} Flaschen. Wie viele Kisten werden voll?`, zahl(a, a + 1, a - 1, a * 2, 12), `${M(`${a * 12} : 12 = ${a}`)}`),
      A('Summe', `Ein Betrieb verkauft an drei Tagen ${M(a * 10)}, ${M(b * 10)} und ${M(c * 10)} Stück. Wie viele Stück sind das insgesamt?`, zahl((a + b + c) * 10, (a + b) * 10, (b + c) * 10, (a + b + c) * 10 + 10, (a + b + c) * 100), `${M(`${a * 10} + ${b * 10} + ${c * 10} = ${(a + b + c) * 10}`)}`),
      A('Kontostand', `Auf dem Konto sind ${geld(a * 10)}. Es werden ${geld(a * 10 + c * 10)} abgebucht. Wie hoch ist der neue Kontostand?`, euro(-c * 10, c * 10, a * 10, -(a * 10), 0), `${M(`${a * 10} - ${a * 10 + c * 10} = ${-c * 10}`)}`)]),
    C: [[4, 25, 60], [6, 15, 70]].flatMap(([n, p, k]) => [
      A('Gewinn', `Ein Stand verkauft ${M(n * 10)} Kuchen zu je ${geld(p)}. Die Kosten betragen ${geld(k * 5)}. Wie hoch ist der Gewinn?`, euro(n * 10 * p - k * 5, n * 10 * p, n * 10 * p + k * 5, k * 5, n * p - k), `Einnahmen ${M(`${n * 10} \\cdot ${p} = ${n * 10 * p}`)}, abzüglich Kosten: ${M(n * 10 * p - k * 5)}`),
      A('Vergleich', `Tarif 1 kostet ${geld(p)} im Monat. Tarif 2 kostet ${geld(p - 5)} im Monat und einmalig ${geld(30)}. Wie viel spart Tarif 2 in ${M(12)} Monaten?`, euro(30, 60, 5, 90, 0), `Ersparnis ${M('12 \\cdot 5 = 60')}, abzüglich einmalig ${M('30')}: ${M('30')}`),
      A('Arbeitszeit', `Eine Aushilfe arbeitet ${M(n)} Tage je ${M(5)} Stunden für ${geld(p)} pro Stunde. ${geld(k)} werden abgezogen. Wie viel wird ausgezahlt?`, euro(n * 5 * p - k, n * 5 * p, n * 5 * p + k, 5 * p - k, n * p - k), `${M(`${n} \\cdot 5 \\cdot ${p} - ${k} = ${n * 5 * p - k}`)}`),
      A('Durchschnitt', `In drei Wochen werden ${M(k)}, ${M(k + 10)} und ${M(k + 20)} Pakete verschickt. Wie viele Pakete sind das im Durchschnitt pro Woche?`, zahl(k + 10, k, k + 20, 3 * k + 30, k + 15), `${M(`${3 * k + 30} : 3 = ${k + 10}`)}`),
      A('Lager', `Im Lager sind ${M(k * 10)} Teile. Täglich werden ${M(n * 10)} Teile entnommen. Wie viele Teile sind nach ${M(5)} Tagen übrig?`, zahl(k * 10 - n * 50, n * 50, k * 10 - n * 10, k * 10 + n * 50, k * 10 - 5), `${M(`${k * 10} - 5 \\cdot ${n * 10} = ${k * 10 - n * 50}`)}`),
      A('Kosten teilen', `${M(n)} Personen mieten einen Bus für ${geld(n * p)} und zahlen zusammen ${geld(n * 5)} für Getränke. Wie viel zahlt jede Person?`, euro(p + 5, p, 5, n * p + n * 5, p + 10), `${M(`(${n * p} + ${n * 5}) : ${n} = ${p + 5}`)}`)]),
  },
  Bruchrechnung: {
    A: [[1, 2, 3], [2, 3, 7]].flatMap(([a, c, n]) => [
      A('Gleichnamig addieren', `Berechne ${br(1, n * 2)}${M('+')}${br(1, n * 2)}. Ungekürzte Ergebnisse zählen auch.`, [br(1, n), br(2, n * 2), br(2, n * 4), br(1, n * 4), br(1, n * n * 4)], `${br(1, n * 2)}${M('+')}${br(1, n * 2)}${M('=')}${br(2, n * 2)}${M('=')}${br(1, n)}`, '', 2),
      A('Gleichnamig subtrahieren', `Berechne ${br(n + 2, 11)}${M('-')}${br(a, 11)}.`, [br(n + 2 - a, 11), br(n + 2 + a, 11), br(n + 2 - a, 22), br(a, 11), br(n + 3, 11)].filter((x, i, l) => l.indexOf(x) === i), `Nenner bleibt, Zähler subtrahieren: ${br(n + 2 - a, 11)}`),
      A('Multiplizieren', `Berechne ${br(1, c + 2)}${M('\\cdot')}${br(1, n)}.`, [br(1, (c + 2) * n), br(2, (c + 2) * n), br(1, c + 2 + n), br(2, c + 2 + n), br(n, c + 2)], `Zähler mal Zähler, Nenner mal Nenner: ${br(1, (c + 2) * n)}`),
      A('Kürzen', `Kürze ${br(5 * a, 5 * n)} vollständig.`, [br(a, n), br(5 * a, n), br(a, 5 * n), br(n, a), br(a + 1, n)], `Zähler und Nenner durch ${M(5)}: ${br(a, n)}`),
      A('Erweitern', `Erweitere ${br(a, n)} mit ${M(4)}.`, [br(4 * a, 4 * n), br(4 * a, n), br(a, 4 * n), br(a + 4, n + 4), br(5 * a, 4 * n)], `${br(4 * a, 4 * n)}`),
      A('Bruchteil', `Wie viel ist ${br(1, n)} von ${M(n * 12)}?`, zahl(12, 24, n, n * 12 - n, 13), `${M(`${n * 12} : ${n} = 12`)}`),
      A('Dezimalbruch', a === 1 ? `Schreibe ${br(1, 2)} als Dezimalzahl.` : `Schreibe ${br(1, 4)} als Dezimalzahl.`, a === 1 ? zahl(0.5, 1.2, 0.2, 2, 0.12) : zahl(0.25, 0.4, 1.4, 0.14, 4), a === 1 ? M('1 : 2 = 0{,}5') : M('1 : 4 = 0{,}25')),
      A('Dividieren', `Berechne ${br(1, n)}${M(': 2')}.`, [br(1, n * 2), br(2, n), br(1, n + 2), br(n, 2), br(2, n * 2)], `Mit dem Kehrwert multiplizieren: ${br(1, n * 2)}`)]),
    B: [
      A('Ungleichnamig addieren', `Berechne ${br(1, 2)}${M('+')}${br(1, 3)}.`, [br(5, 6), br(2, 5), br(1, 6), br(1, 5), br(5, 12)], `${br(3, 6)}${M('+')}${br(2, 6)}${M('=')}${br(5, 6)}`),
      A('Ungleichnamig addieren', `Berechne ${br(1, 4)}${M('+')}${br(2, 3)}.`, [br(11, 12), br(3, 7), br(3, 12), br(2, 12), br(11, 7)], `${br(3, 12)}${M('+')}${br(8, 12)}${M('=')}${br(11, 12)}`),
      A('Ungleichnamig subtrahieren', `Berechne ${br(3, 4)}${M('-')}${br(1, 3)}.`, [br(5, 12), br(2, 1), br(2, 12), br(5, 7), br(13, 12)], `${br(9, 12)}${M('-')}${br(4, 12)}${M('=')}${br(5, 12)}`),
      A('Ungleichnamig subtrahieren', `Berechne ${br(4, 5)}${M('-')}${br(1, 2)}.`, [br(3, 10), br(3, 3), br(3, 7), br(13, 10), br(1, 10)], `${br(8, 10)}${M('-')}${br(5, 10)}${M('=')}${br(3, 10)}`),
      A('Gemischte Zahl', `Schreibe ${M('2')}${br(3, 4)} als einen Bruch.`, [br(11, 4), br(5, 4), br(6, 4), br(9, 4), br(11, 8)], `${M('2 \\cdot 4 + 3 = 11')}, also ${br(11, 4)}`),
      A('Gemischte Zahl', `Schreibe ${M('3')}${br(2, 5)} als einen Bruch.`, [br(17, 5), br(5, 5), br(6, 5), br(11, 5), br(17, 10)], `${M('3 \\cdot 5 + 2 = 17')}, also ${br(17, 5)}`),
      A('Bruch durch Bruch', `Berechne ${br(2, 3)}${M(':')}${br(4, 5)}.`, [br(5, 6), br(8, 15), br(6, 5), br(6, 8), br(2, 15)], `${br(2, 3)}${M('\\cdot')}${br(5, 4)}${M('=')}${br(10, 12)}${M('=')}${br(5, 6)}`),
      A('Bruch durch Bruch', `Berechne ${br(3, 4)}${M(':')}${br(2, 5)}.`, [br(15, 8), br(3, 10), br(8, 15), br(5, 9), br(15, 4)], `${br(3, 4)}${M('\\cdot')}${br(5, 2)}${M('=')}${br(15, 8)}`),
      A('Fehlender Anteil', `Ein Tank fasst ${M(60)} Liter und ist zu ${br(3, 4)} gefüllt. Wie viele Liter fehlen?`, zahl(15, 45, 20, 12, 80), `${br(1, 4)} von ${M(60)}: ${M('60 : 4 = 15')}`),
      A('Fehlender Anteil', `Ein Tank fasst ${M(80)} Liter und ist zu ${br(3, 5)} gefüllt. Wie viele Liter fehlen?`, zahl(32, 48, 16, 20, 27), `${br(2, 5)} von ${M(80)}: ${M('80 : 5 \\cdot 2 = 32')}`),
      A('Vergleichen', 'Welcher Bruch ist am größten?', [br(3, 4), br(2, 3), br(5, 8), br(3, 5), br(1, 2)], `Als Dezimalzahl vergleichen: ${M('3 : 4 = 0{,}75')}`),
      A('Vergleichen', 'Welcher Bruch ist am kleinsten?', [br(2, 5), br(1, 2), br(3, 7), br(4, 9), br(5, 8)], `Als Dezimalzahl vergleichen: ${M('2 : 5 = 0{,}4')}`)],
    C: [
      A('Vom Rest', `Von ${M(120)} m Kabel wird erst ${br(1, 3)} verbraucht, danach ${br(1, 4)} vom Rest. Wie viele Meter bleiben?`, zahl(60, 50, 70, 20, 80), `${M('120 - 40 = 80')}, dann ${M('80 - 20 = 60')}`),
      A('Vom Rest', `Von ${M(240)} m Kabel wird erst ${br(1, 3)} verbraucht, danach ${br(1, 4)} vom Rest. Wie viele Meter bleiben?`, zahl(120, 100, 140, 40, 160), `${M('240 - 80 = 160')}, dann ${M('160 - 40 = 120')}`),
      A('Rückwärts', `${br(2, 5)} einer Strecke sind ${M(18)} km. Wie viele Kilometer hat die ganze Strecke?`, zahl(45, 7.2, 36, 90, 27), `${M('18 : 2 \\cdot 5 = 45')}`),
      A('Rückwärts', `${br(3, 4)} einer Strecke sind ${M(36)} km. Wie viele Kilometer hat die ganze Strecke?`, zahl(48, 27, 108, 45, 72), `${M('36 : 3 \\cdot 4 = 48')}`),
      A('Klammern', `Berechne ${M('\\left(\\frac{1}{2} + \\frac{1}{4}\\right) \\cdot \\frac{2}{3}')}.`, [br(1, 2), br(2, 3), br(3, 4), br(1, 4), br(9, 8)], `${br(3, 4)}${M('\\cdot')}${br(2, 3)}${M('=')}${br(6, 12)}${M('=')}${br(1, 2)}`),
      A('Klammern', `Berechne ${M('\\left(\\frac{3}{4} - \\frac{1}{2}\\right) \\cdot \\frac{4}{5}')}.`, [br(1, 5), br(7, 20), br(1, 4), br(2, 5), br(3, 5)], `${br(1, 4)}${M('\\cdot')}${br(4, 5)}${M('=')}${br(4, 20)}${M('=')}${br(1, 5)}`),
      A('Zusammen arbeiten', `Eine Pumpe füllt ein Becken in ${M(3)} Stunden, eine zweite in ${M(6)} Stunden. Wie viele Stunden brauchen beide zusammen?`, zahl(2, 9, 4.5, 1, 4), `Pro Stunde ${br(1, 3)}${M('+')}${br(1, 6)}${M('=')}${br(1, 2)}, also ${M(2)} Stunden`),
      A('Zusammen arbeiten', `Eine Pumpe füllt ein Becken in ${M(4)} Stunden, eine zweite in ${M(12)} Stunden. Wie viele Stunden brauchen beide zusammen?`, zahl(3, 16, 8, 4, 6), `Pro Stunde ${br(1, 4)}${M('+')}${br(1, 12)}${M('=')}${br(1, 3)}, also ${M(3)} Stunden`),
      A('Mischung', `Eine Farbe besteht aus ${M(2)} Teilen Blau und ${M(3)} Teilen Weiß. Wie viele Liter Blau sind in ${M(20)} Litern?`, zahl(8, 12, 10, 4, 6), `${br(2, 5)} von ${M(20)}: ${M('20 : 5 \\cdot 2 = 8')}`),
      A('Mischung', `Eine Farbe besteht aus ${M(3)} Teilen Rot und ${M(5)} Teilen Weiß. Wie viele Liter Rot sind in ${M(40)} Litern?`, zahl(15, 25, 24, 8, 5), `${br(3, 8)} von ${M(40)}: ${M('40 : 8 \\cdot 3 = 15')}`),
      A('Punkt vor Strich', `Berechne ${br(1, 2)}${M('+')}${br(2, 3)}${M(':')}${br(4, 9)}.`, [M(2), br(21, 8), br(3, 2), br(43, 54), M(1)], `Zuerst teilen: ${br(2, 3)}${M('\\cdot')}${br(9, 4)}${M('=')}${br(3, 2)}, dann ${br(1, 2)} dazu: ${M(2)}`),
      A('Punkt vor Strich', `Berechne ${br(3, 4)}${M('+')}${br(1, 2)}${M(':')}${br(2, 3)}.`, [br(3, 2), br(15, 8), br(3, 4), br(13, 12), br(5, 4)], `Zuerst teilen: ${br(1, 2)}${M('\\cdot')}${br(3, 2)}${M('=')}${br(3, 4)}, dann ${br(3, 4)} dazu: ${br(3, 2)}`)],
  },
  Prozentrechnung: {
    A: [[20, 250], [30, 400]].flatMap(([p, g]) => [
      A('Prozentwert', `Wie viel sind ${M(`${p}\\,\\%`)} von ${geld(g)}?`, euro(g * p / 100, g * p / 100 + 10, g - g * p / 100, p, g * p / 1000), `${M(`${g} \\cdot ${z(p / 100)} = ${g * p / 100}`)}`, `Сколько составляют ${M(`${p}\\,\\%`)} от ${geld(g)}?`),
      A('Zehn Prozent', `Wie viel sind ${M('10\\,\\%')} von ${geld(g)}?`, euro(g / 10, g / 100, g / 5, 10, g - 10), `${M(`${g} : 10 = ${g / 10}`)}`, `Сколько составляют ${M('10\\,\\%')} от ${geld(g)}?`),
      A('Hälfte', `Wie viel sind ${M('50\\,\\%')} von ${geld(g)}?`, euro(g / 2, g / 4, 50, g / 5, g - 50), `${M(`${g} : 2 = ${g / 2}`)}`),
      A('Bruch in Prozent', p === 20 ? `Schreibe ${br(1, 4)} in Prozent.` : `Schreibe ${br(3, 4)} in Prozent.`, (p === 20 ? [25, 14, 40, 4, 20] : [75, 34, 43, 25, 80]).map(n => M(`${n}\\,\\%`)), p === 20 ? M('1 : 4 = 0{,}25 = 25\\,\\%') : M('3 : 4 = 0{,}75 = 75\\,\\%')),
      A('Prozent in Dezimal', `Schreibe ${M(`${p / 10}\\,\\%`)} als Dezimalzahl.`, zahl(p / 1000, p / 100, p / 10, p, p / 10000), `${M(`${p / 10} : 100 = ${z(p / 1000)}`)}`),
      A('Prozentsatz', `Wie viel Prozent sind ${geld(g / 10)} von ${geld(g)}?`, [10, 1, g / 10, 90, 100].map(n => M(`${n}\\,\\%`)), `${M(`${g / 10} : ${g} = 0{,}1 = 10\\,\\%`)}`),
      A('Rest', `${M(`${p}\\,\\%`)} einer Klasse fehlen. Wie viel Prozent sind da?`, [100 - p, p, 100, 100 - p - 10, 100 + p].map(n => M(`${n}\\,\\%`)), `${M(`100\\,\\% - ${p}\\,\\% = ${100 - p}\\,\\%`)}`),
      A('Ein Prozent', `Wie viel ist ${M('1\\,\\%')} von ${geld(g)}?`, euro(g / 100, g / 10, 1, g / 1000, g - 1), `${M(`${g} : 100 = ${z(g / 100)}`)}`)]),
    B: [[20, 80], [25, 160]].flatMap(([p, g]) => [
      A('Rabatt', `Eine Jacke kostet ${geld(g)}. Sie wird um ${M(`${p}\\,\\%`)} reduziert. Wie hoch ist der neue Preis?`, euro(g - g * p / 100, g * p / 100, g + g * p / 100, g - p, g - g * p / 200), `${M(`${g} - ${g * p / 100} = ${g - g * p / 100}`)}`),
      A('Erhöhung', `Ein Lohn von ${geld(g * 10)} steigt um ${M('5\\,\\%')}. Wie hoch ist der neue Lohn?`, euro(g * 10.5, g * 10 + 5, g * 9.5, g * 0.5, g * 11), `${M(`${g * 10} \\cdot 1{,}05 = ${g * 10.5}`)}`),
      A('Grundwert', `${M(`${p}\\,\\%`)} eines Betrags sind ${geld(g * p / 100)}. Wie hoch ist der ganze Betrag?`, euro(g, g * p / 50, g / 2, g + p, g * 2), `${M(`${g * p / 100} : ${z(p / 100)} = ${g}`)}`),
      A('Prozentsatz', `Von ${M(g)} Teilen sind ${M(g / 4)} defekt. Wie viel Prozent sind das?`, [25, 20, 4, 75, 40].map(n => M(`${n}\\,\\%`)), `${M(`${g / 4} : ${g} = 0{,}25 = 25\\,\\%`)}`),
      A('Skonto', `Eine Rechnung über ${geld(g * 10)} wird mit ${M('2\\,\\%')} Skonto bezahlt. Wie viel wird überwiesen?`, euro(g * 9.8, g * 0.2, g * 10.2, g * 8, g * 10 - 2), `${M(`${g * 10} \\cdot 0{,}98 = ${g * 9.8}`)}`),
      A('Umsatzsteuer', `Ein Artikel kostet netto ${geld(g * 5)}. Dazu kommen ${M('19\\,\\%')} Umsatzsteuer. Wie hoch ist der Bruttopreis?`, euro(g * 5.95, g * 0.95, g * 5 + 19, g * 4.05, g * 6), `${M(`${g * 5} \\cdot 1{,}19 = ${g * 5.95}`)}`)]),
    C: [[200], [400]].flatMap(([g]) => [
      A('Zwei Schritte', `Ein Preis von ${geld(g)} steigt erst um ${M('10\\,\\%')} und sinkt dann um ${M('10\\,\\%')}. Wie hoch ist er danach?`, euro(g * 0.99, g, g * 1.01, g * 0.9, g * 1.1), `${M(`${g} \\cdot 1{,}1 \\cdot 0{,}9 = ${g * 0.99}`)}`),
      A('Rückwärts', `Nach ${M('20\\,\\%')} Rabatt kostet ein Gerät ${geld(g * 0.8)}. Wie hoch war der alte Preis?`, euro(g, g * 0.96, g * 0.64, g * 1.2, g * 0.8 + 20), `${M(`${g * 0.8} : 0{,}8 = ${g}`)}`),
      A('Brutto in Netto', `Ein Artikel kostet brutto ${geld(g * 1.19)} (${M('19\\,\\%')} Umsatzsteuer). Wie hoch ist der Nettopreis?`, euro(g, g * 0.81, g * 1.19 - 19, g * 0.19, g * 1.1), `${M(`${z(g * 1.19)} : 1{,}19 = ${g}`)}`),
      A('Angebote', `Angebot 1: ${geld(g)} mit ${M('15\\,\\%')} Rabatt. Angebot 2: ${geld(g)} mit ${geld(20)} Nachlass. Wie viel ist Angebot 1 günstiger?`, euro(g * 0.15 - 20, g * 0.15, 20, g * 0.85, 5), `${M(`${g * 0.15} - 20 = ${g * 0.15 - 20}`)}`),
      A('Veränderung', `Ein Umsatz steigt von ${geld(g)} auf ${geld(g * 1.25)}. Um wie viel Prozent ist er gestiegen?`, [25, 20, 125, 50, 75].map(n => M(`${n}\\,\\%`)), `${M(`${g * 0.25} : ${g} = 0{,}25 = 25\\,\\%`)}`),
      A('Rabatt und Skonto', `Auf ${geld(g)} gibt es ${M('10\\,\\%')} Rabatt, danach ${M('2\\,\\%')} Skonto. Wie viel wird bezahlt?`, euro(g * 0.882, g * 0.88, g * 0.9, g * 0.98, g * 0.12), `${M(`${g} \\cdot 0{,}9 \\cdot 0{,}98 = ${z(+(g * 0.882).toFixed(2))}`)}`)]),
  },
};
const KLASSEN = { 'Demo 1': ['Ali K.', 'Ben R.', 'Emma T.', 'Jonas W.', 'Lena M.', 'Mia S.', 'Noah B.', 'Sofia P.'], 'Demo 2': ['Clara F.', 'Elif D.', 'Finn H.', 'Paul Z.'] };

export function demoAufgaben() {
  const v = [];
  for (const [plan, ns] of Object.entries(POOL)) for (const [niveau, l] of Object.entries(ns)) l.forEach((a, i) => v.push({
    Title: `DEMO-${plan.slice(0, 2).toUpperCase()}-${niveau}-${i + 1}`, Plan: plan, Niveau: niveau, Gruppe: a.gruppe, Frage: a.frage,
    ...Object.fromEntries(a.optionen.map((o, j) => ['Option' + (j + 1), o])), Richtig: Array.from({ length: a.mehrfach }, (_, j) => j + 1).join(';'),
    Loesungsweg: a.weg, Aktiv: true, FrageRU: a.ru }));
  return v;
}
export async function demoFuellen(sp) {
  sp.leeren();
  const farbe = { Grundrechenarten: '#3274B5', Bruchrechnung: '#98FAEA', Prozentrechnung: '#A4F76A' };
  for (const [plan, ns] of Object.entries(POOL)) for (const n of Object.keys(ns)) await sp.neu('KN_Config', { Title: `${plan} ${n}`, Plan: plan, Niveau: n, AnzahlFragen: n === 'A' ? 8 : 6, Bestehensgrenze: n === 'A' ? 50 : 75, Zusammensetzung: n === 'B' ? '{"*A":3}' : null, Farbe: farbe[plan], Aktiv: true });
  for (const a of demoAufgaben()) await sp.neu('KN_Aufgaben', a);
  const tag = d => new Date(sp.jetzt() + d * 864e5).toISOString();
  await sp.neu('KN_Phasen', { Title: 'Demo', Von: tag(-30), Bis: tag(365), Minuten: 20 });
  const id = {};
  for (const [k, ns] of Object.entries(KLASSEN)) for (const n of ns) id[n] = (await sp.neu('KN_Schueler', { Title: n, Klasse: k, Aktiv: true })).id;
  // Vorgeschichte, damit die Niveau-Sperre sofort zu sehen ist
  for (const [name, niveau, richtig, gesamt, best, code] of [['Ali K.', 'B', 3, 6, false, 'DEM-AAA'], ['Lena M.', 'A', 7, 8, true, 'DEM-BBB'], ['Mia S.', 'C', 6, 6, true, 'DEM-CCC']])
    await sp.neu('KN_Ergebnisse', { Title: code, SchuelerId: id[name], Anzeigename: name, Klasse: 'Demo 1', Plan: 'Prozentrechnung', Niveau: niveau, Start: tag(-7), Abgabe: tag(-6.99), AnzahlRichtig: richtig, AnzahlGesamt: gesamt, Prozent: Math.round(richtig / gesamt * 100), Bestanden: best, Gewertet: true, Bemerkung: 'Demo', LobbyId: '' });
}
