import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';
import { PageHero, Tile, TileGrid } from '../../components/layout';
import { Badge, Banner, Screen, Text } from '../../components/ui';
import { useHotel } from '../../context/HotelContext';
import { colors } from '../../theme';

export default function HotelHome() {
  const h = useHotel();
  return (
    <Screen>
      <PageHero title="Safe stays, together" subtitle="Personal evacuation guidance for guests, tasks for staff and one command center." />

      {h.emergency ? (
        <Banner tone="red" icon="warning-outline" title={`${h.emergency.type[0].toUpperCase()}${h.emergency.type.slice(1)} emergency active`} body={h.emergency.description} />
      ) : null}

      <TileGrid>
        <View style={{ width: '100%' }}>
          <Tile
            icon="person-outline"
            title={h.guest ? `Room ${h.guest.roomNumber}` : 'I’m a guest'}
            body={h.guest ? `Signed in at ${h.hotel?.name}` : 'Room number and secret code'}
            active
            badge={h.guest ? <Badge label="Signed in" tone="green" /> : undefined}
            onPress={() => router.push(h.guest ? '/hotel/guest' : '/hotel/hotels')}
          />
        </View>
        <Tile
          icon="id-card-outline"
          title={h.staff ? h.staff.name.split(' ').slice(-1)[0] : 'Staff'}
          body={h.staff ? 'On duty' : 'Staff pass'}
          onPress={() => router.push(h.staff ? '/hotel/staff' : '/hotel/staff-login')}
        />
        <Tile
          icon="shield-checkmark-outline"
          title="Command"
          body={h.adminToken ? 'Signed in' : 'Administrators'}
          onPress={() => router.push(h.adminToken ? '/hotel/admin' : '/hotel/admin-login')}
        />
      </TileGrid>

      <Text variant="small" color={colors.textMuted} center style={{ paddingHorizontal: 12 }}>
        All three views share one live session on this device. An emergency started in one appears in the others straight away.
      </Text>
    </Screen>
  );
}
