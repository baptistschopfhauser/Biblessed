import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { CHAPTER_ART } from '@/lib/chapterArt';

// [sky top, sky bottom, far ground, near ground]
const SKY: Record<string, [string, string, string, string]> = {
  dawn: ['#F2B88E', '#FBE9CF', '#9A8F6E', '#7C8A5A'],
  day: ['#9FCDEB', '#EAF4FA', '#8DB173', '#6E9A5C'],
  dusk: ['#6B5A8E', '#F0A878', '#6D6A5A', '#4F5A48'],
  night: ['#18204A', '#3A4878', '#2C3A4A', '#223040'],
  light: ['#FFF1BE', '#FADF96', '#B8C27A', '#9AAE62'],
  deep: ['#56667A', '#A3B1BD', '#5E6A60', '#4A5A52'],
};
const STARS = [[40, 22], [92, 40], [142, 16], [192, 36], [236, 18], [282, 40], [66, 64], [120, 66], [170, 56], [214, 64], [262, 62], [18, 48]];
const BROWN = '#7A5A3A', SAND = '#D9B98A', GOLD = '#D9B45A', GREEN = '#5E8C4E';

type Motif = { layer: number; x: number; draw: (x: number, n: number, sky: string) => ReactNode };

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
  sun: { layer: 0, x: 250, draw: (x, _n, sky) => {
    const y = sky === 'dawn' || sky === 'dusk' ? 104 : 42;
    return <G>
      {[...Array(10)].map((_, i) => {
        const a = (i * Math.PI) / 5;
        return <Line key={i} x1={x + Math.cos(a) * 20} y1={y + Math.sin(a) * 20} x2={x + Math.cos(a) * 28} y2={y + Math.sin(a) * 28} stroke="#F6C94C" strokeWidth={2.5} strokeLinecap="round" />;
      })}
      <Circle cx={x} cy={y} r={15} fill="#F6C94C" />
    </G>;
  } },
  moon: { layer: 0, x: 255, draw: (x) => <G><Circle cx={x} cy={34} r={14} fill="#EFE8C8" /><Circle cx={x - 4} cy={30} r={3} fill="#DDD5B0" /><Circle cx={x + 4} cy={38} r={2} fill="#DDD5B0" /></G> },
  stars: { layer: 0, x: 0, draw: (_x, n) => <G>{STARS.slice(0, n || 8).map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={i % 3 ? 1.7 : 2.6} fill="#FFF6D5" />)}</G> },
  rainbow: { layer: 0.5, x: 160, draw: (x) => <G>{['#E26A5A', '#F0A04B', '#F2D45C', '#7DB36A', '#5B9BD0', '#8E7CC3'].map((c, i) => <Path key={c} d={`M${x - 100 + i * 6} 122A${100 - i * 6} ${100 - i * 6} 0 0 1 ${x + 100 - i * 6} 122`} stroke={c} strokeWidth={5} fill="none" opacity={0.85} />)}</G> },
  mountain: { layer: 1, x: 160, draw: (x) => <G>
    <Path d={`M${x + 20} 120L${x + 70} 66L${x + 120} 120Z`} fill="#A3A4B0" />
    <Path d={`M${x - 60} 120L${x} 46L${x + 60} 120Z`} fill="#8E8F9C" />
    <Path d={`M${x - 14} 78L${x} 46L${x + 14} 78L${x + 4} 72L${x - 4} 80Z`} fill="#F4F4F8" />
  </G> },
  pyramid: { layer: 1, x: 220, draw: (x) => <G><Path d={`M${x - 42} 120L${x} 60L${x + 42} 120Z`} fill="#E3C27A" /><Path d={`M${x} 60L${x + 42} 120L${x} 120Z`} fill="#C9A25E" /></G> },
  city: { layer: 1, x: 160, draw: (x) => <G>
    {[[-50, 30, 40], [-20, 24, 56], [4, 28, 46], [32, 22, 34], [-34, 16, 30]].map(([dx, w, h], i) => <Rect key={i} x={x + dx} y={122 - h} width={w} height={h} fill="#CDBFA8" stroke="#B3A68F" />)}
    <Path d={`M${x - 20} 66a12 12 0 0 1 24 0Z`} fill="#B3A68F" />
    {[[-44, 94], [-12, 84], [10, 90], [38, 100]].map(([dx, y], i) => <Rect key={i} x={x + dx} y={y} width={4} height={7} fill="#6A5A48" />)}
  </G> },
  tower: { layer: 1, x: 160, draw: (x) => <G>
    {[0, 1, 2, 3, 4].map((i) => <Rect key={i} x={x - 26 + i * 4} y={122 - (i + 1) * 17} width={52 - i * 8} height={17} fill={i % 2 ? '#C8A27A' : '#B88F66'} stroke="#8F6F4C" />)}
    <Path d={`M${x - 8} 37L${x} 26L${x + 8} 37`} stroke={BROWN} strokeWidth={2} fill="none" />
  </G> },
  sea: { layer: 3, x: 0, draw: () => <G><Rect x={0} y={108} width={320} height={52} fill="#4F7FA8" />{[0, 1, 2, 3].map((i) => <Path key={i} d={`M${i * 90 - 10} ${120 + (i % 2) * 14}q15 -8 30 0t30 0`} stroke="#fff" strokeOpacity={0.45} strokeWidth={2} fill="none" />)}</G> },
  river: { layer: 3, x: 0, draw: () => <Path d="M0 130Q80 120 160 130T320 128V148Q240 156 160 148T0 150Z" fill="#6FA3C8" /> },
  tent: { layer: 4, x: 160, draw: (x) => <G><Path d={`M${x - 26} 128L${x} 92L${x + 26} 128Z`} fill={SAND} /><Path d={`M${x - 7} 128L${x} 104L${x + 7} 128Z`} fill={BROWN} /></G> },
  tree: { layer: 4, x: 160, draw: (x) => <G><Rect x={x - 3} y={100} width={6} height={28} fill={BROWN} /><Circle cx={x} cy={90} r={23} fill={GREEN} /><Circle cx={x - 8} cy={84} r={12} fill="#74A562" /></G> },
  fruittree: { layer: 4, x: 160, draw: (x) => <G><Rect x={x - 3} y={100} width={6} height={28} fill={BROWN} /><Circle cx={x} cy={90} r={24} fill={GREEN} />{[[-10, 84], [8, 92], [-2, 100], [12, 80]].map(([dx, y], i) => <Circle key={i} cx={x + dx} cy={y} r={3.2} fill="#D9503C" />)}</G> },
  cave: { layer: 4, x: 160, draw: (x) => <G><Path d={`M${x - 42} 126Q${x - 30} 80 ${x} 78Q${x + 30} 80 ${x + 42} 126Z`} fill="#8B7B6A" /><Path d={`M${x - 12} 126Q${x - 12} 100 ${x} 96Q${x + 12} 100 ${x + 12} 126Z`} fill="#2B2420" /></G> },
  wheat: { layer: 4, x: 160, draw: (x) => <G>{[-16, -8, 0, 8, 16].map((d, i) => <G key={d}><Line x1={x + d} y1={130} x2={x + d * 1.3} y2={96 - (i % 2) * 6} stroke="#B58F3A" strokeWidth={2} /><Ellipse cx={x + d * 1.3} cy={90 - (i % 2) * 6} rx={3.4} ry={9} fill="#D8A93A" /></G>)}</G> },
  flock: { layer: 4, x: 160, draw: (x) => <G>{lamb(x - 28, 0.9)}{lamb(x)}{lamb(x + 30, 1.1)}</G> },
  camels: { layer: 4, x: 160, draw: (x) => <G>{camel(x - 22, 0.9)}{camel(x + 26)}</G> },
  well: { layer: 4, x: 160, draw: (x) => <G><Rect x={x - 16} y={108} width={32} height={20} fill="#A89B8A" /><Ellipse cx={x} cy={108} rx={16} ry={4.5} fill="#5F5448" /><Path d={`M${x - 14} 108V84H${x + 14}V108`} stroke={BROWN} strokeWidth={3} fill="none" /><Line x1={x} y1={84} x2={x} y2={100} stroke={BROWN} /></G> },
  altar: { layer: 4, x: 160, draw: (x) => <G>
    <Rect x={x - 20} y={112} width={40} height={16} fill="#9C9084" /><Rect x={x - 14} y={104} width={28} height={8} fill="#B0A496" />
    <Path d={`M${x} 82C${x + 9} 92 ${x + 9} 99 ${x} 104C${x - 9} 99 ${x - 9} 92 ${x} 82Z`} fill="#F2A33A" /><Path d={`M${x} 92C${x + 4} 97 ${x + 4} 100 ${x} 103C${x - 4} 100 ${x - 4} 97 ${x} 92Z`} fill="#F8D66A" />
  </G> },
  ladder: { layer: 4, x: 160, draw: (x) => <G>
    <Circle cx={x + 18} cy={26} r={30} fill="#FFF6D5" opacity={0.25} />
    {[0, 1].map((r) => <Line key={r} x1={x - 14 + r * 10} y1={128} x2={x + 14 + r * 10} y2={18} stroke="#FFE9A8" strokeWidth={2.5} />)}
    {[...Array(9)].map((_, i) => { const t = (i + 1) / 10, cx = x - 14 + t * 28, y = 128 - t * 110; return <Line key={i} x1={cx} y1={y} x2={cx + 10} y2={y} stroke="#FFE9A8" strokeWidth={2} />; })}
  </G> },
  ark: { layer: 4, x: 160, draw: (x) => <G><Path d={`M${x - 36} 102H${x + 36}L${x + 28} 120H${x - 28}Z`} fill={BROWN} /><Rect x={x - 18} y={86} width={36} height={16} fill="#A07C52" /><Path d={`M${x - 23} 86L${x} 72L${x + 23} 86Z`} fill="#6A4A2E" /></G> },
  boat: { layer: 4, x: 160, draw: (x) => <G><Path d={`M${x - 14} 114H${x + 14}L${x + 9} 122H${x - 9}Z`} fill={BROWN} /><Line x1={x} y1={114} x2={x} y2={92} stroke={BROWN} strokeWidth={1.6} /><Path d={`M${x + 1} 94L${x + 12} 112H${x + 1}Z`} fill="#F5F0E6" /></G> },
  cup: { layer: 4, x: 160, draw: (x) => <G><Path d={`M${x - 9} 100H${x + 9}Q${x + 9} 112 ${x} 114Q${x - 9} 112 ${x - 9} 100Z`} fill={GOLD} /><Rect x={x - 1.5} y={114} width={3} height={9} fill={GOLD} /><Ellipse cx={x} cy={125} rx={7} ry={2.5} fill={GOLD} /></G> },
  bread: { layer: 4, x: 160, draw: (x) => <G><Ellipse cx={x} cy={122} rx={13} ry={7} fill="#D9A25E" /><Path d={`M${x - 6} 117l3 9M${x} 116l3 11M${x + 6} 117l3 9`} stroke="#B07C3C" strokeWidth={1.4} /></G> },
  road: { layer: 2.5, x: 0, draw: () => <Path d="M150 160C150 140 200 140 190 124S230 118 250 119" stroke="#D9C49A" strokeWidth={9} strokeLinecap="round" fill="none" /> },
  rain: { layer: 5, x: 0, draw: () => <G>
    {[[60, 14], [140, 10], [220, 16]].map(([x, y]) => <G key={x}><Ellipse cx={x} cy={y} rx={42} ry={13} fill="#8D99A6" /><Ellipse cx={x + 14} cy={y - 6} rx={26} ry={10} fill="#9DA9B5" /></G>)}
    {[...Array(14)].map((_, i) => <Line key={i} x1={14 + i * 22} y1={36 + (i % 3) * 8} x2={8 + i * 22} y2={52 + (i % 3) * 8} stroke="#DCE8F2" strokeWidth={1.6} />)}
  </G> },
  dove: { layer: 5, x: 160, draw: (x) => <G>
    <Ellipse cx={x} cy={62} rx={10} ry={5.5} fill="#fff" /><Circle cx={x + 10} cy={59} r={3.6} fill="#fff" /><Path d={`M${x + 13} 59l4 1.4l-4 1Z`} fill="#E8A24A" />
    <Path d={`M${x - 3} 60Q${x - 12} 44 ${x - 20} 52Q${x - 10} 56 ${x - 3} 60Z`} fill="#F1F1F1" />
    <Path d={`M${x + 12} 63q8 4 14 2`} stroke="#6E8F4E" strokeWidth={1.6} fill="none" /><Circle cx={x + 18} cy={65} r={2} fill="#6E8F4E" /><Circle cx={x + 25} cy={65.5} r={2} fill="#6E8F4E" />
  </G> },
};

export default function ChapterArt({ book, chapter }: { book: string; chapter: number }) {
  const spec = CHAPTER_ART[`${book}.${chapter}`];
  if (!spec) return null;
  const [sky, ...tokens] = spec.split(' ');
  const [top, bottom, far, near] = SKY[sky] ?? SKY.day;
  const motifs = tokens.flatMap((t, i) => {
    const m = /^(\w+)(?:@(\d+))?(?::(\d+))?$/.exec(t);
    const def = m && MOTIFS[m[1]];
    return def ? [{ def, x: m![2] ? +m![2] : def.x, n: m![3] ? +m![3] : 0, key: `${i}${t}` }] : [];
  });
  const layer = (from: number, to: number) => motifs.filter((m) => m.def.layer >= from && m.def.layer < to)
    .map((m) => <G key={m.key}>{m.def.draw(m.x, m.n, sky)}</G>);
  return (
    <View style={styles.box} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%" viewBox="0 0 320 160" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id={`sky-${sky}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={top} /><Stop offset="1" stopColor={bottom} />
          </LinearGradient>
        </Defs>
        <Rect width={320} height={160} fill={`url(#sky-${sky})`} />
        {layer(0, 2)}
        <Path d="M0 118Q80 100 160 116T320 112V160H0Z" fill={far} />
        <Path d="M0 135Q100 122 200 134T320 130V160H0Z" fill={near} />
        {layer(2, 99)}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({ box: { width: '100%', aspectRatio: 2, borderRadius: 16, overflow: 'hidden', marginBottom: 24 } });
