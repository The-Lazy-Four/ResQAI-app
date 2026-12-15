import { useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { RichText } from '../components/RichText';
import { Badge, Banner, Button, Card, EmptyState, Input, Loading, Row, Screen, Segmented, Stat, Text } from '../components/ui';
import { api } from '../lib/api';
import { colors, radius, space } from '../theme';

type Tab = 'query' | 'tables' | 'stats';
type Table = { name: string; type: string; rowCount: number; columns: { name: string; type: string; pk?: number }[] };

const SAMPLES = [
  { label: 'Recent SOS', sql: "SELECT * FROM system_events WHERE event_type='EMERGENCY_SOS' ORDER BY created_at DESC LIMIT 20" },
  { label: 'Alerts by severity', sql: 'SELECT severity, COUNT(*) AS total FROM system_alerts GROUP BY severity' },
  { label: 'Systems', sql: 'SELECT id, organization_name, organization_type, status FROM custom_rescue_systems LIMIT 50' },
  { label: 'Activity', sql: 'SELECT action, details, created_at FROM activity_logs ORDER BY created_at DESC LIMIT 30' },
];

/** Read-only SQL console with AI query assistant (sql-module). */
export default function Console() {
  const { systemId } = useLocalSearchParams<{ systemId?: string }>();
  const [tab, setTab] = useState<Tab>('query');
  const [sql, setSql] = useState(SAMPLES[0].sql);
  const [rows, setRows] = useState<any[] | null>(null);
  const [error, setError] = useState('');
  const [running, setRunning] = useState(false);
  const [question, setQuestion] = useState('');
  const [assisting, setAssisting] = useState(false);
  const [explanation, setExplanation] = useState('');
  const [insights, setInsights] = useState('');
  const [insighting, setInsighting] = useState(false);
  const [tables, setTables] = useState<Table[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [stats, setStats] = useState<Record<string, number> | null>(null);
  const [health, setHealth] = useState<any>(null);

  const loadMeta = useCallback(async () => {
    api<{ tables: Table[] }>('/api/custom-system/sql/tables').then((d) => setTables(d.tables)).catch(() => setTables([]));
    api<{ stats: Record<string, number> }>('/api/custom-system/stats/overview').then((d) => setStats(d.stats)).catch(() => setStats({}));
    api<any>('/api/ai/health').then(setHealth).catch(() => setHealth(null));
  }, []);
  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  const run = async (q = sql) => {
    setRunning(true);
    setError('');
    setInsights('');
    try {
      const d = await api<{ results: any[] }>('/api/custom-system/sql/execute', { method: 'POST', body: { query: q, systemID: systemId || undefined } });
      setRows(d.results || []);
    } catch (e: any) {
      setRows(null);
      setError(e.message);
    } finally {
      setRunning(false);
    }
  };

  const assist = async () => {
    if (!question.trim()) return;
    setAssisting(true);
    try {
      const d = await api<{ query: string; explanation: string }>('/api/custom-system/sql/ai-assist', { method: 'POST', body: { question }, timeoutMs: 45000 });
      if (d.query) setSql(d.query);
      setExplanation(d.explanation || '');
    } catch (e: any) {
      setExplanation(`AI assist failed: ${e.message}`);
    } finally {
      setAssisting(false);
    }
  };

  const analyse = async () => {
    if (!rows?.length) return;
    setInsighting(true);
    try {
      const d = await api<{ insights: string }>('/api/custom-system/sql/ai-insights', { method: 'POST', body: { data: rows, query: sql }, timeoutMs: 45000 });
      setInsights(d.insights);
    } catch (e: any) {
      setInsights(`Could not analyse: ${e.message}`);
    } finally {
      setInsighting(false);
    }
  };

  const cols = rows?.length ? Object.keys(rows[0]) : [];

  return (
    <View style={{ flex: 1 }}>
      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        items={[
          { key: 'query', label: 'Query', icon: 'code-slash-outline' },
          { key: 'tables', label: 'Tables', icon: 'grid-outline' },
          { key: 'stats', label: 'Overview', icon: 'stats-chart-outline' },
        ]}
      />
      <Screen onRefresh={loadMeta} contentStyle={{ paddingTop: 0 }}>
        {tab === 'query' && (
          <>
            {systemId ? <Badge label={`Scoped to system ${systemId}`} tone="violet" /> : null}
            <Card>
              <Text variant="h3">Ask in plain English</Text>
              <Input value={question} onChangeText={setQuestion} placeholder="e.g. How many SOS alerts this week?" onSubmitEditing={assist} />
              <Button title="Generate SQL" icon="sparkles-outline" variant="secondary" loading={assisting} onPress={assist} />
              {explanation ? <Text variant="small" color={colors.textMuted}>{explanation}</Text> : null}
            </Card>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
              {SAMPLES.map((s) => (
                <Button key={s.label} title={s.label} small variant="secondary" onPress={() => setSql(s.sql)} />
              ))}
            </ScrollView>

            <TextInput
              value={sql}
              onChangeText={setSql}
              multiline
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.editor}
              placeholderTextColor={colors.textDim}
              placeholder="SELECT …"
            />
            <Text variant="small" color={colors.textDim}>Only SELECT, WITH and PRAGMA statements are allowed.</Text>
            <Button title="Run query" icon="play" loading={running} onPress={() => run()} />

            {error ? <Banner tone="red" icon="alert-circle-outline" title="Query failed" body={error} /> : null}

            {rows ? (
              <Card style={{ gap: space.sm }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text variant="label">{rows.length} row{rows.length === 1 ? '' : 's'}</Text>
                  {rows.length ? <Button title="AI insights" small variant="secondary" icon="bulb-outline" loading={insighting} onPress={analyse} /> : null}
                </Row>
                {rows.length ? (
                  <ScrollView horizontal>
                    <View>
                      <View style={[styles.tr, styles.th]}>
                        {cols.map((c) => (
                          <Text key={c} style={styles.cell} weight="semibold" variant="small" numberOfLines={1}>{c}</Text>
                        ))}
                      </View>
                      {rows.slice(0, 200).map((r, i) => (
                        <View key={i} style={styles.tr}>
                          {cols.map((c) => (
                            <Text key={c} style={styles.cell} variant="small" color={colors.textMuted} numberOfLines={2}>
                              {r[c] === null ? 'NULL' : String(r[c])}
                            </Text>
                          ))}
                        </View>
                      ))}
                    </View>
                  </ScrollView>
                ) : (
                  <EmptyState icon="file-tray-outline" title="No rows returned" />
                )}
              </Card>
            ) : null}

            {insights ? (
              <Card>
                <Text variant="h3">Insights</Text>
                <RichText text={insights} />
              </Card>
            ) : null}
          </>
        )}

        {tab === 'tables' &&
          (!tables ? (
            <Loading />
          ) : tables.length ? (
            tables.map((t) => (
              <Card key={t.name} style={{ gap: space.sm }}>
                <Pressable onPress={() => setOpen(open === t.name ? null : t.name)}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <Text weight="semibold">{t.name}</Text>
                    <Text variant="small" color={colors.textDim}>{t.rowCount} rows · {t.columns.length} cols</Text>
                  </Row>
                </Pressable>
                {open === t.name ? (
                  <>
                    {t.columns.map((c) => (
                      <Row key={c.name} style={{ justifyContent: 'space-between' }}>
                        <Text variant="small">{c.name}{c.pk ? '  · PK' : ''}</Text>
                        <Text variant="small" color={colors.textDim}>{c.type || '—'}</Text>
                      </Row>
                    ))}
                    <Button
                      title="Query this table"
                      small
                      variant="secondary"
                      onPress={() => {
                        const q = `SELECT * FROM "${t.name}" LIMIT 50`;
                        setSql(q);
                        setTab('query');
                        run(q);
                      }}
                    />
                  </>
                ) : null}
              </Card>
            ))
          ) : (
            <EmptyState icon="grid-outline" title="No tables" body="The server did not return a schema." />
          ))}

        {tab === 'stats' && (
          <>
            {!stats ? (
              <Loading />
            ) : (
              <View style={styles.stats}>
                <Stat label="Systems" value={String(stats.total_systems ?? 0)} />
                <Stat label="Active" value={String(stats.active_systems ?? 0)} />
                <Stat label="SOS events" value={String(stats.total_sos ?? 0)} />
                <Stat label="Alerts" value={String(stats.total_alerts ?? 0)} />
                <Stat label="Events today" value={String(stats.events_today ?? 0)} />
              </View>
            )}
            <Text variant="h3">AI providers</Text>
            <Card style={{ gap: space.sm }}>
              {health?.providers ? (
                <>
                  {Object.entries(health.providers as Record<string, string>).map(([k, v]) => (
                    <Row key={k} style={{ justifyContent: 'space-between' }}>
                      <Text variant="small">{k.replace(/_/g, ' ')}</Text>
                      <Badge label={v} tone={v === 'Available' ? 'green' : 'neutral'} />
                    </Row>
                  ))}
                  <Text variant="small" color={colors.textMuted}>Primary: {health.primaryProvider}</Text>
                </>
              ) : (
                <EmptyState icon="cloud-offline-outline" title="AI status unavailable" />
              )}
            </Card>
          </>
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  editor: {
    minHeight: 120,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    boxShadow: '0px 6px 24px rgba(20,18,14,0.07)',
    color: colors.text,
    padding: 18,
    fontFamily: 'monospace',
    fontSize: 13,
    textAlignVertical: 'top',
  },
  tr: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  th: { backgroundColor: colors.bg, borderRadius: 10 },
  cell: { width: 140, paddingVertical: 6, paddingHorizontal: 8 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
