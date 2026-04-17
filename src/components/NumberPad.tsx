import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Digit } from '@/engine';
import { PaperInk, Radius, Spacing, Type } from '@/design/tokens';
import { useGame } from '@/state/game';

const DIGITS: Digit[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export function NumberPad() {
  const inputDigit = useGame((s) => s.inputDigit);
  const erase = useGame((s) => s.erase);
  const undo = useGame((s) => s.undo);
  const togglePencil = useGame((s) => s.togglePencilMode);
  const pencilMode = useGame((s) => s.pencilMode);
  const canUndo = useGame((s) => s.undoStack.length > 0);

  return (
    <View style={styles.wrap}>
      <View style={styles.toolRow}>
        <ToolButton icon="arrow-undo" label="Undo" onPress={undo} disabled={!canUndo} />
        <ToolButton icon="backspace-outline" label="Erase" onPress={erase} />
        <ToolButton icon="pencil" label="Notes" onPress={togglePencil} active={pencilMode} />
      </View>
      <View style={styles.digitRow}>
        {DIGITS.map((d) => (
          <Pressable
            key={d}
            onPress={() => inputDigit(d)}
            style={({ pressed }) => [styles.digitBtn, pressed && styles.digitBtnPressed]}
          >
            <Text style={[styles.digitText, Type.serif]} allowFontScaling={false}>
              {d}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function ToolButton({
  icon,
  label,
  onPress,
  disabled,
  active,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  active?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.tool,
        pressed && styles.toolPressed,
        active && styles.toolActive,
        disabled && styles.toolDisabled,
      ]}
    >
      <Ionicons name={icon} size={22} color={active ? PaperInk.inkAccent : PaperInk.ink} />
      <Text
        style={[
          styles.toolLabel,
          active && { color: PaperInk.inkAccent },
          disabled && { color: PaperInk.inkFaint },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
    gap: Spacing.md,
  },
  toolRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: Spacing.md,
  },
  digitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.xs,
  },
  digitBtn: {
    flex: 1,
    aspectRatio: 1,
    backgroundColor: PaperInk.bgElevated,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: PaperInk.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  digitBtnPressed: {
    backgroundColor: PaperInk.selectedBg,
  },
  digitText: {
    fontSize: Type.size.display,
    color: PaperInk.inkUser,
  },
  tool: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    backgroundColor: PaperInk.bgElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: PaperInk.border,
    gap: 2,
  },
  toolPressed: {
    backgroundColor: PaperInk.selectedBg,
  },
  toolActive: {
    borderColor: PaperInk.inkAccent,
  },
  toolDisabled: {
    opacity: 0.5,
  },
  toolLabel: {
    fontSize: Type.size.label,
    color: PaperInk.ink,
  },
});
