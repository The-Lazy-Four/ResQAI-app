import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { EvacuationMap } from '../../components/EvacuationMap';
import { GuestAlertModal } from '../../components/GuestAlertModal';
import { HeroCard } from '../../components/layout';
import { Badge, Banner, Button, Card, Dot, IconTile, Input, Row, Screen, SectionHeader, Text } from '../../components/ui';
import { useHotel } from '../../context/HotelContext';
import { HOTELS } from '../../data/hotelData';
import { ROLE_TONE, routineTasks, staffTaskForEmergency } from '../../data/hotelLogic';
import { colors, radius, space, toneColor } from '../../theme';

export default function StaffDashboard() {
  const h = useHotel();
  const s = h.staff;
  const [start] = useState(() => Date.now());
  const [elapsed, setElapsed] = useState(0);
  const [notes, setNotes] = useState('');
  const [saved, setSaved] = useState('');
  const key = `echo_staff_notes_${s?.id ?? 'unknown'}`;

  useEffect(() => {
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - start) / 1000)), 1000);
    AsyncStorage.getItem(key).then((v) => v && setNotes(v));
    return () => clearInterval(t);
  }, [key, start]);

  if (!s) {
    return (
      <Screen>
        <Text color={colors.textMuted}>You are not signed in.</Text>
        <Button title="Staff sign-in" onPress={() => router.replace('/hotel/staff-login')} />
      </Screen>
    );
  }

  const hotel = h.hotel ?? HOTELS[0];
  const duty = [Math.floor(elapsed / 3600), Math.floor((elapsed % 3600) / 60), elapsed % 60].map((n) => String(n).padStart(2, '0')).join(':');
  const roleTone = ROLE_TONE[s.role];

  return (
    <Screen>
      <GuestAlertModal />
      <HeroCard>
        <View style={[styles.avatar, { backgroundColor: toneColor(roleTone).bg }]}>
          <Text weight="semibold" color={toneColor(roleTone).fg}>{s.avatar.slice(0, 2)}</Text>
        </View>
        <Text variant="small" color={colors.textMuted}>{s.role[0].toUpperCase() + s.role.slice(1)} · {s.badge}</Text>
        <Text variant="title" center>{s.name}</Text>
        <Text variant="display" style={{ fontVariant: ['tabular-nums'], marginTop: space.sm }}>{duty}</Text>
        <Text variant="small" color={colors.textMuted}>on duty · {s.shift}</Text>
        <View style={styles.zonePill}>
          <Dot color={colors.green} size={7} />
          <Text variant="small" weight="medium">{s.assignedZone}</Text>
        </View>
      </HeroCard>

      {h.emergency ? (
        <Banner tone="red" icon="warning-outline" title={`${h.emergency.type.toUpperCase()} emergency active`} body={`Your task: ${staffTaskForEmergency(s, h.emergency)}. ${h.emergency.description}`} />
      ) : null}

      {h.emergency && h.emergency.floor >= 1 && h.emergency.floor <= hotel.floors ? (
        <>
          <SectionHeader title={`Floor ${h.emergency.floor} evacuation`} />
          <Card style={{ padding: 14 }}>
            <EvacuationMap hotel={hotel} floor={h.emergency.floor} emergency={h.emergency} />
          </Card>
        </>
      ) : null}

      <SectionHeader title="Tasks" />
      <Card style={{ gap: space.md }}>
        {routineTasks(s).map((t) => (
          <Row key={t.title} style={{ alignItems: 'flex-start' }}>
            <IconTile icon={t.icon} tone={t.tone} size={34} />
            <View style={{ flex: 1 }}>
              <Text weight="medium">{t.title}</Text>
              <Text variant="small" color={colors.textMuted}>{t.desc}</Text>
            </View>
            <Badge label={t.status} tone={t.tone} />
          </Row>
        ))}
      </Card>

      <SectionHeader title={`Zones · ${hotel.name}`} />
      <Card style={{ gap: 10 }}>
        {hotel.mapLayout.zones.map((z) => {
          const mine = z === s.assignedZone;
          return (
            <Row key={z}>
              <Dot color={mine ? colors.ink : colors.borderStrong} />
              <Text style={{ flex: 1 }} weight={mine ? 'semibold' : 'regular'} color={mine ? colors.text : colors.textMuted}>
                {z}{mine ? ' · your zone' : ''}
              </Text>
              <Badge label={h.emergency ? 'Alert' : 'Clear'} tone={h.emergency ? 'amber' : 'green'} />
            </Row>
          );
        })}
      </Card>

      <SectionHeader title="Shift notes" />
      <Card>
        <Input value={notes} onChangeText={setNotes} placeholder="Handover notes, incidents, follow-ups…" multiline />
        <Button
          title="Save notes"
          variant="secondary"
          small
          onPress={async () => {
            await AsyncStorage.setItem(key, notes);
            setSaved(`Saved at ${new Date().toLocaleTimeString()}`);
          }}
        />
        {saved ? <Text variant="small" color={colors.green}>{saved}</Text> : null}
      </Card>

      <Row gap={space.sm}>
        <Button title="Team chat" icon="chatbubbles-outline" onPress={() => router.push({ pathname: '/hotel/chat', params: { role: 'staff' } })} style={{ flex: 1 }} />
        <Button
          title="End duty"
          icon="log-out-outline"
          variant="secondary"
          onPress={() => {
            h.setStaff(null);
            router.replace('/hotel');
          }}
          style={{ flex: 1 }}
        />
      </Row>
    </Screen>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginBottom: space.xs },
  zonePill: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: space.md, backgroundColor: colors.bg, borderRadius: radius.pill, paddingHorizontal: 14, height: 34 },
});
