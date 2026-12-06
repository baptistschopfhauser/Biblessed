// Hintergrund-SVG zu einem Bibelvers: Nachtblau-Verlauf, goldenes Licht, flache Silhouetten, feine Goldlinien.
// spec: "<szene>|<zeit>|<motiv>,<motiv>,..." (Wörter in beliebiger Reihenfolge, unbekannte werden ignoriert).
// ref: Versangabe, z. B. "GEN.1.1"; daraus ein fester Seed für kleine Variationen.
// Reines TypeScript ohne Imports. Gleiche Eingabe ergibt immer dasselbe SVG (deutlich unter 12 KB).

type Pt = [number, number];
interface Pal { top: string; mid: string; low: string; glow: string; sun: string; fg: string; far: string; ridge: string; gold: string; cloud: string; }
interface Ctx { p: Pal; r: () => number; u: string; lx: number; ly: number; }
interface Motif { kind: 'g' | 's' | 'w'; draw: (k: Ctx, x: number, y: number, s: number) => string; }
type Scene = (k: Ctx) => string;

// --- Zahlen, Pfade, Grundformen ---
const n = (v: number) => String(Math.round(v * 10) / 10);
const d = (s: TemplateStringsArray, ...v: number[]) => s.reduce((a, t, i) => a + t + (i < v.length ? n(v[i]) : ''), '');
const oa = (a: number) => (a < 1 ? ` opacity="${n(a)}"` : '');
const C = (x: number, y: number, rad: number, f: string, a = 1) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(rad)}" fill="${f}"${oa(a)}/>`;
const E = (x: number, y: number, rx: number, ry: number, f: string, a = 1, rot = 0) =>
  `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${f}"${rot ? ` transform="rotate(${n(rot)} ${n(x)} ${n(y)})"` : ''}${oa(a)}/>`;
const P = (path: string, f: string, a = 1) => `<path d="${path}" fill="${f}"${oa(a)}/>`;
const S = (path: string, c: string, w = 1, a = 1) => `<path d="${path}" fill="none" stroke="${c}" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round"${oa(a)}/>`;
const L = (x1: number, y1: number, x2: number, y2: number, c: string, w = 1, a = 1) => S(d`M${x1} ${y1}L${x2} ${y2}`, c, w, a);
const R = (x: number, y: number, w: number, h: number, f: string, a = 1, rx = 0) =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${rx ? ` rx="${n(rx)}"` : ''} fill="${f}"${oa(a)}/>`;
const RING = (x: number, y: number, rad: number, c: string, w = 1, a = 1) =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(rad)}" fill="none" stroke="${c}" stroke-width="${n(w)}"${oa(a)}/>`;
const G = (k: Ctx, x: number, y: number, rad: number, a = 1) => C(x, y, rad, `url(#${k.u}g)`, a);
const has = (o: object, key: string) => Object.prototype.hasOwnProperty.call(o, key);
const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};
const rng = (seed: number) => {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// Glatter Zug durch die Punkte: Kontrollpunkt = Punkt, Ziel = Mitte zur nächsten Stelle.
const smooth = (pts: Pt[]): string => {
  let o = d`M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    o += d`Q${pts[i][0]} ${pts[i][1]} ${(pts[i][0] + pts[i + 1][0]) / 2} ${(pts[i][1] + pts[i + 1][1]) / 2}`;
  }
  const last = pts[pts.length - 1];
  return o + d`L${last[0]} ${last[1]}`;
};
// Fläche unter einer glatten Linie, bis zum unteren Bildrand.
const fill = (pts: Pt[], f: string, a = 1) => P(`${smooth(pts)} L390 844 L0 844 Z`, f, a);
const hills = (k: Ctx, y: number, amp: number, steps = 6): Pt[] =>
  Array.from({ length: steps + 1 }, (_, i): Pt => [(i * 390) / steps, y + (k.r() - 0.5) * 2 * amp]);
const jitter = (k: Ctx, pts: Pt[], amt: number): Pt[] =>
  pts.map(([x, y], i): Pt => (i === 0 || i === pts.length - 1 ? [x, y] : [x + (k.r() - 0.5) * amt, y + (k.r() - 0.5) * amt]));
const RAYS = (k: Ctx, x: number, y: number, cnt: number, r1: number, r2: number, c: string, a: number) => {
  let o = '';
  for (let i = 0; i < cnt; i++) {
    const t = (2 * Math.PI * i) / cnt + (k.r() - 0.5) * 0.08;
    o += L(x + r1 * Math.cos(t), y + r1 * Math.sin(t), x + r2 * Math.cos(t), y + r2 * Math.sin(t), c, 1, a);
  }
  return o;
};
const RIPPLES = (k: Ctx, y: number, cnt: number, c: string, a: number) =>
  Array.from({ length: cnt }, () => S(d`M${k.r() * 330} ${y + k.r() * 40}q${12} ${-4} ${26} 0`, c, 1.2, a)).join('');
const WAVE = (k: Ctx, y: number, amp: number, f: string, a: number) => {
  const pts: Pt[] = Array.from({ length: 9 }, (_, i): Pt => [(i * 390) / 8, y + (i % 2 ? -amp : amp) + (k.r() - 0.5) * amp]);
  return fill(pts, f, a) + S(smooth(pts), k.p.gold, 1, 0.35);
};
const CLOUD = (x: number, y: number, s: number, f: string, a: number) =>
  C(x, y, s, f, a) + C(x + s * 0.9, y + s * 0.25, s * 0.8, f, a) + C(x - s * 0.9, y + s * 0.3, s * 0.7, f, a) +
  R(x - s * 1.6, y + s * 0.2, s * 3.2, s * 0.5, f, a, s * 0.25);
const FLAME = (x: number, y: number, h: number, f: string, a: number) =>
  P(d`M${x} ${y - h}Q${x + 0.3 * h} ${y - 0.45 * h} ${x + 0.17 * h} ${y}Q${x} ${y + 0.12 * h} ${x - 0.17 * h} ${y}Q${x - 0.3 * h} ${y - 0.45 * h} ${x} ${y - h}Z`, f, a);
const BIRD = (x: number, y: number, s: number, a: number) =>
  S(d`M${x - s} ${y}Q${x - s / 2} ${y - s / 2} ${x} ${y}Q${x + s / 2} ${y - s / 2} ${x + s} ${y}`, '#f6dca0', 1.8, a);
const WING = (x: number, y: number, s: number, side: number) =>
  P(d`M${x} ${y - 4 * s}Q${x + side * 44 * s} ${y - 46 * s} ${x + side * 34 * s} ${y + 26 * s}Q${x + side * 18 * s} ${y + 6 * s} ${x} ${y + 8 * s}Z`, '#fff1c4', 0.7);
const FISH = (x: number, y: number, s: number, a: number) =>
  E(x, y, 14 * s, 7 * s, '#e8cf8a', a) + P(d`M${x - 10 * s} ${y}L${x - 22 * s} ${y - 7 * s}L${x - 22 * s} ${y + 7 * s}Z`, '#e8cf8a', a);

// Figur als Silhouette: Kopf, Rumpf, Gliedmaßen aus dicken Linien. Ohne Gesicht.
const FIG = (x: number, by: number, h: number, pose: string, f: string): string => {
  if (pose === 'lie') return R(x - h * 0.45, by - h * 0.2, h * 0.9, h * 0.16, f, 1, h * 0.08) + C(x - h * 0.52, by - h * 0.12, h * 0.085, f);
  const kn = pose === 'kneel' ? 0.66 : 1; // kniend: Oberkörper niedriger
  const sh = by - h * 0.78 * kn; // Schulterhöhe
  const hp = by - h * 0.44 * kn; // Hüfthöhe
  let legs = d`M${x - h * 0.04} ${hp}L${x - h * 0.06} ${by}M${x + h * 0.04} ${hp}L${x + h * 0.06} ${by}`;
  if (pose === 'kneel') legs = d`M${x} ${hp}L${x + h * 0.16} ${by - h * 0.04}L${x - h * 0.06} ${by}`;
  if (pose === 'walk') legs = d`M${x} ${hp}L${x - h * 0.14} ${by}M${x} ${hp}L${x + h * 0.12} ${by}`;
  let arms = d`M${x - h * 0.1} ${sh + h * 0.02}L${x - h * 0.14} ${by - h * 0.5}M${x + h * 0.1} ${sh + h * 0.02}L${x + h * 0.14} ${by - h * 0.5}`;
  if (pose === 'raise') arms = d`M${x - h * 0.1} ${sh}L${x - h * 0.22} ${by - h}M${x + h * 0.1} ${sh}L${x + h * 0.22} ${by - h}`;
  if (pose === 'kneel') arms = d`M${x - h * 0.1} ${sh + h * 0.02}L${x - h * 0.12} ${by - h * 0.3}M${x + h * 0.1} ${sh + h * 0.02}L${x + h * 0.2} ${by - h * 0.22}`;
  const hd = by - h * 0.9 * kn;
  let o = C(x, hd, h * 0.075, f) +
    P(d`M${x - h * 0.1} ${sh}Q${x} ${sh - h * 0.04} ${x + h * 0.1} ${sh}L${x + h * 0.075} ${hp}L${x - h * 0.075} ${hp}Z`, f) +
    S(legs, f, h * 0.1) + S(arms, f, h * 0.085);
  if (pose === 'staff' || pose === 'walk') o += L(x + h * 0.2, by, x + h * 0.2, by - h * 1.05, f, h * 0.03);
  return o;
};

// --- Motive (kind: g = Standfläche bei y, s = Mitte bei y, w = breit, unabhängig vom Platz) ---
const treeArt = (k: Ctx, x: number, y: number, s: number) =>
  R(x - 3 * s, y - 34 * s, 6 * s, 34 * s, k.p.fg) + C(x, y - 52 * s, 26 * s, k.p.fg) +
  C(x - 20 * s, y - 38 * s, 18 * s, k.p.fg) + C(x + 20 * s, y - 40 * s, 19 * s, k.p.fg);
const wheatArt = (k: Ctx, x: number, by: number, s: number) => {
  const h = 90 * s;
  let o = S(d`M${x} ${by}L${x} ${by - h}`, '#c99a3a', 1.6 * s, 0.9);
  for (let i = 0; i < 5; i++) {
    const yy = by - h * (0.55 + i * 0.09);
    o += E(x + (i % 2 ? 4 * s : -4 * s), yy, 3 * s, 6 * s, k.p.gold, 0.9, i % 2 ? 25 : -25);
  }
  return o;
};
const sheepArt = (k: Ctx, x: number, y: number, s: number, c = '#dcdfee') =>
  C(x, y - 18 * s, 13 * s, c, 0.85) + C(x - 10 * s, y - 14 * s, 11 * s, c, 0.85) + C(x + 10 * s, y - 14 * s, 11 * s, c, 0.85) +
  C(x + 18 * s, y - 22 * s, 7 * s, k.p.fg) + S(d`M${x - 8 * s} ${y - 6 * s}L${x - 8 * s} ${y}M${x + 6 * s} ${y - 6 * s}L${x + 6 * s} ${y}`, k.p.fg, 2.5 * s);
const camelArt = (k: Ctx, x: number, y: number, s: number) =>
  E(x, y - 34 * s, 38 * s, 14 * s, k.p.fg) + C(x - 12 * s, y - 46 * s, 12 * s, k.p.fg) + C(x + 12 * s, y - 46 * s, 12 * s, k.p.fg) +
  S(d`M${x + 26 * s} ${y - 36 * s}Q${x + 40 * s} ${y - 54 * s} ${x + 38 * s} ${y - 68 * s}`, k.p.fg, 8 * s) +
  E(x + 40 * s, y - 72 * s, 11 * s, 6 * s, k.p.fg, 1, -10) +
  S(d`M${x - 26 * s} ${y - 26 * s}L${x - 28 * s} ${y}M${x - 14 * s} ${y - 26 * s}L${x - 14 * s} ${y}M${x + 16 * s} ${y - 26 * s}L${x + 16 * s} ${y}M${x + 28 * s} ${y - 26 * s}L${x + 30 * s} ${y}`, k.p.fg, 4 * s);
const CHAIN = (x: number, y: number, s: number, c: string) =>
  [-2, -1, 0, 1, 2].map((i) => `<ellipse cx="${n(x + i * 16 * s)}" cy="${n(y + (i % 2) * 4 * s)}" rx="${n(9 * s)}" ry="${n(5 * s)}" fill="none" stroke="${c}" stroke-width="${n(2 * s)}"/>`).join('');
const TABLET = (k: Ctx, x: number, y: number, s: number) =>
  P(d`M${x - 20 * s} ${y + 36 * s}V${y - 12 * s}Q${x - 20 * s} ${y - 36 * s} ${x} ${y - 36 * s}Q${x + 20 * s} ${y - 36 * s} ${x + 20 * s} ${y - 12 * s}V${y + 36 * s}Z`, '#e9dcb8', 0.9) +
  [0, 1, 2, 3].map((i) => L(x - 11 * s, y - 14 * s + i * 12 * s, x + 11 * s, y - 14 * s + i * 12 * s, k.p.ridge, 1.2 * s, 0.45)).join('');

const M: Record<string, Motif> = {
  // Licht und Himmel
  sun: { kind: 's', draw: (k, x, y, s) => G(k, x, y, 55 * s, 0.6) + C(x, y, 20 * s, k.p.sun) },
  moon: { kind: 's', draw: (k, x, y, s) => G(k, x, y, 60 * s, 0.6) + C(x, y, 22 * s, '#e9ecf7') + C(x + 9 * s, y - 5 * s, 19 * s, k.p.mid) },
  star: { kind: 's', draw: (k, x, y, s) => G(k, x, y, 16 * s, 0.7) + C(x, y, 2 * s, k.p.sun) + L(x - 9 * s, y, x + 9 * s, y, k.p.sun, 0.8, 0.6) + L(x, y - 9 * s, x, y + 9 * s, k.p.sun, 0.8, 0.6) },
  stars: { kind: 's', draw: (k, x, y, s) => Array.from({ length: 14 }, () => C(x + (k.r() - 0.5) * 120 * s, y + (k.r() - 0.5) * 70 * s, (0.6 + k.r() * 1.2) * s, k.p.sun, 0.5 + k.r() * 0.5)).join('') },
  light: { kind: 's', draw: (k, x, y, s) => G(k, x, y, 100 * s, 0.7) + C(x, y, 26 * s, '#fff6d6') + RING(x, y, 44 * s, k.p.gold, 1, 0.45) + RING(x, y, 70 * s, k.p.gold, 0.8, 0.25) },
  rays: { kind: 's', draw: (k, x, y, s) => RAYS(k, x, y, 12, 38 * s, 150 * s, k.p.gold, 0.16) },
  cloud: { kind: 's', draw: (k, x, y, s) => CLOUD(x, y, 30 * s, k.p.cloud, 0.8) },
  clouds: { kind: 'w', draw: (k) => CLOUD(70, 120, 26, k.p.cloud, 0.6) + CLOUD(310, 150, 30, k.p.cloud, 0.5) },
  rain: { kind: 'w', draw: (k) => Array.from({ length: 26 }, () => { const x = k.r() * 390; const y = k.r() * 240; return L(x, y, x - 5, y + 16, '#9fc0e6', 1, 0.3); }).join('') },
  rainbow: { kind: 's', draw: (k, x, y, s) => ['#e0707a', '#f2b84b', '#e6e26b', '#7fd1a6', '#6fb4e8', '#9a7fe0'].map((c, i) => { const rad = (128 - i * 9) * s; return S(d`M${x - rad} ${y}A${rad} ${rad} 0 0 1 ${x + rad} ${y}`, c, 4 * s, 0.5); }).join('') },
  wind: { kind: 'w', draw: (k) => [0, 1, 2, 3].map((i) => { const y = 150 + i * 28 + k.r() * 10; return S(d`M-10 ${y}C90 ${y - 30} 180 ${y + 20} 260 ${y - 10}S360 ${y - 40} 400 ${y - 20}`, k.p.glow, 1.2, 0.25); }).join('') },
  dove: { kind: 's', draw: (k, x, y, s) => G(k, x, y, 60 * s, 0.6) + E(x, y, 11 * s, 6 * s, '#f6f0dc', 0.95) + C(x + 10 * s, y - 3 * s, 4 * s, '#f6f0dc') + P(d`M${x - 3 * s} ${y}Q${x - 20 * s} ${y - 20 * s} ${x - 30 * s} ${y - 6 * s}Q${x - 12 * s} ${y - 2 * s} ${x - 3 * s} ${y}Z`, '#f6f0dc', 0.95) },
  birds: { kind: 's', draw: (k, x, y, s) => [[-40, 8, 1], [-10, -8, 0.85], [24, 4, 1], [52, -14, 0.8], [0, 26, 0.7]].map(([dx, dy, a]) => BIRD(x + dx * s, y + dy * s, 12 * s, a)).join('') },
  angel: { kind: 's', draw: (k, x, y, s) => G(k, x, y, 90 * s, 0.7) + WING(x, y, s, -1) + WING(x, y, s, 1) + E(x, y + 4 * s, 9 * s, 20 * s, '#fff1c4', 0.92) + C(x, y - 20 * s, 6.5 * s, '#fff6d6', 0.95) },
  pillar: { kind: 's', draw: (k, x, y, s) => R(x - 16 * s, y - 150 * s, 32 * s, 300 * s, `url(#${k.u}p)`) + G(k, x, y - 150 * s, 50 * s, 0.6) },
  hand: { kind: 's', draw: (k, x, y, s) => G(k, x, y, 70 * s, 0.5) + E(x, y, 20 * s, 16 * s, '#fff1c4', 0.7) + [[-14, -30], [-5, -36], [4, -36], [13, -28]].map(([dx, dy]) => L(x + dx * s * 0.7, y - 8 * s, x + dx * s, y + dy * s, '#fff1c4', 5 * s, 0.7)).join('') },
  voice: { kind: 's', draw: (k, x, y, s) => C(x, y, 4 * s, k.p.gold) + [18, 34, 52].map((rad) => S(d`M${x + rad * 0.6 * s} ${y - rad * 0.8 * s}Q${x + rad * 1.1 * s} ${y} ${x + rad * 0.6 * s} ${y + rad * 0.8 * s}`, k.p.gold, 1.6, 0.6) + S(d`M${x - rad * 0.6 * s} ${y - rad * 0.8 * s}Q${x - rad * 1.1 * s} ${y} ${x - rad * 0.6 * s} ${y + rad * 0.8 * s}`, k.p.gold, 1.6, 0.6)).join('') },
  eclipse: { kind: 's', draw: (k, x, y, s) => G(k, x, y, 80 * s, 0.5) + C(x, y, 44 * s, k.p.gold, 0.25) + C(x, y, 33 * s, k.p.fg) },
  // Feuer, Licht am Boden
  fire: { kind: 'g', draw: (k, x, y, s) => G(k, x, y - 30 * s, 90 * s, 0.5) + FLAME(x, y, 70 * s, '#f6a95a', 0.95) + FLAME(x, y + 2 * s, 40 * s, '#fff1c4', 0.9) },
  lamp: { kind: 'g', draw: (k, x, y, s) => G(k, x, y - 50 * s, 60 * s, 0.5) + L(x, y, x, y - 40 * s, k.p.fg, 4 * s) + P(d`M${x - 22 * s} ${y - 44 * s}Q${x} ${y - 30 * s} ${x + 22 * s} ${y - 44 * s}Z`, k.p.fg) + FLAME(x, y - 46 * s, 26 * s, '#ffd77a', 0.95) },
  bush: { kind: 'g', draw: (k, x, y, s) => G(k, x, y - 30 * s, 60 * s, 0.5) + C(x - 14 * s, y - 12 * s, 14 * s, k.p.fg) + C(x + 12 * s, y - 10 * s, 16 * s, k.p.fg) + C(x, y - 22 * s, 18 * s, k.p.fg) + FLAME(x - 12 * s, y - 36 * s, 30 * s, '#f6a95a', 0.95) + FLAME(x + 10 * s, y - 40 * s, 36 * s, '#f6a95a', 0.95) },
  // Pflanzen, Natur, Wasser
  tree: { kind: 'g', draw: treeArt },
  trees: { kind: 'g', draw: (k, x, y, s) => treeArt(k, x - 42 * s, y + 4 * s, 0.8 * s) + treeArt(k, x, y, s) + treeArt(k, x + 44 * s, y + 6 * s, 0.7 * s) },
  palm: { kind: 'g', draw: (k, x, y, s) => {
    const tx = x + 4 * s;
    const ty = y - 100 * s;
    return S(d`M${x} ${y}Q${x + 12 * s} ${y - 60 * s} ${tx} ${ty}`, k.p.fg, 6 * s) +
      [[-38, 6], [-22, -16], [4, -24], [26, -14], [40, 8]].map(([a, b]) => S(d`M${tx} ${ty}Q${tx + a * 0.5 * s} ${ty - 16 * s} ${tx + a * s} ${ty + b * s}`, k.p.fg, 3.5 * s)).join('');
  } },
  vine: { kind: 's', draw: (k, x, y, s) => S(d`M${x - 60 * s} ${y - 30 * s}Q${x} ${y + 26 * s} ${x + 60 * s} ${y - 30 * s}`, '#5f9e78', 2.5 * s, 0.9) + [[-30, 2], [-10, 8], [12, 8], [34, 0], [-44, -12], [46, -14]].map(([a, b]) => C(x + a * s, y + b * s, 3.5 * s, k.p.gold, 0.9)).join('') },
  wheat: { kind: 'g', draw: wheatArt },
  lily: { kind: 'g', draw: (k, x, y, s) => S(d`M${x} ${y}Q${x + 4 * s} ${y - 30 * s} ${x} ${y - 56 * s}`, '#5f9e78', 2 * s) + [-60, -30, 0, 30, 60].map((a) => { const t = (a * Math.PI) / 180; return E(x + Math.sin(t) * 10 * s, y - 62 * s - Math.cos(t) * 10 * s, 5 * s, 12 * s, '#f6dca0', 0.9, a); }).join('') },
  sprout: { kind: 'g', draw: (k, x, y, s) => {
    const h = 50 * s;
    return S(d`M${x} ${y}Q${x + 5 * s} ${y - h / 2} ${x} ${y - h}`, '#8fd19e', 2.5 * s) +
      P(d`M${x} ${y - h * 0.55}Q${x + 14 * s} ${y - h * 0.8} ${x + 12 * s} ${y - h * 0.5}Z`, '#8fd19e', 0.9) +
      P(d`M${x} ${y - h * 0.7}Q${x - 12 * s} ${y - h * 0.95} ${x - 10 * s} ${y - h * 0.65}Z`, '#8fd19e', 0.9);
  } },
  peak: { kind: 'g', draw: (k, x, y, s) => {
    const pts: Pt[] = [[x - 70 * s, y], [x - 22 * s, y - 74 * s], [x + 4 * s, y - 120 * s], [x + 36 * s, y - 60 * s], [x + 70 * s, y]];
    return P(`${smooth(pts)} Z`, k.p.far, 0.8) + S(smooth(pts.slice(1, 4)), k.p.gold, 1, 0.4);
  } },
  stone: { kind: 'g', draw: (k, x, y, s) => E(x, y - 10 * s, 26 * s, 17 * s, k.p.ridge) + S(d`M${x - 16 * s} ${y - 18 * s}Q${x - 4 * s} ${y - 26 * s} ${x + 10 * s} ${y - 22 * s}`, k.p.gold, 1, 0.4) },
  well: { kind: 'g', draw: (k, x, y, s) => R(x - 34 * s, y - 66 * s, 6 * s, 66 * s, k.p.fg) + R(x + 28 * s, y - 66 * s, 6 * s, 66 * s, k.p.fg) + R(x - 38 * s, y - 70 * s, 76 * s, 6 * s, k.p.fg) + E(x, y - 22 * s, 30 * s, 9 * s, k.p.fg) + R(x - 30 * s, y - 22 * s, 60 * s, 22 * s, k.p.fg) },
  waves: { kind: 'w', draw: (k) => WAVE(k, 328, 9, k.p.ridge, 0.95) + WAVE(k, 368, 7, k.p.fg, 0.95) },
  calm: { kind: 'w', draw: (k) => R(0, 338, 390, 506, k.p.ridge, 0.9) + L(0, 338, 390, 338, k.p.gold, 1, 0.35) + G(k, 195, 340, 110, 0.35) + E(195, 348, 60, 3, k.p.glow, 0.45) + E(195, 366, 30, 2, k.p.glow, 0.35) },
  fish: { kind: 's', draw: (k, x, y, s) => FISH(x, y, s, 0.9) },
  shoal: { kind: 's', draw: (k, x, y, s) => [[-30, 0], [0, -14], [30, 6], [-6, 18], [34, -18]].map(([dx, dy]) => FISH(x + dx * s, y + dy * s, s * 0.7, 0.8)).join('') },
  boat: { kind: 'g', draw: (k, x, y, s) => P(d`M${x - 40 * s} ${y - 12 * s}L${x + 40 * s} ${y - 12 * s}Q${x + 28 * s} ${y + 4 * s} ${x + 18 * s} ${y + 4 * s}L${x - 22 * s} ${y + 4 * s}Q${x - 34 * s} ${y + 4 * s} ${x - 40 * s} ${y - 12 * s}Z`, k.p.fg) + L(x, y - 12 * s, x, y - 84 * s, k.p.fg, 2.5 * s) + P(d`M${x + 3 * s} ${y - 82 * s}Q${x + 36 * s} ${y - 44 * s} ${x + 3 * s} ${y - 16 * s}Z`, '#f6e6c0', 0.85) },
  ark: { kind: 'g', draw: (k, x, y, s) => P(d`M${x - 64 * s} ${y - 44 * s}L${x + 64 * s} ${y - 44 * s}L${x + 52 * s} ${y}L${x - 52 * s} ${y}Z`, k.p.fg) + R(x - 40 * s, y - 84 * s, 80 * s, 40 * s, k.p.fg) + P(d`M${x - 46 * s} ${y - 82 * s}L${x} ${y - 112 * s}L${x + 46 * s} ${y - 82 * s}Z`, k.p.fg) + [-26, 6].map((dx) => R(x + dx * s, y - 70 * s, 14 * s, 12 * s, k.p.gold, 0.8)).join('') },
  // Tiere
  sheep: { kind: 'g', draw: (k, x, y, s) => sheepArt(k, x - 24 * s, y, s * 0.8) + sheepArt(k, x + 14 * s, y, s) + sheepArt(k, x + 46 * s, y + 4 * s, s * 0.7) },
  lamb: { kind: 'g', draw: (k, x, y, s) => G(k, x, y - 28 * s, 60 * s, 0.6) + sheepArt(k, x, y, s * 0.9, '#f6ecd0') },
  shepherd: { kind: 'g', draw: (k, x, y, s) => FIG(x, y, 170 * s, 'staff', k.p.fg) + sheepArt(k, x + 42 * s, y, s * 0.6) + sheepArt(k, x + 66 * s, y, s * 0.55) },
  camel: { kind: 'g', draw: (k, x, y, s) => camelArt(k, x, y, s) },
  camels: { kind: 'g', draw: (k, x, y, s) => camelArt(k, x - 30 * s, y, s) + camelArt(k, x + 34 * s, y + 6 * s, s * 0.8) },
  donkey: { kind: 'g', draw: (k, x, y, s) => E(x, y - 34 * s, 30 * s, 14 * s, k.p.fg) + S(d`M${x + 22 * s} ${y - 36 * s}L${x + 30 * s} ${y - 62 * s}`, k.p.fg, 9 * s) + E(x + 34 * s, y - 66 * s, 12 * s, 7 * s, k.p.fg, 1, -20) + S(d`M${x - 18 * s} ${y - 26 * s}L${x - 20 * s} ${y}M${x - 6 * s} ${y - 26 * s}L${x - 6 * s} ${y}M${x + 14 * s} ${y - 26 * s}L${x + 14 * s} ${y}M${x + 24 * s} ${y - 26 * s}L${x + 26 * s} ${y}`, k.p.fg, 4 * s) },
  lion: { kind: 'g', draw: (k, x, y, s) => E(x, y - 36 * s, 44 * s, 18 * s, k.p.fg) + C(x + 34 * s, y - 52 * s, 22 * s, k.p.fg) + C(x + 40 * s, y - 44 * s, 15 * s, k.p.fg) + S(d`M${x - 40 * s} ${y - 40 * s}Q${x - 60 * s} ${y - 60 * s} ${x - 54 * s} ${y - 16 * s}`, k.p.fg, 3 * s) + S(d`M${x - 26 * s} ${y - 24 * s}L${x - 26 * s} ${y}M${x + 14 * s} ${y - 24 * s}L${x + 14 * s} ${y}`, k.p.fg, 6 * s) },
  serpent: { kind: 'g', draw: (k, x, y, s) => S(d`M${x - 64 * s} ${y}Q${x - 30 * s} ${y - 44 * s} ${x} ${y - 14 * s}T${x + 64 * s} ${y - 30 * s}`, k.p.fg, 9 * s) + E(x + 64 * s, y - 30 * s, 9 * s, 6 * s, k.p.fg) },
  // Orte und Bauten
  tent: { kind: 'g', draw: (k, x, y, s) => G(k, x, y - 14 * s, 50 * s, 0.4) + P(d`M${x - 56 * s} ${y}Q${x - 30 * s} ${y - 64 * s} ${x} ${y - 90 * s}Q${x + 30 * s} ${y - 64 * s} ${x + 56 * s} ${y}Z`, k.p.fg) + P(d`M${x - 14 * s} ${y}Q${x} ${y - 44 * s} ${x + 14 * s} ${y}Z`, k.p.glow, 0.85) },
  house: { kind: 'g', draw: (k, x, y, s) => G(k, x, y - 26 * s, 50 * s, 0.35) + R(x - 38 * s, y - 56 * s, 76 * s, 56 * s, k.p.fg) + P(d`M${x - 48 * s} ${y - 52 * s}L${x} ${y - 96 * s}L${x + 48 * s} ${y - 52 * s}Z`, k.p.fg) + R(x - 12 * s, y - 36 * s, 22 * s, 22 * s, k.p.glow, 0.95) },
  tower: { kind: 'g', draw: (k, x, y, s) => P(d`M${x - 28 * s} ${y}L${x - 20 * s} ${y - 190 * s}L${x + 20 * s} ${y - 190 * s}L${x + 28 * s} ${y}Z`, k.p.fg) + R(x - 24 * s, y - 196 * s, 48 * s, 10 * s, k.p.fg) + R(x - 26 * s, y - 120 * s, 52 * s, 6 * s, k.p.fg) + C(x, y - 150 * s, 2.5 * s, k.p.gold, 0.8) + C(x, y - 90 * s, 2.5 * s, k.p.gold, 0.8) },
  walls: { kind: 'w', draw: (k) => R(0, 330, 390, 80, k.p.fg) + Array.from({ length: 17 }, (_, i) => R(i * 24, 314, 12, 18, k.p.fg)).join('') },
  gate: { kind: 'g', draw: (k, x, y, s) => P(d`M${x - 44 * s} ${y}V${y - 62 * s}Q${x} ${y - 110 * s} ${x + 44 * s} ${y - 62 * s}V${y}Z`, k.p.fg) + G(k, x, y - 30 * s, 70 * s, 0.5) + P(d`M${x - 22 * s} ${y}V${y - 40 * s}Q${x} ${y - 72 * s} ${x + 22 * s} ${y - 40 * s}V${y}Z`, k.p.glow, 0.75) },
  door: { kind: 'g', draw: (k, x, y, s) => P(d`M${x - 26 * s} ${y}V${y - 62 * s}Q${x} ${y - 84 * s} ${x + 26 * s} ${y - 62 * s}V${y}Z`, k.p.fg) + R(x - 14 * s, y - 54 * s, 28 * s, 54 * s, k.p.glow, 0.7) },
  columns: { kind: 'g', draw: (k, x, y, s) => R(x - 96 * s, y - 166 * s, 192 * s, 12 * s, k.p.fg) + [-1.5, -0.5, 0.5, 1.5].map((i) => {
    const cx = x + i * 46 * s;
    return R(cx - 8 * s, y - 140 * s, 16 * s, 140 * s, k.p.fg) + R(cx - 12 * s, y - 146 * s, 24 * s, 8 * s, k.p.fg) + R(cx - 12 * s, y - 4 * s, 24 * s, 4 * s, k.p.fg);
  }).join('') },
  altar: { kind: 'g', draw: (k, x, y, s) => G(k, x, y - 60 * s, 60 * s, 0.5) + R(x - 40 * s, y - 34 * s, 80 * s, 34 * s, k.p.fg) + R(x - 46 * s, y - 40 * s, 92 * s, 8 * s, k.p.fg) + FLAME(x, y - 40 * s, 56 * s, '#f6a95a', 0.95) },
  throne: { kind: 'g', draw: (k, x, y, s) => R(x - 36 * s, y - 44 * s, 72 * s, 14 * s, k.p.fg) + R(x - 42 * s, y - 150 * s, 12 * s, 112 * s, k.p.fg) + R(x - 30 * s, y - 30 * s, 8 * s, 30 * s, k.p.fg) + R(x + 22 * s, y - 30 * s, 8 * s, 30 * s, k.p.fg) + C(x - 36 * s, y - 154 * s, 6 * s, k.p.gold, 0.8) },
  bridge: { kind: 'g', draw: (k, x, y, s) => P(d`M${x - 80 * s} ${y}Q${x} ${y - 70 * s} ${x + 80 * s} ${y}L${x + 80 * s} ${y + 6 * s}Q${x} ${y - 62 * s} ${x - 80 * s} ${y + 6 * s}Z`, k.p.fg) },
  path: { kind: 'w', draw: (k) => P('M150 844Q210 620 180 480Q160 400 195 330L205 330Q240 400 222 480Q248 620 250 844Z', k.p.ridge, 0.9) + S('M180 480Q160 400 195 330', k.p.gold, 1, 0.3) + S('M222 480Q240 400 205 330', k.p.gold, 1, 0.3) },
  ladder: { kind: 's', draw: (k, x, y, s) => G(k, x, y, 90 * s, 0.6) + L(x - 16 * s, y - 80 * s, x - 16 * s, y + 80 * s, k.p.fg, 3 * s) + L(x + 16 * s, y - 80 * s, x + 16 * s, y + 80 * s, k.p.fg, 3 * s) + Array.from({ length: 8 }, (_, i) => L(x - 16 * s, y - 70 * s + i * 20 * s, x + 16 * s, y - 70 * s + i * 20 * s, k.p.fg, 2.5 * s)).join('') + C(x, y - 84 * s, 4 * s, k.p.sun) },
  tomb: { kind: 'g', draw: (k, x, y, s) => G(k, x, y - 6 * s, 60 * s, 0.4) + P(d`M${x - 64 * s} ${y}Q${x - 62 * s} ${y - 94 * s} ${x} ${y - 98 * s}Q${x + 62 * s} ${y - 94 * s} ${x + 64 * s} ${y}Z`, k.p.ridge) + P(d`M${x - 16 * s} ${y}Q${x - 14 * s} ${y - 44 * s} ${x} ${y - 46 * s}Q${x + 14 * s} ${y - 44 * s} ${x + 16 * s} ${y}Z`, k.p.fg) + C(x + 46 * s, y - 20 * s, 24 * s, k.p.far, 0.9) },
  table: { kind: 'g', draw: (k, x, y, s) => R(x - 70 * s, y - 36 * s, 140 * s, 8 * s, k.p.fg) + R(x - 60 * s, y - 28 * s, 8 * s, 28 * s, k.p.fg) + R(x + 52 * s, y - 28 * s, 8 * s, 28 * s, k.p.fg) + M.bread.draw(k, x - 18 * s, y - 42 * s, s * 0.6) + M.cup.draw(k, x + 30 * s, y - 46 * s, s * 0.6) },
  // Gegenstände
  tablets: { kind: 's', draw: (k, x, y, s) => TABLET(k, x - 14 * s, y + 4 * s, 0.8 * s) + TABLET(k, x + 14 * s, y - 2 * s, s) },
  scroll: { kind: 's', draw: (k, x, y, s) => R(x - 34 * s, y - 16 * s, 68 * s, 32 * s, '#f6e6c0', 0.92, 4 * s) + C(x - 34 * s, y, 8 * s, '#e6d1a0') + C(x + 34 * s, y, 8 * s, '#e6d1a0') + [0, 1, 2, 3].map((i) => L(x - 22 * s, y - 8 * s + i * 8 * s, x + 22 * s, y - 8 * s + i * 8 * s, k.p.ridge, 1, 0.35)).join('') },
  cup: { kind: 's', draw: (k, x, y, s) => G(k, x, y - 6 * s, 50 * s, 0.5) + P(d`M${x - 16 * s} ${y - 24 * s}H${x + 16 * s}Q${x + 16 * s} ${y + 4 * s} ${x} ${y + 6 * s}Q${x - 16 * s} ${y + 4 * s} ${x - 16 * s} ${y - 24 * s}Z`, k.p.gold) + R(x - 3 * s, y + 6 * s, 6 * s, 20 * s, k.p.gold) + E(x, y + 28 * s, 14 * s, 4 * s, k.p.gold) },
  bread: { kind: 's', draw: (k, x, y, s) => E(x - 12 * s, y, 18 * s, 11 * s, '#e8b64c', 0.95) + E(x + 14 * s, y + 4 * s, 16 * s, 10 * s, '#e8b64c', 0.95) + L(x - 20 * s, y - 4 * s, x - 6 * s, y - 8 * s, '#c99a3a', 1.2 * s, 0.7) + L(x + 8 * s, y + 2 * s, x + 20 * s, y - 2 * s, '#c99a3a', 1.2 * s, 0.7) },
  cross: { kind: 's', draw: (k, x, y, s) => G(k, x, y, 60 * s, 0.5) + R(x - 4 * s, y - 40 * s, 8 * s, 80 * s, '#f6dca0') + R(x - 24 * s, y - 18 * s, 48 * s, 8 * s, '#f6dca0') },
  crown: { kind: 's', draw: (k, x, y, s) => P(d`M${x - 40 * s} ${y + 20 * s}L${x - 40 * s} ${y - 16 * s}L${x - 18 * s} ${y + 2 * s}L${x} ${y - 30 * s}L${x + 18 * s} ${y + 2 * s}L${x + 40 * s} ${y - 16 * s}L${x + 40 * s} ${y + 20 * s}Z`, k.p.gold, 0.95) + C(x - 40 * s, y - 18 * s, 4 * s, k.p.gold) + C(x, y - 32 * s, 4 * s, k.p.gold) + C(x + 40 * s, y - 18 * s, 4 * s, k.p.gold) },
  harp: { kind: 's', draw: (k, x, y, s) => S(d`M${x - 34 * s} ${y + 36 * s}Q${x - 46 * s} ${y - 6 * s} ${x + 6 * s} ${y - 36 * s}`, k.p.gold, 2.4 * s) + Array.from({ length: 6 }, (_, i) => L(x - 24 * s + i * 6 * s, y + 30 * s, x - 16 * s + i * 7 * s, y - 28 * s + i * 3 * s, k.p.gold, 0.8 * s, 0.5)).join('') },
  chains: { kind: 's', draw: (k, x, y, s) => CHAIN(x, y, s, k.p.gold) },
  sword: { kind: 's', draw: (k, x, y, s) => P(d`M${x - 3 * s} ${y - 52 * s}H${x + 3 * s}V${y + 18 * s}H${x - 3 * s}Z`, '#e9ecf7', 0.85) + R(x - 16 * s, y + 18 * s, 32 * s, 5 * s, k.p.gold) + R(x - 2.5 * s, y + 23 * s, 5 * s, 14 * s, k.p.gold) + C(x, y + 40 * s, 4 * s, k.p.gold) },
  hands: { kind: 's', draw: (k, x, y, s) => E(x - 12 * s, y, 14 * s, 26 * s, '#e9ecf7', 0.8, 20) + E(x + 12 * s, y, 14 * s, 26 * s, '#e9ecf7', 0.8, -20) },
  heart: { kind: 's', draw: (k, x, y, s) => P(d`M${x} ${y + 18 * s}C${x - 26 * s} ${y + 4 * s} ${x - 30 * s} ${y - 18 * s} ${x - 14 * s} ${y - 24 * s}C${x - 6 * s} ${y - 27 * s} ${x - 2 * s} ${y - 18 * s} ${x} ${y - 10 * s}C${x + 2 * s} ${y - 18 * s} ${x + 6 * s} ${y - 27 * s} ${x + 14 * s} ${y - 24 * s}C${x + 30 * s} ${y - 18 * s} ${x + 26 * s} ${y + 4 * s} ${x} ${y + 18 * s}Z`, k.p.gold, 0.9) },
  // Menschen (ohne Gesicht)
  figure: { kind: 'g', draw: (k, x, y, s) => FIG(x, y, 210 * s, 'stand', k.p.fg) },
  raised: { kind: 'g', draw: (k, x, y, s) => FIG(x, y, 210 * s, 'raise', k.p.fg) },
  kneeling: { kind: 'g', draw: (k, x, y, s) => FIG(x, y, 210 * s, 'kneel', k.p.fg) },
  sleeper: { kind: 'g', draw: (k, x, y, s) => FIG(x, y, 170 * s, 'lie', k.p.fg) },
  walker: { kind: 'g', draw: (k, x, y, s) => FIG(x, y, 220 * s, 'walk', k.p.fg) },
  child: { kind: 'g', draw: (k, x, y, s) => FIG(x, y, 110 * s, 'stand', k.p.fg) },
  king: { kind: 'g', draw: (k, x, y, s) => FIG(x, y, 170 * s, 'stand', k.p.fg) + P(d`M${x - 9 * s} ${y - 164 * s}L${x - 9 * s} ${y - 176 * s}L${x - 4 * s} ${y - 170 * s}L${x} ${y - 180 * s}L${x + 4 * s} ${y - 170 * s}L${x + 9 * s} ${y - 176 * s}L${x + 9 * s} ${y - 164 * s}Z`, k.p.gold) },
  figures: { kind: 'g', draw: (k, x, y, s) => FIG(x - 16 * s, y, 170 * s, 'stand', k.p.fg) + FIG(x + 22 * s, y, 150 * s, 'kneel', k.p.fg) },
  crowd: { kind: 'g', draw: (k, x, y, s) => Array.from({ length: 6 }, (_, i) => FIG(x + (i - 2.5) * 24 * s + (k.r() - 0.5) * 8 * s, y + k.r() * 6 * s, (110 + k.r() * 40) * s, 'stand', k.p.fg)).join('') },
};

// --- Szenen: Landschaft und Raum hinter den Motiven ---
const SCENES: Record<string, Scene> = {
  hill: (k) => fill(hills(k, 318, 22), k.p.far, 0.55) + fill(hills(k, 352, 20), k.p.ridge, 0.9) + fill(hills(k, 398, 12), k.p.fg),
  sky: (k) => CLOUD(70, 300, 22, k.p.cloud, 0.45) + CLOUD(310, 330, 26, k.p.cloud, 0.4) + fill(hills(k, 392, 14), k.p.fg),
  cosmos: (k) => E(200, 200, 240, 36, k.p.far, 0.22, -28) + E(200, 200, 160, 14, k.p.glow, 0.14, -28) + fill(hills(k, 414, 6, 4), k.p.fg),
  glow: (k) => RAYS(k, k.lx, k.ly, 14, 40, 200, k.p.gold, 0.12) + RING(k.lx, k.ly, 60, k.p.gold, 1.2, 0.5) + RING(k.lx, k.ly, 104, k.p.gold, 1, 0.3) + RING(k.lx, k.ly, 160, k.p.gold, 1, 0.15) + fill(hills(k, 392, 10, 4), k.p.fg, 0.9),
  sea: (k) => R(0, 330, 390, 514, k.p.ridge, 0.95) + L(0, 330, 390, 330, k.p.gold, 1, 0.4) + RIPPLES(k, 350, 7, k.p.gold, 0.3) + E(k.lx, 338, 34, 3, k.p.glow, 0.5) + E(k.lx, 352, 20, 2, k.p.glow, 0.35),
  shore: (k) => R(0, 296, 390, 70, k.p.ridge, 0.95) + RIPPLES(k, 306, 4, k.p.gold, 0.3) + fill([[0, 372], [120, 352], [250, 366], [390, 350]], k.p.fg) + S(smooth([[0, 362], [120, 342], [250, 356], [390, 340]]), '#e9ecf7', 1.2, 0.4),
  river: (k) => fill(hills(k, 318, 18), k.p.far, 0.5) + fill(hills(k, 350, 14), k.p.ridge, 0.9) + S('M195 430C150 392 240 362 196 330S206 302 232 298', k.p.far, 16, 0.55) + S('M195 430C150 392 240 362 196 330S206 302 232 298', k.p.gold, 1, 0.35),
  desert: (k) => fill(hills(k, 320, 14), k.p.far, 0.6) + fill(hills(k, 352, 16), k.p.ridge, 0.85) + fill(hills(k, 392, 10), k.p.fg) + L(0, 326, 390, 326, k.p.gold, 1, 0.25),
  mountain: (k) => {
    const far = jitter(k, [[0, 420], [60, 330], [120, 270], [178, 196], [236, 262], [290, 220], [345, 280], [390, 340]], 16);
    const near = jitter(k, [[0, 400], [70, 330], [140, 300], [200, 262], [262, 320], [330, 292], [390, 360]], 16);
    return fill(far, k.p.far, 0.7) + S(smooth(far), k.p.gold, 1, 0.4) + fill(near, k.p.ridge, 0.95) + fill(hills(k, 392, 10), k.p.fg);
  },
  valley: (k) => fill(hills(k, 300, 28), k.p.far, 0.55) + fill(hills(k, 342, 14), k.p.ridge, 0.9) + S('M160 844C170 780 210 720 196 650S226 520 250 470', k.p.far, 12, 0.5) + S('M160 844C170 780 210 720 196 650S226 520 250 470', k.p.gold, 1, 0.3),
  garden: (k) => fill(hills(k, 336, 12), k.p.ridge, 0.9) + treeArt(k, 52, 372, 0.8) + treeArt(k, 340, 366, 0.9) + treeArt(k, 118, 392, 0.6) + G(k, 195, 330, 90, 0.3),
  field: (k) => fill(hills(k, 346, 8), k.p.ridge, 0.95) + Array.from({ length: 8 }, (_, i) => wheatArt(k, 14 + i * 50 + k.r() * 10, 404 - (i % 2) * 12, 0.7 + k.r() * 0.2)).join('') + G(k, 195, 330, 120, 0.2),
  wilderness: (k) => fill(hills(k, 322, 26), k.p.far, 0.4) + fill(hills(k, 356, 18), k.p.ridge, 0.95) + fill(hills(k, 398, 10), k.p.fg) + M.stone.draw(k, 80, 372, 0.8) + M.stone.draw(k, 300, 384, 1),
  city: (k) => {
    let o = G(k, 195, 330, 100, 0.25);
    for (let x = -4; x < 394; ) {
      const w = 20 + k.r() * 28;
      const h = 50 + k.r() * 120;
      o += R(x, 392 - h, w, h + 40, k.p.fg);
      if (k.r() < 0.5) o += C(x + w / 2, 392 - h + 14, 1.4, k.p.gold, 0.8);
      x += w + 3;
    }
    return o;
  },
  temple: (k) => G(k, 195, 250, 150, 0.35) + R(0, 370, 390, 74, k.p.fg) + R(60, 356, 270, 14, k.p.fg) + P('M60 210L195 160L330 210Z', k.p.fg) + R(60, 210, 270, 14, k.p.fg) + Array.from({ length: 6 }, (_, i) => R(82 + i * 42, 224, 14, 132, k.p.fg)).join(''),
  palace: (k) => R(0, 372, 390, 472, k.p.fg) + Array.from({ length: 5 }, (_, i) => {
    const x = 28 + i * 80;
    return P(d`M${x} 372V302A28 28 0 0 1 ${x + 56} 302V372Z`, k.p.ridge, 0.95) + G(k, x + 28, 330, 16, 0.6);
  }).join('') + R(0, 290, 390, 12, k.p.fg),
  room: (k) => R(0, 0, 390, 400, k.p.ridge, 0.9) + R(230, 90, 110, 150, k.p.glow, 0.85) + L(285, 90, 285, 240, k.p.ridge, 3) + L(230, 165, 340, 165, k.p.ridge, 3) + G(k, 285, 165, 130, 0.35) + R(60, 360, 270, 12, k.p.fg) + R(80, 372, 8, 60, k.p.fg) + R(302, 372, 8, 60, k.p.fg),
  cave: () => P('M0 0H390V480H0Z', '#070a1c') + P('M130 480V300Q195 200 260 300V480Z', '#1d2a55', 0.9),
};

// Pro Zeit: Himmelsfarben, Sternzahl (siehe unten) und der Himmelskörper, der zur Zeit passt.
const PALS: Record<string, Pal> = {
  night: { top: '#050818', mid: '#131c48', low: '#262a5c', glow: '#ffe7a3', sun: '#fff1c4', fg: '#04050d', far: '#2b3870', ridge: '#0c1232', gold: '#f6c56a', cloud: '#3a4884' },
  dawn: { top: '#1b2250', mid: '#5a4a88', low: '#e6a07c', glow: '#ffd9a0', sun: '#ffe2b0', fg: '#1a1232', far: '#c4809f', ridge: '#3b2a52', gold: '#ffd08a', cloud: '#d88fa0' },
  day: { top: '#1d4c86', mid: '#4a84b8', low: '#b9dcea', glow: '#fff4d0', sun: '#fff6d8', fg: '#132e58', far: '#9cc6dc', ridge: '#295c86', gold: '#ffe199', cloud: '#e4f0f8' },
  dusk: { top: '#161a4a', mid: '#4a3278', low: '#e5845a', glow: '#ffc57a', sun: '#ffd27f', fg: '#110d2c', far: '#c05f7c', ridge: '#37234f', gold: '#ffc46b', cloud: '#7a5a9a' },
  storm: { top: '#09101f', mid: '#1c2a47', low: '#44547a', glow: '#c9d6f0', sun: '#dde6f6', fg: '#060a16', far: '#5a6c96', ridge: '#18243c', gold: '#b8c8e8', cloud: '#34446a' },
  glory: { top: '#07102a', mid: '#2a2352', low: '#6e5428', glow: '#ffe7a3', sun: '#fff1c4', fg: '#09071a', far: '#84643a', ridge: '#271f3e', gold: '#f6c56a', cloud: '#5a4a7a' },
};
const STARS: Record<string, number> = { night: 46, glory: 18, dawn: 10, dusk: 14, day: 0, storm: 0 };
const CELESTIAL: Record<string, string> = { night: 'moon', dawn: 'sun', day: 'sun', dusk: 'sun', glory: 'sun', storm: '' };
const LIGHT_MOTIFS = ['sun', 'moon', 'light', 'eclipse'];
// Platz der Motive: 1. Motiv ist der Hauptteil in der Mitte, die weiteren links, rechts und oben.
const SLOTS: [number, number, number][] = [[195, 236, 1], [62, 282, 0.74], [330, 262, 0.74], [100, 146, 0.56]];

const defs = (k: Ctx) => {
  const { p, u } = k;
  return `<defs>` +
    `<linearGradient id="${u}s" x2="0" y2="1"><stop offset="0" stop-color="${p.top}"/><stop offset=".55" stop-color="${p.mid}"/><stop offset="1" stop-color="${p.low}"/></linearGradient>` +
    `<radialGradient id="${u}g"><stop offset="0" stop-color="${p.glow}" stop-opacity=".95"/><stop offset=".35" stop-color="${p.glow}" stop-opacity=".3"/><stop offset="1" stop-color="${p.glow}" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="${u}p" x2="0" y2="1"><stop offset="0" stop-color="${p.glow}" stop-opacity="0"/><stop offset=".5" stop-color="${p.glow}" stop-opacity=".55"/><stop offset="1" stop-color="${p.glow}" stop-opacity="0"/></linearGradient>` +
    `<linearGradient id="${u}d" x2="0" y2="1"><stop offset="0" stop-color="#05060f" stop-opacity="0"/><stop offset=".5" stop-color="#05060f" stop-opacity=".75"/><stop offset="1" stop-color="#05060f" stop-opacity=".95"/></linearGradient>` +
    `</defs>`;
};
const starField = (k: Ctx, cnt: number) =>
  Array.from({ length: cnt }, () => C(k.r() * 390, k.r() * 280, 0.4 + k.r() * 1.1, k.p.sun, 0.3 + k.r() * 0.6)).join('');

export function verseArt(spec: string, ref: string): string {
  const seed = hash(String(ref ?? ''));
  const r = rng(seed);
  let scene = '';
  let time = '';
  const motifs: string[] = [];
  for (const w of String(spec ?? '').toLowerCase().split(/[\s|,;]+/)) {
    if (!w) continue;
    if (!scene && has(SCENES, w)) scene = w;
    else if (!time && has(PALS, w)) time = w;
    else if (motifs.length < 4 && has(M, w) && !motifs.includes(w)) motifs.push(w);
  }
  scene = scene || 'hill';
  time = time || 'dusk';
  if (!motifs.length) motifs.push('light');

  const u = `v${(seed % 0xffffff).toString(36)}`;
  const k: Ctx = { p: PALS[time], r, u, lx: 110 + r() * 170, ly: 96 + r() * 74 };
  const celestialName = CELESTIAL[time];
  const celestial = !motifs.some((w) => LIGHT_MOTIFS.includes(w)) && celestialName ? M[celestialName].draw(k, k.lx, k.ly, 1) : '';
  const stars = starField(k, Math.round((STARS[time] ?? 0) * (motifs.length > 2 ? 0.7 : 1)));
  const wide = motifs.filter((w) => M[w].kind === 'w').map((w) => M[w].draw(k, 0, 0, 1)).join('');
  const objs = motifs.filter((w) => M[w].kind !== 'w');
  let mot = '';
  for (let i = objs.length - 1; i >= 0; i--) { // hinten zuerst, das Hauptmotiv liegt oben
    const m = M[objs[i]];
    const [sx, sy, ss] = SLOTS[i];
    mot += m.draw(k, sx, m.kind === 'g' ? Math.max(330, Math.min(402, sy + 92 * ss)) : sy, ss);
  }
  const body = R(0, 0, 390, 844, `url(#${u}s)`) + stars + G(k, k.lx, k.ly, 150, 0.32) + celestial +
    SCENES[scene](k) + wide + mot +
    R(0, 380, 390, 464, `url(#${u}d)`); // ruhiger, dunkler Bereich für den Verstext
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" preserveAspectRatio="xMidYMax slice">${defs(k)}${body}</svg>`;
}

// Vokabular für Spec-Schreiber und Self-Check.
export const VERSE_ART_VOCAB = { scenes: Object.keys(SCENES), times: Object.keys(PALS), motifs: Object.keys(M) };
