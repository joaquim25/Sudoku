import { StyleSheet, View } from 'react-native';

import { PaperInk, Radius } from '@/design/tokens';

import { Cell } from './Cell';

interface BoardProps {
  size: number;
}

/**
 * Renders the 9x9 grid. Thick borders at box edges are drawn as absolutely
 * positioned lines on top of the cell layer, so individual cells can stay
 * cheap Pressable + Text. (Borders on the cells themselves would compound
 * at the box edges and throw off alignment.)
 */
export function Board({ size }: BoardProps) {
  const cellSize = size / 9;
  const rows: React.ReactNode[] = [];
  for (let r = 0; r < 9; r++) {
    const cols: React.ReactNode[] = [];
    for (let c = 0; c < 9; c++) {
      cols.push(<Cell key={r * 9 + c} index={r * 9 + c} size={cellSize} />);
    }
    rows.push(
      <View key={r} style={styles.row}>
        {cols}
      </View>,
    );
  }

  // Box gridlines (2 vertical + 2 horizontal inside; 4 outer borders).
  const thick = 2;
  const lines: React.ReactNode[] = [];
  for (let i = 1; i < 3; i++) {
    lines.push(
      <View
        key={`v${i}`}
        pointerEvents="none"
        style={[styles.lineV, { left: i * 3 * cellSize - thick / 2, width: thick, height: size }]}
      />,
    );
    lines.push(
      <View
        key={`h${i}`}
        pointerEvents="none"
        style={[styles.lineH, { top: i * 3 * cellSize - thick / 2, height: thick, width: size }]}
      />,
    );
  }

  return (
    <View style={[styles.board, { width: size, height: size }]}>
      {rows}
      {lines}
      <View pointerEvents="none" style={[styles.outer, { width: size, height: size }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    backgroundColor: PaperInk.bg,
    borderRadius: Radius.sm,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
  },
  lineV: {
    position: 'absolute',
    top: 0,
    backgroundColor: PaperInk.borderThick,
  },
  lineH: {
    position: 'absolute',
    left: 0,
    backgroundColor: PaperInk.borderThick,
  },
  outer: {
    position: 'absolute',
    top: 0,
    left: 0,
    borderWidth: 2,
    borderColor: PaperInk.borderThick,
    borderRadius: Radius.sm,
  },
});
