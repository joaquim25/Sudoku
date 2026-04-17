import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Board } from '@/components/Board';
import { Header } from '@/components/Header';
import { NumberPad } from '@/components/NumberPad';
import { PaperInk, Radius, Spacing, Type } from '@/design/tokens';
import type { Difficulty, Puzzle } from '@/engine';
import { generateDaily, generatePuzzleLoose } from '@/engine';
import { useGame } from '@/state/game';
import { useStats } from '@/state/stats';

interface PlayProps {
  difficulty?: Difficulty;
  isDaily?: boolean;
  dateKey?: string;
}

export function Play({ difficulty = 'medium', isDaily = false, dateKey }: PlayProps) {
  const { width, height } = useWindowDimensions();
  const boardSize = Math.min(width - Spacing.lg * 2, height * 0.55);
  const [loading, setLoading] = useState(true);

  const hasHydrated = useGame((s) => s.hasHydrated);
  const persistedPuzzle = useGame((s) => s.puzzle);
  const persistedIsDaily = useGame((s) => s.isDaily);
  const persistedDate = useGame((s) => s.puzzleDate);
  const persistedComplete = useGame((s) => s.isComplete);
  const newGame = useGame((s) => s.newGame);
  const tick = useGame((s) => s.tick);
  const isPaused = useGame((s) => s.isPaused);
  const isComplete = useGame((s) => s.isComplete);

  const recordStart = useStats((s) => s.recordStart);
  const recordCompletion = useStats((s) => s.recordCompletion);

  const completionReportedRef = useRef(false);

  useEffect(() => {
    if (!hasHydrated) return;
    let mounted = true;

    const canResume =
      persistedPuzzle != null &&
      !persistedComplete &&
      (isDaily
        ? persistedIsDaily && persistedDate === dateKey
        : !persistedIsDaily && persistedPuzzle.difficulty === difficulty);

    if (canResume) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const run = async () => {
      const puzzle: Puzzle = await Promise.resolve().then(() =>
        isDaily ? generateDaily(new Date(), difficulty) : generatePuzzleLoose({ difficulty }),
      );
      if (!mounted) return;
      newGame(puzzle, dateKey ? { isDaily, dateKey } : { isDaily });
      recordStart();
      completionReportedRef.current = false;
      setLoading(false);
    };
    run();
    return () => {
      mounted = false;
    };
  }, [hasHydrated, difficulty, isDaily, dateKey]);

  useEffect(() => {
    if (loading || isPaused || isComplete) return;
    const id = setInterval(() => tick(1), 1000);
    return () => clearInterval(id);
  }, [loading, isPaused, isComplete, tick]);

  useEffect(() => {
    if (!isComplete || completionReportedRef.current) return;
    const state = useGame.getState();
    if (!state.puzzle) return;
    completionReportedRef.current = true;
    recordCompletion({
      difficulty: state.puzzle.difficulty,
      seconds: state.elapsedSeconds,
      mistakes: state.mistakes,
      isDaily: state.isDaily,
      ...(state.puzzleDate ? { dateKey: state.puzzleDate } : {}),
    });
  }, [isComplete, recordCompletion]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <Header />
      <View style={styles.boardWrap}>
        {loading ? <ActivityIndicator color={PaperInk.inkAccent} /> : <Board size={boardSize} />}
      </View>
      {!loading && <NumberPad />}
      <VictoryModal visible={isComplete} />
    </SafeAreaView>
  );
}

function VictoryModal({ visible }: { visible: boolean }) {
  const elapsed = useGame((s) => s.elapsedSeconds);
  const mistakes = useGame((s) => s.mistakes);
  const reset = useGame((s) => s.reset);

  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.modalBg}>
        <View style={styles.modalCard}>
          <Text style={[styles.modalTitle, Type.serif]}>Solved</Text>
          <Text style={styles.modalBody}>
            {mins}m {secs.toString().padStart(2, '0')}s · {mistakes} mistake
            {mistakes === 1 ? '' : 's'}
          </Text>
          <Pressable
            onPress={() => {
              reset();
              router.replace('/');
            }}
            style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.7 }]}
          >
            <Text style={styles.primaryBtnText}>Done</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: PaperInk.bg,
  },
  boardWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
  },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(26,22,18,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
  },
  modalCard: {
    backgroundColor: PaperInk.bgElevated,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.md,
    width: '100%',
    maxWidth: 340,
  },
  modalTitle: {
    fontSize: Type.size.display,
    color: PaperInk.ink,
  },
  modalBody: {
    fontSize: Type.size.body,
    color: PaperInk.inkMuted,
  },
  primaryBtn: {
    marginTop: Spacing.md,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    backgroundColor: PaperInk.inkAccent,
    borderRadius: Radius.md,
  },
  primaryBtnText: {
    color: PaperInk.bgElevated,
    fontSize: Type.size.body,
    fontWeight: '600',
  },
});
