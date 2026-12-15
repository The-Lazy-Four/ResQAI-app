import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { LayoutAnalysis } from '../data/builder';
import { colors, radius, severityTone, space, Tone, toneColor } from '../theme';
import { Badge, Card, IconName, IconTile, Row, Text } from './ui';

function scoreTone(score: number): Tone {
  return score >= 7 ? 'green' : score >= 4 ? 'amber' : 'red';
}

function Section({ icon, tone, title, children }: { icon: IconName; tone: Tone; title: string; children: React.ReactNode }) {
  return (
    <Card style={{ gap: space.sm }}>
      <Row gap={space.sm}>
        <IconTile icon={icon} tone={tone} size={30} />
        <Text variant="h3">{title}</Text>
      </Row>
      {children}
    </Card>
  );
}

function Item({ title, body, badge, tone }: { title: string; body?: string; badge?: string; tone?: Tone }) {
  return (
    <View style={styles.item}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }} gap={space.sm}>
        <Text weight="medium" style={{ flex: 1 }}>{title}</Text>
        {badge ? <Badge label={badge} tone={tone} /> : null}
      </Row>
      {body ? <Text variant="small" color={colors.textMuted}>{body}</Text> : null}
    </View>
  );
}

/**
 * Renders the AI floor-plan analysis from /api/ai/analyze-layout.
 * `mode="user"` shows the simplified evacuation guide used in the public portal.
 */
export function LayoutAnalysisView({ analysis, mode = 'admin' }: { analysis: LayoutAnalysis; mode?: 'admin' | 'user' }) {
  if (analysis.error) return <Text color={colors.red}>{analysis.error}</Text>;
  const score = Number(analysis.overallSafetyScore) || 0;
  const st = toneColor(scoreTone(score));
  const user = mode === 'user';
  return (
    <View style={{ gap: space.md }}>
      <View style={[styles.score, { backgroundColor: st.bg, borderColor: st.fg + '55' }]}>
        <Text style={{ fontSize: 40 }} weight="bold" color={st.fg}>{score || '—'}<Text color={colors.textMuted} style={{ fontSize: 18 }}>/10</Text></Text>
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="label">Safety score</Text>
          {analysis.summary ? <Text variant="small" color={colors.textMuted}>{analysis.summary}</Text> : null}
          {analysis.isFallback ? <Badge label="Needs manual review" tone="amber" /> : null}
        </View>
      </View>

      {analysis.evacuationRoutes?.length ? (
        <Section icon="walk-outline" tone="green" title={user ? 'How to get out' : 'Evacuation routes'}>
          {analysis.evacuationRoutes.map((r, i) => (
            <Item key={i} title={`${r.from} → ${r.to}`} body={r.path} badge={r.priority} tone={r.priority === 'primary' ? 'green' : 'neutral'} />
          ))}
        </Section>
      ) : null}

      {analysis.exits?.length ? (
        <Section icon="exit-outline" tone="blue" title="Exits">
          {analysis.exits.map((e, i) => (
            <Item key={i} title={e.location} body={[e.type, e.notes].filter(Boolean).join(' · ')} />
          ))}
        </Section>
      ) : null}

      {analysis.assemblyPoints?.length ? (
        <Section icon="people-outline" tone="violet" title="Assembly points">
          {analysis.assemblyPoints.map((a, i) => (
            <Item key={i} title={a.location} body={[a.capacity && `Capacity: ${a.capacity}`, a.notes].filter(Boolean).join(' · ')} />
          ))}
        </Section>
      ) : null}

      {analysis.highRiskZones?.length ? (
        <Section icon="warning-outline" tone="red" title={user ? 'Areas to avoid' : 'High-risk zones'}>
          {analysis.highRiskZones.map((z, i) => (
            <Item key={i} title={z.location} body={z.risk} badge={z.severity} tone={severityTone(z.severity)} />
          ))}
        </Section>
      ) : null}

      {!user && analysis.equipmentPlacement?.length ? (
        <Section icon="construct-outline" tone="amber" title="Equipment placement">
          {analysis.equipmentPlacement.map((e, i) => (
            <Item key={i} title={`${e.equipment} — ${e.location}`} body={e.reason} />
          ))}
        </Section>
      ) : null}

      {!user && analysis.recommendations?.length ? (
        <Section icon="bulb-outline" tone="blue" title="Recommendations">
          {analysis.recommendations.map((r, i) => (
            <Item key={i} title={r.action} body={r.reason} badge={r.priority} tone={severityTone(r.priority)} />
          ))}
        </Section>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  score: { flexDirection: 'row', alignItems: 'center', gap: space.lg, padding: 20, borderRadius: radius.lg },
  item: { gap: 2, paddingVertical: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
});
