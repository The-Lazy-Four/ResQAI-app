import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow, space, Tone, toneColor } from '../theme';
import { PressScale } from './motion';
import { IconName, Text } from './ui';

/** Serif page title with an optional small line above and muted text below. */
export function PageHero({ eyebrow, title, subtitle, right, center }: { eyebrow?: string; title: string; subtitle?: string; right?: React.ReactNode; center?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.md, marginBottom: space.xs }}>
      <View style={{ flex: 1, gap: 6, alignItems: center ? 'center' : 'flex-start' }}>
        {eyebrow ? <Text variant="small" color={colors.textMuted}>{eyebrow}</Text> : null}
        <Text variant="title" center={center}>{title}</Text>
        {subtitle ? <Text color={colors.textMuted} center={center}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

/** Big centred white card, the "Take a deep breath" card from the references. */
export function HeroCard({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.heroCard, style]}>{children}</View>;
}

/** Square-ish tile for 2-column grids. */
export function Tile({ icon, title, body, onPress, active, badge, tone = 'neutral' }: { icon: IconName; title: string; body?: string; onPress?: () => void; active?: boolean; badge?: React.ReactNode; tone?: Tone }) {
  const c = toneColor(tone);
  return (
    <PressScale onPress={onPress} disabled={!onPress} scaleTo={0.97} style={[styles.tile, active && { backgroundColor: colors.ink }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={[styles.tileIcon, { backgroundColor: tone === 'neutral' ? colors.bg : c.bg }, active && { backgroundColor: 'rgba(255,255,255,0.12)' }]}>
          <Ionicons name={icon} size={20} color={active ? colors.onInk : c.fg} />
        </View>
        {badge}
      </View>
      <View style={{ gap: 2 }}>
        <Text weight="semibold" color={active ? colors.onInk : colors.text}>{title}</Text>
        {body ? <Text variant="small" color={active ? 'rgba(255,255,255,0.7)' : colors.textMuted}>{body}</Text> : null}
      </View>
    </PressScale>
  );
}

export function TileGrid({ children }: { children: React.ReactNode }) {
  return <View style={styles.grid}>{children}</View>;
}

/** Grey pill choice, like "Passes" / "Group ride". */
export function PillChoice({ icon, label, onPress, active, loading }: { icon?: IconName; label: string; onPress?: () => void; active?: boolean; loading?: React.ReactNode }) {
  return (
    <PressScale onPress={onPress} scaleTo={0.95} style={[styles.pill, active && { backgroundColor: colors.ink }]}>
      {loading ?? (icon ? <Ionicons name={icon} size={18} color={active ? colors.onInk : colors.text} /> : null)}
      <Text variant="small" weight="semibold" numberOfLines={1} color={active ? colors.onInk : colors.text}>{label}</Text>
    </PressScale>
  );
}

export function PillGrid({ children, columns = 2 }: { children: React.ReactNode; columns?: 2 | 3 }) {
  return (
    <View style={styles.pillGrid}>
      {React.Children.map(children, (c) => (c ? <View style={{ width: columns === 2 ? '48.6%' : '31.6%' }}>{c}</View> : null))}
    </View>
  );
}

/**
 * Full-height form: icon, serif title and fields at the top, the main action
 * pinned to the bottom like the references' "Scan to ride" button.
 */
export function FormScreen({
  icon,
  title,
  subtitle,
  children,
  footer,
}: {
  icon?: IconName;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={[]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: space.lg, paddingBottom: space.xl, gap: space.lg, flexGrow: 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {icon ? (
            <View style={styles.formIcon}>
              <Ionicons name={icon} size={26} color={colors.text} />
            </View>
          ) : null}
          <View style={{ gap: 6, marginBottom: space.sm }}>
            <Text variant="title">{title}</Text>
            {subtitle ? <Text color={colors.textMuted}>{subtitle}</Text> : null}
          </View>
          {children}
        </ScrollView>
        {footer ? <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>{footer}</View> : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** White card holding rows separated by hairlines. */
export function Group({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={[styles.group, style]}>
      {items.map((c, i) => (
        <View key={i}>
          {i > 0 ? <View style={styles.sep} /> : null}
          {c}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  heroCard: { backgroundColor: colors.surface, borderRadius: 40, paddingVertical: 32, paddingHorizontal: 24, alignItems: 'center', gap: space.sm, ...shadow },
  tile: { flex: 1, minHeight: 150, backgroundColor: colors.surface, borderRadius: radius.lg, padding: 18, justifyContent: 'space-between', gap: space.lg, ...shadow },
  tileIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  pill: { height: 52, borderRadius: radius.md, backgroundColor: colors.surfaceAlt, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 12 },
  pillGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, justifyContent: 'space-between' },
  pressed: { transform: [{ scale: 0.98 }], opacity: 0.92 },
  formIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', ...shadow },
  footer: { paddingHorizontal: 20, paddingTop: 12, gap: space.md, backgroundColor: colors.bg },
  group: { backgroundColor: colors.surface, borderRadius: radius.lg, paddingHorizontal: 18, paddingVertical: 6, ...shadow },
  sep: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 54 },
});
