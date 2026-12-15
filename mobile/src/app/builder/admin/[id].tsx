import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Share, StyleSheet, Switch, Vibration, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { HeroCard, PillChoice, PillGrid } from '../../../components/layout';
import { ChatPanel } from '../../../components/ChatPanel';
import { LayoutAnalysisView } from '../../../components/LayoutAnalysisView';
import { RichText } from '../../../components/RichText';
import {
  Badge,
  Banner,
  Button,
  Card,
  Chip,
  Divider,
  Dot,
  EmptyState,
  IconButton,
  IconTile,
  Input,
  ListItem,
  Loading,
  Row,
  Screen,
  Segmented,
  Stat,
  Text,
} from '../../../components/ui';
import { useApp } from '../../../context/AppContext';
import { ACTIVITY_META, EMERGENCY_TYPES, emergencyMeta, LayoutAnalysis, normalizeSystem, orgLabel, RescueSystem, STAFF_ROLES, StaffMember } from '../../../data/builder';
import { api } from '../../../lib/api';
import { pickImage } from '../../../lib/pickImage';
import { useSystemSocket } from '../../../lib/socket';
import { colors, radius, space, Tone, toneColor } from '../../../theme';

type Section = 'overview' | 'emergency' | 'alerts' | 'staff' | 'layout' | 'analytics' | 'logs' | 'ai' | 'share';
type Ev = { id: string; event_type: string; details?: string; location?: string; created_at: string };
type AlertRow = { id: string; message: string; severity: string; created_at: string };
type Log = { id: string; action: string; details?: string; created_at: string };
type Feed = { kind: 'sos' | 'alert'; title: string; detail: string; at: string };

const parseDetails = (d?: string) => {
  try {
    return JSON.parse(d || '{}');
  } catch {
    return {};
  }
};
const SEVERITIES: { key: string; tone: Tone }[] = [
  { key: 'info', tone: 'blue' },
  { key: 'warning', tone: 'amber' },
  { key: 'critical', tone: 'red' },
];

export default function AdminPanel() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const nav = useNavigation();
  const { baseUrl, user } = useApp();
  const [section, setSection] = useState<Section>('overview');
  const [system, setSystem] = useState<RescueSystem | null>(null);
  const [loadError, setLoadError] = useState('');
  const [stats, setStats] = useState<any>({});
  const [events, setEvents] = useState<Ev[]>([]);
  const [alerts, setAlerts] = useState<AlertRow[]>([]);
  const [logs, setLogs] = useState<Log[]>([]);
  const [feed, setFeed] = useState<Feed[]>([]);
  const [aiSummary, setAiSummary] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const loadSystem = useCallback(async () => {
    try {
      const d = await api<{ system: any }>(`/api/custom-system/${id}`);
      const s = normalizeSystem(d.system);
      setSystem(s);
      nav.setOptions({ title: s.name });
      return s;
    } catch (e: any) {
      setLoadError(e.message);
      return null;
    }
  }, [id, nav]);

  const loadEvents = useCallback(() => api<{ events: Ev[] }>(`/api/custom-system/${id}/events`).then((d) => setEvents(d.events || [])).catch(() => {}), [id]);
  const loadAlerts = useCallback(() => api<{ alerts: AlertRow[] }>(`/api/custom-system/${id}/alerts`).then((d) => setAlerts(d.alerts || [])).catch(() => {}), [id]);
  const loadLogs = useCallback(
    () =>
      api<{ logs: Log[] }>('/api/custom-system/logs/activity', { query: { systemId: id, limit: 50 } })
        .then((d) => setLogs((d.logs || []).filter((l) => !String(l.id).includes('mock'))))
        .catch(() => {}),
    [id],
  );
  const loadStats = useCallback(() => api<{ stats: any }>('/api/custom-system/stats/overview').then((d) => setStats(d.stats || {})).catch(() => {}), []);

  const runAnalysis = useCallback(
    async (s: RescueSystem, alertsCount: number) => {
      setAiLoading(true);
      try {
        const d = await api<{ analysis: string }>('/api/custom-system/ai/system-analysis', {
          method: 'POST',
          body: { systemId: s.id, organizationType: s.orgType, organizationName: s.name, location: s.location, staffCount: s.staff.length, riskTypes: s.riskTypes, alertsCount, eventsToday: 0 },
          timeoutMs: 45000,
        });
        setAiSummary(d.analysis);
      } catch {
        setAiSummary('AI analysis is unavailable right now.');
      } finally {
        setAiLoading(false);
      }
    },
    [],
  );

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([loadSystem(), loadEvents(), loadAlerts(), loadLogs(), loadStats()]);
    setRefreshing(false);
  }, [loadSystem, loadEvents, loadAlerts, loadLogs, loadStats]);

  useEffect(() => {
    (async () => {
      const [s] = await Promise.all([loadSystem(), loadEvents(), loadAlerts(), loadLogs(), loadStats()]);
      if (s) runAnalysis(s, 0);
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const connected = useSystemSocket(id, {
    new_sos: (d) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setFeed((f) => [{ kind: 'sos' as const, title: `SOS · ${String(d.emergency_type || 'emergency').toUpperCase()}`, detail: d.location || 'Location unknown', at: d.timestamp }, ...f].slice(0, 30));
      loadEvents();
    },
    new_alert: (d) => {
      setFeed((f) => [{ kind: 'alert' as const, title: `Alert · ${String(d.severity || 'info').toUpperCase()}`, detail: d.message, at: d.timestamp }, ...f].slice(0, 30));
      loadAlerts();
    },
  });

  if (!system) {
    return (
      <Screen>
        {loadError ? <Banner tone="red" icon="alert-circle-outline" title="Could not load system" body={loadError} /> : <Loading label="Loading system…" />}
      </Screen>
    );
  }

  const sos = events.filter((e) => e.event_type === 'EMERGENCY_SOS');
  const publicLink = `${baseUrl}/s/${system.systemCode || system.id}`;

  return (
    <View style={{ flex: 1 }}>
      <View>
        <Segmented<Section>
          value={section}
          onChange={setSection}
          items={[
            { key: 'overview', label: 'Overview', icon: 'grid-outline' },
            { key: 'emergency', label: 'Emergency', icon: 'alert-circle-outline' },
            { key: 'alerts', label: 'Alerts', icon: 'megaphone-outline' },
            { key: 'staff', label: 'Staff', icon: 'people-outline' },
            { key: 'layout', label: 'Floor plan', icon: 'map-outline' },
            { key: 'analytics', label: 'Analytics', icon: 'bar-chart-outline' },
            { key: 'logs', label: 'Logs', icon: 'time-outline' },
            { key: 'ai', label: 'AI', icon: 'sparkles-outline' },
            { key: 'share', label: 'Share', icon: 'qr-code-outline' },
          ]}
        />
      </View>

      {section === 'ai' ? (
        <ChatPanel
          intro={`Ask anything about emergency procedures for ${system.name}. Try a scenario like "fire on the second floor during class hours".`}
          suggestions={['Fire evacuation procedure', 'Medical emergency response', 'Staff role assignments', 'Earthquake drill plan']}
          placeholder="Ask the AI about a scenario…"
          onSend={async (q) => {
            const d = await api<{ guidance: string }>('/api/custom-system/generate-guidance', {
              method: 'POST',
              body: { type: q, organizationType: system.orgType, staff: system.staff, structure: system.structure },
              timeoutMs: 45000,
            });
            return d.guidance;
          }}
        />
      ) : (
        <Screen onRefresh={refreshAll} refreshing={refreshing} contentStyle={{ paddingTop: 0 }}>
          {section === 'overview' && (
            <>
              <HeroCard>
                <Row gap={6} style={styles.livePill}>
                  <Dot color={connected ? colors.green : colors.textDim} />
                  <Text variant="small" weight="medium">{connected ? 'Live' : 'Offline'} · {orgLabel(system.orgType)}</Text>
                </Row>
                <Text variant="title" center>{system.name}</Text>
                <Text variant="small" color={colors.textMuted} center>{system.location}</Text>
                <Text variant="small" color={colors.textDim}>Code {system.systemCode}</Text>
              </HeroCard>
              <Row gap={space.sm}>
                <Stat label="SOS events" value={sos.length} tone={sos.length ? 'red' : 'neutral'} />
                <Stat label="Alerts" value={alerts.length} />
                <Stat label="Staff" value={system.staff.length} />
              </Row>
              <Row gap={space.sm}>
                <Stat label="All systems" value={stats.total_systems ?? '—'} />
                <Stat label="Events today" value={stats.events_today ?? '—'} />
              </Row>

              <Card>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text variant="h3">AI readiness assessment</Text>
                  <Pressable onPress={() => runAnalysis(system, alerts.length)} hitSlop={8} style={styles.smallPill}>
                    <Text variant="small" weight="medium">Refresh</Text>
                  </Pressable>
                </Row>
                {aiLoading ? <Loading label="Analysing readiness…" /> : <RichText text={aiSummary} color={colors.textMuted} />}
              </Card>

              <Text variant="h3">Live feed</Text>
              <Card style={{ gap: space.sm }}>
                {feed.length ? (
                  feed.map((f, i) => (
                    <Row key={i} style={{ alignItems: 'flex-start' }}>
                      <IconTile icon={f.kind === 'sos' ? 'alert' : 'megaphone-outline'} tone={f.kind === 'sos' ? 'red' : 'amber'} size={30} />
                      <View style={{ flex: 1 }}>
                        <Text weight="medium">{f.title}</Text>
                        <Text variant="small" color={colors.textMuted}>{f.detail}</Text>
                      </View>
                      <Text variant="small" color={colors.textDim}>{new Date(f.at).toLocaleTimeString()}</Text>
                    </Row>
                  ))
                ) : (
                  <EmptyState icon="pulse-outline" title="Waiting for live events" body="SOS alerts and broadcasts appear here instantly." />
                )}
              </Card>

              <Row gap={space.sm}>
                <Button title="User panel" icon="phone-portrait-outline" variant="secondary" onPress={() => router.push({ pathname: '/builder/portal/[code]', params: { code: system.id } })} style={{ flex: 1 }} />
                <Button title="Data console" icon="server-outline" variant="secondary" onPress={() => router.push({ pathname: '/console', params: { systemId: system.id } })} style={{ flex: 1 }} />
              </Row>
              <EditDetails system={system} onSaved={loadSystem} />
              <Button
                title="Delete system"
                icon="trash-outline"
                variant="ghost"
                onPress={() =>
                  Alert.alert('Delete system?', `This permanently removes ${system.name} and all of its alerts, events and logs. This cannot be undone.`, [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Delete',
                      style: 'destructive',
                      onPress: async () => {
                        try {
                          await api(`/api/custom-system/${system.id}`, { method: 'DELETE' });
                          router.replace('/builder');
                        } catch (e: any) {
                          Alert.alert('Delete failed', e.message);
                        }
                      },
                    },
                  ])
                }
              />
            </>
          )}

          {section === 'emergency' && <EmergencySection system={system} sos={sos} events={events} onChange={() => Promise.all([loadEvents(), loadAlerts(), loadLogs()])} />}
          {section === 'alerts' && <AlertsSection system={system} alerts={alerts} onSent={loadAlerts} />}
          {section === 'staff' && <StaffSection system={system} onSaved={loadSystem} canEdit={!!user} />}
          {section === 'layout' && <LayoutSection system={system} onSaved={loadSystem} />}
          {section === 'analytics' && <AnalyticsSection system={system} />}
          {section === 'logs' && (
            <Card style={{ gap: space.sm }}>
              {logs.length ? (
                logs.map((l) => {
                  const m = ACTIVITY_META[l.action] ?? { icon: 'time-outline' as const, tone: 'neutral' as Tone };
                  return (
                    <Row key={l.id} style={{ alignItems: 'flex-start' }}>
                      <IconTile icon={m.icon} tone={m.tone} size={30} />
                      <View style={{ flex: 1 }}>
                        <Text weight="medium">{l.action.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}</Text>
                        <Text variant="small" color={colors.textMuted} numberOfLines={2}>{l.details || '—'}</Text>
                      </View>
                      <Text variant="small" color={colors.textDim}>{new Date(l.created_at).toLocaleString()}</Text>
                    </Row>
                  );
                })
              ) : (
                <EmptyState icon="time-outline" title="No live activity yet" />
              )}
            </Card>
          )}
          {section === 'share' && (
            <>
              <Card style={{ alignItems: 'center' }}>
                <View style={styles.qr}>
                  <QRCode value={publicLink} size={200} color="#0C0E12" backgroundColor="#FFFFFF" />
                </View>
                <Text variant="h3">System code</Text>
                <Text style={{ fontSize: 28, letterSpacing: 2 }} weight="bold">{system.systemCode}</Text>
                {system.accessCode ? <Text variant="small" color={colors.textMuted}>Access code · {system.accessCode}</Text> : null}
              </Card>
              <Card>
                <Text variant="h3">Public link</Text>
                <Row>
                  <Text variant="small" style={{ flex: 1 }} numberOfLines={1}>{publicLink}</Text>
                  <IconButton icon="copy-outline" onPress={() => Clipboard.setStringAsync(publicLink)} />
                </Row>
                <Button title="Share portal" icon="share-outline" variant="secondary" onPress={() => Share.share({ message: `${system.name} emergency portal: ${publicLink} (code ${system.systemCode})` })} />
              </Card>
              <Text variant="small" color={colors.textDim} center>Print the QR code at entrances. Anyone who scans it opens the user panel — no account needed.</Text>
            </>
          )}
        </Screen>
      )}
    </View>
  );
}

// ---------------- Sections ----------------

function EmergencySection({ system, sos, events, onChange }: { system: RescueSystem; sos: Ev[]; events: Ev[]; onChange: () => Promise<unknown> }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState('');

  const trigger = async (type: string, label: string) => {
    setBusy(type);
    setMsg('');
    Vibration.vibrate([0, 600, 250, 600, 250, 600]); // siren-style pattern, like playSiren() on the web
    try {
      await api('/api/custom-system/log-emergency', { method: 'POST', body: { systemID: system.id, emergencyType: type, location: system.location, timestamp: new Date().toISOString() } });
      await api('/api/custom-system/broadcast-alert', {
        method: 'POST',
        body: { systemID: system.id, message: `${label.toUpperCase()} EMERGENCY ALERT — Follow evacuation protocol immediately!`, severity: 'critical' },
      });
      setMsg(`${label} emergency triggered. Staff notified.`);
      await onChange();
    } catch (e: any) {
      setMsg(e.message);
    } finally {
      setBusy(null);
    }
  };

  const resolve = async (eid: string) => {
    try {
      await api(`/api/custom-system/events/${eid}`, { method: 'DELETE' });
      await onChange();
    } catch (e: any) {
      Alert.alert('Could not resolve', e.message);
    }
  };

  return (
    <>
      <Text variant="h3">Trigger emergency</Text>
      <PillGrid>
        {EMERGENCY_TYPES.map((t) => (
          <PillChoice key={t.id} icon={t.icon} label={t.label} onPress={busy ? undefined : () => trigger(t.id, t.label)} loading={busy === t.id ? <ActivityIndicator color={colors.text} size="small" /> : undefined} />
        ))}
      </PillGrid>
      {msg ? <Banner tone="amber" icon="megaphone-outline" title={msg} /> : null}

      <Row style={{ justifyContent: 'space-between' }}>
        <Text variant="h3">Active SOS alerts</Text>
        {sos.length ? <Badge label={String(sos.length)} tone="red" /> : null}
      </Row>
      <Card style={{ gap: space.sm }}>
        {sos.length ? (
          sos.slice(0, 12).map((ev) => {
            const d = parseDetails(ev.details);
            return (
              <Row key={ev.id} style={{ alignItems: 'flex-start' }}>
                <IconTile icon={emergencyMeta(d.emergencyType || '').icon} tone="red" size={32} />
                <View style={{ flex: 1 }}>
                  <Text weight="semibold">{String(d.emergencyType || 'SOS').toUpperCase()}</Text>
                  <Text variant="small" color={colors.textMuted}>{d.location || ev.location || 'Location unknown'} · {new Date(ev.created_at).toLocaleString()}</Text>
                </View>
                <Button title="Resolve" small variant="secondary" onPress={() => resolve(ev.id)} />
              </Row>
            );
          })
        ) : (
          <EmptyState icon="shield-checkmark-outline" title="No active SOS events" />
        )}
      </Card>

      <Text variant="h3">Emergency log</Text>
      <Card style={{ gap: space.sm }}>
        {events.length ? (
          events.slice(0, 20).map((ev) => {
            const d = parseDetails(ev.details);
            return (
              <Row key={ev.id} gap={space.sm}>
                <Dot color={ev.event_type === 'EMERGENCY_SOS' ? colors.red : colors.blue} />
                <Text variant="small" style={{ flex: 1 }}>{ev.event_type.replace(/_/g, ' ')}{d.emergencyType ? ` · ${d.emergencyType}` : ''}</Text>
                <Text variant="small" color={colors.textDim}>{new Date(ev.created_at).toLocaleTimeString()}</Text>
              </Row>
            );
          })
        ) : (
          <EmptyState icon="document-text-outline" title="No events logged" />
        )}
      </Card>
    </>
  );
}

function AlertsSection({ system, alerts, onSent }: { system: RescueSystem; alerts: AlertRow[]; onSent: () => Promise<unknown> }) {
  const [message, setMessage] = useState('');
  const [severity, setSeverity] = useState('info');
  const [sending, setSending] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [status, setStatus] = useState('');

  const send = async () => {
    if (!message.trim()) return setStatus('Please enter a message.');
    setSending(true);
    try {
      await api('/api/custom-system/broadcast-alert', { method: 'POST', body: { systemID: system.id, message: message.trim(), severity } });
      setMessage('');
      setStatus('Alert broadcast to everyone on this system.');
      await onSent();
    } catch (e: any) {
      setStatus(e.message);
    } finally {
      setSending(false);
    }
  };

  const draft = async () => {
    setDrafting(true);
    try {
      const d = await api<{ guidance: string }>('/api/custom-system/generate-guidance', {
        method: 'POST',
        body: { type: 'general safety reminder', organizationType: system.orgType, staff: system.staff },
      });
      setMessage(`Safety notice: ${(d.guidance || 'Follow all emergency procedures.').substring(0, 200)}`);
    } catch {
      setStatus('AI is unavailable right now.');
    } finally {
      setDrafting(false);
    }
  };

  return (
    <>
      <Card>
        <Text variant="h3">Broadcast an alert</Text>
        <Input value={message} onChangeText={setMessage} multiline placeholder="Message for all staff and users…" />
        <Row gap={space.sm}>
          {SEVERITIES.map((s) => (
            <Chip key={s.key} label={s.key} active={severity === s.key} onPress={() => setSeverity(s.key)} />
          ))}
        </Row>
        <Row gap={space.sm}>
          <Button title="AI draft" icon="sparkles-outline" variant="secondary" onPress={draft} loading={drafting} style={{ flex: 1 }} />
          <Button title="Broadcast" icon="megaphone-outline" onPress={send} loading={sending} style={{ flex: 1 }} />
        </Row>
        {status ? <Text variant="small" color={colors.textMuted}>{status}</Text> : null}
      </Card>
      <Text variant="h3">History</Text>
      <Card style={{ gap: space.md }}>
        {alerts.length ? (
          alerts.map((a) => {
            const tone = SEVERITIES.find((s) => s.key === a.severity)?.tone ?? 'blue';
            return (
              <View key={a.id} style={{ gap: 4 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Badge label={a.severity} tone={tone} />
                  <Text variant="small" color={colors.textDim}>{new Date(a.created_at).toLocaleString()}</Text>
                </Row>
                <Text variant="small">{a.message}</Text>
              </View>
            );
          })
        ) : (
          <EmptyState icon="megaphone-outline" title="No alerts sent yet" />
        )}
      </Card>
    </>
  );
}

/** PATCH /api/custom-system/:id overwrites every column, so always send the full record. */
async function saveSystem(s: RescueSystem, patch: Partial<RescueSystem>) {
  const n = { ...s, ...patch };
  await api(`/api/custom-system/${s.id}`, {
    method: 'PATCH',
    body: {
      organizationName: n.name,
      organizationType: n.orgType,
      location: n.location,
      contactEmail: n.contactEmail,
      structure: n.structure,
      staff: n.staff,
      riskTypes: n.riskTypes,
      status: n.status || 'active',
      layoutAnalysis: n.layoutAnalysis,
    },
  });
}

function StaffSection({ system, onSaved, canEdit }: { system: RescueSystem; onSaved: () => Promise<unknown>; canEdit: boolean }) {
  const [member, setMember] = useState<StaffMember>({ name: '', role: '', phone: '' });
  const [suggestions, setSuggestions] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const save = async (staff: StaffMember[]) => {
    try {
      setError('');
      await saveSystem(system, { staff });
      await onSaved();
    } catch (e: any) {
      setError(e.status === 401 ? 'Sign in again to edit staff.' : e.message);
    }
  };

  const suggest = async () => {
    setLoading(true);
    try {
      const d = await api<{ guidance: string }>('/api/custom-system/generate-guidance', {
        method: 'POST',
        body: { type: 'staff role assignment', organizationType: system.orgType, staff: system.staff, structure: system.structure },
        timeoutMs: 45000,
      });
      setSuggestions(d.guidance);
    } catch (e: any) {
      setSuggestions(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Card style={{ gap: 4 }}>
        {system.staff.length ? (
          system.staff.map((s, i) => (
            <ListItem
              key={i}
              icon="person-outline"
              title={s.name}
              subtitle={[STAFF_ROLES.find((r) => r.key === s.role)?.label ?? s.role, s.phone].filter(Boolean).join(' · ')}
              right={canEdit ? <IconButton icon="trash-outline" color={colors.textMuted} onPress={() => save(system.staff.filter((_, j) => j !== i))} /> : undefined}
            />
          ))
        ) : (
          <EmptyState icon="people-outline" title="No staff configured" />
        )}
      </Card>
      {canEdit ? (
        <Card>
          <Text variant="h3">Add staff member</Text>
          <Input value={member.name} onChangeText={(v) => setMember((m) => ({ ...m, name: v }))} placeholder="Name" />
          <Row wrap gap={space.sm}>
            {STAFF_ROLES.map((r) => (
              <Chip key={r.key} label={r.label} active={member.role === r.key} onPress={() => setMember((m) => ({ ...m, role: r.key }))} />
            ))}
          </Row>
          <Input value={member.phone} onChangeText={(v) => setMember((m) => ({ ...m, phone: v }))} keyboardType="phone-pad" placeholder="Phone (optional)" />
          <Button
            title="Add"
            icon="person-add-outline"
            variant="secondary"
            onPress={() => {
              if (!member.name.trim() || !member.role) return setError('Name and role are required.');
              save([...system.staff, { name: member.name.trim(), role: member.role, phone: member.phone?.trim() }]);
              setMember({ name: '', role: '', phone: '' });
            }}
          />
        </Card>
      ) : null}
      {error ? <Text variant="small" color={colors.red}>{error}</Text> : null}
      <Button title="AI role suggestions" icon="sparkles-outline" variant="secondary" onPress={suggest} loading={loading} />
      {suggestions ? (
        <Card>
          <RichText text={suggestions} />
        </Card>
      ) : null}
    </>
  );
}

function LayoutSection({ system, onSaved }: { system: RescueSystem; onSaved: () => Promise<unknown> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [summary, setSummary] = useState(system.layoutAnalysis?.summary ?? '');
  const [score, setScore] = useState(String(system.layoutAnalysis?.overallSafetyScore ?? ''));

  const patch = async (body: Record<string, unknown>) => {
    await api(`/api/custom-system/${system.id}/layout-analysis`, { method: 'PATCH', body });
    await onSaved();
  };

  const reanalyse = async (source: 'library' | 'camera') => {
    const img = await pickImage(source);
    if (!img) return;
    setBusy(true);
    setError('');
    try {
      const d = await api<{ analysis: LayoutAnalysis }>('/api/ai/analyze-layout', {
        method: 'POST',
        body: { imageBase64: img.base64, mimeType: img.mimeType, description: `${system.name} (${system.orgType})` },
        timeoutMs: 90000,
      });
      await patch({ layout_analysis: d.analysis, layout_image: `data:${img.mimeType};base64,${img.base64}` });
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const a = system.layoutAnalysis;
  return (
    <>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <View style={{ flex: 1 }}>
            <Text weight="medium">Visible to users</Text>
            <Text variant="small" color={colors.textMuted}>Show the evacuation guide in the public portal</Text>
          </View>
          <Switch
            value={system.layoutVisible}
            onValueChange={(v) => patch({ layout_analysis_visible: v }).catch((e) => setError(e.message))}
            trackColor={{ true: colors.ink, false: colors.borderStrong }}
            thumbColor={colors.white}
          />
        </Row>
        <Divider />
        <Row gap={space.sm}>
          <Button title="New plan" icon="image-outline" variant="secondary" small onPress={() => reanalyse('library')} loading={busy} style={{ flex: 1 }} />
          <Button title="Photograph" icon="camera-outline" variant="secondary" small onPress={() => reanalyse('camera')} disabled={busy} style={{ flex: 1 }} />
        </Row>
        {busy ? <Loading label="Analysing new floor plan…" /> : null}
        {error ? <Text variant="small" color={colors.red}>{error}</Text> : null}
      </Card>

      {a ? (
        <>
          {editing ? (
            <Card>
              <Input label="Safety score (1–10)" value={score} onChangeText={setScore} keyboardType="number-pad" />
              <Input label="Summary" value={summary} onChangeText={setSummary} multiline />
              <Row gap={space.sm}>
                <Button title="Cancel" variant="secondary" onPress={() => setEditing(false)} style={{ flex: 1 }} />
                <Button
                  title="Save"
                  onPress={async () => {
                    try {
                      await patch({ layout_analysis: { ...a, summary, overallSafetyScore: Math.max(1, Math.min(10, Number(score) || 0)) } });
                      setEditing(false);
                    } catch (e: any) {
                      setError(e.message);
                    }
                  }}
                  style={{ flex: 1 }}
                />
              </Row>
            </Card>
          ) : (
            <Button title="Edit score & summary" icon="create-outline" variant="ghost" small onPress={() => setEditing(true)} />
          )}
          <LayoutAnalysisView analysis={a} />
        </>
      ) : (
        <EmptyState icon="map-outline" title="No floor plan analysed" body="Upload a floor plan to generate exits, risk zones and evacuation routes." />
      )}
    </>
  );
}

function AnalyticsSection({ system }: { system: RescueSystem }) {
  const [report, setReport] = useState('');
  const [loading, setLoading] = useState(false);
  // Scores are illustrative: the web panel shows per-risk bars the same way.
  const bars = system.riskTypes.map((r, i) => ({ r, pct: 55 + ((r.length * 17 + i * 23) % 40) }));
  const palette: Tone[] = ['red', 'amber', 'blue', 'green', 'violet'];

  const generate = async () => {
    setLoading(true);
    try {
      const d = await api<{ analysis: string }>('/api/custom-system/ai/system-analysis', {
        method: 'POST',
        body: { systemId: system.id, organizationType: system.orgType, organizationName: system.name, location: system.location, staffCount: system.staff.length, riskTypes: system.riskTypes },
        timeoutMs: 45000,
      });
      setReport(d.analysis);
    } catch {
      setReport('AI analytics unavailable.');
    } finally {
      setLoading(false);
    }
  };

  const metrics: [string, string, boolean][] = [
    ['Staff coverage', system.staff.length ? 'Configured' : 'No staff', system.staff.length > 0],
    ['Risk assessment', `${system.riskTypes.length} types`, system.riskTypes.length > 0],
    ['Floor plan analysis', system.layoutAnalysis ? 'Complete' : 'Not done', !!system.layoutAnalysis],
  ];

  return (
    <>
      <Card>
        <Text variant="h3">Risk exposure</Text>
        {bars.length ? (
          bars.map((b, i) => (
            <View key={b.r} style={{ gap: 6 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text variant="small" style={{ textTransform: 'capitalize' }}>{b.r}</Text>
                <Text variant="small" color={colors.textDim}>{b.pct}%</Text>
              </Row>
              <View style={styles.track}>
                <View style={{ width: `${b.pct}%`, height: '100%', borderRadius: 3, backgroundColor: toneColor(palette[i % palette.length]).fg }} />
              </View>
            </View>
          ))
        ) : (
          <Text variant="small" color={colors.textDim}>No risk types configured</Text>
        )}
      </Card>
      <Card style={{ gap: 0, paddingVertical: space.sm }}>
        {metrics.map(([k, v, ok], i) => (
          <View key={k}>
            {i ? <Divider /> : null}
            <Row style={{ justifyContent: 'space-between', paddingVertical: space.md }}>
              <Text variant="small" color={colors.textMuted}>{k}</Text>
              <Text variant="small" weight="semibold" color={ok ? colors.green : colors.amber}>{v}</Text>
            </Row>
          </View>
        ))}
      </Card>
      <Button title="Generate AI report" icon="sparkles-outline" variant="secondary" onPress={generate} loading={loading} />
      {report ? (
        <Card>
          <RichText text={report} />
        </Card>
      ) : null}
    </>
  );
}

function EditDetails({ system, onSaved }: { system: RescueSystem; onSaved: () => Promise<unknown> }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: system.name, location: system.location, email: system.contactEmail ?? '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  if (!open) return <Button title="Edit details" icon="create-outline" variant="secondary" onPress={() => setOpen(true)} />;
  return (
    <Card>
      <Input label="Name" value={form.name} onChangeText={(v) => setForm((f) => ({ ...f, name: v }))} />
      <Input label="Location" value={form.location} onChangeText={(v) => setForm((f) => ({ ...f, location: v }))} />
      <Input label="Contact email" value={form.email} onChangeText={(v) => setForm((f) => ({ ...f, email: v }))} autoCapitalize="none" keyboardType="email-address" />
      {error ? <Text variant="small" color={colors.red}>{error}</Text> : null}
      <Row gap={space.sm}>
        <Button title="Cancel" variant="secondary" onPress={() => setOpen(false)} style={{ flex: 1 }} />
        <Button
          title="Save"
          loading={saving}
          style={{ flex: 1 }}
          onPress={async () => {
            setSaving(true);
            setError('');
            try {
              await saveSystem(system, { name: form.name.trim(), location: form.location.trim(), contactEmail: form.email.trim() });
              await onSaved();
              setOpen(false);
            } catch (e: any) {
              setError(e.status === 401 ? 'Sign in again to edit this system.' : e.message);
            } finally {
              setSaving(false);
            }
          }}
        />
      </Row>
    </Card>
  );
}

const styles = StyleSheet.create({
  livePill: { backgroundColor: colors.bg, borderRadius: radius.pill, paddingHorizontal: 14, height: 32, marginBottom: space.sm },
  smallPill: { paddingHorizontal: 12, height: 30, borderRadius: radius.pill, backgroundColor: colors.surfaceAlt, justifyContent: 'center' },
  qr: { padding: space.md, backgroundColor: colors.white, borderRadius: radius.md },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.surfaceAlt, overflow: 'hidden' },
});
