import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PaperInk, Radius, Spacing, Type } from '@/design/tokens';
import { useStats } from '@/state/stats';

interface Slide {
  eyebrow: string;
  title: string;
  body: string;
  icon: keyof typeof Ionicons.glyphMap;
}

const SLIDES: Slide[] = [
  {
    eyebrow: 'Welcome',
    title: 'A quiet puzzle.',
    body: 'Ember is Sudoku built for your commute. No timers shouting at you, no pop-ups between moves. Just the puzzle.',
    icon: 'leaf-outline',
  },
  {
    eyebrow: 'Daily',
    title: 'One puzzle a day.',
    body: "A new Sudoku every morning, the same one for everyone. Keep the streak going — or don't. No pressure.",
    icon: 'calendar-outline',
  },
  {
    eyebrow: 'Ember',
    title: 'Rewarded for how you play.',
    body: 'The more techniques you use, the more your Ember grows. Speed is fine. Craft is better.',
    icon: 'flame-outline',
  },
];

export default function Onboarding() {
  const { width } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const setOnboarded = useStats((s) => s.setOnboarded);

  const pageWidth = useMemo(() => width, [width]);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    const i = Math.round(x / pageWidth);
    if (i !== index) setIndex(i);
  };

  const isLast = index === SLIDES.length - 1;

  const advance = () => {
    if (isLast) {
      setOnboarded(true);
      router.replace('/');
      return;
    }
    scrollRef.current?.scrollTo({ x: pageWidth * (index + 1), animated: true });
  };

  const skip = () => {
    setOnboarded(true);
    router.replace('/');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <View style={{ width: 60 }} />
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
        <Pressable onPress={skip} hitSlop={12}>
          <Text style={styles.skip}>Skip</Text>
        </Pressable>
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        style={{ flex: 1 }}
      >
        {SLIDES.map((s) => (
          <View key={s.title} style={[styles.slide, { width: pageWidth }]}>
            <View style={styles.iconWrap}>
              <Ionicons name={s.icon} size={56} color={PaperInk.inkAccent} />
            </View>
            <Text style={styles.eyebrow}>{s.eyebrow}</Text>
            <Text style={[styles.title, Type.serif]}>{s.title}</Text>
            <Text style={styles.body}>{s.body}</Text>
          </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          onPress={advance}
          style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.8 }]}
        >
          <Text style={styles.primaryBtnText}>{isLast ? 'Get started' : 'Next'}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: PaperInk.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
  },
  dots: {
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: PaperInk.border,
  },
  dotActive: {
    backgroundColor: PaperInk.inkAccent,
    width: 18,
  },
  skip: {
    color: PaperInk.inkMuted,
    fontSize: Type.size.body,
    width: 60,
    textAlign: 'right',
  },
  slide: {
    paddingHorizontal: Spacing.xxl,
    justifyContent: 'center',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  iconWrap: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: PaperInk.bgElevated,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: PaperInk.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xl,
  },
  eyebrow: {
    color: PaperInk.inkAccent,
    letterSpacing: 2,
    textTransform: 'uppercase',
    fontSize: Type.size.label,
  },
  title: {
    fontSize: 40,
    color: PaperInk.ink,
    lineHeight: 46,
  },
  body: {
    marginTop: Spacing.sm,
    fontSize: Type.size.body,
    color: PaperInk.inkMuted,
    lineHeight: 22,
  },
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xl,
  },
  primaryBtn: {
    paddingVertical: Spacing.lg,
    borderRadius: Radius.md,
    backgroundColor: PaperInk.inkAccent,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: PaperInk.bgElevated,
    fontSize: Type.size.body,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
});
