import { Link, Tabs } from 'expo-router';
import { SymbolView, SymbolViewProps } from 'expo-symbols';
import { ColorValue, Pressable } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { useStore } from '@/lib/store';

function icon(name: SymbolViewProps['name']) {
  return function TabIcon({ color }: { color: ColorValue }) {
    return <SymbolView name={name} tintColor={color} size={26} />;
  };
}

export default function TabLayout() {
  const c = Colors[useColorScheme()];
  const { t } = useStore();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: c.tint,
        tabBarInactiveTintColor: c.tabIconDefault,
        tabBarStyle: { backgroundColor: c.background, borderTopColor: c.card },
        headerStyle: { backgroundColor: c.background },
        headerShadowVisible: false,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: t.feed,
          tabBarIcon: icon({ ios: 'book', android: 'menu_book', web: 'menu_book' }),
          headerRight: () => (
            <Link href="/books" asChild>
              <Pressable style={{ marginRight: 16 }} accessibilityLabel={t.books}>
                <SymbolView name={{ ios: 'list.bullet', android: 'list', web: 'list' }} size={24} tintColor={c.text} />
              </Pressable>
            </Link>
          ),
        }}
      />
      <Tabs.Screen name="discover" options={{ title: t.discover, tabBarIcon: icon({ ios: 'sparkles', android: 'explore', web: 'explore' }) }} />
      <Tabs.Screen name="search" options={{ title: t.search, tabBarIcon: icon({ ios: 'magnifyingglass', android: 'search', web: 'search' }) }} />
      <Tabs.Screen name="saved" options={{ title: t.saved, tabBarIcon: icon({ ios: 'bookmark', android: 'bookmark', web: 'bookmark' }) }} />
      <Tabs.Screen name="profile" options={{ title: t.profile, tabBarIcon: icon({ ios: 'person', android: 'person', web: 'person' }) }} />
    </Tabs>
  );
}
