import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PaperInk, Spacing, Type } from '@/design/tokens';
import { useGame } from '@/state/game';

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function Header() {
  const difficulty = useGame((s) => s.puzzle?.difficulty ?? '—');
  const elapsed = useGame((s) => s.elapsedSeconds);
  const mistakes = useGame((s) => s.mistakes);
  const isPaused = useGame((s) => s.isPaused);
  const togglePause = useGame((s) => s.togglePause);

  return (
    <View style={styles.wrap}>
      <View style={styles.col}>
        <Text style={styles.caption}>Difficulty</Text>
        <Text style={styles.value}>{capitalize(difficulty)}</Text>
      </View>
      <View style={styles.col}>
        <Text style={styles.caption}>Mistakes</Text>
        <Text style={styles.value}>{mistakes}</Text>
      </View>
      <View style={styles.col}>
        <Text style={styles.caption}>Time</Text>
        <Text style={styles.value}>{formatTime(elapsed)}</Text>
      </View>
      <Pressable
        onPress={togglePause}
        style={({ pressed }) => [styles.pauseBtn, pressed && { opacity: 0.6 }]}
        accessibilityRole="button"
        accessibilityLabel={isPaused ? 'Resume' : 'Pause'}
      >
        <Ionicons name={isPaused ? 'play' : 'pause'} size={20} color={PaperInk.ink} />
      </Pressable>
    </View>
  );
}

function capitalize(s: string): string {
  return s ? s[0]!.toUpperCase() + s.slice(1) : s;
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.lg,
  },
  col: {
    flex: 1,
  },
  caption: {
    fontSize: Type.size.label,
    color: PaperInk.inkMuted,
    letterSpacing: 0.3,
  },
  value: {
    fontSize: Type.size.title,
    color: PaperInk.ink,
    ...Type.serif,
  },
  pauseBtn: {
    padding: Spacing.sm,
    borderRadius: 999,
    backgroundColor: PaperInk.bgElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: PaperInk.border,
  },
});
