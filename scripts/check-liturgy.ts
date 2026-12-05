// Self-check for the liturgical calendar: `npx tsx scripts/check-liturgy.ts`
import { citationLabel, liturgicalDay } from '@/lib/liturgy';

const cases: [string, string, string | undefined][] = [
  ['2026-11-30', 'Adv1-1', 'MAT 4:18-22'], // St Andrew (feast) on an Advent weekday
  ['2026-12-05', 'Adv1-6', 'MAT 9:35-10:1,5a,6-8'],
  ['2026-12-08', 'Adv2-2', 'LUK 1:26-38'], // Immaculate Conception
  ['2026-12-17', 'Dec17', 'MAT 1:1-17'],
  ['2027-01-10', 'Baptism', 'MAR 1:7-11'],
  ['2027-01-17', 'OT2', 'JOH 1:35-42'],
  ['2027-02-10', 'AshWed', 'MAT 6:1-6,16-18'],
  ['2027-03-28', 'Easter', 'JOH 20:1-9'],
  ['2027-05-06', 'Ascension', 'MAR 16:15-20'], // Thursday in Germany
  ['2027-05-27', 'CorpusChristi', 'MAR 14:12-16,22-26'],
  ['2026-11-22', 'OT34', 'MAT 25:31-46'],
  ['2026-06-16', 'OT11-2', 'MAT 5:43-48'],
  ['2025-09-07', 'OT23', 'LUK 14:25-33'],
];
const failed = cases.filter(([iso, key, gospel]) => {
  const [y, m, d] = iso.split('-').map(Number);
  const day = liturgicalDay(new Date(y, m - 1, d), 'de');
  if (day.key === key && day.gospel === gospel) return false;
  console.error(`FAIL ${iso}: got ${day.key} ${day.gospel}, want ${key} ${gospel}`);
  return true;
});
const label = citationLabel('MAT 9:35-10:1,5a,6-8', 'de');
if (label !== 'Matthäus 9,35–10,1.5a.6–8') failed.push(['label', label, undefined]), console.error(`FAIL label: ${label}`);
if (failed.length) process.exit(1);
console.log(`liturgy ok (${cases.length} days)`);
