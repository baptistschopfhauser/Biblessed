import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { CHAPTER_ART } from '@/lib/chapterArt';

// Portrait full-screen backdrop behind the verse: 360x780 units, horizon at y=300, text sits on the darker lower half.
const W = 360, H = 780, HZ = 300;
// [sky top, sky at horizon, far ridge, near ridge, star field count]
const SKY: Record<string, [string, string, string, string, number]> = {
  dawn: ['#1E1B3A', '#C9774F', '#2A1F2A', '#17131A', 25],
  day: ['#17406B', '#7DB2D3', '#1D3A33', '#10201F', 0],
  dusk: ['#241E45', '#B8644A', '#2A1C22', '#150F14', 40],
  night: ['#04061A', '#1B2B56', '#0C1220', '#070A12', 110],
  light: ['#2A2412', '#D9B055', '#2E2A18', '#14120A', 0],
  deep: ['#151C27', '#566879', '#1A222A', '#0E141A', 0],
};
// Larger, named stars (Jacob's sons, the generations …): chapter spec "stars:12" shows the first 12.
const STARS = [[60, 60], [150, 30], [250, 65], [320, 120], [40, 140], [110, 100], [190, 125], [280, 175], [90, 205], [200, 220], [310, 240], [150, 175]];
const BROWN = '#7A5A3A', SAND = '#D9B98A', GOLD = '#D9B45A', GREEN = '#5E8C4E';

// Deterministic faint star field so a chapter always looks the same.
const field = (n: number) => {
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return [...Array(n)].map((_, i) => <Circle key={i} cx={r() * W} cy={r() * r() * 260 + r() * 25} r={0.5 + r() * 0.9} fill="#FFF6D5" opacity={0.35 + r() * 0.5} />);
};

// `abs` motifs use screen coordinates; the others are drawn in a 320x160 scene space that is scaled onto the horizon.
type Motif = { layer: number; x: number; abs?: boolean; draw: (x: number, n: number, sky: string) => ReactNode };

const lamb = (x: number, s = 1) => (
  <G key={x}>
    <Ellipse cx={x} cy={118} rx={9 * s} ry={6 * s} fill="#F5F0E6" />
    <Circle cx={x + 9 * s} cy={114} r={3.4 * s} fill="#4A3E36" />
    <Path d={`M${x - 5 * s} 122v7M${x + 4 * s} 122v7`} stroke="#4A3E36" strokeWidth={1.6} />
  </G>
);

const camel = (x: number, s = 1) => (
  <G key={x} transform={`translate(${x} 0) scale(${s}) translate(${-x} 0)`}>
    <Ellipse cx={x} cy={112} rx={16} ry={8} fill="#8A6A45" />
    <Circle cx={x - 4} cy={103} r={6} fill="#8A6A45" />
    <Path d={`M${x + 12} 108Q${x + 20} 100 ${x + 22} 92`} stroke="#8A6A45" strokeWidth={5} strokeLinecap="round" fill="none" />
    <Ellipse cx={x + 25} cy={91} rx={5} ry={3} fill="#8A6A45" />
    <Path d={`M${x - 10} 118v13M${x - 4} 118v13M${x + 6} 118v13M${x + 12} 118v13`} stroke="#6E5236" strokeWidth={2.5} />
  </G>
);

const MOTIFS: Record<string, Motif> = {
  sun: { layer: 0, x: 250, abs: true, draw: (x, _n, sky) => {
    const cx = x * 1.1, y = sky === 'dawn' || sky === 'dusk' ? HZ - 35 : 110;
    return <G><Circle cx={cx} cy={y} r={190} fill="url(#glowW)" /><Circle cx={cx} cy={y} r={44} fill="#FFE7A8" opacity={0.3} /><Circle cx={cx} cy={y} r={30} fill="#FFD36B" /></G>;
  } },
  moon: { layer: 0, x: 255, abs: true, draw: (x) => <G>
    <Circle cx={x * 1.1} cy={90} r={120} fill="url(#glowC)" /><Circle cx={x * 1.1} cy={90} r={26} fill="#F1ECD2" />
    <Circle cx={x * 1.1 - 8} cy={83} r={5} fill="#DDD5B0" /><Circle cx={x * 1.1 + 7} cy={98} r={3.5} fill="#DDD5B0" />
  </G> },
  stars: { layer: 0, x: 0, abs: true, draw: (_x, n) => <G>{STARS.slice(0, n || 8).map(([x, y], i) => <G key={i}><Circle cx={x} cy={y} r={16} fill="url(#glowW)" /><Circle cx={x} cy={y} r={i % 3 ? 2.4 : 3.6} fill="#FFF6D5" /></G>)}</G> },
  rainbow: { layer: 0.5, x: 160, draw: (x) => <G>{['#E26A5A', '#F0A04B', '#F2D45C', '#7DB36A', '#5B9BD0', '#8E7CC3'].map((c, i) => <Path key={c} d={`M${x - 100 + i * 6} 122A${100 - i * 6} ${100 - i * 6} 0 0 1 ${x + 100 - i * 6} 122`} stroke={c} strokeWidth={5} fill="none" opacity={0.8} />)}</G> },
  mountain: { layer: 1, x: 160, draw: (x) => <G>
    <Path d={`M${x + 20} 120L${x + 80} 48L${x + 140} 120Z`} fill="#6E7088" />
    <Path d={`M${x - 76} 120L${x} 20L${x + 76} 120Z`} fill="#555770" />
    <Path d={`M${x - 16} 60L${x} 20L${x + 16} 60L${x + 5} 54L${x - 5} 62Z`} fill="#E8E8F2" />
  </G> },
  pyramid: { layer: 1, x: 220, draw: (x) => <G><Path d={`M${x - 52} 120L${x} 44L${x + 52} 120Z`} fill="#B8975A" /><Path d={`M${x} 44L${x + 52} 120L${x} 120Z`} fill="#8E723F" /></G> },
  city: { layer: 1, x: 160, draw: (x) => <G>
    {[[-50, 30, 50], [-20, 24, 70], [4, 28, 58], [32, 22, 44], [-34, 16, 36]].map(([dx, w, h], i) => <Rect key={i} x={x + dx} y={122 - h} width={w} height={h} fill="#8A7E6C" stroke="#6E6354" />)}
    <Path d={`M${x - 20} 52a12 12 0 0 1 24 0Z`} fill="#6E6354" />
    {[[-44, 84], [-12, 70], [10, 80], [38, 92]].map(([dx, y], i) => <Rect key={i} x={x + dx} y={y} width={4} height={7} fill="#F2C56A" />)}
  </G> },
  tower: { layer: 1, x: 160, draw: (x) => <G>
    {[0, 1, 2, 3, 4, 5].map((i) => <Rect key={i} x={x - 28 + i * 4} y={122 - (i + 1) * 21} width={56 - i * 8} height={21} fill={i % 2 ? '#9A7650' : '#85633F'} stroke="#5E4529" />)}
    <Path d={`M${x - 8} 0L${x} -14L${x + 8} 0`} stroke={BROWN} strokeWidth={2} fill="none" />
  </G> },
  sea: { layer: 3, x: 0, draw: () => <G><Rect x={-60} y={125} width={440} height={330} fill="url(#sea)" />{[0, 1, 2, 3, 4].map((i) => <Path key={i} d={`M${i * 90 - 40} ${130 + (i % 2) * 18}q15 -8 30 0t30 0`} stroke="#fff" strokeOpacity={0.3} strokeWidth={2} fill="none" />)}</G> },
  river: { layer: 3, x: 0, draw: () => <Path d="M-20 130Q80 118 160 130T340 128V152Q240 162 160 152T-20 154Z" fill="#4F86AE" opacity={0.85} /> },
  tent: { layer: 4, x: 160, draw: (x) => <G><Path d={`M${x - 28} 128L${x} 88L${x + 28} 128Z`} fill={SAND} /><Path d={`M${x - 7} 128L${x} 102L${x + 7} 128Z`} fill="#F2C56A" /></G> },
  tree: { layer: 4, x: 160, draw: (x) => <G><Rect x={x - 3} y={96} width={6} height={32} fill={BROWN} /><Circle cx={x} cy={84} r={25} fill={GREEN} /><Circle cx={x - 8} cy={78} r={13} fill="#74A562" /></G> },
  fruittree: { layer: 4, x: 160, draw: (x) => <G><Circle cx={x} cy={88} r={50} fill="url(#glowW)" /><Rect x={x - 3} y={96} width={6} height={32} fill={BROWN} /><Circle cx={x} cy={84} r={26} fill={GREEN} />{[[-10, 78], [8, 86], [-2, 96], [12, 72]].map(([dx, y], i) => <Circle key={i} cx={x + dx} cy={y} r={3.4} fill="#F2B84A" />)}</G> },
  cave: { layer: 4, x: 160, draw: (x) => <G><Path d={`M${x - 46} 126Q${x - 34} 72 ${x} 70Q${x + 34} 72 ${x + 46} 126Z`} fill="#6E6052" /><Path d={`M${x - 13} 126Q${x - 13} 96 ${x} 92Q${x + 13} 96 ${x + 13} 126Z`} fill="#15110E" /></G> },
  wheat: { layer: 4, x: 160, draw: (x) => <G>{[-16, -8, 0, 8, 16].map((d, i) => <G key={d}><Line x1={x + d} y1={130} x2={x + d * 1.3} y2={92 - (i % 2) * 6} stroke="#B58F3A" strokeWidth={2} /><Ellipse cx={x + d * 1.3} cy={86 - (i % 2) * 6} rx={3.6} ry={10} fill="#D8A93A" /></G>)}</G> },
  flock: { layer: 4, x: 160, draw: (x) => <G>{lamb(x - 28, 0.9)}{lamb(x)}{lamb(x + 30, 1.1)}</G> },
  camels: { layer: 4, x: 160, draw: (x) => <G>{camel(x - 22, 0.9)}{camel(x + 26)}</G> },
  well: { layer: 4, x: 160, draw: (x) => <G><Rect x={x - 16} y={108} width={32} height={20} fill="#8A7E70" /><Ellipse cx={x} cy={108} rx={16} ry={4.5} fill="#2F2820" /><Path d={`M${x - 14} 108V84H${x + 14}V108`} stroke={BROWN} strokeWidth={3} fill="none" /><Line x1={x} y1={84} x2={x} y2={100} stroke={BROWN} /></G> },
  altar: { layer: 4, x: 160, draw: (x) => <G>
    <Circle cx={x} cy={96} r={46} fill="url(#glowW)" />
    <Rect x={x - 20} y={112} width={40} height={16} fill="#7E7468" /><Rect x={x - 14} y={104} width={28} height={8} fill="#948A7E" />
    <Path d={`M${x} 78C${x + 10} 90 ${x + 10} 98 ${x} 104C${x - 10} 98 ${x - 10} 90 ${x} 78Z`} fill="#F2A33A" /><Path d={`M${x} 90C${x + 4} 96 ${x + 4} 100 ${x} 103C${x - 4} 100 ${x - 4} 96 ${x} 90Z`} fill="#FBE08A" />
  </G> },
  ladder: { layer: 4, x: 160, draw: (x) => <G>
    <Circle cx={x + 24} cy={-38} r={60} fill="url(#glowW)" />
    {[0, 1].map((r) => <Line key={r} x1={x - 14 + r * 10} y1={128} x2={x + 20 + r * 10} y2={-40} stroke="#FFE9A8" strokeWidth={2.5} />)}
    {[...Array(14)].map((_, i) => { const t = (i + 1) / 15, cx = x - 14 + t * 34, y = 128 - t * 168; return <Line key={i} x1={cx} y1={y} x2={cx + 10} y2={y} stroke="#FFE9A8" strokeWidth={2} />; })}
  </G> },
  ark: { layer: 4, x: 160, draw: (x) => <G><Path d={`M${x - 36} 102H${x + 36}L${x + 28} 120H${x - 28}Z`} fill={BROWN} /><Rect x={x - 18} y={86} width={36} height={16} fill="#A07C52" /><Path d={`M${x - 23} 86L${x} 72L${x + 23} 86Z`} fill="#6A4A2E" /></G> },
  boat: { layer: 4, x: 160, draw: (x) => <G><Path d={`M${x - 14} 114H${x + 14}L${x + 9} 122H${x - 9}Z`} fill={BROWN} /><Line x1={x} y1={114} x2={x} y2={92} stroke={BROWN} strokeWidth={1.6} /><Path d={`M${x + 1} 94L${x + 12} 112H${x + 1}Z`} fill="#F5F0E6" /></G> },
  cup: { layer: 4, x: 160, draw: (x) => <G><Circle cx={x} cy={108} r={34} fill="url(#glowW)" /><Path d={`M${x - 9} 100H${x + 9}Q${x + 9} 112 ${x} 114Q${x - 9} 112 ${x - 9} 100Z`} fill={GOLD} /><Rect x={x - 1.5} y={114} width={3} height={9} fill={GOLD} /><Ellipse cx={x} cy={125} rx={7} ry={2.5} fill={GOLD} /></G> },
  bread: { layer: 4, x: 160, draw: (x) => <G><Ellipse cx={x} cy={122} rx={13} ry={7} fill="#D9A25E" /><Path d={`M${x - 6} 117l3 9M${x} 116l3 11M${x + 6} 117l3 9`} stroke="#B07C3C" strokeWidth={1.4} /></G> },
  road: { layer: 2.5, x: 0, draw: () => <Path d="M150 190C150 150 200 150 190 126S230 118 250 119" stroke="#B9A57C" strokeOpacity={0.7} strokeWidth={12} strokeLinecap="round" fill="none" /> },
  rain: { layer: 6, x: 0, abs: true, draw: () => <G>
    {[[70, 40], [180, 30], [290, 48]].map(([x, y]) => <G key={x}><Ellipse cx={x} cy={y} rx={80} ry={24} fill="#5A6674" /><Ellipse cx={x + 24} cy={y - 10} rx={50} ry={18} fill="#6A7684" /></G>)}
    {[...Array(34)].map((_, i) => <Line key={i} x1={10 + i * 11} y1={70 + (i % 5) * 30} x2={4 + i * 11} y2={110 + (i % 5) * 30} stroke="#DCE8F2" strokeOpacity={0.55} strokeWidth={1.4} />)}
  </G> },
  dove: { layer: 5, x: 160, draw: (x) => <G>
    <Ellipse cx={x} cy={44} rx={10} ry={5.5} fill="#fff" /><Circle cx={x + 10} cy={41} r={3.6} fill="#fff" /><Path d={`M${x + 13} 41l4 1.4l-4 1Z`} fill="#E8A24A" />
    <Path d={`M${x - 3} 42Q${x - 12} 26 ${x - 20} 34Q${x - 10} 38 ${x - 3} 42Z`} fill="#F1F1F1" />
    <Path d={`M${x + 12} 45q8 4 14 2`} stroke="#6E8F4E" strokeWidth={1.6} fill="none" /><Circle cx={x + 18} cy={47} r={2} fill="#6E8F4E" /><Circle cx={x + 25} cy={47.5} r={2} fill="#6E8F4E" />
  </G> },
};

// Scene space → screen: x' = 1.5x − 60, y' = 1.5y + HZ − 187.5 (so the old ground line y=125 lands on the horizon).
const T = `translate(-60 ${HZ - 187.5}) scale(1.5)`;

export default function ChapterArt({ book, chapter }: { book: string; chapter: number }) {
  const spec = CHAPTER_ART[`${book}.${chapter}`];
  if (!spec) return null;
  const [sky, ...tokens] = spec.split(' ');
  const [top, horizon, far, near, stars] = SKY[sky] ?? SKY.day;
  const motifs = tokens.flatMap((t, i) => {
    const m = /^(\w+)(?:@(\d+))?(?::(\d+))?$/.exec(t);
    const def = m && MOTIFS[m[1]];
    return def ? [{ def, x: m![2] ? +m![2] : def.x, n: m![3] ? +m![3] : 0, key: `${i}${t}` }] : [];
  }).sort((a, b) => a.def.layer - b.def.layer);
  const layer = (from: number, to: number) => motifs.filter((m) => m.def.layer >= from && m.def.layer < to)
    .map((m) => <G key={m.key} transform={m.def.abs ? undefined : T}>{m.def.draw(m.x, m.n, sky)}</G>);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMin slice">
        <Defs>
          <LinearGradient id={`sky-${sky}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={top} /><Stop offset={HZ / H} stopColor={horizon} /><Stop offset="1" stopColor={near} />
          </LinearGradient>
          <LinearGradient id="scrim" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0.25" stopColor="#05060A" stopOpacity={0} /><Stop offset="0.6" stopColor="#05060A" stopOpacity={0.55} /><Stop offset="1" stopColor="#05060A" stopOpacity={0.85} />
          </LinearGradient>
          <LinearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#3E6E9A" stopOpacity={0.9} /><Stop offset="0.5" stopColor="#12283C" /><Stop offset="1" stopColor="#070E18" />
          </LinearGradient>
          <RadialGradient id="glowW"><Stop offset="0" stopColor="#FFD98A" stopOpacity={0.55} /><Stop offset="1" stopColor="#FFD98A" stopOpacity={0} /></RadialGradient>
          <RadialGradient id="glowC"><Stop offset="0" stopColor="#CFE0FF" stopOpacity={0.45} /><Stop offset="1" stopColor="#CFE0FF" stopOpacity={0} /></RadialGradient>
        </Defs>
        <Rect width={W} height={H} fill={`url(#sky-${sky})`} />
        {field(stars)}
        {layer(0, 2)}
        <Path d={`M0 ${HZ - 8}Q90 ${HZ - 40} 180 ${HZ - 12}T360 ${HZ - 22}V${H}H0Z`} fill={far} />
        <Path d={`M0 ${HZ - 8}Q90 ${HZ - 40} 180 ${HZ - 12}T360 ${HZ - 22}`} stroke={horizon} strokeOpacity={0.35} strokeWidth={1.5} fill="none" />
        <Path d={`M0 ${HZ + 32}Q120 ${HZ + 6} 230 ${HZ + 30}T360 ${HZ + 22}V${H}H0Z`} fill={near} />
        {layer(2, 5)}
        <Rect width={W} height={H} fill="#06070C" opacity={0.18} />
        {layer(5, 99)}
        <Rect width={W} height={H} fill="url(#scrim)" />
      </Svg>
    </View>
  );
}
