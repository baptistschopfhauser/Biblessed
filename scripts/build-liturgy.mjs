// Builds constants/liturgy.json: the Gospel of every day of the Roman lectionary, and the saints of the General Roman Calendar.
// Sources (citations and names only, no Bible text):
//   - Lectionary tables by Felix Just, S.J.: https://catholic-resources.org/Lectionary/1998USL.htm (pages listed in PAGES)
//   - Liturgical Calendar API (Apache-2.0): https://github.com/Liturgical-Calendar/LiturgicalCalendarAPI, jsondata/sourcedata/rite/roman/missals
// Usage: download those files into one folder, then `node scripts/build-liturgy.mjs <folder>`.
import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2];
if (!dir) throw new Error('usage: node scripts/build-liturgy.mjs <folder with the downloaded sources>');
const PAGES = ['1998USL-Advent', '1998USL-Christmas', '1998USL-Lent', '1998USL-Easter', '1998USL-OrdinaryA', '1998USL-OrdinaryB',
  '1998USL-OrdinaryC', '1998USL-Solemnities', '2002USL-Weekdays-AdventChristmas', '2002USL-Weekdays-Lent', '2002USL-Weekdays-Easter',
  '2002USL-Weekdays-OT-I', '2002USL-Weekdays-OT-II', '2002USL-Sanctoral'];

const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n))
  .replace(/&mdash;/g, '—').replace(/&ndash;/g, '–').replace(/&rsquo;/g, '’').replace(/&ldquo;|&rdquo;/g, '"').replace(/&[a-z]+;/g, '');
const cell = (c) => decode(c.replace(/<br\s*\/?>/gi, ' / ').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
function rows(page) {
  const html = fs.readFileSync(path.join(dir, `${page}.html`), 'latin1');
  return [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((m) => [...m[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => cell(c[1])));
}

// "Matt 4:12-23 or 4:12-17" / "John 4:5-42 – Samaritan Woman / or …" / "Luke 2:22-40 / (#…)" → the first (full) reading.
const BOOK = { Matt: 'MAT', Mark: 'MAR', Luke: 'LUK', John: 'JOH' };
function gospel(s) {
  const first = s.replace(/^opt(ional)?:\s*/i, '').split(/\s+\/\s+|\s+or\s+|\s+–\s+|\s+\(/)[0].replace(/\s+\(new\)$/, '').trim();
  const m = first.match(/^(Matt|Mark|Luke|John) (\d.*)$/);
  if (!m) throw new Error(`not a Gospel citation: "${s}"`);
  return `${BOOK[m[1]]} ${m[2].replace(/—/g, '-').replace(/\s+/g, '')}`;
}
const cycleOf = (name) => name.match(/[-–]\s*([ABC])\b(?!C)/)?.[1];
const DOW = { Mon: 1, Tues: 2, Wed: 3, Thurs: 4, Fri: 5, Sat: 6, Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6 };

const temporal = {}; // key → citation, or {A,B,C} → citation
function put(key, value, cycle) {
  if (!cycle) {
    if (temporal[key] && temporal[key] !== value) throw new Error(`${key}: ${temporal[key]} vs ${value}`);
    temporal[key] = value;
  } else (temporal[key] ??= {})[cycle] = value;
}

// Sundays and feasts of the Lord, keyed by the lectionary number of the Ordo Lectionum Missae.
for (const page of PAGES.filter((p) => p.startsWith('1998'))) {
  for (const r of rows(page)) {
    const n = parseInt(r[1]);
    if (!(n >= 1 && n <= 172) || r.length < 8 || r[7] === '.') continue;
    if ([13, 14, 15, 37, 62].includes(n)) continue; // Christmas vigil/night/dawn, palm procession, Pentecost vigil
    const name = r[2], g = r[7], c = 'ABC'[(n - 1) % 3];
    if (n <= 12) put(`Adv${Math.floor((n - 1) / 3) + 1}`, gospel(g), c);
    else if (n === 16) put('Christmas', gospel(g));
    else if (n === 17) put('HolyFamily', gospel(g), cycleOf(name) ?? 'A');
    else if (n === 18) put('MaryMother', gospel(g));
    else if (n === 19) put('Christmas2', gospel(g));
    else if (n === 20) put('Epiphany', gospel(g));
    else if (n === 21) put('Baptism', gospel(g), cycleOf(name) ?? 'A');
    else if (n <= 36) put(`Lent${Math.floor((n - 22) / 3) + 1}`, gospel(g), 'ABC'[(n - 22) % 3]);
    else if (n === 38) for (const [, cy, ref] of g.matchAll(/([ABC]): ([^/]+)/g)) put('Palm', gospel(ref), cy);
    else if (n === 39) put('HolyThu', gospel(g));
    else if (n === 40) put('GoodFri', gospel(g));
    else if (n === 41) for (const [, cy, ref] of g.matchAll(/([ABC])\) ([^/]+)/g)) put('HolySat', gospel(ref), cy);
    else if (n === 42) put('Easter', gospel(g));
    else if (n <= 57) put(`Easter${Math.floor((n - 43) / 3) + 2}`, gospel(g), 'ABC'[(n - 43) % 3]);
    else if (n === 58) put('Ascension', gospel(g), cycleOf(name));
    else if (n <= 61) put('Easter7', gospel(g), 'ABC'[n - 59]);
    else if (n === 63 && !temporal.Pentecost) put('Pentecost', gospel(g)); // Year A reading; B and C only add optional ones
    else if (n >= 64 && n <= 162) put(`OT${Math.floor((n - 64) / 3) + 2}`, gospel(g), 'ABC'[(n - 64) % 3]);
    else if (n >= 164) put(['Trinity', 'CorpusChristi', 'SacredHeart'][Math.floor((n - 164) / 3)], gospel(g), 'ABC'[(n - 164) % 3]);
  }
}

// Weekdays.
const ord = (s) => parseInt(s);
for (const page of ['2002USL-Weekdays-AdventChristmas', '2002USL-Weekdays-Lent', '2002USL-Weekdays-Easter']) {
  for (const r of rows(page)) {
    if (r.length < 4) continue;
    const name = r[2], g = r[r.length - 1];
    let m;
    if ((m = name.match(/^(\d)\w\w Week of Advent – (\w+)$/))) put(`Adv${ord(m[1])}-${DOW[m[2]]}`, gospel(g));
    else if ((m = name.match(/^December (\d\d)/))) put(`Dec${m[1]}`, gospel(g));
    else if (name === 'Ash Wednesday') put('AshWed', gospel(g));
    else if ((m = name.match(/^(\w+) after Ash Wed\./))) put(`AfterAsh-${DOW[m[1]]}`, gospel(g));
    else if ((m = name.match(/^(\d)\w\w Week of Lent – (Mon|Tues|Wed|Thurs|Fri|Sat)\b/))) put(`Lent${ord(m[1])}-${DOW[m[2]]}`, gospel(g));
    else if ((m = name.match(/^Holy Week – (Mon|Tues|Wed)$/))) put(`HolyWeek-${DOW[m[1]]}`, gospel(g));
    else if ((m = name.match(/^Octave of Easter - (\w+)$/))) put(`EasterOct-${DOW[m[1]]}`, gospel(g));
    else if ((m = name.match(/^(\d)\w\w Week of Easter - (\w+)/))) put(`Easter${ord(m[1])}-${DOW[m[2]]}`, gospel(g));
  }
}
// Christmas weekdays: Dec 29-31 and Jan 2-5 by date; the six weekdays after Epiphany in order.
for (const r of rows('2002USL-Weekdays-AdventChristmas').filter((r) => r.length === 6 && r[5] !== '.')) {
  let m;
  if ((m = r[1].match(/^\[?(Dec|Jan)\. (\d+)\]? (–|\(|$)/)) && ['Dec29', 'Dec30', 'Dec31', 'Jan2', 'Jan3', 'Jan4', 'Jan5'].includes(m[1] + m[2]))
    put(`${m[1]}${m[2].padStart(2, '0')}`, gospel(r[5]));
  else if ((m = r[1].match(/^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday) after Epiphany/))) put(`AfterEpi-${DOW[m[1]]}`, gospel(r[5]));
}
for (const page of ['2002USL-Weekdays-OT-I', '2002USL-Weekdays-OT-II'])
  for (const r of rows(page)) {
    const m = r[1]?.match(/^Week (\d+) - (\w+)/);
    if (m) put(`OT${m[1]}-${DOW[m[2]]}`, gospel(r[5]));
  }

// Feasts and solemnities of the saints (memorials keep the weekday Gospel).
const MONTH = { Jan: 1, Feb: 2, March: 3, April: 4, May: 5, June: 6, July: 7, Aug: 8, Sept: 9, Oct: 10, Nov: 11, Dec: 12 };
const sanctoral = {};
for (const r of rows('2002USL-Sanctoral')) {
  const m = r[1]?.match(/^(\w+)\.? (\d+)/);
  if (/Commemoration of all/.test(r[2])) r[9] = 'John 6:37-40'; // one of the 12+ options for Masses for the Dead
  if (!m || !MONTH[m[1]] || !/^(Feast|Solemnity)\b/.test(r[3]) || r[9] === '.' || r[9] === 'x') continue;
  const byCycle = [...r[9].matchAll(/([ABC]): ([^/]+)/g)]; // e.g. the Transfiguration: "A: Matt 17:1-9 / B: … / C: …"
  sanctoral[`${String(MONTH[m[1]]).padStart(2, '0')}-${m[2].padStart(2, '0')}`] = {
    gospel: byCycle.length ? Object.fromEntries(byCycle.map(([, c, ref]) => [c, gospel(ref)])) : gospel(r[9]),
    rank: r[3].split(' ')[0].toLowerCase(),
  };
}

// Saints of the General Roman Calendar with German and English names.
const RANK = { 2: 'optional', 3: 'memorial', 4: 'feast', 5: 'feast', 6: 'solemnity' };
const saints = {};
for (const edition of ['1970', '2002', '2008']) {
  const read = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const de = read(`propriumdesanctis_${edition}_de.json`), en = read(`propriumdesanctis_${edition}_en.json`);
  for (const e of read(`propriumdesanctis_${edition}.json`)) {
    if (!RANK[e.grade]) continue;
    const day = `${String(e.month).padStart(2, '0')}-${String(e.day).padStart(2, '0')}`;
    (saints[day] ??= []).push({ de: de[e.event_key].replace(/^(St\.|Heiliger|Heilige) /, 'Hl. '), en: en[e.event_key], rank: RANK[e.grade], color: e.color[0] });
  }
}

const out = { temporal, sanctoral, saints };
fs.writeFileSync('constants/liturgy.json', JSON.stringify(out));
console.log(`temporal ${Object.keys(temporal).length}, sanctoral ${Object.keys(sanctoral).length}, saint days ${Object.keys(saints).length}`);
