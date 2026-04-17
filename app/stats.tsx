import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PaperInk, Radius, Spacing, Type } from '@/design/tokens';
import type { Difficulty } from '@/engine';
import { DIFFICULTY_ORDER } from '@/engine';
import { useStats } from '@/state/stats';

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function capitalize(s: string): string {
  return s ? s[0]!.toUpperCase() + s.slice(1) : s;
}

export default function StatsScreen() {
  const gamesPlayed = useStats((s) => s.gamesPlayed);
  const gamesCompleted = useStats((s) => s.gamesCompleted);
  const currentStreak = useStats((s) => s.currentStreak);
  const longestStreak = useStats((s) => s.longestStreak);
  const bestTimes = useStats((s) => s.bestTimeByDifficulty);

  const completionRate = gamesPlayed > 0 ? Math.round((gamesCompleted / gamesPlayed) * 100) : 0;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.6 }]}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Ionicons name="chevron-back" size={22} color={PaperInk.ink} />
        </Pressable>
        <Text style={[styles.title, Type.serif]}>Stats</Text>
        <View style={styles.iconBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Section title="Streak">
          <View style={styles.row}>
            <Stat label="Current" value={`${currentStreak}`} />
            <Stat label="Longest" value={`${longestStreak}`} />
          </View>
        </Section>

        <Section title="Games">
          <View style={styles.row}>
            <Stat label="Played" value={`${gamesPlayed}`} />
            <Stat label="Completed" value={`${gamesCompleted}`} />
            <Stat label="Rate" value={`${completionRate}%`} />
          </View>
        </Section>

        <Section title="Best time">
          <View style={styles.bestWrap}>
            {DIFFICULTY_ORDER.map((d: Difficulty) => {
              const t = bestTimes[d];
              return (
                <View key={d} style={styles.bestRow}>
                  <Text style={styles.bestLabel}>{capitalize(d)}</Text>
                  <Text style={[styles.bestValue, Type.serif]}>
                    {t != null ? formatTime(t) : '—'}
                  </Text>
                </View>
              );
            })}
          </View>
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, Type.serif]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: PaperInk.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PaperInk.bgElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: PaperInk.border,
  },
  title: {
    flex: 1,
    fontSize: Type.size.display,
    color: PaperInk.ink,
    textAlign: 'center',
  },
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    gap: Spacing.xl,
  },
  section: {
    gap: Spacing.md,
  },
  sectionTitle: {
    fontSize: Type.size.label,
    color: PaperInk.inkMuted,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  stat: {
    flex: 1,
    padding: Spacing.lg,
    backgroundColor: PaperInk.bgElevated,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: PaperInk.border,
    alignItems: 'center',
    gap: Spacing.xs,
  },
  statValue: {
    fontSize: Type.size.display,
    color: PaperInk.ink,
  },
  statLabel: {
    fontSize: Type.size.label,
    color: PaperInk.inkMuted,
  },
  bestWrap: {
    backgroundColor: PaperInk.bgElevated,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: PaperInk.border,
    overflow: 'hidden',
  },
  bestRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: PaperInk.divider,
  },
  bestLabel: {
    fontSize: Type.size.body,
    color: PaperInk.ink,
  },
  bestValue: {
    fontSize: Type.size.title,
    color: PaperInk.ink,
  },
});
