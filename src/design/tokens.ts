/**
 * Paper & Ink — the v1 design language.
 *
 * Warm, desaturated, un-gamey. Serif numerals. This is the foundation the
 * Ember metagame will later animate on top of; keep it calm and readable
 * even as elements come to life.
 */

export const PaperInk = {
  // Surfaces
  bg: '#F7F3EC',
  bgElevated: '#FCFAF5',
  bgSunken: '#EFE9DD',
  cellBg: '#FBF7EF',
  cellBgGiven: '#F2ECDF',

  // Ink (text + digits)
  ink: '#2A2622',
  inkMuted: '#6B635A',
  inkFaint: '#A69C8E',
  inkUser: '#3A6EA5', // digits the player entered
  inkError: '#B04438', // error-flagged digits
  inkAccent: '#C47B3A', // ember orange, used sparingly

  // Highlights (cells)
  selectedBg: '#FFF1CE',
  peerBg: '#F0E9DA',
  sameDigitBg: '#FCE8C4',
  errorBg: '#F5D9D4',

  // Borders
  border: '#D6CCBB',
  borderThick: '#8B7F6E',
  divider: '#E3DCCC',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const Radius = {
  sm: 6,
  md: 10,
  lg: 14,
  pill: 999,
} as const;

export const Type = {
  /** Use for numerals on the board (reads as "puzzle" not "chat app"). */
  serif: {
    fontFamily: 'Georgia',
  },
  sans: {
    // Leave undefined — React Native falls back to system sans, which looks
    // correct on both iOS (SF) and Android (Roboto). Avoid shipping a custom
    // font until we have a reason to.
  },
  // Size ramp (px). Keep small — sudoku boards are dense.
  size: {
    digit: 28,
    digitGiven: 28,
    pencil: 11,
    label: 13,
    body: 15,
    title: 22,
    display: 34,
  },
} as const;

export const Motion = {
  fast: 120,
  base: 220,
  slow: 360,
} as const;
