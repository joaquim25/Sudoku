import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PaperInk, Radius, Spacing, Type } from '@/design/tokens';
import type { Difficulty } from '@/engine';
import { toDateKey } from '@/state/dailyStreak';
import { useGame } from '@/state/game';
import { useStats } from '@/state/stats';

const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard', 'expert'];
const DAILY_DIFFICULTY: Difficulty = 'medium';

function formatLongDate(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(Date.UTC(y!, m! - 1, d!));
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export default function Home() {
  const [today, setToday] = useState(() => toDateKey(new Date()));

  const statsHydrated = useStats((s) => s.hasHydrated);
  const hasOnboarded = useStats((s) => s.hasOnboarded);
  const currentStreak = useStats((s) => s.currentStreak);
  const dailyCompletedToday = useStats((s) => s.dailyResults[today] != null);

  const gameHydrated = useGame((s) => s.hasHydrated);
  const persistedIsDaily = useGame((s) => s.isDaily);
  const persistedDate = useGame((s) => s.puzzleDate);
  const persistedComplete = useGame((s) => s.isComplete);
  const persistedDifficulty = useGame((s) => s.puzzle?.difficulty ?? null);

  const canResumeDaily =
    gameHydrated && persistedIsDaily && persistedDate === today && !persistedComplete;

  const canResumeClassic = useMemo(
    () => gameHydrated && !persistedIsDaily && !persistedComplete && persistedDifficulty != null,
    [gameHydrated, persistedIsDaily, persistedComplete, persistedDifficulty],
  );

  useFocusEffect(
    useCallback(() => {
      setToday(toDateKey(new Date()));
    }, []),
  );

  useEffect(() => {
    if (!statsHydrated) return;
    if (!hasOnboarded) router.replace('/onboarding');
  }, [statsHydrated, hasOnboarded]);

  const openDaily = () => router.push(`/play?difficulty=${DAILY_DIFFICULTY}&daily=1&date=${today}`);
  const openClassic = (d: Difficulty) => router.push(`/play?difficulty=${d}`);
  const resumeClassic = () => {
    if (persistedDifficulty) router.push(`/play?difficulty=${persistedDifficulty}`);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>Ember</Text>
            <Text style={[styles.title, Type.serif]}>Sudoku</Text>
          </View>
          <Pressable
            onPress={() => router.push('/stats')}
            style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.6 }]}
            accessibilityRole="button"
            accessibilityLabel="Stats"
          >
            <Ionicons name="stats-chart" size={20} color={PaperInk.ink} />
          </Pressable>
        </View>

        <Pressable
          onPress={openDaily}
          style={({ pressed }) => [styles.dailyCard, pressed && { opacity: 0.92 }]}
        >
          <View style={styles.dailyTop}>
            <Text style={styles.dailyEyebrow}>Today's Puzzle</Text>
            {currentStreak > 0 && (
              <View style={styles.streakPill}>
                <Ionicons name="flame" size={12} color={PaperInk.inkAccent} />
                <Text style={styles.streakText}>{currentStreak}</Text>
              </View>
            )}
          </View>
          <Text style={[styles.dailyDate, Type.serif]}>{formatLongDate(today)}</Text>
          <View style={styles.dailyFooter}>
            {dailyCompletedToday ? (
              <>
                <Ionicons name="checkmark-circle" size={16} color={PaperInk.inkAccent} />
                <Text style={[styles.dailyCta, { color: PaperInk.inkAccent }]}>Completed</Text>
              </>
            ) : canResumeDaily ? (
              <Text style={styles.dailyCta}>Resume</Text>
            ) : (
              <Text style={styles.dailyCta}>Play</Text>
            )}
          </View>
        </Pressable>

        {canResumeClassic && (
          <Pressable
            onPress={resumeClassic}
            style={({ pressed }) => [styles.resumeCard, pressed && { opacity: 0.92 }]}
          >
            <Text style={styles.resumeLabel}>Resume classic</Text>
            <Text style={[styles.resumeValue, Type.serif]}>{capitalize(persistedDifficulty!)}</Text>
          </Pressable>
        )}

        <View style={styles.menuHeader}>
          <Text style={styles.menuTitle}>New game</Text>
        </View>
        <View style={styles.menu}>
          {DIFFICULTIES.map((d) => (
            <Pressable
              key={d}
              style={({ pressed }) => [
                styles.btn,
                pressed && { backgroundColor: PaperInk.selectedBg },
              ]}
              onPress={() => openClassic(d)}
            >
              <Text style={[styles.btnLabel, Type.serif]}>{capitalize(d)}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function capitalize(s: string): string {
  return s ? s[0]!.toUpperCase() + s.slice(1) : s;
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: PaperInk.bg,
  },
  scroll: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingTop: Spacing.xxl,
    marginBottom: Spacing.xl,
  },
  eyebrow: {
    color: PaperInk.inkAccent,
    letterSpacing: 2,
    textTransform: 'uppercase',
    fontSize: Type.size.label,
    marginBottom: Spacing.xs,
  },
  title: {
    fontSize: 44,
    color: PaperInk.ink,
  },
  iconBtn: {
    padding: Spacing.sm,
    borderRadius: Radius.pill,
    backgroundColor: PaperInk.bgElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: PaperInk.border,
  },
  dailyCard: {
    backgroundColor: PaperInk.bgElevated,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: PaperInk.border,
    gap: Spacing.md,
  },
  dailyTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dailyEyebrow: {
    color: PaperInk.inkMuted,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    fontSize: Type.size.label,
  },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    backgroundColor: PaperInk.sameDigitBg,
    borderRadius: Radius.pill,
  },
  streakText: {
    color: PaperInk.inkAccent,
    fontSize: Type.size.label,
    fontWeight: '600',
  },
  dailyDate: {
    fontSize: Type.size.title,
    color: PaperInk.ink,
  },
  dailyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  dailyCta: {
    fontSize: Type.size.body,
    color: PaperInk.inkUser,
    fontWeight: '600',
  },
  resumeCard: {
    marginTop: Spacing.md,
    padding: Spacing.lg,
    backgroundColor: PaperInk.bgSunken,
    borderRadius: Radius.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resumeLabel: {
    fontSize: Type.size.label,
    color: PaperInk.inkMuted,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  resumeValue: {
    fontSize: Type.size.title,
    color: PaperInk.ink,
  },
  menuHeader: {
    marginTop: Spacing.xl,
    marginBottom: Spacing.md,
  },
  menuTitle: {
    fontSize: Type.size.label,
    color: PaperInk.inkMuted,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  menu: {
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
