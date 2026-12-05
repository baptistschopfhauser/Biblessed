// Liturgical day of the Roman Rite for any date (calendar as celebrated in Germany: Epiphany on Jan 6,
// Ascension and Corpus Christi on Thursday), with the Gospel of the day and the saints of the General Roman Calendar.
// Data: constants/liturgy.json, built by scripts/build-liturgy.mjs.
import { bookByCode } from '@/constants/books';
import LITURGY from '@/constants/liturgy.json';
import { loadBook, TranslationId, Verse, makeRef } from '@/lib/bible';
import type { Lang } from '@/lib/i18n';

type Cycled = string | { A?: string; B?: string; C?: string };
const temporal = LITURGY.temporal as Record<string, Cycled>;
const sanctoral = LITURGY.sanctoral as Record<string, { gospel: Cycled; rank: string }>;
export type Saint = { de: string; en: string; rank: 'optional' | 'memorial' | 'feast' | 'solemnity'; color: string };
const saints = LITURGY.saints as Record<string, Saint[]>;

export type Season = 'advent' | 'christmas' | 'lent' | 'triduum' | 'easter' | 'ordinary';
export type LiturgicalDay = {
  key: string; // e.g. "Adv1-6", "OT12", "Easter"; a feast of a saint keeps the weekday key here
  title: string;
  season: Season;
  color: string; // purple, white, red, green, rose
  cycle: 'A' | 'B' | 'C'; // Sunday cycle
  weekdayCycle: 'I' | 'II';
  gospel?: string; // e.g. "MAT 9:35-10:1,5a,6-8"
  saints: Saint[];
};

// Dates as day numbers (days since 1970-01-01, UTC), so time zones and DST never shift a day.
const dn = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d) / 86400000;
const dow = (n: number) => (n + 4) % 7; // 0 = Sunday
const ymd = (n: number) => {
  const t = new Date(n * 86400000);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
};

function easter(y: number) {
  // Anonymous Gregorian algorithm (Meeus/Jones/Butcher).
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return dn(y, month, day);
}
const advent1 = (y: number) => {
  const xmas = dn(y, 12, 25);
  return xmas - (dow(xmas) || 7) - 21;
};
const baptism = (y: number) => dn(y, 1, 6) + (7 - dow(dn(y, 1, 6))); // Sunday after Jan 6

// Fixed solemnities that move when they fall on a higher-ranking day.
function transferred(y: number): Record<number, string> {
  const E = easter(y), moves: Record<number, string> = {};
  let joseph = dn(y, 3, 19);
  if (joseph >= E - 7 && joseph <= E) joseph = E - 8; // in Holy Week: the Saturday before Palm Sunday
  else if (dow(joseph) === 0) joseph += 1;
  let annunciation = dn(y, 3, 25);
  if (annunciation >= E - 7 && annunciation <= E + 7) annunciation = E + 8; // Holy Week / Easter octave: Monday after Easter 2
  else if (dow(annunciation) === 0) annunciation += 1;
  let immaculate = dn(y, 12, 8);
  if (dow(immaculate) === 0) immaculate += 1;
  moves[joseph] = '03-19';
  moves[annunciation] = '03-25';
  moves[immaculate] = '12-08';
  return moves;
}
const MOVABLE = ['03-19', '03-25', '12-08'];
const LORD_FEASTS_ON_SUNDAY = ['02-02', '08-06', '09-14', '11-09', '11-02']; // feasts of the Lord (and All Souls) replace a Sunday in Ordinary Time

const W = {
  de: ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
};
const ord = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;
const NAMES: Record<string, [string, string]> = {
  Christmas: ['Weihnachten', 'Christmas'],
  HolyFamily: ['Fest der Heiligen Familie', 'The Holy Family'],
  MaryMother: ['Hochfest der Gottesmutter Maria', 'Mary, Mother of God'],
  Christmas2: ['2. Sonntag nach Weihnachten', 'Second Sunday after Christmas'],
  Epiphany: ['Erscheinung des Herrn', 'The Epiphany of the Lord'],
  Baptism: ['Taufe des Herrn', 'The Baptism of the Lord'],
  AshWed: ['Aschermittwoch', 'Ash Wednesday'],
  Palm: ['Palmsonntag', 'Palm Sunday'],
  HolyThu: ['Gründonnerstag', 'Holy Thursday'],
  GoodFri: ['Karfreitag', 'Good Friday'],
  HolySat: ['Karsamstag · Osternacht', 'Holy Saturday · Easter Vigil'],
  Easter: ['Ostersonntag', 'Easter Sunday'],
  Ascension: ['Christi Himmelfahrt', 'The Ascension of the Lord'],
  Pentecost: ['Pfingsten', 'Pentecost Sunday'],
  Trinity: ['Dreifaltigkeitssonntag', 'The Most Holy Trinity'],
  CorpusChristi: ['Fronleichnam', 'Corpus Christi'],
  SacredHeart: ['Heiligstes Herz Jesu', 'The Most Sacred Heart of Jesus'],
  OT34: ['Christkönigssonntag', 'Christ the King'],
};
function title(key: string, day: number, lang: Lang) {
  const named = NAMES[key];
  if (named) return named[lang === 'de' ? 0 : 1];
  const wd = W[lang][dow(day)];
  const de = lang === 'de';
  let m: RegExpMatchArray | null;
  if ((m = key.match(/^(Adv|Lent|Easter|OT)(\d+)$/))) {
    const n = Number(m[2]);
    return {
      Adv: de ? `${n}. Adventssonntag` : `${ord(n)} Sunday of Advent`,
      Lent: de ? `${n}. Fastensonntag` : `${ord(n)} Sunday of Lent`,
      Easter: de ? `${n}. Sonntag der Osterzeit` : `${ord(n)} Sunday of Easter`,
      OT: de ? `${n}. Sonntag im Jahreskreis` : `${ord(n)} Sunday in Ordinary Time`,
    }[m[1]]!;
  }
  if ((m = key.match(/^(Adv|Lent|Easter|OT)(\d+)-\d$/))) {
    const n = Number(m[2]);
    return {
      Adv: de ? `${wd} der ${n}. Adventswoche` : `${wd} of the ${ord(n)} Week of Advent`,
      Lent: de ? `${wd} der ${n}. Fastenwoche` : `${wd} of the ${ord(n)} Week of Lent`,
      Easter: de ? `${wd} der ${n}. Osterwoche` : `${wd} of the ${ord(n)} Week of Easter`,
      OT: de ? `${wd} der ${n}. Woche im Jahreskreis` : `${wd} of the ${ord(n)} Week in Ordinary Time`,
    }[m[1]]!;
  }
  if (key.startsWith('Dec1') || key.startsWith('Dec2')) {
    const { d } = ymd(day);
    return de ? `${wd}, ${d}. Dezember · Advent` : `${wd}, December ${d} · Advent`;
  }
  if (key.startsWith('AfterAsh')) return de ? `${wd} nach Aschermittwoch` : `${wd} after Ash Wednesday`;
  if (key.startsWith('HolyWeek')) return de ? `${wd} der Karwoche` : `${wd} of Holy Week`;
  if (key.startsWith('EasterOct')) return de ? `${wd} der Osteroktav` : `${wd} in the Octave of Easter`;
  return de ? `${wd} der Weihnachtszeit` : `${wd} of Christmas Time`;
}

// The temporal key of a day ("Adv1-6", "OT12", "Easter", …) and its season.
function temporalKey(day: number): { key: string; season: Season } {
  const { y, m, d } = ymd(day);
  const wd = dow(day);
  const sunday = wd === 0;
  const xmas = dn(y, 12, 25), adv = advent1(y), bap = baptism(y), E = easter(y), ash = E - 46;

  if (day >= xmas || day < bap) {
    const season = 'christmas';
    if (day === xmas) return { key: 'Christmas', season };
    // Holy Family: the Sunday within the octave, or Dec 30 when Christmas is a Sunday.
    const holyFamily = dow(xmas) === 0 ? dn(y, 12, 30) : xmas + (7 - dow(xmas));
    if (m === 12 && day === holyFamily) return { key: 'HolyFamily', season };
    if (m === 12) return { key: `Dec${d}`, season }; // Dec 26-28 are feasts (sanctoral), Dec 29-31 octave days
    if (d === 1) return { key: 'MaryMother', season };
    if (d === 6) return { key: 'Epiphany', season };
    if (d < 6) return { key: sunday ? 'Christmas2' : `Jan0${d}`, season };
    return { key: `AfterEpi-${d - 6}`, season }; // Jan 7-12, the days before the Baptism of the Lord
  }
  if (day < ash) {
    if (day === bap) return { key: 'Baptism', season: 'christmas' };
    const week = Math.floor((day - bap) / 7) + 1;
    return { key: sunday ? `OT${week}` : `OT${week}-${wd}`, season: 'ordinary' };
  }
  if (day < E - 3) {
    if (day === ash) return { key: 'AshWed', season: 'lent' };
    if (day < ash + 4) return { key: `AfterAsh-${wd}`, season: 'lent' };
    const week = Math.floor((day - (ash + 4)) / 7) + 1;
    if (week === 6) return { key: sunday ? 'Palm' : `HolyWeek-${wd}`, season: 'lent' };
    return { key: sunday ? `Lent${week}` : `Lent${week}-${wd}`, season: 'lent' };
  }
  if (day < E) return { key: ['HolyThu', 'GoodFri', 'HolySat'][day - (E - 3)], season: 'triduum' };
  if (day <= E + 49) {
    const season = 'easter';
    if (day === E) return { key: 'Easter', season };
    if (day === E + 39) return { key: 'Ascension', season };
    if (day === E + 49) return { key: 'Pentecost', season };
    const week = Math.floor((day - E) / 7) + 1;
    if (week === 1) return { key: `EasterOct-${wd}`, season };
    return { key: sunday ? `Easter${week}` : `Easter${week}-${wd}`, season };
  }
  if (day < adv) {
    if (day === E + 56) return { key: 'Trinity', season: 'ordinary' };
    if (day === E + 60) return { key: 'CorpusChristi', season: 'ordinary' };
    if (day === E + 68) return { key: 'SacredHeart', season: 'ordinary' };
    const week = 35 - Math.ceil((adv - day) / 7);
    return { key: sunday ? `OT${week}` : `OT${week}-${wd}`, season: 'ordinary' };
  }
  const week = Math.floor((day - adv) / 7) + 1;
  if (sunday) return { key: `Adv${week}`, season: 'advent' };
  return { key: m === 12 && d >= 17 ? `Dec${d}` : `Adv${week}-${wd}`, season: 'advent' };
}

// Days that no feast of a saint replaces (solemnities on them move or are omitted).
const PRIVILEGED = /^(Adv\d|Lent\d|Easter\d?|Palm|HolyWeek|HolyThu|GoodFri|HolySat|EasterOct|AshWed|Christmas2?|Epiphany|MaryMother|Ascension|Pentecost|Trinity|CorpusChristi|SacredHeart|OT34)$|^(HolyWeek|EasterOct)-/;
const COLORS: Record<Season, string> = { advent: 'purple', christmas: 'white', lent: 'purple', triduum: 'red', easter: 'white', ordinary: 'green' };
const pick = (g: Cycled | undefined, cycle: 'A' | 'B' | 'C') => (typeof g === 'string' ? g : g?.[cycle]);

export function liturgicalDay(date: Date, lang: Lang): LiturgicalDay {
  const day = dn(date.getFullYear(), date.getMonth() + 1, date.getDate());
  const { y, m, d } = ymd(day);
  const litYear = day >= advent1(y) ? y + 1 : y; // the liturgical year is named after the year it ends in
  const cycle = (['C', 'A', 'B'] as const)[litYear % 3];
  const { key, season } = temporalKey(day);
  const mmdd = `${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  const moved = transferred(y)[day];
  const feastKey = moved ?? (MOVABLE.includes(mmdd) ? undefined : mmdd);
  const feast = feastKey ? sanctoral[feastKey] : undefined;
  const sunday = dow(day) === 0;
  const replaces = feast && !PRIVILEGED.test(key) && !(key === 'HolyFamily' || key === 'Baptism') &&
    (feast.rank === 'solemnity' || !sunday || (season === 'ordinary' && LORD_FEASTS_ON_SUNDAY.includes(feastKey!)));

  const daySaints = saints[mmdd] ?? [];
  const feastSaint = replaces ? (saints[feastKey!] ?? []).find((s) => s.rank === 'feast' || s.rank === 'solemnity') : undefined;
  let color = COLORS[season];
  if (key === 'Adv3' || key === 'Lent4') color = 'rose';
  if (['Palm', 'GoodFri', 'Pentecost'].includes(key)) color = 'red';
  if (['HolyThu', 'HolySat', 'Christmas', 'Easter', 'Trinity', 'CorpusChristi', 'SacredHeart', 'OT34', 'Ascension'].includes(key)) color = 'white';
  if (replaces) color = feastSaint?.color ?? 'white';

  return {
    key,
    title: replaces && feastSaint ? feastSaint[lang] : title(key, day, lang),
    season,
    color,
    cycle,
    weekdayCycle: litYear % 2 ? 'I' : 'II',
    gospel: replaces ? pick(feast!.gospel, cycle) : pick(temporal[key], cycle),
    saints: daySaints,
  };
}

// "MAT 9:35-10:1,5a,6-8" → verse ranges; "a/b/c" parts of a verse count as the whole verse.
type Range = { c1: number; v1: number; c2: number; v2: number };
export function parseCitation(citation: string) {
  const [book, rest] = citation.split(' ');
  const ranges: Range[] = [];
  let chapter = 0;
  for (const part of rest.split(/[;,+]/)) {
    const m = part.match(/^(?:(\d+):)?(\d+)[a-d]*(?:-(?:(\d+):)?(\d+)[a-d]*)?$/);
    if (!m) throw new Error(`bad citation ${citation}`);
    if (m[1]) chapter = Number(m[1]);
    const v1 = Number(m[2]);
    const c2 = m[3] ? Number(m[3]) : chapter;
    ranges.push({ c1: chapter, v1, c2, v2: m[4] ? Number(m[4]) : v1 });
    chapter = c2;
  }
  return { book, ranges };
}

export function citationLabel(citation: string, lang: Lang) {
  const [book, rest] = citation.split(' ');
  const name = bookByCode(book)?.[lang] ?? book;
  return lang === 'de'
    ? `${name} ${rest.replace(/,/g, '.').replace(/\+/g, '.').replace(/:/g, ',').replace(/;/g, '; ').replace(/-/g, '–')}`
    : `${name} ${rest.replace(/[,+]/g, ', ').replace(/;/g, '; ').replace(/-/g, '–')}`;
}

export async function getPassage(t: TranslationId, citation: string): Promise<Verse[]> {
  const { book, ranges } = parseCitation(citation);
  const chapters = await loadBook(t, book);
  const verses: Verse[] = [];
  for (const { c1, v1, c2, v2 } of ranges)
    for (let c = c1; c <= c2; c++) {
      const texts = chapters[c - 1] ?? [];
      for (let v = c === c1 ? v1 : 1; v <= (c === c2 ? v2 : texts.length); v++)
        if (texts[v - 1]) verses.push({ ref: makeRef(book, c, v), book, chapter: c, verse: v, text: texts[v - 1] });
    }
  return verses;
}
