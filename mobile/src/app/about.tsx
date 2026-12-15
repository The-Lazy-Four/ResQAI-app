import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Group, PageHero } from '../components/layout';
import { Card, Divider, ListItem, Screen, SectionHeader, Text } from '../components/ui';
import { colors, space } from '../theme';

const FAQ = [
  { q: 'How does ResQAI help during an emergency?', a: 'It combines live hazard feeds, AI guidance, evacuation routing to the nearest safe place and one-tap SOS that logs your location and connects you to the right helpline.' },
  { q: 'Does it work without internet?', a: 'Core guidance has built-in fallbacks: if the AI service cannot be reached, the app shows pre-written step-by-step instructions for each emergency type. Live feeds, maps and alerts need a connection.' },
  { q: 'Who can create a rescue system?', a: 'Signed-in administrators create systems in the Rescue builder. Each system gets a public code and QR link that people use to open its user panel without an account.' },
  { q: 'Which languages are supported?', a: 'English, Hindi and Bengali for AI guidance, voice read-out and speech input. Change it in Settings.' },
  { q: 'Is my location stored?', a: 'Your location is only sent when you trigger an SOS or load nearby alerts and safe zones, and is used to answer that request.' },
];

const PROTOCOLS = [
  { icon: 'lock-closed-outline' as const, title: 'Token-based admin access', body: 'Admin actions use signed JSON Web Tokens; passwords are hashed with bcrypt on the server.' },
  { icon: 'git-branch-outline' as const, title: 'Isolated systems', body: 'Each rescue system has its own real-time room, so alerts and SOS events never leak between organisations.' },
  { icon: 'key-outline' as const, title: 'No keys on the device', body: 'AI and detection providers are called by the server; the app never holds provider API keys.' },
  { icon: 'eye-off-outline' as const, title: 'Read-only data console', body: 'The data console only runs SELECT, WITH and PRAGMA queries and checks system ownership.' },
];

export default function About() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <Screen>
      <PageHero title="About ResQAI" subtitle="AI-assisted emergency response, coordination and guidance." />
      <SectionHeader title="Frequently asked" />
      <Card style={{ gap: 0, paddingVertical: space.xs }}>
        {FAQ.map((f, i) => (
          <View key={f.q}>
            {i > 0 ? <Divider /> : null}
            <Pressable onPress={() => setOpen(open === i ? null : i)} style={{ paddingVertical: space.md, gap: space.sm }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <Text weight="medium" style={{ flex: 1 }}>{f.q}</Text>
                <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={open === i ? 'remove' : 'add'} size={16} color={colors.text} />
                </View>
              </View>
              {open === i ? <Text variant="small" color={colors.textMuted}>{f.a}</Text> : null}
            </Pressable>
          </View>
        ))}
      </Card>

      <SectionHeader title="Security & privacy" />
      <Group>
        {PROTOCOLS.map((p) => (
          <ListItem key={p.title} icon={p.icon} title={p.title} subtitle={p.body} />
        ))}
      </Group>
      <Text variant="small" color={colors.textDim} center>
        ResQAI supports emergency response but does not replace official services. In danger, always call 112.
      </Text>
    </Screen>
  );
}
