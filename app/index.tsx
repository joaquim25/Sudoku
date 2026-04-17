import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Difficulty } from '@/engine';
import { PaperInk, Radius, Spacing, Type } from '@/design/tokens';

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard', 'expert'];

export default function Home() {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.hero}>
        <Text style={[styles.eyebrow]}>Ember</Text>
        <Text style={[styles.title, Type.serif]}>Sudoku</Text>
        <Text style={styles.subtitle}>
          A quiet puzzle.{'\n'}Rewarded for how you play, not how fast.
        </Text>
      </View>
      <View style={styles.menu}>
        {DIFFICULTIES.map((d) => (
          <Pressable
            key={d}
            style={({ pressed }) => [
              styles.btn,
              pressed && { backgroundColor: PaperInk.selectedBg },
            ]}
            onPress={() => router.push(`/play?difficulty=${d}`)}
          >
            <Text style={[styles.btnLabel, Type.serif]}>
              {d.charAt(0).toUpperCase() + d.slice(1)}
            </Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: PaperInk.bg,
    paddingHorizontal: Spacing.xl,
    justifyContent: 'space-between',
  },
  hero: {
    paddingTop: Spacing.xxl * 2,
  },
  eyebrow: {
    color: PaperInk.inkAccent,
    letterSpacing: 2,
    textTransform: 'uppercase',
    fontSize: Type.size.label,
    marginBottom: Spacing.xs,
  },
  title: {
    fontSize: 56,
    color: PaperInk.ink,
  },
  subtitle: {
    marginTop: Spacing.md,
    color: PaperInk.inkMuted,
    fontSize: Type.size.body,
    lineHeight: 22,
  },
  menu: {
    paddingBottom: Spacing.xxl,
    gap: Spacing.sm,
  },
  btn: {
    paddingVertical: Spacing.lg,
    borderRadius: Radius.md,
    backgroundColor: PaperInk.bgElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: PaperInk.border,
    alignItems: 'center',
  },
  btnLabel: {
    fontSize: Type.size.title,
    color: PaperInk.ink,
  },
});
