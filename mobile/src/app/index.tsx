import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton, IconName, Text } from '../components/ui';
import { FadeIn, PressScale, PulseDot } from '../components/motion';
import { colors, font, gradients, radius, shadow, space, Tone, toneColor } from '../theme';

const MODULES: { href: string; icon: IconName; title: string; body: string; tone: Tone }[] = [
  { href: '/crisis', icon: 'pulse', title: 'Crisis portal', body: 'Live hazards, SOS and safe places', tone: 'neutral' },
  { href: '/hotel', icon: 'business-outline', title: 'Hotel safety', body: 'Guest, staff and command views', tone: 'neutral' },
  { href: '/builder', icon: 'construct-outline', title: 'Rescue builder', body: 'Your organisation’s response system' , tone: 'neutral' },
  { href: '/console', icon: 'server-outline', title: 'Data console', body: 'Query incidents, get AI insights', tone: 'neutral' },
];

const HELPLINES = [
  { label: 'Emergency', number: '112', color: colors.text },
  { label: 'Police', number: '100', color: colors.text },
  { label: 'Fire', number: '101', color: colors.text },
  { label: 'Ambulance', number: '108', color: colors.text },
];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

export default function Home() {
  const insets = useSafeAreaInsets();
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.top}>
        <View style={styles.logo}>
          <Ionicons name="shield-checkmark" size={18} color={colors.onInk} />
        </View>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <IconButton icon="help-circle-outline" onPress={() => router.push('/about')} />
          <IconButton icon="settings-outline" onPress={() => router.push('/settings')} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <FadeIn>
        <View style={styles.hero}>
          <Text variant="small" color={colors.textMuted}>{today}</Text>
          <Text variant="small" color={colors.textMuted} style={{ marginTop: space.xl }}>{greeting()}</Text>
          <Text variant="display" center style={{ marginTop: 4 }}>Stay calm,{'\n'}stay ready</Text>
          <View style={styles.statusPill}>
            <PulseDot color={colors.green} size={7} />
            <Text variant="small" weight="medium">ResQAI is watching for hazards</Text>
          </View>
        </View>
        </FadeIn>

        <View style={styles.grid}>
          {MODULES.map((m, i) => {
            const c = toneColor(m.tone);
            return (
              <FadeIn key={m.href} delay={90 + i * 70} style={styles.tileWrap}>
                <PressScale onPress={() => router.push(m.href as any)} style={styles.tile}>
                  <View style={[styles.tileIcon, { backgroundColor: c.bg }]}>
                    <Ionicons name={m.icon} size={20} color={c.fg} />
                  </View>
                  <View style={{ gap: 2 }}>
                    <Text weight="semibold">{m.title}</Text>
                    <Text variant="small" color={colors.textMuted}>{m.body}</Text>
                  </View>
                </PressScale>
              </FadeIn>
            );
          })}
        </View>

        <FadeIn delay={420}>
        <Text variant="label" style={{ marginTop: space.sm, marginBottom: space.md }}>Helplines</Text>
        <View style={styles.helplines}>
          {HELPLINES.map((h) => (
            <PressScale key={h.number} onPress={() => Linking.openURL(`tel:${h.number}`)} scaleTo={0.93} style={styles.helpline}>
              <Text style={{ fontFamily: font.serif, fontSize: 26, lineHeight: 30 }} color={h.color}>{h.number}</Text>
              <Text variant="small" color={colors.textMuted}>{h.label}</Text>
            </PressScale>
          ))}
        </View>
        </FadeIn>
      </ScrollView>

      <View style={[styles.dock, { paddingBottom: insets.bottom + 16 }]}>
        <FadeIn delay={500} distance={24}>
        <PressScale
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            router.push({ pathname: '/crisis', params: { sos: '1' } });
          }}
          scaleTo={0.97}
          style={styles.sos}
        >
          <PulseDot color={colors.red} size={10} />
          <Text weight="semibold" color={colors.onInk} style={{ fontSize: 16 }}>Emergency SOS</Text>
        </PressScale>
        </FadeIn>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: space.sm },
  logo: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 20, paddingTop: space.lg, paddingBottom: 120, gap: space.md },
  hero: {
    backgroundColor: colors.surface,
    ...shadow,
    borderRadius: 40,
    paddingVertical: 32,
    paddingHorizontal: 24,
    alignItems: 'center',
    ...shadow,
  },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: space.xl, backgroundColor: colors.bg, borderRadius: radius.pill, paddingHorizontal: 14, height: 34 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  tileWrap: { width: '48.2%' },
  tile: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 18, gap: 28, ...shadow },
  tileIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  helplines: { flexDirection: 'row', gap: space.sm },
  helpline: { flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: radius.md, backgroundColor: colors.surface },
  dock: { position: 'absolute', left: 20, right: 20, bottom: 0 },
  sos: { height: 60, borderRadius: radius.pill, backgroundColor: colors.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, boxShadow: '0px 10px 30px rgba(20,18,14,0.25)' },
});
