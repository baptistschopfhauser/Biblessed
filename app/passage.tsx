import { useLocalSearchParams } from 'expo-router';

import ChapterFeed from '@/components/ChapterFeed';

// A passage opened from search, Heute, Gespeichert or a plan: reading it never moves your place in the Lesen tab.
export default function PassageScreen() {
  const { ref } = useLocalSearchParams<{ ref: string }>();
  if (!ref || !/^[0-9A-Z]{3}\.\d+\.\d+$/.test(ref)) return null;
  return <ChapterFeed start={ref} />;
}
