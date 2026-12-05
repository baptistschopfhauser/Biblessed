import ChapterFeed from '@/components/ChapterFeed';
import { useStore } from '@/lib/store';

// Your own reading: always resumes at your saved place (looking something up opens /passage instead).
export default function ReadScreen() {
  const { resumeRef, saveProgress } = useStore();
  if (!resumeRef) return null;
  return <ChapterFeed start={resumeRef} onVisible={(v) => saveProgress(v.book, v.chapter, v.verse)} />;
}
