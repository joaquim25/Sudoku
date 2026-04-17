import { useLocalSearchParams } from 'expo-router';

import type { Difficulty } from '@/engine';
import { Play } from '@/screens/Play';

const VALID: readonly Difficulty[] = ['easy', 'medium', 'hard', 'expert'];

export default function PlayRoute() {
  const { difficulty } = useLocalSearchParams<{ difficulty?: string }>();
  const resolved: Difficulty =
    difficulty && (VALID as readonly string[]).includes(difficulty)
      ? (difficulty as Difficulty)
      : 'medium';
  return <Play difficulty={resolved} />;
}
