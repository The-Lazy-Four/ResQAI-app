import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { LeafletMap } from '../../components/LeafletMap';
import { RichText } from '../../components/RichText';
import { Badge, Button, Card, Divider, Input, Row, Screen, Segmented, Text } from '../../components/ui';
import { useCrisis } from '../../context/CrisisContext';
import { ARCHIVE, INITIAL_SIGNALS, INITIAL_UNITS, Signal, Unit } from '../../data/crisis';
import { askAI } from '../../lib/api';
import { colors, space, Tone } from '../../theme';

type Tab = 'units' | 'signals' | 'intel' | 'archive';
const STATUS_TONE: Record<Unit['status'], Tone> = { 'ON SCENE': 'red', 'EN ROUTE': 'amber', STANDBY: 'green', DEPLOYED: 'blue' };
const SIGNAL_TONE: Record<Signal['type'], Tone> = { critical: 'red', warning: 'amber', info: 'blue' };

// Fixed offsets (km) so unit markers sit around the user on the deployment map.
const OFFSETS: [number, number][] = [[-0.6, -0.55], [0.75, 0.8], [0.5, -0.4], [0.1, 0.9], [-0.7, 0.3], [0.3, -0.85], [-0.2, -0.9], [0.9, 0.1]];

export default function Ops() {
  const { coords } = useCrisis();
  const [tab, setTab] = useState<Tab>('units');
  const [units, setUnits] = useState<Unit[]>(INITIAL_UNITS);
  const [signals, setSignals] = useState<Signal[]>(INITIAL_SIGNALS);
  const [draft, setDraft] = useState('');
  const [drafting, setDrafting] = useState(false);
  const [sent, setSent] = useState('');
  const [intel, setIntel] = useState<{ at: string; text: string }[]>([]);
  const [analysing, setAnalysing] = useState(false);

  const unitMarkers = useMemo(
    () =>
      units.map((u, i) => {
        const [dy, dx] = OFFSETS[i % OFFSETS.length];
        return {
          lat: coords.latitude + dy / 111,
          lng: coords.longitude + dx / (111 * Math.cos((coords.latitude * Math.PI) / 180)),
          color: { 'ON SCENE': colors.red, 'EN ROUTE': colors.amber, STANDBY: colors.green, DEPLOYED: colors.blue }[u.status],
          label: `${u.id} · ${u.name}`,
        };
      }),
    [units, coords],
  );

  const deploy = () => {
    const types = ['Police Unit', 'Fire Unit', 'Rescue Team', 'Medical Unit'];
    const sectors = ['0.7 km north of you', '0.9 km east of you', '1.2 km south of you', '0.6 km west of you'];
    setUnits((u) => [
      ...u,
      {
        id: `U-${String(u.length + 1).padStart(2, '0')}`,
        name: `${types[Math.floor(Math.random() * types.length)]} ${String.fromCharCode(65 + u.length)}`,
        sector: sectors[Math.floor(Math.random() * sectors.length)],
        status: 'DEPLOYED',
      },
    ]);
  };

  const broadcast = () => {
    const text = draft.trim();
    if (!text) return;
    setSignals((s) => [{ time: new Date().toTimeString().slice(0, 5), from: 'Operator 01', message: text, type: 'info' }, ...s]);
    setSent(`Broadcast sent at ${new Date().toLocaleTimeString()}`);
    setDraft('');
  };

  const aiDraft = async () => {
    setDrafting(true);
    try {
      setDraft(await askAI('Draft a concise 2-sentence emergency broadcast message for an active incident. Be urgent and clear.'));
    } catch (e: any) {
      setDraft('');
      setSent(e.message);
    } finally {
      setDrafting(false);
    }
  };

  const analyse = async () => {
    setAnalysing(true);
    try {
      const text = await askAI('Provide a 2-sentence AI situation analysis update for an active emergency scene with fire and medical incidents.');
      setIntel((i) => [{ at: new Date().toLocaleTimeString(), text }, ...i]);
    } catch (e: any) {
      setIntel((i) => [{ at: new Date().toLocaleTimeString(), text: e.message }, ...i]);
    } finally {
      setAnalysing(false);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <View>
        <Segmented<Tab>
          value={tab}
          onChange={setTab}
          items={[
            { key: 'units', label: 'Deployment', icon: 'car-outline' },
            { key: 'signals', label: 'Signal hub', icon: 'radio-outline' },
            { key: 'intel', label: 'AI intel', icon: 'sparkles-outline' },
            { key: 'archive', label: 'Archive', icon: 'archive-outline' },
          ]}
        />
      </View>
      <Screen contentStyle={{ paddingTop: 0 }}>
        {tab === 'units' && (
          <>
            <LeafletMap center={{ lat: coords.latitude, lng: coords.longitude }} markers={[...unitMarkers, { lat: coords.latitude, lng: coords.longitude, color: colors.white, label: 'You', pulse: true }]} />
            <Card style={{ gap: 0, paddingVertical: space.sm }}>
              {units.map((u, i) => (
                <View key={u.id}>
                  {i > 0 ? <Divider /> : null}
                  <Row style={{ paddingVertical: space.md }}>
                    <Text variant="mono" style={{ width: 40 }}>{u.id}</Text>
                    <View style={{ flex: 1 }}>
                      <Text weight="medium">{u.name}</Text>
                      <Text variant="small" color={colors.textMuted}>{u.sector}</Text>
                    </View>
                    <Badge label={u.status} tone={STATUS_TONE[u.status]} />
                  </Row>
                </View>
              ))}
            </Card>
            <Button title="Deploy unit" icon="add" variant="secondary" onPress={deploy} />
          </>
        )}

        {tab === 'signals' && (
          <>
            <Card>
              <Text variant="h3">Broadcast message</Text>
              <Input value={draft} onChangeText={setDraft} placeholder="Message to all sectors…" multiline />
              <Row gap={space.sm}>
                <Button title="AI draft" variant="secondary" icon="sparkles-outline" onPress={aiDraft} loading={drafting} style={{ flex: 1 }} />
                <Button title="Broadcast" icon="megaphone-outline" onPress={broadcast} disabled={!draft.trim()} style={{ flex: 1 }} />
              </Row>
              {sent ? <Text variant="small" color={colors.green}>{sent}</Text> : null}
            </Card>
            {signals.map((s, i) => (
              <Card key={i} style={{ gap: 6 }}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Row gap={space.sm}>
                    <Badge label={s.type} tone={SIGNAL_TONE[s.type]} />
                    <Text weight="medium">{s.from}</Text>
                  </Row>
                  <Text variant="small" color={colors.textDim}>{s.time}</Text>
                </Row>
                <Text variant="small" color={colors.textMuted}>{s.message}</Text>
              </Card>
            ))}
          </>
        )}

        {tab === 'intel' && (
          <>
            <Button title="Refresh AI analysis" icon="sparkles-outline" onPress={analyse} loading={analysing} />
            {!intel.length ? <Text variant="small" color={colors.textDim} center>Request a situation analysis to see AI updates here.</Text> : null}
            {intel.map((it, i) => (
              <Card key={i}>
                <Text variant="label">AI update · {it.at}</Text>
                <RichText text={it.text} />
              </Card>
            ))}
          </>
        )}

        {tab === 'archive' &&
          ARCHIVE.map((a) => (
            <Card key={a.title} style={{ gap: 6 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Row gap={space.sm}>
                  <Badge label={a.type} tone="blue" />
                  <Text variant="small" color={colors.textDim}>{a.date}</Text>
                </Row>
                <Badge label="Resolved" tone="green" />
              </Row>
              <Text weight="semibold">{a.title}</Text>
              <Text variant="small" color={colors.textMuted}>{a.summary}</Text>
            </Card>
          ))}
      </Screen>
    </View>
  );
}
