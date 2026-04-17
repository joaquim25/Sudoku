import type { CellIndex } from '@/engine';
import { BOX_OF, COL_OF, ROW_OF, maskDigits } from '@/engine';
import { PaperInk, Type } from '@/design/tokens';
import { useGame } from '@/state/game';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

interface CellProps {
  index: CellIndex;
  size: number;
}

function CellImpl({ index, size }: CellProps) {
  const value = useGame((s) => s.values[index]!);
  const pencils = useGame((s) => s.pencils[index]!);
  const isGiven = useGame((s) => (s.puzzle ? s.puzzle.givens[index] !== 0 : false));
  const isSelected = useGame((s) => s.selectedCell === index);
  const isError = useGame((s) => s.errorCells.has(index));
  const isPeer = useGame((s) => {
    if (s.selectedCell == null || s.selectedCell === index) return false;
    return (
      ROW_OF[s.selectedCell] === ROW_OF[index] ||
      COL_OF[s.selectedCell] === COL_OF[index] ||
      BOX_OF[s.selectedCell] === BOX_OF[index]
    );
  });
  const isSameDigit = useGame((s) => {
    if (s.selectedCell == null) return false;
    const selVal = s.values[s.selectedCell]!;
    return selVal !== 0 && selVal === value && s.selectedCell !== index;
  });

  const selectCell = useGame((s) => s.selectCell);

  const bg = isSelected
    ? PaperInk.selectedBg
    : isError
      ? PaperInk.errorBg
      : isSameDigit
        ? PaperInk.sameDigitBg
        : isPeer
          ? PaperInk.peerBg
          : isGiven
            ? PaperInk.cellBgGiven
            : PaperInk.cellBg;

  const inkColor = isError ? PaperInk.inkError : isGiven ? PaperInk.ink : PaperInk.inkUser;

  return (
    <Pressable
      onPress={() => selectCell(index)}
      style={[styles.cell, { width: size, height: size, backgroundColor: bg }]}
    >
      {value !== 0 ? (
        <Text
          style={[styles.digit, Type.serif, { color: inkColor, fontSize: Math.floor(size * 0.56) }]}
          allowFontScaling={false}
        >
          {value}
        </Text>
      ) : pencils !== 0 ? (
        <PencilGrid mask={pencils} size={size} />
      ) : null}
    </Pressable>
  );
}

function PencilGrid({ mask, size }: { mask: number; size: number }) {
  const digits = new Set(maskDigits(mask));
  const subSize = size / 3;
  const cells: React.ReactNode[] = [];
  for (let i = 0; i < 9; i++) {
    const d = (i + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
    cells.push(
      <View
        key={d}
        style={{ width: subSize, height: subSize, justifyContent: 'center', alignItems: 'center' }}
      >
        {digits.has(d) ? (
          <Text
            style={[styles.pencil, { fontSize: Math.floor(subSize * 0.58) }]}
            allowFontScaling={false}
          >
            {d}
          </Text>
        ) : null}
      </View>,
    );
  }
  return <View style={styles.pencilGrid}>{cells}</View>;
}

const styles = StyleSheet.create({
  cell: {
    justifyContent: 'center',
    alignItems: 'center',
    borderColor: PaperInk.border,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  digit: {
    lineHeight: undefined,
    textAlign: 'center',
  },
  pencilGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: '100%',
    height: '100%',
  },
  pencil: {
    color: PaperInk.inkMuted,
    fontVariant: ['tabular-nums'],
  },
});

export const Cell = memo(CellImpl);
