import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { Hotel, Scenario } from '../data/hotelData';
import { colors, radius, space } from '../theme';
import { Dot, Row, Text } from './ui';

const typeColor = (t?: string) => ({ fire: colors.red, medical: colors.green, earthquake: colors.amber, suspicious: colors.violet }[t || ''] || colors.blue);

function isAffected(e: Scenario | null, floor: number, zone?: string) {
  if (!e) return false;
  if (e.zone === 'all' || e.roomNumber === 'All') return true;
  return e.floor === floor && (!zone || e.zone === zone || e.zone === 'lobby' || e.zone === 'corridor');
}

/** Schematic of one floor: west wing, corridor, east wing and exits. */
export function FloorMap({ hotel, floor, emergency, highlightRoom }: { hotel: Hotel; floor: number; emergency: Scenario | null; highlightRoom?: string }) {
  const rooms = hotel.rooms.filter((r) => r.floor === floor);
  const west = rooms.filter((r) => r.zone === 'west');
  const east = rooms.filter((r) => r.zone !== 'west');
  const danger = emergency ? typeColor(emergency.type) : null;
  const wing = (label: string, list: typeof rooms, zone: string) => (
    <View style={[styles.wing, isAffected(emergency, floor, zone) && { backgroundColor: danger + '1A' }]}>
      <Text variant="small" weight="medium" color={colors.textMuted}>{label}</Text>
      <View style={styles.rooms}>
        {list.length ? (
          list.map((r) => {
            const mine = r.roomNumber === highlightRoom;
            const source = emergency?.roomNumber === r.roomNumber;
            return (
              <View
                key={r.roomNumber}
                style={[
                  styles.room,
                  r.status === 'vacant' && { opacity: 0.45 },
                  source && { backgroundColor: danger! },
                  mine && { backgroundColor: colors.ink },
                ]}
              >
                <Text style={{ fontSize: 11 }} weight={mine ? 'bold' : 'medium'} color={source || mine ? colors.white : colors.text}>
                  {r.roomNumber}
                </Text>
              </View>
            );
          })
        ) : (
          <Text variant="small" color={colors.textDim}>—</Text>
        )}
      </View>
    </View>
  );

  return (
    <View style={{ gap: space.sm }}>
      <View style={styles.plan}>
        {wing('West wing', west, 'west')}
        <View style={styles.corridor}>
          <Text style={styles.vertical} color={colors.textDim}>CORRIDOR</Text>
        </View>
        {wing('East wing', east, 'east')}
      </View>
      <Row wrap gap={space.sm}>
        {hotel.mapLayout.exits.map((e) => (
          <View key={e} style={styles.exit}>
            <Dot color={colors.green} size={6} />
            <Text variant="small" color={colors.textMuted}>{e}</Text>
          </View>
        ))}
      </Row>
      <Text variant="small" color={colors.textDim}>Assembly point: {hotel.mapLayout.assemblyPoint}</Text>
    </View>
  );
}

/** Whole-building overview for the command dashboard: one row per floor. */
export function BuildingMap({ hotel, emergency, guestRoom }: { hotel: Hotel; emergency: Scenario | null; guestRoom?: string }) {
  const floors = Array.from({ length: hotel.floors }, (_, i) => hotel.floors - i);
  const danger = emergency ? typeColor(emergency.type) : colors.red;
  return (
    <View style={{ gap: 4 }}>
      {floors.map((f) => {
        const affected = isAffected(emergency, f);
        const rooms = hotel.rooms.filter((r) => r.floor === f);
        return (
          <View key={f} style={[styles.floorRow, affected && { backgroundColor: danger + '1A' }]}>
            <Text variant="mono" style={{ width: 28 }}>F{f}</Text>
            <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
              {rooms.map((r) => {
                const source = emergency?.roomNumber === r.roomNumber;
                const mine = r.roomNumber === guestRoom;
                return (
                  <View
                    key={r.roomNumber}
                    style={[
                      styles.cell,
                      { backgroundColor: r.status === 'occupied' ? colors.surfaceAlt : 'transparent' },
                      source && { backgroundColor: danger },
                      mine && { backgroundColor: colors.ink },
                    ]}
                  />
                );
              })}
            </View>
            {affected ? <Text variant="small" weight="semibold" color={danger}>{emergency?.type.toUpperCase()}</Text> : null}
          </View>
        );
      })}
      <Row gap={space.md} style={{ marginTop: space.xs }}>
        <Row gap={4}><View style={[styles.cell, { backgroundColor: colors.surfaceAlt }]} /><Text variant="small" color={colors.textDim}>Occupied</Text></Row>
        <Row gap={4}><View style={[styles.cell, { backgroundColor: colors.ink }]} /><Text variant="small" color={colors.textDim}>Signed-in guest</Text></Row>
        <Row gap={4}><View style={[styles.cell, { backgroundColor: danger }]} /><Text variant="small" color={colors.textDim}>Source</Text></Row>
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({
  plan: { flexDirection: 'row', gap: space.sm, minHeight: 130 },
  wing: { flex: 1, borderRadius: radius.md, padding: 10, gap: space.sm, backgroundColor: colors.bg },
  rooms: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  room: { minWidth: 46, paddingVertical: 9, alignItems: 'center', borderRadius: 12, backgroundColor: colors.surface },
  corridor: { width: 26, borderRadius: 13, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' },
  vertical: { fontSize: 9, letterSpacing: 2, transform: [{ rotate: '-90deg' }], width: 120, textAlign: 'center' },
  exit: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: colors.greenSoft },
  floorRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, padding: 10, borderRadius: radius.sm, backgroundColor: colors.bg },
  cell: { width: 14, height: 14, borderRadius: 7, backgroundColor: colors.surface },
});
