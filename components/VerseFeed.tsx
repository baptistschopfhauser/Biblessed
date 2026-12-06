import { SymbolView, SymbolViewProps } from 'expo-symbols';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Platform, Pressable, Share, StyleSheet, Text, View } from 'react-native';

import VerseArt from '@/components/VerseArt';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { refLabel, Verse } from '@/lib/bible';
import { shareVerseImage } from '@/lib/shareImage';
import { MarkKind, useStore } from '@/lib/store';

type Props = {
  verses: Verse[];
  initialIndex?: number;
  onEndReached?: () => void;
  onVisible?: (v: Verse) => void;
  badge?: (index: number) => string | undefined;
};

// Full-screen pager: one verse per page, snapping vertically (CSS scroll-snap on web).
export default function VerseFeed({ verses, initialIndex = 0, onEndReached, onVisible, badge }: Props) {
  const [height, setHeight] = useState(0);
  // FlatList forbids changing onViewableItemsChanged, so keep one stable handler that reads the latest prop.
  const onVisibleRef = useRef(onVisible);
  useEffect(() => {
    onVisibleRef.current = onVisible;
  });
  const onViewable = useCallback(({ viewableItems }: { viewableItems: { item: Verse }[] }) => {
    const v = viewableItems[0]?.item;
    if (v) onVisibleRef.current?.(v);
  }, []);

  return (
    <View style={styles.fill} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      {height > 0 && (
        <FlatList
          data={verses}
          keyExtractor={(v, i) => `${v.ref}-${i}`}
          renderItem={({ item, index }) => <VerseCard verse={item} height={height} badge={badge?.(index)} />}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          getItemLayout={(_, index) => ({ length: height, offset: height * index, index })}
          initialScrollIndex={Math.min(initialIndex, Math.max(verses.length - 1, 0))}
          onEndReached={onEndReached}
          onEndReachedThreshold={3}
          onViewableItemsChanged={onViewable}
          viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
          windowSize={5}
        />
      )}
    </View>
  );
}

function VerseCard({ verse, height, badge }: { verse: Verse; height: number; badge?: string }) {
  const scheme = Colors[useColorScheme()];
  const { lang, marks, toggleMark, showArt } = useStore();
  // On a drawn (always dark) background the text is light, whatever the app theme.
  const c = showArt ? Colors.dark : scheme;
  const label = refLabel(verse.ref, lang);
  const share = () => {
    if (Platform.OS === 'web') return shareVerseImage(verse.text, label, lang, `Biblessed-${verse.ref}`).catch(console.error);
    Share.share({ message: `${lang === 'de' ? `„${verse.text}“` : `“${verse.text}”`} – ${label}` });
  };

  return (
    <View style={{ height }}>
      {showArt && <VerseArt verseRef={verse.ref} />}
      <View style={[styles.card, { height }, showArt && styles.onArt]}>
        {badge && <Text style={[styles.badge, { color: c.tint }]}>{badge}</Text>}
        <Text style={[styles.verse, { color: c.text }]} accessibilityRole="text">
          {verse.text}
        </Text>
        <Text style={[styles.ref, { color: c.muted }]}>{label}</Text>
        <View style={styles.actions}>
          <Action kind="like" icon={{ ios: 'heart', android: 'favorite', web: 'favorite' }} on={marks.has(`like:${verse.ref}`)}
            onPress={() => toggleMark('like', verse.ref)} color={c} />
          <Action kind="bookmark" icon={{ ios: 'bookmark', android: 'bookmark', web: 'bookmark' }} on={marks.has(`bookmark:${verse.ref}`)}
            onPress={() => toggleMark('bookmark', verse.ref)} color={c} />
          <Action icon={{ ios: 'square.and.arrow.up', android: 'share', web: 'share' }} onPress={share} color={c} />
        </View>
      </View>
    </View>
  );
}

function Action({ kind, icon, on, onPress, color }: {
  kind?: MarkKind; icon: SymbolViewProps['name']; on?: boolean; onPress: () => void; color: (typeof Colors)['light'];
}) {
  return (
    <Pressable onPress={onPress} hitSlop={12} accessibilityRole="button"
      accessibilityLabel={kind ?? 'share'} aria-selected={kind ? on : undefined}
      style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}>
      <SymbolView name={icon} size={28} tintColor={on ? (kind === 'like' ? color.liked : color.tint) : color.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  card: { justifyContent: 'center', paddingHorizontal: 28, maxWidth: 680, width: '100%', alignSelf: 'center' },
  onArt: { justifyContent: 'flex-end', paddingBottom: '18%' }, // the drawings keep their motif in the top half
  badge: { fontSize: 13, fontWeight: '700', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 16 },
  verse: { fontSize: 26, lineHeight: 38, fontFamily: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' }) },
  ref: { fontSize: 16, marginTop: 20 },
  actions: { flexDirection: 'row', gap: 32, marginTop: 36 },
});
