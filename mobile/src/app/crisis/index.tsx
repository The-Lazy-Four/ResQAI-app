import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LeafletMap, MapMarker } from '../../components/LeafletMap';
import { RichText } from '../../components/RichText';
import { Badge, Banner, Button, Card, IconButton, IconTile, Loading, Row, SectionHeader, Text, useBottomInset } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { LiveAlert, useCrisis } from '../../context/CrisisContext';
import { hazardIcon, SAFETY_TIPS, SOS_TYPES, SosType } from '../../data/crisis';
import { distanceKm, formatCoords } from '../../lib/location';
import { speak, stopSpeaking } from '../../lib/speech';
import { FadeIn, PressScale, PulseDot } from '../../components/motion';
import { colors, gradients, radius, severityTone, shadow, space, toneColor } from '../../theme';

export default function CrisisNow() {
  const { sos } = useLocalSearchParams<{ sos?: string }>();
  const { lang } = useApp();
  const c = useCrisis();
  const insets = useSafeAreaInsets();
  const bottom = useBottomInset();
  const { height } = useWindowDimensions();
  const [sending, setSending] = useState<SosType | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [tip, setTip] = useState(0);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    const t = setInterval(() => setTip((i) => (i + 1) % SAFETY_TIPS.length), 5000);
    return () => clearInterval(t);
  }, []);

  const send = async (type: SosType) => {
    if (c.sosActive || sending) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    setSending(type);
    try {
      const r = await c.triggerSOS(type);
      setSpeaking(true);
      speak(r.guidance, lang, () => setSpeaking(false));
    } finally {
      setSending(null);
    }
  };

  const { latitude, longitude } = c.coords;
  const markers: MapMarker[] = [
    ...c.safeZones.slice(0, 6).map((z) => ({ lat: z.lat, lng: z.lng, color: colors.green, label: z.name })),
    ...c.alerts
      .filter((a) => Number.isFinite(a.lat) && Number.isFinite(a.lng) && !a.local && distanceKm(latitude, longitude, a.lat!, a.lng!) < 300)
      .map((a) => ({ lat: a.lat!, lng: a.lng!, color: colors.red, label: a.title })),
    { lat: latitude, lng: longitude, color: colors.blue, pulse: true },
  ];

  const r = c.lastSos;
  const t = SAFETY_TIPS[tip];
  const mapH = Math.round(height * 0.46);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: bottom + 32 }} keyboardShouldPersistTaps="handled">
        <View style={{ height: mapH }}>
          <LeafletMap center={{ lat: latitude, lng: longitude }} zoom={13} markers={markers} fitToContent={false} style={{ height: mapH, borderRadius: 0 }} />
          <View style={[styles.mapTop, { top: insets.top + 8 }]}>
            <IconButton icon="chevron-back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
            <View style={styles.statusPill}>
              <PulseDot color={c.sosActive ? colors.red : colors.green} size={8} />
              <Text variant="small" weight="semibold">{c.sosActive ? 'SOS active' : 'All clear'}</Text>
            </View>
            <IconButton icon="refresh" onPress={c.refresh} />
          </View>
          <View style={styles.mapSide}>
            <IconButton icon="locate-outline" onPress={c.refresh} />
            <IconButton icon="map-outline" onPress={() => router.push('/crisis/map')} />
          </View>
        </View>

        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Row style={{ justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Text variant="h2">{c.sosActive ? 'Help is on the way' : 'Are you safe?'}</Text>
              <Text variant="small" color={colors.textMuted}>
                {c.coords.live ? formatCoords(c.coords) : 'Approximate location'}
              </Text>
            </View>
          </Row>

          {sos && !r ? <Banner tone="red" icon="hand-left-outline" title="Choose what’s happening, or tap SOS" body="Your location is shared and the right helpline is suggested." /> : null}

          <View style={styles.typeGrid}>
            {SOS_TYPES.filter((s) => s.key !== 'sos').map((s, i) => {
              const tc = toneColor(s.tone);
              return (
                <FadeIn key={s.key} delay={60 + i * 40} style={styles.typeWrap}>
                  <PressScale onPress={() => send(s.key)} scaleTo={0.94} style={styles.typeBtn}>
                    {sending === s.key ? <ActivityIndicator color={colors.text} size="small" /> : <Ionicons name={s.icon} size={18} color={colors.text} />}
                    <Text variant="small" weight="semibold" numberOfLines={1}>{s.label}</Text>
                  </PressScale>
                </FadeIn>
              );
            })}
          </View>

          <PressScale onPress={() => send('sos')} scaleTo={0.97} style={[styles.sosBtn, c.sosActive && { opacity: 0.55 }]}>
            {sending === 'sos' ? (
              <ActivityIndicator color={colors.onInk} />
            ) : (
              <>
                <PulseDot color={colors.red} size={10} />
                <Text weight="semibold" color={colors.onInk} style={{ fontSize: 16 }}>{c.sosActive ? 'Alert sent' : 'Send SOS'}</Text>
              </>
            )}
          </PressScale>
        </View>

        <View style={styles.body}>
          {r ? (
            <Card>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text variant="h3">{r.label}</Text>
                <Badge label={r.confirmed ? 'Dispatch logged' : 'Not confirmed'} tone={r.confirmed ? 'green' : 'amber'} />
              </Row>
              <Text variant="small" color={colors.textMuted}>
                {r.confirmed ? `${r.helplineName} notified. Location ${formatCoords(r.coords)} logged.` : 'Dispatch confirmation unavailable. Call 112 immediately.'}
              </Text>
              <Row gap={space.sm}>
                <Button title={`Call ${r.helplineNumber}`} variant="danger" icon="call" onPress={() => Linking.openURL(`tel:${r.helplineNumber}`)} style={{ flex: 1 }} />
                <Button
                  title={speaking ? 'Stop' : 'Listen'}
                  variant="secondary"
                  icon={speaking ? 'stop' : 'volume-high-outline'}
                  onPress={() => {
                    if (speaking) {
                      stopSpeaking();
                      setSpeaking(false);
                    } else {
                      setSpeaking(true);
                      speak(r.guidance, lang, () => setSpeaking(false));
                    }
                  }}
                />
              </Row>
              <View style={styles.guidance}>
                <Text variant="label">What to do</Text>
                <RichText text={r.guidance} />
              </View>
            </Card>
          ) : null}

          <SectionHeader title="Near you" action="Map" onAction={() => router.push('/crisis/map')} />
          {c.alertsLoading && !c.alerts.length ? <Loading label="Checking NASA, USGS and weather feeds…" /> : null}
          {c.feedError ? <Banner tone="amber" icon="cloud-offline-outline" title="Feed issue" body={c.feedError} /> : null}
          {!c.alertsLoading && !c.alerts.length && !c.feedError ? (
            <Card>
              <Row>
                <IconTile icon="checkmark" tone="green" />
                <View style={{ flex: 1 }}>
                  <Text weight="medium">No major incidents near you</Text>
                  <Text variant="small" color={colors.textMuted}>Stay alert and keep emergency numbers handy.</Text>
                </View>
              </Row>
            </Card>
          ) : null}
          {c.alerts.map((a, i) => (
            <FadeIn key={a.id} delay={Math.min(i, 6) * 60}>
              <AlertCard a={a} open={expanded === a.id} onToggle={() => setExpanded(expanded === a.id ? null : a.id)} />
            </FadeIn>
          ))}
          {c.updatedAt ? <Text variant="small" color={colors.textDim} center>Updated {new Date(c.updatedAt).toLocaleTimeString()}</Text> : null}

          <SectionHeader title="Safety tip" />
          <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
            <FadeIn key={tip} distance={8}>
              <View style={{ alignItems: 'center', gap: space.md }}>
            <IconTile icon={t.icon} size={44} />
            <Text variant="h2" center>{t.title}</Text>
            <Text variant="small" color={colors.textMuted} center>{t.body}</Text>
              </View>
            </FadeIn>
            <Row gap={4} style={{ justifyContent: 'center', marginTop: space.xs }}>
              {SAFETY_TIPS.map((_, i) => (
                <Pressable key={i} onPress={() => setTip(i)} hitSlop={6}>
                  <View style={{ width: i === tip ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i === tip ? colors.text : colors.borderStrong }} />
                </Pressable>
              ))}
            </Row>
          </Card>
        </View>
      </ScrollView>
    </View>
  );
}

function AlertCard({ a, open, onToggle }: { a: LiveAlert; open: boolean; onToggle: () => void }) {
  const tone = severityTone(a.severity);
  return (
    <Card onPress={onToggle}>
      <Row style={{ alignItems: 'flex-start' }}>
        <IconTile icon={hazardIcon(a.type)} tone={tone} />
        <View style={{ flex: 1, gap: 4 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Badge label={a.severity || 'info'} tone={tone} />
            <Text variant="small" color={colors.textDim}>
              {typeof a.distance === 'number' ? `${a.distance} km` : a.location}
            </Text>
          </Row>
          <Text weight="semibold">{a.title}</Text>
          <Text variant="small" color={colors.textMuted} numberOfLines={open ? undefined : 2}>
            {a.aiExplanation || a.description}
          </Text>
          <Text variant="small" color={colors.textDim}>{a.source}{a.timestamp ? ` · ${new Date(a.timestamp).toLocaleString()}` : ''}</Text>
        </View>
      </Row>
      {open && (a.aiSafetySteps?.length || a.aiReasoning) ? (
        <View style={{ gap: 6, paddingLeft: 52 }}>
          {a.aiSafetySteps?.map((s, i) => (
            <Row key={i} gap={space.sm} style={{ alignItems: 'flex-start' }}>
              <Ionicons name="checkmark" size={16} color={colors.green} style={{ marginTop: 2 }} />
              <Text variant="small" style={{ flex: 1 }}>{s}</Text>
            </Row>
          ))}
          {a.aiReasoning ? <Text variant="small" color={colors.textDim}>{a.aiReasoning}</Text> : null}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  mapTop: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.surface, borderRadius: radius.pill, paddingHorizontal: 16, height: 40, ...shadow },
  mapSide: { position: 'absolute', right: 16, bottom: 48, gap: 10 },
  sheet: {
    marginTop: -28,
    backgroundColor: colors.surface,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
    gap: space.lg,
    ...shadow,
  },
  handle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: colors.border },
  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  typeWrap: { width: '48.6%' },
  typeBtn: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
  },
  sosBtn: { height: 58, borderRadius: radius.pill, backgroundColor: colors.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  body: { paddingHorizontal: 20, paddingTop: space.lg, gap: space.lg },
  guidance: { gap: space.sm, backgroundColor: colors.bg, borderRadius: radius.md, padding: space.lg },
});
