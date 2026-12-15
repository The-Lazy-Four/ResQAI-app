import React, { useState } from 'react';
import { View } from 'react-native';
import { PillChoice, PillGrid } from '../components/layout';
import { Badge, Button, Card, Input, Row, Screen, SectionHeader, Text } from '../components/ui';
import { useApp } from '../context/AppContext';
import { api, DEFAULT_BASE_URL } from '../lib/api';
import type { Lang } from '../lib/speech';
import { colors, space } from '../theme';

const LANGS: { key: Lang; label: string }[] = [
  { key: 'en', label: 'English' },
  { key: 'hi', label: 'हिन्दी' },
  { key: 'bn', label: 'বাংলা' },
];

export default function Settings() {
  const { baseUrl, updateBaseUrl, lang, updateLang, user, signOut } = useApp();
  const [url, setUrl] = useState(baseUrl);
  const [checking, setChecking] = useState(false);
  const [health, setHealth] = useState<any>(null);
  const [error, setError] = useState('');

  const check = async () => {
    setChecking(true);
    setError('');
    setHealth(null);
    try {
      await updateBaseUrl(url);
      setHealth(await api('/api/health', { timeoutMs: 60000 }));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setChecking(false);
    }
  };

  return (
    <Screen>
      <SectionHeader title="Server" />
      <Card>
        <Input label="Backend URL" value={url} onChangeText={setUrl} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder={DEFAULT_BASE_URL} />
        <Text variant="small" color={colors.textDim}>
          The ResQAI Express server. Use your computer's LAN address (for example http://192.168.1.20:3000) when running it locally.
        </Text>
        <Row gap={space.sm}>
          <Button title="Save & test" onPress={check} loading={checking} style={{ flex: 1 }} />
          <Button title="Reset" variant="secondary" onPress={() => setUrl(DEFAULT_BASE_URL)} />
        </Row>
        {error ? <Text variant="small" color={colors.red}>{error}</Text> : null}
        {health ? (
          <View style={{ gap: 6 }}>
            <Row gap={space.sm}>
              <Badge label="Online" tone="green" />
              <Text variant="small" color={colors.textMuted}>{health.environment}</Text>
            </Row>
            <Text variant="small" color={colors.textMuted}>Primary AI provider: {health.ai?.primaryProvider ?? '—'}</Text>
          </View>
        ) : null}
      </Card>

      <SectionHeader title="Guidance language" />
      <PillGrid columns={3}>
        {LANGS.map((l) => (
          <PillChoice key={l.key} label={l.label} active={lang === l.key} onPress={() => updateLang(l.key)} />
        ))}
      </PillGrid>
      <Text variant="small" color={colors.textDim}>Used for AI guidance, voice read-out and speech input.</Text>

      {user ? (
        <>
          <SectionHeader title="Account" />
          <Card style={{ alignItems: 'center' }}>
            <Text variant="h2" center>{[user.firstName, user.lastName].filter(Boolean).join(' ') || 'Administrator'}</Text>
            <Text variant="small" color={colors.textMuted}>{user.email}</Text>
            <Button title="Sign out" variant="secondary" icon="log-out-outline" onPress={signOut} style={{ alignSelf: 'stretch' }} />
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
