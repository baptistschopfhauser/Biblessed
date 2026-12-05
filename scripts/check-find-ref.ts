// Self-check for passage lookup in the search: `npx tsx scripts/check-find-ref.ts`
import { findRef } from '@/lib/bible';

const cases: [string, string | undefined][] = [
  ['Joh 3,16', 'JOH.3.16'], ['John 3:16', 'JOH.3.16'], ['joh3,16', 'JOH.3.16'], ['1 Kor 13', '1CO.13.1'], ['1. Kor 13,4', '1CO.13.4'],
  ['Psalm 23', 'PSA.23.1'], ['Ps 23,1', 'PSA.23.1'], ['Mt 5', 'MAT.5.1'], ['Johannes', 'JOH.1.1'], ['Offb 21,4', 'REV.21.4'],
  ['Sirach 2', 'SIR.2.1'], ['Gen', 'GEN.1.1'],
  ['Genesis 51', undefined], ['Hirte', undefined], ['Liebe', undefined], ['jo', undefined],
];
const failed = cases.filter(([q, want]) => findRef('allioli', q) !== want);
for (const [q, want] of failed) console.error(`FAIL ${q}: got ${findRef('allioli', q)}, want ${want}`);
if (failed.length) process.exit(1);
console.log(`find-ref ok (${cases.length} cases)`);
