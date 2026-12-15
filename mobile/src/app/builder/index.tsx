import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Group, PageHero, Tile, TileGrid } from '../../components/layout';
import { Badge, Banner, Button, Card, EmptyState, ListItem, Loading, Row, Screen, Stat, Text } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { orgLabel } from '../../data/builder';
import { api } from '../../lib/api';
import { colors, font, radius, space } from '../../theme';

type SystemRow = { id: string; system_code?: string; admin_id?: string; organization_name: string; organization_type: string; location: string; status?: string; created_at?: string };

export default function BuilderHome() {
  const { user } = useApp();
  const [systems, setSystems] = useState<SystemRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const [opening, setOpening] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const data = await api<{ systems: SystemRow[] }>('/api/custom-system/user/list');
      setSystems(data.systems || []);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const openCode = async () => {
    const c = code.trim();
    if (!c) return setCodeError('Enter a system code.');
    setOpening(true);
    setCodeError('');
    try {
      await api(`/api/custom-system/public/${encodeURIComponent(c)}`);
      router.push({ pathname: '/builder/portal/[code]', params: { code: c } });
    } catch (e: any) {
      setCodeError(e.status === 404 ? 'No system found for that code.' : e.message);
    } finally {
      setOpening(false);
    }
  };

  return (
    <Screen onRefresh={user ? load : undefined}>
      <PageHero title={user ? 'Your systems' : 'Ready for anything'} subtitle={user ? user.email : 'Join your organisation’s emergency portal, or build one.'} />

      <Card style={{ gap: space.md }}>
        <Text weight="semibold">Join with a code</Text>
        <View style={styles.codeRow}>
          <TextInput
            value={code}
            onChangeText={(t) => { setCode(t); setCodeError(''); }}
            placeholder="RESQ-AB12"
            placeholderTextColor={colors.textDim}
            autoCapitalize="characters"
            autoCorrect={false}
            onSubmitEditing={openCode}
            style={styles.codeInput}
          />
          <Pressable onPress={openCode} style={styles.codeGo}>
            {opening ? <ActivityIndicator color={colors.onInk} /> : <Ionicons name="arrow-forward" size={20} color={colors.onInk} />}
          </Pressable>
        </View>
        {codeError ? <Text variant="small" color={colors.red}>{codeError}</Text> : null}
        <Pressable onPress={() => router.push('/builder/directory')} hitSlop={8}>
          <Text variant="small" color={colors.textMuted}>Or <Text variant="small" weight="semibold" style={{ textDecorationLine: 'underline' }}>browse all systems</Text></Text>
        </Pressable>
      </Card>

      {!user ? (
        <>
          <TileGrid>
            <View style={{ width: '100%' }}>
              <Tile icon="construct-outline" title="Build a rescue system" body="Structure, staff, risks and an AI-read floor plan, shared by QR code." active onPress={() => router.push('/builder/register')} />
            </View>
          </TileGrid>
          <Row gap={space.sm}>
            <Button title="Sign in" onPress={() => router.push('/builder/login')} style={{ flex: 1 }} />
            <Button title="Create account" variant="secondary" onPress={() => router.push('/builder/register')} style={{ flex: 1 }} />
          </Row>
        </>
      ) : (
        <>
          <Row gap={space.sm}>
            <Stat label="Systems" value={systems.length} />
            <Stat label="Active" value={systems.filter((s) => s.status !== 'archived').length} />
          </Row>
          {loading && !systems.length ? <Loading label="Loading systems…" /> : null}
          {error ? <Banner tone="red" icon="alert-circle-outline" title="Could not load systems" body={error} /> : null}
          {!loading && !systems.length && !error ? (
            <Card>
              <EmptyState icon="construct-outline" title="No systems yet" body="Create your first rescue system to get a shareable portal and admin panel." />
            </Card>
          ) : null}
          {systems.length ? (
            <Group>
              {systems.map((s) => (
                <ListItem
                  key={s.id}
                  icon="business-outline"
                  title={s.organization_name}
                  subtitle={[orgLabel(s.organization_type), s.location].filter(Boolean).join(' · ')}
                  onPress={() => router.push({ pathname: '/builder/admin/[id]', params: { id: s.id } })}
                  right={s.admin_id && s.admin_id === user.userID ? <Badge label="Owner" tone="green" /> : undefined}
                />
              ))}
            </Group>
          ) : null}
          <Button title="New system" icon="add" onPress={() => router.push('/builder/create')} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  codeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.bg, borderRadius: radius.pill, padding: 5 },
  codeInput: { flex: 1, height: 46, paddingHorizontal: 14, fontFamily: font.medium, fontSize: 16, letterSpacing: 1, color: colors.text },
  codeGo: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
});
