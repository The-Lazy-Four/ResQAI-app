import { Ionicons } from '@expo/vector-icons';
import React, { useEffect } from 'react';
import { Modal, StyleSheet, Vibration, View } from 'react-native';
import { useHotel } from '../context/HotelContext';
import { EMERGENCY_META } from '../data/hotelLogic';
import { colors, space, toneColor } from '../theme';
import { Button, Text } from './ui';

/**
 * Full-screen room alert with a siren-style vibration, shown on staff and
 * command screens when a guest reports a non-medical emergency.
 */
export function GuestAlertModal() {
  const { guestAlert, dismissGuestAlert } = useHotel();

  useEffect(() => {
    if (!guestAlert) return;
    Vibration.vibrate([0, 700, 300, 700, 300], true);
    const stop = setTimeout(() => Vibration.cancel(), 30000);
    return () => {
      clearTimeout(stop);
      Vibration.cancel();
    };
  }, [guestAlert]);

  if (!guestAlert) return null;
  const meta = EMERGENCY_META[guestAlert.type];
  const c = toneColor(meta.tone);
  return (
    <Modal transparent animationType="fade" visible onRequestClose={dismissGuestAlert}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={[styles.icon, { backgroundColor: c.bg }]}>
            <Ionicons name={meta.icon} size={36} color={c.fg} />
          </View>
          <Text variant="label" color={c.fg}>Guest emergency</Text>
          <Text variant="display">Room {guestAlert.roomNumber}</Text>
          <Text color={colors.textMuted} center>
            {meta.label} reported by {guestAlert.guestName} · Floor {guestAlert.floor} · {guestAlert.zone} wing
          </Text>
          <Text variant="small" color={colors.textDim}>{new Date(guestAlert.at).toLocaleTimeString()}</Text>
          <Button title="Acknowledge & respond" variant="danger" icon="checkmark" onPress={dismissGuestAlert} style={{ alignSelf: 'stretch' }} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(18,18,18,0.45)', justifyContent: 'center', padding: space.xl },
  sheet: { backgroundColor: colors.surface, borderRadius: 40, padding: 28, alignItems: 'center', gap: space.sm },
  icon: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', marginBottom: space.sm },
});
