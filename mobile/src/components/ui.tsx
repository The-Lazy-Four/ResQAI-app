import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text as RNText,
  TextInput,
  TextInputProps,
  TextProps,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, font, radius, shadow, space, Tone, toneColor } from '../theme';
import { FadeIn, PressScale } from './motion';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

/** Extra bottom space for screens that sit under a floating tab bar. */
export const BottomInsetContext = React.createContext(0);
export const useBottomInset = () => React.useContext(BottomInsetContext);

// ---------- Typography ----------
type TxtProps = TextProps & {
  variant?: 'display' | 'title' | 'h2' | 'h3' | 'body' | 'small' | 'label' | 'mono';
  color?: string;
  weight?: keyof typeof font;
  center?: boolean;
};

export function Text({ variant = 'body', color, weight, center, style, ...rest }: TxtProps) {
  return (
    <RNText
      {...rest}
      style={[
        styles[variant],
        color ? { color } : null,
        weight ? { fontFamily: font[weight] } : null,
        center ? { textAlign: 'center' } : null,
        style,
      ]}
    />
  );
}

// ---------- Layout ----------
export function Screen({
  children,
  scroll = true,
  padded = true,
  onRefresh,
  refreshing = false,
  edges = ['bottom'],
  contentStyle,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  onRefresh?: () => void;
  refreshing?: boolean;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const inset = useBottomInset();
  const pad = padded ? { paddingHorizontal: 20, paddingTop: space.sm, paddingBottom: 40 + inset } : inset ? { paddingBottom: inset } : null;
  return (
    <SafeAreaView style={styles.screen} edges={edges}>
      <FadeIn style={{ flex: 1 }} distance={10} duration={320}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[pad, { gap: space.lg }, contentStyle]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={
            onRefresh ? (
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.textMuted} colors={[colors.text]} progressBackgroundColor={colors.surface} />
            ) : undefined
          }
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, pad, contentStyle]}>{children}</View>
      )}
      </FadeIn>
    </SafeAreaView>
  );
}

export function Card({
  children,
  style,
  onPress,
  tone,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  tone?: Tone;
}) {
  const accent = tone ? { backgroundColor: toneColor(tone).bg, boxShadow: undefined } : null;
  if (onPress) {
    return (
      <PressScale onPress={onPress} scaleTo={0.98} style={[styles.card, accent, style]}>
        {children}
      </PressScale>
    );
  }
  return <View style={[styles.card, accent, style]}>{children}</View>;
}

export function Row({ children, gap = space.md, style, wrap }: { children: React.ReactNode; gap?: number; style?: StyleProp<ViewStyle>; wrap?: boolean }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, wrap && { flexWrap: 'wrap' }, style]}>{children}</View>;
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <Row style={{ justifyContent: 'space-between', marginTop: space.sm, marginBottom: -space.xs }}>
      <Text variant="h3">{title}</Text>
      {action ? (
        <Pressable onPress={onAction} hitSlop={10} style={styles.linkPill}>
          <Text variant="small" weight="medium">{action}</Text>
        </Pressable>
      ) : null}
    </Row>
  );
}

// ---------- Controls ----------
type BtnVariant = 'primary' | 'danger' | 'secondary' | 'ghost';
export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading,
  disabled,
  style,
  small,
}: {
  title: string;
  onPress?: () => void;
  variant?: BtnVariant;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
}) {
  const v = {
    primary: { bg: colors.ink, fg: colors.onInk, border: colors.ink },
    danger: { bg: colors.red, fg: colors.white, border: colors.red },
    secondary: { bg: colors.surfaceAlt, fg: colors.text, border: colors.surfaceAlt },
    ghost: { bg: colors.surface, fg: colors.text, border: colors.border },
  }[variant];
  const off = disabled || loading;
  return (
    <PressScale
      onPress={off ? undefined : onPress}
      disabled={off}
      scaleTo={0.97}
      style={[
        styles.btn,
        small && styles.btnSmall,
        { backgroundColor: v.bg, borderColor: v.border },
        off && { opacity: 0.45 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} size="small" />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={small ? 15 : 18} color={v.fg} /> : null}
          <Text weight="semibold" color={v.fg} style={{ fontSize: small ? 13 : 15 }}>
            {title}
          </Text>
        </>
      )}
    </PressScale>
  );
}

/** Round white floating button, as used over maps and in headers. */
export function IconButton({ icon, onPress, color = colors.text, size = 20, style }: { icon: IconName; onPress?: () => void; color?: string; size?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <PressScale onPress={onPress} hitSlop={6} scaleTo={0.9} style={[styles.iconBtn, style]}>
      <Ionicons name={icon} size={size} color={color} />
    </PressScale>
  );
}

export function Input({ label, error, style, containerStyle, ...rest }: TextInputProps & { label?: string; error?: string; containerStyle?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ gap: 6 }, containerStyle]}>
      {label ? <Text variant="small" color={colors.textMuted} weight="medium">{label}</Text> : null}
      <TextInput placeholderTextColor={colors.textDim} selectionColor={colors.text} cursorColor={colors.text} {...rest} style={[styles.input, rest.multiline && { minHeight: 110, textAlignVertical: 'top', paddingTop: 14 }, style]} />
      {error ? <Text variant="small" color={colors.red}>{error}</Text> : null}
    </View>
  );
}

export function Chip({ label, active, onPress, icon }: { label: string; active?: boolean; onPress?: () => void; icon?: IconName }) {
  return (
    <PressScale onPress={onPress} scaleTo={0.94} style={[styles.chip, active && { backgroundColor: colors.ink, borderColor: colors.ink }]}>
      {icon ? <Ionicons name={icon} size={15} color={active ? colors.onInk : colors.textMuted} /> : null}
      <Text variant="small" weight="medium" color={active ? colors.onInk : colors.text}>
        {label}
      </Text>
    </PressScale>
  );
}

export function Segmented<T extends string>({ items, value, onChange }: { items: { key: T; label: string; icon?: IconName }[]; value: T; onChange: (k: T) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingHorizontal: 20, paddingVertical: space.md }}>
      {items.map((i) => (
        <Chip key={i.key} label={i.label} icon={i.icon} active={i.key === value} onPress={() => onChange(i.key)} />
      ))}
    </ScrollView>
  );
}

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  const c = toneColor(tone);
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      <Text style={{ fontSize: 12, textTransform: 'capitalize' }} weight="medium" color={c.fg}>
        {label.toLowerCase()}
      </Text>
    </View>
  );
}

export function Dot({ color, size = 8 }: { color: string; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />;
}

/** Circular icon. Neutral by default; tone tints it softly. */
export function IconTile({ icon, tone = 'neutral', size = 40 }: { icon: IconName; tone?: Tone; size?: number }) {
  const c = toneColor(tone);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={icon} size={size * 0.46} color={c.fg} />
    </View>
  );
}

export function ListItem({
  icon,
  tone,
  title,
  subtitle,
  right,
  onPress,
}: {
  icon?: IconName;
  tone?: Tone;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
  onPress?: () => void;
}) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={({ pressed }) => [styles.listItem, pressed && onPress && { opacity: 0.7 }]}>
      {icon ? <IconTile icon={icon} tone={tone} size={40} /> : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Text weight="medium" numberOfLines={2}>{title}</Text>
        {subtitle ? <Text variant="small" color={colors.textMuted} numberOfLines={3}>{subtitle}</Text> : null}
      </View>
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={18} color={colors.textDim} /> : null)}
    </Pressable>
  );
}

export function Divider() {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} />;
}

export function EmptyState({ icon = 'file-tray-outline', title, body }: { icon?: IconName; title: string; body?: string }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: space.xl, gap: space.sm }}>
      <IconTile icon={icon} size={48} />
      <Text weight="medium" center>{title}</Text>
      {body ? <Text variant="small" color={colors.textMuted} center>{body}</Text> : null}
    </View>
  );
}

export function Loading({ label }: { label?: string }) {
  return (
    <Row style={{ paddingVertical: space.md }} gap={space.sm}>
      <ActivityIndicator color={colors.text} size="small" />
      {label ? <Text variant="small" color={colors.textMuted}>{label}</Text> : null}
    </Row>
  );
}

export function Stat({ label, value, tone = 'neutral' }: { label: string; value: string | number; tone?: Tone }) {
  return (
    <View style={styles.stat}>
      <Text style={{ fontFamily: font.serif, fontSize: 34, lineHeight: 38 }} color={tone === 'neutral' ? colors.text : toneColor(tone).fg}>
        {value}
      </Text>
      <Text variant="small" color={colors.textMuted}>{label}</Text>
    </View>
  );
}

export function Banner({ tone = 'blue', icon, title, body }: { tone?: Tone; icon?: IconName; title: string; body?: string }) {
  const c = toneColor(tone);
  return (
    <View style={[styles.banner, { backgroundColor: c.bg }]}>
      {icon ? <Ionicons name={icon} size={20} color={c.fg} style={{ marginTop: 1 }} /> : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Text weight="semibold" color={tone === 'neutral' ? colors.text : c.fg}>{title}</Text>
        {body ? <Text variant="small" color={colors.textMuted}>{body}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  display: { fontFamily: font.serif, fontSize: 44, lineHeight: 48, color: colors.text, letterSpacing: -0.5 },
  title: { fontFamily: font.serif, fontSize: 36, lineHeight: 40, color: colors.text, letterSpacing: -0.3 },
  h2: { fontFamily: font.serif, fontSize: 28, lineHeight: 32, color: colors.text },
  h3: { fontFamily: font.semibold, fontSize: 16, color: colors.text, letterSpacing: -0.2 },
  body: { fontFamily: font.regular, fontSize: 15, color: colors.text, lineHeight: 22 },
  small: { fontFamily: font.regular, fontSize: 13, color: colors.text, lineHeight: 18 },
  label: { fontFamily: font.medium, fontSize: 13, color: colors.textMuted },
  mono: { fontFamily: 'monospace', fontSize: 12, color: colors.textMuted },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: 20,
    gap: space.md,
    ...shadow,
  },
  btn: {
    height: 54,
    borderRadius: radius.pill,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    borderWidth: StyleSheet.hairlineWidth,
  },
  btnSmall: { height: 38, paddingHorizontal: 16 },
  iconBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, ...shadow },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    minHeight: 52,
    color: colors.text,
    fontFamily: font.regular,
    fontSize: 15,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    height: 38,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  linkPill: { paddingHorizontal: 12, height: 30, borderRadius: radius.pill, backgroundColor: colors.surface, justifyContent: 'center' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, alignSelf: 'flex-start' },
  listItem: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10 },
  stat: {
    flex: 1,
    minWidth: '30%',
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: space.lg,
    gap: 2,
    ...shadow,
  },
  banner: { flexDirection: 'row', gap: space.md, padding: space.lg, borderRadius: radius.md },
});
