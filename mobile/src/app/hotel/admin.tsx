import { router, useIsFocused } from 'expo-router';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { FireSmokeDetector } from '../../components/FireSmokeDetector';
import { GuestAlertModal } from '../../components/GuestAlertModal';
import { HeroCard, PillChoice, PillGrid } from '../../components/layout';
import { EvacuationMap } from '../../components/EvacuationMap';
import { BuildingMap } from '../../components/HotelMap';
import { RichText } from '../../components/RichText';
import { Badge, Button, Card, Chip, Divider, EmptyState, IconTile, ListItem, Loading, Row, Screen, Segmented, Stat, Text } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { useHotel } from '../../context/HotelContext';
import { EmergencyType, HOTELS, SCENARIOS, STAFF } from '../../data/hotelData';
import { EMERGENCY_META, ROLE_TONE, staffTaskForEmergency } from '../../data/hotelLogic';
import { exportIncidentReport } from '../../lib/incidentReport';
import { speak, stopSpeaking } from '../../lib/speech';
import { colors, severityTone, space, toneColor } from '../../theme';

type Tab = 'overview' | 'drills' | 'staff' | 'log' | 'cctv';

export default function AdminDashboard() {
  const { lang } = useApp();
  const h = useHotel();
  const focused = useIsFocused();
  const [tab, setTab] = useState<Tab>('overview');
  const [speaking, setSpeaking] = useState(false);
  const [exporting, setExporting] = useState(false);
  const hotel = h.hotel ?? HOTELS[0];
  const e = h.emergency;

  if (!h.adminToken) {
    return (
      <Screen>
        <Text color={colors.textMuted}>Sign in to open the command center.</Text>
        <Button title="Sign in" onPress={() => router.replace('/hotel/admin-login')} />
      </Screen>
    );
  }

  const trigger = (t: EmergencyType) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    h.triggerEmergency(t, lang);
  };

  const exportPdf = async () => {
    setExporting(true);
    try {
      await exportIncidentReport({ hotel, emergency: e, count: h.emergencyCount, timeline: h.timeline, cctv: h.cctv });
    } catch (err: any) {
      Alert.alert('Export failed', err?.message || 'Could not create the report.');
    } finally {
      setExporting(false);
    }
  };

  const statusTone = e ? EMERGENCY_META[e.type].tone : 'green';

  return (
    <View style={{ flex: 1 }}>
      <GuestAlertModal />
      <View>
        <Segmented<Tab>
          value={tab}
          onChange={setTab}
          items={[
            { key: 'overview', label: 'Overview', icon: 'grid-outline' },
            { key: 'drills', label: 'Scenarios', icon: 'play-circle-outline' },
            { key: 'staff', label: 'Staff', icon: 'people-outline' },
            { key: 'log', label: 'Timeline', icon: 'time-outline' },
            { key: 'cctv', label: 'CCTV AI', icon: 'videocam-outline' },
          ]}
        />
      </View>
      <Screen contentStyle={{ paddingTop: 0 }}>
        {tab === 'overview' && (
          <>
            <HeroCard style={e ? { backgroundColor: toneColor(statusTone).bg, boxShadow: undefined } : undefined}>
              <Text variant="small" color={colors.textMuted}>{hotel.name}</Text>
              <Text variant="display" center>{e ? `${EMERGENCY_META[e.type].label}` : 'All clear'}</Text>
              <Text variant="small" color={colors.textMuted} center>{e ? `Floor ${e.floor} · ${e.description}` : 'No active emergencies across the property.'}</Text>
            </HeroCard>
            <Row gap={space.sm}>
              <Stat label="Alerts today" value={h.emergencyCount} />
              <Stat label="Staff active" value={STAFF.filter((s) => s.status === 'active').length} />
            </Row>

            <Text variant="h3" style={{ marginTop: space.sm }}>Trigger emergency</Text>
            <PillGrid>
              {(Object.keys(EMERGENCY_META) as EmergencyType[]).map((t) => (
                <PillChoice key={t} icon={EMERGENCY_META[t].icon} label={EMERGENCY_META[t].label} active={e?.type === t} onPress={() => trigger(t)} />
              ))}
            </PillGrid>
            {e ? <Button title="Declare all clear" icon="checkmark-done-outline" onPress={h.clearEmergency} /> : null}

            <Card>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text variant="h3">AI guidance</Text>
                <Pressable
                  hitSlop={8}
                  style={styles.speak}
                  onPress={() => {
                    if (speaking) {
                      stopSpeaking();
                      setSpeaking(false);
                    } else {
                      setSpeaking(true);
                      speak(h.adminGuidance, lang, () => setSpeaking(false));
                    }
                  }}
                >
                  <Text variant="small" weight="medium">{speaking ? 'Stop' : 'Speak'}</Text>
                </Pressable>
              </Row>
              {h.adminGuidanceLoading ? <Loading label="Generating guidance…" /> : <RichText text={h.adminGuidance} />}
              {e?.recommendedAction ? (
                <>
                  <Divider />
                  <Text variant="small" color={colors.textMuted}>Recommended: {e.recommendedAction}</Text>
                </>
              ) : null}
            </Card>

            <Card>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text variant="h3">Building</Text>
                {e ? <Badge label={`Floor ${e.floor}`} tone={statusTone} /> : <Badge label="All floors clear" tone="green" />}
              </Row>
              <BuildingMap hotel={hotel} emergency={e} guestRoom={h.guest?.roomNumber} />
            </Card>

            {e && e.floor >= 1 && e.floor <= hotel.floors ? (
              <Card>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text variant="h3">Floor {e.floor} evacuation</Text>
                  <Badge label="Live" tone={statusTone} />
                </Row>
                <EvacuationMap hotel={hotel} floor={e.floor} emergency={e} />
              </Card>
            ) : null}

            <Row gap={space.sm}>
              <Button title="Chat" icon="chatbubbles-outline" variant="secondary" onPress={() => router.push({ pathname: '/hotel/chat', params: { role: 'admin' } })} style={{ flex: 1 }} />
              <Button title="Export PDF" icon="document-text-outline" variant="secondary" onPress={exportPdf} loading={exporting} style={{ flex: 1 }} />
            </Row>
            <Button
              title="Sign out"
              variant="ghost"
              icon="log-out-outline"
              onPress={() => {
                h.setAdminToken(null);
                router.replace('/hotel');
              }}
            />
          </>
        )}

        {tab === 'drills' && (
          <>
            <Text variant="small" color={colors.textMuted}>Run a predefined scenario to rehearse the response. It behaves exactly like a real alert.</Text>
            {SCENARIOS.map((sc) => (
              <Card key={sc.id} onPress={() => h.runScenario(sc.id, lang)}>
                <Row style={{ alignItems: 'flex-start' }}>
                  <IconTile icon={EMERGENCY_META[sc.type].icon} tone={EMERGENCY_META[sc.type].tone} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <Row style={{ justifyContent: 'space-between' }}>
                      <Text weight="semibold">{sc.name}</Text>
                      <Badge label={sc.severity} tone={severityTone(sc.severity)} />
                    </Row>
                    <Text variant="small" color={colors.textMuted}>{sc.description}</Text>
                    {sc.evacuationRoute?.[0] ? <Text variant="small" color={colors.textDim}>{sc.evacuationRoute[0]}</Text> : null}
                  </View>
                </Row>
              </Card>
            ))}
          </>
        )}

        {tab === 'staff' && (
          <Card style={{ gap: 0, paddingVertical: 8 }}>
            {STAFF.map((s) => {
              const a = h.assignments.find((x) => x.staff.id === s.id);
              return (
                <ListItem
                  key={s.id}
                  icon="person-circle-outline"
                  tone={ROLE_TONE[s.role]}
                  title={s.name}
                  subtitle={a ? a.task : e ? staffTaskForEmergency(s, e) : `${s.role} · ${s.assignedZone}`}
                  right={<Badge label={a ? a.priority : s.status} tone={a ? (a.priority === 'CRITICAL' ? 'red' : 'amber') : s.status === 'active' ? 'green' : 'neutral'} />}
                />
              );
            })}
          </Card>
        )}

        {tab === 'log' && (
          <>
            <Text variant="h3">Timeline</Text>
            <Card style={{ gap: space.sm }}>
              {h.timeline.length ? (
                h.timeline.map((t) => (
                  <Row key={t.id} style={{ alignItems: 'flex-start' }} gap={space.sm}>
                    <Text variant="mono" style={{ width: 64 }}>{t.time}</Text>
                    <Text variant="small" style={{ flex: 1 }}>{t.text}</Text>
                  </Row>
                ))
              ) : (
                <EmptyState icon="time-outline" title="No events yet" />
              )}
            </Card>
            <Text variant="h3">Notifications</Text>
            <Card style={{ gap: space.sm }}>
              {h.notifications.length ? (
                h.notifications.map((n) => (
                  <Row key={n.id} style={{ alignItems: 'flex-start' }} gap={space.sm}>
                    <Chip label={n.type} />
                    <Text variant="small" style={{ flex: 1 }}>{n.text}</Text>
                  </Row>
                ))
              ) : (
                <EmptyState icon="notifications-outline" title="No notifications" />
              )}
            </Card>
          </>
        )}

        {tab === 'cctv' && (
          <>
            <Text variant="small" color={colors.textMuted}>Use this device as a CCTV feed. Fire or smoke detections are logged to the timeline and the incident report.</Text>
            {focused ? <FireSmokeDetector onDetection={(d) => h.addCctv(d)} /> : null}
            {h.cctv.length ? (
              <Card style={{ gap: 10 }}>
                {h.cctv.map((c, i) => (
                  <Row key={i} style={{ justifyContent: 'space-between' }}>
                    <Badge label={c.name} tone={c.name === 'fire' ? 'red' : 'blue'} />
                    <Text variant="small" color={colors.textMuted}>{Math.round(c.confidence * 100)}% · {new Date(c.at).toLocaleTimeString()}</Text>
                  </Row>
                ))}
              </Card>
            ) : null}
          </>
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  speak: { paddingHorizontal: 12, height: 30, borderRadius: 999, backgroundColor: colors.surfaceAlt, justifyContent: 'center' },
});
