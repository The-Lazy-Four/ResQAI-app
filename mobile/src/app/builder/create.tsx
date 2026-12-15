import { HeroCard } from '../../components/layout';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Image, Pressable, Share, StyleSheet, View } from 'react-native';
import { LayoutAnalysisView } from '../../components/LayoutAnalysisView';
import { RichText } from '../../components/RichText';
import { Banner, Button, Card, Chip, IconButton, IconTile, Input, ListItem, Loading, Row, Screen, Text } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { LayoutAnalysis, ORG_TYPES, orgLabel, RISK_TYPES, STAFF_ROLES, StaffMember } from '../../data/builder';
import { api } from '../../lib/api';
import { PickedImage, pickImage } from '../../lib/pickImage';
import { colors, radius, space } from '../../theme';

const STEPS = ['Type', 'Details', 'Structure', 'Staff', 'Risks', 'Review'];

type Created = { systemID: string; systemCode: string; accessCode: string; publicLink: string; qrCode: string };

export default function CreateSystem() {
  const { user } = useApp();
  const [step, setStep] = useState(0);
  const [orgType, setOrgType] = useState('');
  const [customDesc, setCustomDesc] = useState('');
  const [template, setTemplate] = useState<any>(null);
  const [templateLoading, setTemplateLoading] = useState(false);
  const [info, setInfo] = useState({ name: '', location: '', email: user?.email ?? '' });
  const [structure, setStructure] = useState({ floors: '', rooms: '', buildings: '', notes: '' });
  const [image, setImage] = useState<PickedImage | null>(null);
  const [imageNotes, setImageNotes] = useState('');
  const [analysis, setAnalysis] = useState<LayoutAnalysis | null>(null);
  const [analysing, setAnalysing] = useState(false);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [member, setMember] = useState<StaffMember>({ name: '', role: '', phone: '' });
  const [risks, setRisks] = useState<string[]>(['fire', 'medical']);
  const [summary, setSummary] = useState('');
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<Created | null>(null);

  const genTemplate = async () => {
    if (!customDesc.trim()) return setError('Describe your organisation first.');
    setTemplateLoading(true);
    setError('');
    try {
      const d = await api<{ template: any; fallback?: boolean }>('/api/custom-system/generate-template', {
        method: 'POST',
        body: { organizationType: 'other', customDescription: customDesc.trim() },
        timeoutMs: 60000,
      });
      if (!d.template) throw new Error('AI could not generate a template. You can continue manually.');
      setTemplate(d.template);
      const known = (d.template.riskTypes || []).filter((r: string) => RISK_TYPES.some((k) => k.key === r));
      if (known.length) setRisks(known);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setTemplateLoading(false);
    }
  };

  const analyse = async () => {
    if (!image) return;
    setAnalysing(true);
    setError('');
    try {
      const d = await api<{ analysis: LayoutAnalysis; fallback?: boolean }>('/api/ai/analyze-layout', {
        method: 'POST',
        body: { imageBase64: image.base64, mimeType: image.mimeType, description: imageNotes.trim() },
        timeoutMs: 90000,
      });
      if (!d.analysis) throw new Error('No analysis returned.');
      setAnalysis(d.analysis);
    } catch (e: any) {
      setError(`AI analysis failed: ${e.message}`);
    } finally {
      setAnalysing(false);
    }
  };

  const validate = () => {
    if (step === 0 && !orgType) return 'Choose an organisation type.';
    if (step === 1) {
      if (!info.name.trim() || !info.location.trim() || !info.email.trim()) return 'Name, location and contact email are required.';
      if (!/^\S+@\S+\.\S+$/.test(info.email.trim())) return 'Enter a valid contact email.';
    }
    return '';
  };

  const next = () => {
    const v = validate();
    if (v) return setError(v);
    setError('');
    const n = step + 1;
    setStep(n);
    if (n === 5 && !summary) {
      api<{ insight: string }>('/api/ai/generate-summary', {
        method: 'POST',
        body: { organizationType: orgType, location: info.location, staffCount: staff.length, riskTypes: risks },
      })
        .then((d) => setSummary(d.insight))
        .catch(() => setSummary(''));
    }
  };

  const addMember = () => {
    if (!member.name.trim() || !member.role) return setError('Staff name and role are required.');
    setError('');
    setStaff((s) => [...s, { name: member.name.trim(), role: member.role, phone: member.phone?.trim() }]);
    setMember({ name: '', role: '', phone: '' });
  };

  const create = async () => {
    setCreating(true);
    setError('');
    try {
      const d = await api<Created & { success: boolean }>('/api/custom-system/create', {
        method: 'POST',
        body: {
          organizationName: info.name.trim(),
          organizationType: orgType,
          location: info.location.trim(),
          contactEmail: info.email.trim(),
          structure: {
            floors: Number(structure.floors) || 0,
            rooms: Number(structure.rooms) || 0,
            buildings: Number(structure.buildings) || 0,
            notes: structure.notes,
            ...(image ? { layoutAsset: { base64: image.base64, mimeType: image.mimeType } } : {}),
          },
          staff,
          riskTypes: risks,
          layoutAnalysis: analysis,
          adminId: user?.userID,
        },
        timeoutMs: 60000,
      });
      setCreated(d);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setCreating(false);
    }
  };

  if (created) {
    return (
      <Screen>
        <View style={{ alignItems: 'center', gap: space.sm }}>
          <IconTile icon="checkmark" tone="green" size={56} />
          <Text variant="title" center>System created</Text>
          <Text color={colors.textMuted} center>Share the QR code or system code so people can open {info.name}'s emergency portal.</Text>
        </View>
        <HeroCard>
          {created.qrCode ? <Image source={{ uri: created.qrCode }} style={styles.qr} /> : null}
          <Text variant="small" color={colors.textMuted}>System code</Text>
          <Text variant="display">{created.systemCode}</Text>
          <Text variant="small" color={colors.textMuted}>Access code · {created.accessCode}</Text>
        </HeroCard>
        <Card>
          <Text variant="h3">Public link</Text>
          <Row>
            <Text variant="small" style={{ flex: 1 }} numberOfLines={1}>{created.publicLink}</Text>
            <IconButton icon="copy-outline" onPress={() => Clipboard.setStringAsync(created.publicLink)} />
          </Row>
          <Button title="Share" icon="share-outline" variant="secondary" onPress={() => Share.share({ message: `${info.name} emergency portal: ${created.publicLink} (code ${created.systemCode})` })} />
        </Card>
        <Button title="Open admin panel" icon="speedometer-outline" onPress={() => router.replace({ pathname: '/builder/admin/[id]', params: { id: created.systemID } })} />
      </Screen>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.progress}>
        {STEPS.map((s, i) => (
          <View key={s} style={{ flex: 1, gap: 6 }}>
            <View style={[styles.bar, i <= step && { backgroundColor: colors.ink }]} />
          </View>
        ))}
      </View>
      <Text variant="small" color={colors.textMuted} style={{ paddingHorizontal: 20, paddingTop: 10 }}>Step {step + 1} of {STEPS.length} · {STEPS[step]}</Text>
      <Screen contentStyle={{ paddingTop: space.sm }}>
        {step === 0 && (
          <>
            <Text variant="h2">What kind of organisation?</Text>
            {ORG_TYPES.map((o) => (
              <Pressable key={o.key} onPress={() => setOrgType(o.key)} style={[styles.option, orgType === o.key && styles.optionActive]}>
                <View style={[styles.optIcon, orgType === o.key && { backgroundColor: 'rgba(255,255,255,0.12)' }]}>
                  <Ionicons name={o.icon} size={20} color={orgType === o.key ? colors.onInk : colors.text} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text weight="semibold" color={orgType === o.key ? colors.onInk : colors.text}>{o.label}</Text>
                  <Text variant="small" color={orgType === o.key ? 'rgba(255,255,255,0.7)' : colors.textMuted}>{o.body}</Text>
                </View>
                {orgType === o.key ? <Ionicons name="checkmark-circle" size={22} color={colors.onInk} /> : null}
              </Pressable>
            ))}
            {orgType === 'other' ? (
              <Card>
                <Input label="Describe your organisation" value={customDesc} onChangeText={setCustomDesc} multiline placeholder="e.g. A 3-floor co-working space with a café and rooftop terrace" />
                <Button title="Generate AI template" icon="sparkles-outline" variant="secondary" onPress={genTemplate} loading={templateLoading} />
                {template ? (
                  <View style={{ gap: space.sm }}>
                    <Text variant="h3">{template.name}</Text>
                    {template.description ? <Text variant="small" color={colors.textMuted}>{template.description}</Text> : null}
                    {template.evacuationSteps?.length ? <RichText text={template.evacuationSteps.map((s: string, i: number) => `${i + 1}. ${s}`).join('\n')} /> : null}
                  </View>
                ) : null}
              </Card>
            ) : null}
          </>
        )}

        {step === 1 && (
          <Card>
            <Input label="Organisation name" value={info.name} onChangeText={(v) => setInfo((i) => ({ ...i, name: v }))} placeholder={`e.g. Green Valley ${orgLabel(orgType)}`} />
            <Input label="Location" value={info.location} onChangeText={(v) => setInfo((i) => ({ ...i, location: v }))} placeholder="Address or city" />
            <Input label="Contact email" value={info.email} onChangeText={(v) => setInfo((i) => ({ ...i, email: v }))} autoCapitalize="none" keyboardType="email-address" />
          </Card>
        )}

        {step === 2 && (
          <>
            <Card>
              <Row gap={space.sm}>
                <Input label="Floors" value={structure.floors} onChangeText={(v) => setStructure((s) => ({ ...s, floors: v }))} keyboardType="number-pad" containerStyle={{ flex: 1 }} />
                <Input label="Rooms" value={structure.rooms} onChangeText={(v) => setStructure((s) => ({ ...s, rooms: v }))} keyboardType="number-pad" containerStyle={{ flex: 1 }} />
                <Input label="Buildings" value={structure.buildings} onChangeText={(v) => setStructure((s) => ({ ...s, buildings: v }))} keyboardType="number-pad" containerStyle={{ flex: 1 }} />
              </Row>
              <Input label="Notes" value={structure.notes} onChangeText={(v) => setStructure((s) => ({ ...s, notes: v }))} multiline placeholder="Special areas, hazards, access points…" />
            </Card>
            <Card>
              <Text variant="h3">Floor plan analysis</Text>
              <Text variant="small" color={colors.textMuted}>Upload a floor plan and AI will identify exits, risk zones, evacuation routes and a safety score.</Text>
              {image ? <Image source={{ uri: image.uri }} style={styles.plan} resizeMode="contain" /> : null}
              <Row gap={space.sm}>
                <Button title="Gallery" icon="image-outline" variant="secondary" small onPress={async () => { const p = await pickImage('library'); if (p) { setImage(p); setAnalysis(null); } }} style={{ flex: 1 }} />
                <Button title="Camera" icon="camera-outline" variant="secondary" small onPress={async () => { const p = await pickImage('camera'); if (p) { setImage(p); setAnalysis(null); } }} style={{ flex: 1 }} />
              </Row>
              {image ? (
                <>
                  <Input value={imageNotes} onChangeText={setImageNotes} placeholder="Optional context for the AI (e.g. ground floor, east wing)" />
                  <Button title={analysis ? 'Re-analyse' : 'Analyse floor plan'} icon="sparkles-outline" onPress={analyse} loading={analysing} />
                </>
              ) : null}
              {analysing ? <Loading label="Analysing layout — this can take up to a minute…" /> : null}
            </Card>
            {analysis ? <LayoutAnalysisView analysis={analysis} /> : null}
          </>
        )}

        {step === 3 && (
          <>
            <Card>
              <Input label="Name" value={member.name} onChangeText={(v) => setMember((m) => ({ ...m, name: v }))} />
              <Text variant="small" color={colors.textMuted} weight="medium">Role</Text>
              <Row wrap gap={space.sm}>
                {STAFF_ROLES.map((r) => (
                  <Chip key={r.key} label={r.label} active={member.role === r.key} onPress={() => setMember((m) => ({ ...m, role: r.key }))} />
                ))}
              </Row>
              <Input label="Phone" value={member.phone} onChangeText={(v) => setMember((m) => ({ ...m, phone: v }))} keyboardType="phone-pad" placeholder="Optional" />
              <Button title="Add staff member" icon="person-add-outline" variant="secondary" onPress={addMember} />
            </Card>
            {staff.length ? (
              <Card style={{ gap: 4 }}>
                {staff.map((s, i) => (
                  <ListItem
                    key={i}
                    icon="person-outline"
                    title={s.name}
                    subtitle={[STAFF_ROLES.find((r) => r.key === s.role)?.label, s.phone].filter(Boolean).join(' · ')}
                    right={<IconButton icon="trash-outline" color={colors.textMuted} onPress={() => setStaff((all) => all.filter((_, j) => j !== i))} />}
                  />
                ))}
              </Card>
            ) : (
              <Text variant="small" color={colors.textDim} center>You can skip this and add staff later.</Text>
            )}
          </>
        )}

        {step === 4 && (
          <>
            <Text variant="h2">Which risks apply?</Text>
            {RISK_TYPES.map((r) => {
              const on = risks.includes(r.key);
              return (
                <Pressable key={r.key} onPress={() => setRisks((all) => (on ? all.filter((x) => x !== r.key) : [...all, r.key]))} style={[styles.option, on && styles.optionActive]}>
                  <IconTile icon={r.icon} tone={on ? 'red' : 'neutral'} size={36} />
                  <View style={{ flex: 1 }}>
                    <Text weight="semibold">{r.label}</Text>
                    <Text variant="small" color={colors.textMuted}>{r.body}</Text>
                  </View>
                  <Ionicons name={on ? 'checkbox' : 'square-outline'} size={22} color={on ? colors.text : colors.textDim} />
                </Pressable>
              );
            })}
          </>
        )}

        {step === 5 && (
          <>
            <Card>
              <Text variant="h3">{info.name}</Text>
              <Text variant="small" color={colors.textMuted}>{orgLabel(orgType)} · {info.location} · {info.email}</Text>
              <Text variant="small">{structure.floors || 0} floors · {structure.rooms || 0} rooms · {structure.buildings || 0} buildings</Text>
              <Text variant="small">{staff.length} staff · Risks: {risks.join(', ') || 'none'}</Text>
              <Text variant="small">Floor plan: {analysis ? `analysed (score ${analysis.overallSafetyScore}/10)` : image ? 'uploaded, not analysed' : 'not provided'}</Text>
            </Card>
            <Card>
              <Text variant="h3">AI safety insight</Text>
              {summary ? <Text variant="small" color={colors.textMuted}>{summary}</Text> : <Loading label="Generating…" />}
            </Card>
          </>
        )}

        {error ? <Banner tone="red" icon="alert-circle-outline" title={error} /> : null}

        <Row gap={space.sm}>
          {step > 0 ? <Button title="Back" variant="secondary" onPress={() => { setError(''); setStep(step - 1); }} style={{ flex: 1 }} /> : null}
          {step < 5 ? (
            <Button title="Continue" onPress={next} style={{ flex: 2 }} />
          ) : (
            <Button title="Create system" icon="rocket-outline" onPress={create} loading={creating} style={{ flex: 2 }} />
          )}
        </Row>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  progress: { flexDirection: 'row', gap: 6, paddingHorizontal: 20, paddingTop: space.sm },
  bar: { height: 5, borderRadius: 3, backgroundColor: colors.surfaceAlt },
  option: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: radius.lg, backgroundColor: colors.surface, boxShadow: '0px 6px 24px rgba(20,18,14,0.07)' },
  optionActive: { backgroundColor: colors.ink },
  optIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  plan: { width: '100%', height: 200, borderRadius: radius.md, backgroundColor: colors.bg },
  qr: { width: 220, height: 220, borderRadius: radius.md },
});
