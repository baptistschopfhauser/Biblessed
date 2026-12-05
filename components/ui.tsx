// Shared building blocks for the card-style screens (Heute, Profil).
import { SymbolView, SymbolViewProps } from 'expo-symbols';
import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import Colors from '@/constants/Colors';

export type C = (typeof Colors)['light'];

export function Icon({ name, color, size = 22 }: { name: SymbolViewProps['name']; color: string; size?: number }) {
  return <SymbolView name={name} tintColor={color} size={size} />;
}

export function Section({ c, title, footer, children }: { c: C; title: string; footer?: string; children: ReactNode }) {
  return (
    <View style={ui.section}>
      <Text style={[ui.sectionTitle, { color: c.muted }]} accessibilityRole="header">{title}</Text>
      <View style={[ui.card, { backgroundColor: c.card }]}>{children}</View>
      {footer && <Text style={[ui.small, ui.footer, { color: c.muted }]}>{footer}</Text>}
    </View>
  );
}

export function Row({ c, icon, label, sub, right, onPress, selected }: {
  c: C; icon?: SymbolViewProps['name']; label: string; sub?: string; right?: ReactNode; onPress?: () => void; selected?: boolean;
}) {
  return (
    // Not `disabled` when there is no onPress: on web that would also disable a control inside the row.
    <Pressable onPress={onPress} accessibilityRole={onPress ? 'button' : undefined}
      aria-selected={selected} style={({ pressed }) => [ui.row, { borderTopColor: c.background, opacity: pressed && onPress ? 0.6 : 1 }]}>
      {icon && <Icon name={icon} color={c.tint} />}
      <View style={ui.flex}>
        <Text style={{ color: c.text, fontSize: 16 }}>{label}</Text>
        {sub && <Text style={[ui.small, { color: c.muted, marginTop: 2 }]}>{sub}</Text>}
      </View>
      {right}
      {selected !== undefined && (
        <View style={[ui.radio, { borderColor: selected ? c.tint : c.muted, backgroundColor: selected ? c.tint : 'transparent' }]}>
          {selected && <Icon name={{ ios: 'checkmark', android: 'check', web: 'check' }} color="#fff" size={14} />}
        </View>
      )}
    </Pressable>
  );
}

export function Button({ c, label, onPress, primary, style }: { c: C; label: string; onPress: () => void; primary?: boolean; style?: object }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      style={({ pressed }) => [ui.button, primary ? { backgroundColor: c.tint } : { borderWidth: 1, borderColor: c.tint }, { opacity: pressed ? 0.7 : 1 }, style]}>
      <Text style={{ color: primary ? '#fff' : c.tint, fontWeight: '700', textAlign: 'center', fontSize: 15 }}>{label}</Text>
    </Pressable>
  );
}

// Segmented control in the style of the cards: one rounded box, the chosen option filled with the accent colour.
export function Segment<T extends string>({ c, options, value, onChange, compact, dimmed }: {
  c: C; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; compact?: boolean; dimmed?: boolean;
}) {
  return (
    <View accessibilityRole="radiogroup" style={[ui.segment, { backgroundColor: c.background, opacity: dimmed ? 0.45 : 1 }, compact && ui.segmentCompact]}>
      {options.map((o) => (
        <Pressable key={o.value} onPress={() => o.value !== value && onChange(o.value)} accessibilityRole="radio" aria-checked={o.value === value}
          style={[ui.segmentItem, compact && ui.segmentItemCompact, o.value === value && { backgroundColor: c.tint }]}>
          <Text style={{ color: o.value === value ? '#fff' : c.text, fontWeight: '600' }}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export const ui = StyleSheet.create({
  wrap: { padding: 16, paddingBottom: 40, gap: 24, maxWidth: 560, width: '100%', alignSelf: 'center' },
  small: { fontSize: 13, lineHeight: 18 },
  section: { gap: 8 },
  sectionTitle: { fontSize: 12, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase', marginLeft: 4 },
  card: { borderRadius: 16, overflow: 'hidden' },
  footer: { marginHorizontal: 4 },
  note: { padding: 16 },
  pad: { padding: 16, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 16, borderTopWidth: 1, marginTop: -1 },
  flex: { flex: 1 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  segment: { flexDirection: 'row', margin: 8, borderRadius: 12, padding: 4 },
  segmentCompact: { margin: 0 },
  segmentItem: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: 'center' },
  segmentItemCompact: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', paddingVertical: 7, paddingHorizontal: 16 },
  button: { paddingVertical: 14, borderRadius: 12 },
});
