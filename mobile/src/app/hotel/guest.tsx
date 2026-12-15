import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { EvacuationMap } from '../../components/EvacuationMap';
import { Group, HeroCard, PillChoice, PillGrid } from '../../components/layout';
import { Button, Card, ListItem, Loading, Row, Screen, SectionHeader, Text } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { useHotel } from '../../context/HotelContext';
import { EmergencyType, STAFF } from '../../data/hotelData';
import { EMERGENCY_META, floorFromZone, ROLE_TONE, translatedNotice } from '../../data/hotelLogic';
import { askAI } from '../../lib/api';
import { call } from '../../lib/links';
import { Lang, speak, stopSpeaking } from '../../lib/speech';
import { colors, font, radius, space, toneColor } from '../../theme';

const LANGS: { key: Lang; label: string }[] = [
  { key: 'en', label: 'EN' },
  { key: 'hi', label: 'हिं' },
  { key: 'bn', label: 'বাং' },
];

export default function GuestDashboard() {
  const { lang, updateLang } = useApp();
  const h = useHotel();
  const g = h.guest;
  const [auto, setAuto] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const lastSpoken = useRef('');
  const [question, setQuestion] = useState('');
  const [aiReply, setAiReply] = useState('');
  const [asking, setAsking] = useState(false);

  const e = h.emergency;
  const near = !!(e && g && e.floor === g.floor);
  const step = h.guestSteps[h.guestStepIndex];
  const lastStep = h.guestSteps.length > 0 && h.guestStepIndex >= h.guestSteps.length - 1;

  // A new emergency starts with a clean AI answer box.
  useEffect(() => {
    setAiReply('');
    setQuestion('');
  }, [h.emergencyCount]);

  // Read each new step aloud, like playCurrentStep() in the web module.
  useEffect(() => {
    if (step && step !== lastSpoken.current) {
      lastSpoken.current = step;
      setSpeaking(true);
      speak(step, lang, () => setSpeaking(false));
    }
  }, [step, lang]);

  useEffect(() => {
    if (!auto) return;
    const t = setInterval(() => {
      if (h.guestStepIndex < h.guestSteps.length - 1) h.setGuestStepIndex(h.guestStepIndex + 1);
      else setAuto(false);
    }, 4000);
    return () => clearInterval(t);
  }, [auto, h.guestStepIndex, h.guestSteps.length]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => stopSpeaking(), []);

  // Simulated distances, recomputed only when the guest changes (renderNearbyStaff).
  const nearbyStaff = useMemo(
    () =>
      STAFF.map((s) => ({ ...s, dist: Math.abs((g?.floor || 1) - floorFromZone(s.assignedZone)) * 12 + Math.floor(Math.random() * 15) + 5 })).sort((a, b) => a.dist - b.dist),
    [g?.roomNumber], // eslint-disable-line react-hooks/exhaustive-deps
  );

  if (!g || !h.hotel) {
    return (
      <Screen>
        <Text color={colors.textMuted}>You are not signed in.</Text>
        <Button title="Sign in as guest" onPress={() => router.replace('/hotel/hotels')} />
      </Screen>
    );
  }

  const tone = e ? EMERGENCY_META[e.type].tone : 'green';
  const tc = toneColor(tone);
  const initials = g.guestName.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  // "Ask AI or report progress" under the steps (sendGuidanceInteraction in the web module).
  const askGuidance = async () => {
    const q = question.trim();
    if (!q || asking || !e) return;
    setQuestion('');
    setAsking(true);
    const prompt = `You are ResQAI, a calm hotel emergency assistant. Active emergency: ${e.type} on floor ${e.floor}${e.roomNumber ? `, room ${e.roomNumber}` : ''}. The guest is in room ${g?.roomNumber} on floor ${g?.floor} (${g?.zone} wing) and is on step ${h.guestStepIndex + 1} of ${h.guestSteps.length}: "${step ?? ''}". Reply in 2 or 3 short, direct sentences.
Guest says: "${q}"`;
    let reply = '';
    try {
      reply = await askAI(prompt, lang);
    } catch {
      /* fallback below */
    }
    reply = reply || 'Stay calm and keep following the arrows to the stairs. Do not use the lifts.';
    setAiReply(reply);
    setAsking(false);
    setSpeaking(true);
    speak(reply, lang, () => setSpeaking(false));
  };

  const markSafe = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    stopSpeaking();
    setSpeaking(false);
    setAuto(false);
    h.clearEmergency();
  };

  const report = (type: EmergencyType) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    setAuto(false);
    h.guestReport(type, lang);
  };

  return (
    <Screen>
      <Row>
        <View style={styles.avatar}><Text weight="semibold" color={colors.onInk}>{initials}</Text></View>
        <View style={{ flex: 1 }}>
          <Text weight="semibold">{g.guestName}</Text>
          <Text variant="small" color={colors.textMuted}>Room {g.roomNumber} · Floor {g.floor}</Text>
        </View>
        <View style={styles.langs}>
          {LANGS.map((l) => (
            <Pressable key={l.key} onPress={() => updateLang(l.key)} style={[styles.lang, lang === l.key && { backgroundColor: colors.ink }]}>
              <Text variant="small" weight="semibold" color={lang === l.key ? colors.onInk : colors.textMuted}>{l.label}</Text>
            </Pressable>
          ))}
        </View>
      </Row>

      <HeroCard style={e ? { backgroundColor: tc.bg, boxShadow: undefined } : undefined}>
        <View style={[styles.statusIcon, { backgroundColor: e ? colors.surface : colors.greenSoft }]}>
          <Ionicons name={e ? EMERGENCY_META[e.type].icon : 'checkmark'} size={26} color={tc.fg} />
        </View>
        <Text variant="small" color={colors.textMuted}>{h.hotel.name}</Text>
        <Text variant="title" center>
          {e ? (h.guestReported ? `${EMERGENCY_META[e.type].label} reported` : near ? 'Leave your floor now' : `${EMERGENCY_META[e.type].label} in the building`) : 'You’re safe'}
        </Text>
        <Text variant="small" color={colors.textMuted} center>
          {e ? (h.guestReported ? 'Your alert has been sent to hotel security.' : translatedNotice(e.type, near, lang)) : 'No active emergencies. Enjoy your stay.'}
        </Text>
      </HeroCard>

      {e ? (
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text variant="label">Your instructions</Text>
            {h.guestSteps.length ? <Text variant="small" color={colors.textDim}>Step {h.guestStepIndex + 1} of {h.guestSteps.length}</Text> : null}
          </Row>
          {h.guestGuidanceLoading ? <Loading label="Preparing personal guidance…" /> : null}
          {h.guestSteps.map((s, i) => (
            <Pressable key={i} onPress={() => h.setGuestStepIndex(i)} style={[styles.step, i === h.guestStepIndex && styles.stepActive, i < h.guestStepIndex && { opacity: 0.5 }]}>
              <View style={[styles.stepNum, i === h.guestStepIndex && { backgroundColor: colors.ink }]}>
                {i < h.guestStepIndex ? (
                  <Ionicons name="checkmark" size={14} color={colors.green} />
                ) : (
                  <Text style={{ fontSize: 12 }} weight="bold" color={i === h.guestStepIndex ? colors.onInk : colors.textMuted}>{i + 1}</Text>
                )}
              </View>
              <Text style={{ flex: 1 }} weight={i === h.guestStepIndex ? 'semibold' : 'regular'}>{s}</Text>
            </Pressable>
          ))}
          {h.guestSteps.length ? (
            <Row gap={space.sm}>
              {lastStep ? (
                <Button title="I'm safe" icon="checkmark-circle-outline" small onPress={markSafe} style={{ flex: 1 }} />
              ) : (
                <Button title="Next step" icon="arrow-forward" small onPress={() => h.setGuestStepIndex(h.guestStepIndex + 1)} style={{ flex: 1 }} />
              )}
              <Button title={auto ? 'Auto on' : 'Auto'} small variant={auto ? 'primary' : 'secondary'} icon="play-forward-outline" onPress={() => setAuto((a) => !a)} />
              <Button
                title={speaking ? 'Stop' : 'Repeat'}
                small
                variant="secondary"
                icon={speaking ? 'stop' : 'volume-high-outline'}
                onPress={() => {
                  if (speaking) {
                    stopSpeaking();
                    setSpeaking(false);
                  } else if (step) {
                    setSpeaking(true);
                    speak(step, lang, () => setSpeaking(false));
                  }
                }}
              />
            </Row>
          ) : null}
          {h.guestSteps.length ? (
            <View style={styles.ask}>
              <TextInput
                value={question}
                onChangeText={setQuestion}
                placeholder="Ask AI or report progress…"
                placeholderTextColor={colors.textDim}
                cursorColor={colors.text}
                selectionColor={colors.text}
                returnKeyType="send"
                onSubmitEditing={askGuidance}
                style={styles.askInput}
              />
              <Pressable onPress={askGuidance} disabled={asking || !question.trim()} hitSlop={6} style={[styles.askSend, (!question.trim() || asking) && { opacity: 0.4 }]}>
                {asking ? <ActivityIndicator size="small" color={colors.white} /> : <Ionicons name="arrow-up" size={18} color={colors.white} />}
              </Pressable>
            </View>
          ) : null}
          {aiReply ? (
            <View style={styles.reply}>
              <Ionicons name="sparkles-outline" size={16} color={colors.blue} style={{ marginTop: 2 }} />
              <Text variant="small" style={{ flex: 1 }}>{aiReply}</Text>
            </View>
          ) : null}
        </Card>
      ) : null}

      <SectionHeader title={`Floor ${g.floor} map`} />
      <Card style={{ padding: 14 }}>
        <EvacuationMap hotel={h.hotel} floor={g.floor} emergency={e} guestRoom={g.roomNumber} stepIndex={h.guestStepIndex} stepCount={h.guestSteps.length} />
      </Card>

      <Button title="Talk to Rescue AI" icon="mic-outline" variant={e ? 'danger' : 'primary'} onPress={() => router.push('/hotel/ai-call')} />

      <SectionHeader title="Report an emergency" />
      <PillGrid>
        {(Object.keys(EMERGENCY_META) as EmergencyType[]).map((t) => (
          <PillChoice key={t} icon={EMERGENCY_META[t].icon} label={EMERGENCY_META[t].label} onPress={() => report(t)} />
        ))}
      </PillGrid>

      <SectionHeader title="Staff near you" action="Open chat" onAction={() => router.push({ pathname: '/hotel/chat', params: { role: 'guest' } })} />
      <Group>
        {nearbyStaff.map((s) => (
          <ListItem
            key={s.id}
            icon="person-circle-outline"
            tone={ROLE_TONE[s.role]}
            title={s.name}
            subtitle={`${s.role[0].toUpperCase()}${s.role.slice(1)} · ${s.dist} m away`}
            right={
              <Row gap={space.sm}>
                <Pressable onPress={() => call(s.phone)} hitSlop={8} style={styles.callBtn}>
                  <Ionicons name="call-outline" size={18} color={colors.text} />
                </Pressable>
              </Row>
            }
          />
        ))}
      </Group>

      <Row gap={space.sm}>
        {Object.entries(h.hotel.emergencyContacts).map(([k, v]) => (
          <Pressable key={k} onPress={() => call(v)} style={styles.contact}>
            <Text style={{ fontFamily: font.serif, fontSize: 22 }}>{v}</Text>
            <Text variant="small" color={colors.textMuted}>{k === 'frontDesk' ? 'Front desk' : k[0].toUpperCase() + k.slice(1)}</Text>
          </Pressable>
        ))}
      </Row>

      {h.notifications.length ? (
        <>
          <SectionHeader title="Notifications" />
          <Card style={{ gap: space.sm }}>
            {h.notifications.slice(0, 8).map((n) => (
              <Row key={n.id} style={{ alignItems: 'flex-start' }} gap={space.sm}>
                <Text variant="mono" style={{ width: 64 }}>{n.time}</Text>
                <Text variant="small" style={{ flex: 1 }}>{n.text}</Text>
              </Row>
            ))}
          </Card>
        </>
      ) : null}

      <Button
        title="Sign out"
        variant="ghost"
        icon="log-out-outline"
        onPress={() => {
          stopSpeaking();
          h.setGuest(null);
          router.replace('/hotel');
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  langs: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.pill, padding: 4 },
  lang: { paddingHorizontal: 12, height: 32, borderRadius: radius.pill, justifyContent: 'center' },
  statusIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginBottom: space.xs },
  step: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start', padding: 10, borderRadius: radius.md },
  stepActive: { backgroundColor: colors.bg },
  stepNum: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceAlt },
  callBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  ask: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.xs, paddingLeft: 14, paddingRight: 5, height: 46, borderRadius: radius.pill, backgroundColor: colors.bg },
  askInput: { flex: 1, fontFamily: font.regular, fontSize: 14, color: colors.text, paddingVertical: 0 },
  askSend: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.blue, alignItems: 'center', justifyContent: 'center' },
  reply: { flexDirection: 'row', gap: space.sm, padding: 12, borderRadius: radius.md, backgroundColor: colors.blueSoft },
  contact: { flex: 1, alignItems: 'center', paddingVertical: 14, borderRadius: radius.md, backgroundColor: colors.surface },
});
