import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Vibration, View } from 'react-native';
import { Group, HeroCard, PillChoice, PillGrid, Tile, TileGrid } from '../../../components/layout';
import { ChatPanel } from '../../../components/ChatPanel';
import { LayoutAnalysisView } from '../../../components/LayoutAnalysisView';
import { RichText } from '../../../components/RichText';
import { Badge, Banner, Button, Card, Dot, EmptyState, IconTile, ListItem, Loading, Row, Screen, Segmented, Text } from '../../../components/ui';
import { useApp } from '../../../context/AppContext';
import { ACTIVITY_META, DEFAULT_EVAC_STEPS, EMERGENCY_TYPES, emergencyMeta, normalizeSystem, orgLabel, RescueSystem, STAFF_ROLES } from '../../../data/builder';
import { api, askAI } from '../../../lib/api';
import { call } from '../../../lib/links';
import { useSystemSocket } from '../../../lib/socket';
import { speak, stopSpeaking } from '../../../lib/speech';
import { colors, radius, space, Tone } from '../../../theme';

type Tab = 'home' | 'sos' | 'alerts' | 'guide' | 'ai' | 'activity';
type AlertRow = { id: string; message: string; severity: string; created_at: string; live?: boolean };
type Ev = { id: string; event_type: string; details?: string; location?: string; created_at: string };
const SEV_TONE: Record<string, Tone> = { critical: 'red', warning: 'amber', info: 'blue' };

/** Public emergency portal for a rescue system (user-panel.html / system.html). */
export default function Portal() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const nav = useNavigation();
  const { lang } = useApp();
  const [tab, setTab] = useState<Tab>('home');
  const [system, setSystem] = useState<RescueSystem | null>(null);
  const [error, setError] = useState('');
  const [alerts, setAlerts] = useState<AlertRow[]>([]);
  const [events, setEvents] = useState<Ev[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [sosType, setSosType] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sosResult, setSosResult] = useState('');
  const [guidance, setGuidance] = useState('');
  const [guidanceLoading, setGuidanceLoading] = useState(false);
  const [scenario, setScenario] = useState<{ type: string; text: string } | null>(null);
  const [scenarioLoading, setScenarioLoading] = useState<string | null>(null);
  const [now, setNow] = useState(new Date());

  const sysId = system?.id;

  const load = useCallback(async () => {
    try {
      const d = await api<{ system: any }>(`/api/custom-system/public/${encodeURIComponent(code)}`);
      const s = normalizeSystem(d.system);
      setSystem(s);
      nav.setOptions({ title: s.name });
      const [a, e, l] = await Promise.all([
        api<{ alerts: AlertRow[] }>(`/api/custom-system/${s.id}/alerts`).catch(() => ({ alerts: [] })),
        api<{ events: Ev[] }>(`/api/custom-system/${s.id}/events`).catch(() => ({ events: [] })),
        api<{ logs: any[] }>('/api/custom-system/logs/activity', { query: { systemId: s.id, limit: 30 } }).catch(() => ({ logs: [] })),
      ]);
      setAlerts((a.alerts || []).filter((x) => !String(x.id).includes('mock')));
      setEvents(e.events || []);
      setLogs((l.logs || []).filter((x: any) => !String(x.id).includes('mock')));
    } catch (e: any) {
      setError(e.status === 404 ? 'This rescue system could not be found. Check the code and try again.' : e.message);
    }
  }, [code, nav]);

  useEffect(() => {
    load();
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => {
      clearInterval(t);
      stopSpeaking();
    };
  }, [load]);

  const connected = useSystemSocket(sysId, {
    new_alert: (d) => {
      Vibration.vibrate([0, 600, 250, 600, 250, 600]);
      setAlerts((a) => [{ id: d.id || String(Date.now()), message: d.message, severity: d.severity || 'info', created_at: d.timestamp, live: true }, ...a]);
    },
  });

  if (!system) {
    return <Screen>{error ? <Banner tone="red" icon="alert-circle-outline" title="System unavailable" body={error} /> : <Loading label="Opening portal…" />}</Screen>;
  }

  const activate = async () => {
    if (!sosType) return;
    setSending(true);
    setSosResult('');
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    try {
      await api('/api/custom-system/log-emergency', { method: 'POST', body: { systemID: system.id, emergencyType: sosType, location: system.location, timestamp: new Date().toISOString() } });
      setSosResult(`${emergencyMeta(sosType).label} SOS sent. Your organisation's responders have been alerted.`);
      api<{ events: Ev[] }>(`/api/custom-system/${system.id}/events`).then((e) => setEvents(e.events || [])).catch(() => {});
      getGuidance(sosType);
    } catch (e: any) {
      setSosResult(`Could not send SOS: ${e.message}. Call 112 if you are in danger.`);
    } finally {
      setSending(false);
    }
  };

  const getGuidance = async (type: string) => {
    setGuidanceLoading(true);
    try {
      const d = await api<{ guidance: string }>('/api/custom-system/generate-guidance', {
        method: 'POST',
        body: { type, organizationType: system.orgType, staff: system.staff, structure: system.structure },
        timeoutMs: 45000,
      });
      setGuidance(d.guidance);
      speak(d.guidance, lang);
    } catch {
      setGuidance(`1. Raise the alarm immediately\n2. Do not panic\n3. Follow the evacuation procedure\n4. Help others to safety\n5. Contact emergency services (112)`);
    } finally {
      setGuidanceLoading(false);
    }
  };

  const scenarioGuide = async (type: string) => {
    setScenarioLoading(type);
    try {
      const d = await api<{ guidance: string }>('/api/custom-system/generate-guidance', {
        method: 'POST',
        body: { type, organizationType: system.orgType, staff: system.staff, structure: system.structure },
        timeoutMs: 45000,
      });
      setScenario({ type, text: d.guidance });
    } catch {
      setScenario({ type, text: `Standard ${type} guidance:\n1. Raise the alarm immediately\n2. Do not panic\n3. Follow evacuation procedure\n4. Assist others to safety\n5. Contact emergency services` });
    } finally {
      setScenarioLoading(null);
    }
  };

  const sosHistory = events.filter((e) => e.event_type === 'EMERGENCY_SOS');
  const latest = alerts[0];

  return (
    <View style={{ flex: 1 }}>
      <View>
        <Segmented<Tab>
          value={tab}
          onChange={setTab}
          items={[
            { key: 'home', label: 'Home', icon: 'home-outline' },
            { key: 'sos', label: 'SOS', icon: 'alert-circle-outline' },
            { key: 'alerts', label: `Alerts${alerts.length ? ` · ${alerts.length}` : ''}`, icon: 'notifications-outline' },
            { key: 'guide', label: 'Guide', icon: 'map-outline' },
            { key: 'ai', label: 'Ask AI', icon: 'sparkles-outline' },
            { key: 'activity', label: 'Activity', icon: 'time-outline' },
          ]}
        />
      </View>

      {tab === 'ai' ? (
        <ChatPanel
          intro={`I'm the AI emergency assistant for ${system.name}. Ask me what to do in any situation here.`}
          suggestions={['Where is the nearest exit?', 'What do I do in a fire?', 'Someone is injured', 'Who do I contact?']}
          onSend={async (msg) => {
            const prompt = `You are an AI emergency assistant for "${system.name}" (${system.orgType}).

Organization context:
- Type: ${system.orgType}
- Location: ${system.location || 'Unknown'}
- Staff: ${system.staff.map((s) => `${s.name} (${s.role})`).join(', ') || 'Not specified'}
- Risk Types: ${system.riskTypes.join(', ') || 'Not specified'}

Staff member question: "${msg}"

Give a clear, calm, and practical emergency response. Be specific to this organization. Keep your answer concise and actionable (2-4 sentences max for simple questions, longer for complex ones).`;
            try {
              const r = await askAI(prompt, 'en');
              if (r) return r;
            } catch {
              /* fall back to the guidance endpoint like the web panel */
            }
            const d = await api<{ guidance: string }>('/api/custom-system/generate-guidance', {
              method: 'POST',
              body: { type: msg, organizationType: system.orgType, staff: system.staff, structure: system.structure },
            });
            return d.guidance || 'AI service is unavailable. Please follow standard emergency procedures for your organisation.';
          }}
        />
      ) : (
        <Screen onRefresh={load} contentStyle={{ paddingTop: 0 }}>
          {tab === 'home' && (
            <>
              <HeroCard>
                <Row gap={6} style={styles.livePill}>
                  <Dot color={connected ? colors.green : colors.textDim} />
                  <Text variant="small" weight="medium">{connected ? 'Connected' : 'Connecting…'}</Text>
                </Row>
                <Text variant="small" color={colors.textMuted}>{orgLabel(system.orgType)} · {system.location}</Text>
                <Text variant="title" center>{system.name}</Text>
                <Text variant="small" color={colors.textDim}>{now.toLocaleString(undefined, { weekday: 'long', hour: '2-digit', minute: '2-digit' })}</Text>
              </HeroCard>

              <Pressable onPress={() => setTab('sos')} style={({ pressed }) => [styles.sos, pressed && { transform: [{ scale: 0.98 }] }]}>
                <View style={styles.sosDot} />
                <Text weight="semibold" color={colors.onInk} style={{ fontSize: 16 }}>I need help</Text>
              </Pressable>

              {latest ? (
                <Banner tone={SEV_TONE[latest.severity] ?? 'blue'} icon="megaphone-outline" title="Latest alert" body={latest.message} />
              ) : (
                <Banner tone="green" icon="shield-checkmark-outline" title="No active alerts" body="You'll be notified here the moment an alert is issued." />
              )}

              <TileGrid>
                <Tile icon="walk-outline" title="Evacuation plan" body="Steps, exits, assembly" onPress={() => setTab('guide')} />
                <Tile icon="sparkles-outline" title="Ask AI" body="Guidance for any situation" onPress={() => setTab('ai')} />
              </TileGrid>
              <Group>
                <ListItem icon="call-outline" title="Call emergency services" subtitle="112 · Police 100 · Fire 101 · Ambulance 108" onPress={() => call('112')} />
              </Group>
            </>
          )}

          {tab === 'sos' && (
            <>
              <Text variant="h3">What's happening?</Text>
              <PillGrid>
                {EMERGENCY_TYPES.map((t) => (
                  <PillChoice key={t.id} icon={t.icon} label={t.label} active={sosType === t.id} onPress={() => setSosType(t.id)} />
                ))}
              </PillGrid>
              <Pressable onPress={activate} disabled={!sosType || sending} style={[styles.sos, (!sosType || sending) && { opacity: 0.4 }]}>
                {sending ? (
                  <ActivityIndicator color={colors.onInk} />
                ) : (
                  <>
                    <View style={styles.sosDot} />
                    <Text weight="semibold" color={colors.onInk} style={{ fontSize: 16 }}>{sosType ? `Send ${emergencyMeta(sosType).label.toLowerCase()} SOS` : 'Choose what’s happening'}</Text>
                  </>
                )}
              </Pressable>
              {sosResult ? <Banner tone="amber" icon="checkmark-circle-outline" title={sosResult} /> : null}
              {guidanceLoading ? <Loading label="Getting guidance…" /> : null}
              {guidance ? (
                <Card>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <Text variant="h3">What to do now</Text>
                    <Pressable onPress={stopSpeaking} hitSlop={8} style={styles.smallPill}>
                      <Text variant="small" weight="medium">Stop audio</Text>
                    </Pressable>
                  </Row>
                  <RichText text={guidance} />
                </Card>
              ) : null}
              <Text variant="h3">Recent SOS</Text>
              <Card style={{ gap: space.sm }}>
                {sosHistory.length ? (
                  sosHistory.slice(0, 10).map((e) => {
                    let d: any = {};
                    try {
                      d = JSON.parse(e.details || '{}');
                    } catch {}
                    return (
                      <Row key={e.id} gap={space.sm}>
                        <Dot color={colors.red} />
                        <Text variant="small" style={{ flex: 1 }}>{String(d.emergencyType || 'SOS').toUpperCase()}</Text>
                        <Text variant="small" color={colors.textDim}>{new Date(e.created_at).toLocaleString()}</Text>
                      </Row>
                    );
                  })
                ) : (
                  <EmptyState icon="shield-checkmark-outline" title="No SOS sent" />
                )}
              </Card>
            </>
          )}

          {tab === 'alerts' && (
            <Card style={{ gap: space.md }}>
              {alerts.length ? (
                alerts.map((a) => (
                  <View key={a.id} style={{ gap: 4 }}>
                    <Row style={{ justifyContent: 'space-between' }}>
                      <Row gap={space.sm}>
                        <Badge label={a.severity} tone={SEV_TONE[a.severity] ?? 'blue'} />
                        {a.live ? <Badge label="Live" tone="red" /> : null}
                      </Row>
                      <Text variant="small" color={colors.textDim}>{new Date(a.created_at).toLocaleString()}</Text>
                    </Row>
                    <Text variant="small">{a.message}</Text>
                  </View>
                ))
              ) : (
                <EmptyState icon="notifications-outline" title="No alerts" body="Alerts from your organisation appear here in real time." />
              )}
            </Card>
          )}

          {tab === 'guide' && (
            <>
              <Text variant="h3">Evacuation steps</Text>
              <Card style={{ gap: space.md }}>
                {DEFAULT_EVAC_STEPS.map((s, i) => (
                  <Row key={s} style={{ alignItems: 'flex-start' }}>
                    <View style={styles.num}><Text style={{ fontSize: 12 }} weight="bold" color={colors.onInk}>{i + 1}</Text></View>
                    <Text style={{ flex: 1 }}>{s}</Text>
                  </Row>
                ))}
              </Card>

              {system.layoutAnalysis && system.layoutVisible ? (
                <>
                  <Text variant="h3">Your building</Text>
                  <LayoutAnalysisView analysis={system.layoutAnalysis} mode="user" />
                </>
              ) : null}

              <Text variant="h3">Emergency contacts</Text>
              <Card style={{ gap: 4 }}>
                {system.staff.length ? (
                  system.staff.map((s, i) => (
                    <ListItem
                      key={i}
                      icon="person-outline"
                      title={s.name}
                      subtitle={STAFF_ROLES.find((r) => r.key === s.role)?.label ?? s.role}
                      onPress={s.phone ? () => call(s.phone!) : undefined}
                      right={s.phone ? <Ionicons name="call-outline" size={18} color={colors.green} /> : undefined}
                    />
                  ))
                ) : (
                  <EmptyState icon="people-outline" title="No staff contacts listed" />
                )}
              </Card>

              <Text variant="h3">Scenario guides</Text>
              <Row wrap gap={space.sm}>
                {EMERGENCY_TYPES.map((t) => (
                  <Button key={t.id} title={t.label} small variant="secondary" icon={t.icon} loading={scenarioLoading === t.id} onPress={() => scenarioGuide(t.id)} />
                ))}
              </Row>
              {scenario ? (
                <Card>
                  <Text variant="h3">{emergencyMeta(scenario.type).label} guide</Text>
                  <RichText text={scenario.text} />
                </Card>
              ) : null}
            </>
          )}

          {tab === 'activity' && (
            <Card style={{ gap: space.sm }}>
              {logs.length ? (
                logs.map((l) => {
                  const m = ACTIVITY_META[l.action] ?? { icon: 'time-outline' as const, tone: 'neutral' as Tone };
                  return (
                    <Row key={l.id} style={{ alignItems: 'flex-start' }}>
                      <IconTile icon={m.icon} tone={m.tone} size={30} />
                      <View style={{ flex: 1 }}>
                        <Text variant="small" weight="medium">{String(l.action).replace(/_/g, ' ')}</Text>
                        <Text variant="small" color={colors.textMuted} numberOfLines={2}>{l.details || '—'}</Text>
                      </View>
                      <Text variant="small" color={colors.textDim}>{new Date(l.created_at).toLocaleTimeString()}</Text>
                    </Row>
                  );
                })
              ) : (
                <EmptyState icon="time-outline" title="No recent activity" />
              )}
            </Card>
          )}
        </Screen>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  sos: { height: 58, borderRadius: radius.pill, backgroundColor: colors.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  sosDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.red },
  livePill: { backgroundColor: colors.bg, borderRadius: radius.pill, paddingHorizontal: 14, height: 32, marginBottom: space.sm },
  smallPill: { paddingHorizontal: 12, height: 30, borderRadius: radius.pill, backgroundColor: colors.surfaceAlt, justifyContent: 'center' },
  num: { width: 26, height: 26, borderRadius: 13, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
});
