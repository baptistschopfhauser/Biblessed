// Self-Check für lib/verseArt.ts: rendert alle Szenen x Zeiten, alle Motive und kaputte Specs.
// Aufruf: npx tsx scripts/check-verse-art.ts
import { verseArt, VERSE_ART_VOCAB } from '../lib/verseArt';

// Plain assert instead of node:assert: the app tsconfig has no Node types.
const assert = {
  ok: (c: unknown, m = 'assert') => { if (!c) throw new Error(m); },
  equal: (a: unknown, b: unknown, m = 'assert') => { if (a !== b) throw new Error(m); },
  notEqual: (a: unknown, b: unknown, m = 'assert') => { if (a === b) throw new Error(m); },
};
const MAX_BYTES = 12 * 1024;
const FORBIDDEN = ['<text', '<script', '<image', '<foreignObject', 'http:', 'https:'];
let count = 0;
let maxLen = 0;

function check(spec: string, ref: string) {
  const svg = verseArt(spec, ref);
  count++;
  maxLen = Math.max(maxLen, svg.length);
  assert.ok(svg.startsWith('<svg'), `kein SVG: ${spec}`);
  assert.ok(svg.endsWith('</svg>'), `SVG nicht geschlossen: ${spec}`);
  assert.ok(svg.length < MAX_BYTES, `zu groß (${svg.length} B): ${spec}`);
  for (const bad of FORBIDDEN) {
    // 'http:' im xmlns ist erlaubt; nur die xmlns-Angabe darf den Namespace-String enthalten
    if (bad.startsWith('http')) assert.equal(svg.replace('http://www.w3.org/2000/svg', '').includes(bad), false, `externer Link: ${spec}`);
    else assert.equal(svg.includes(bad), false, `verbotenes Element ${bad}: ${spec}`);
  }
  return svg;
}

const { scenes, times, motifs } = VERSE_ART_VOCAB;
for (const scene of scenes) for (const time of times) check(`${scene}|${time}|light`, `${scene}.${time}`);
for (const motif of motifs) check(`hill|dusk|${motif}`, `m.${motif}`);
// Vier Motive gleichzeitig (größtes Bild) und Motive in beliebiger Reihenfolge
for (let i = 0; i < 40; i++) check(`${scenes[i % scenes.length]}|${times[i % times.length]}|${motifs[i]},${motifs[i + 7]},${motifs[i + 19]},${motifs[i + 31]}`, `max.${i}`);
// kaputte und leere Specs
for (const bad of ['', '|||', 'nichts|gibt|es', 'constructor|__proto__|toString', 'sea|storm|'.repeat(50)]) check(bad, 'bad');
check(undefined as unknown as string, 'undef');
// gleiche Eingabe, gleiches Ergebnis
assert.equal(verseArt('sea|storm|boat', 'MAR.4.39'), verseArt('sea|storm|boat', 'MAR.4.39'));
// unterschiedliche Verse mit gleichem Spec sehen verschieden aus
assert.notEqual(verseArt('sea|storm|boat', 'MAR.4.39'), verseArt('sea|storm|boat', 'MAR.4.40'));

console.log(`verse art ok (${count} Bilder, größtes ${maxLen} B, ${scenes.length} Szenen, ${times.length} Zeiten, ${motifs.length} Motive)`);
