import { useLocalSearchParams } from 'expo-router';

import type { Difficulty } from '@/engine';
import { Play } from '@/screens/Play';

const VALID: readonly Difficulty[] = ['easy', 'medium', 'hard', 'expert'];

export default function PlayRoute() {
  const params = useLocalSearchParams<{
    difficulty?: string;
    daily?: string;
    date?: string;
  }>();
  const resolved: Difficulty =
    params.difficulty && (VALID as readonly string[]).includes(params.difficulty)
      ? (params.difficulty as Difficulty)
      : 'medium';
  const isDaily = params.daily === '1';
  return (
    <Play
      difficulty={resolved}
      isDaily={isDaily}
      {...(params.date ? { dateKey: params.date } : {})}
    />
  );
}
