import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import 'react-native-reanimated';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { StoreProvider, useStore } from '@/lib/store';

export { ErrorBoundary } from 'expo-router';

export const unstable_settings = { anchor: '(tabs)' };

export default function RootLayout() {
  const scheme = useColorScheme();
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const c = Colors[scheme];
  return (
    <ThemeProvider value={{ ...base, colors: { ...base.colors, background: c.background, card: c.background, text: c.text, primary: c.tint } }}>
      <StoreProvider>
        <RootStack />
      </StoreProvider>
    </ThemeProvider>
  );
}

function RootStack() {
  const { t } = useStore();
  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="books" options={{ presentation: 'modal', title: t.books }} />
      <Stack.Screen name="passage" options={{ title: '' }} />
      <Stack.Screen name="chapter" options={{ title: '' }} />
      <Stack.Screen name="random" options={{ title: t.randomVerses }} />
      <Stack.Screen name="plan/[id]" options={{ title: t.readingPlans }} />
    </Stack>
  );
}
