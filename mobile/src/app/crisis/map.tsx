import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { LeafletMap, MapCircle, MapMarker } from '../../components/LeafletMap';
import { Badge, Banner, Button, Card, Chip, ListItem, Loading, Row, Screen, SectionHeader, Text } from '../../components/ui';
import { SafeZone, useCrisis } from '../../context/CrisisContext';
import { openDirections } from '../../lib/links';
import { distanceKm, formatCoords } from '../../lib/location';
import { colors, space } from '../../theme';

const CATEGORIES = [
  { key: 'all', label: 'All' },
  { key: 'hospital', label: 'Hospitals' },
  { key: 'police', label: 'Police' },
  { key: 'shelter', label: 'Shelters' },
  { key: 'open_ground', label: 'Open ground' },
  { key: 'elevated_area', label: 'High ground' },
];

const ZONE_ICON: Record<string, any> = {
  hospital: 'medkit-outline',
  police: 'shield-outline',
  shelter: 'home-outline',
  open_ground: 'leaf-outline',
  elevated_area: 'trending-up-outline',
};

function radiusFor(sev: string) {
  const s = sev.toLowerCase();
  return s === 'critical' || s === 'high' ? 40000 : s === 'medium' ? 25000 : 12000;
}

export default function SafetyMap() {
  const c = useCrisis();
  const [category, setCategory] = useState('all');
  const [selected, setSelected] = useState<SafeZone | null>(null);
  const { latitude, longitude } = c.coords;

  const nearbyHazards = c.alerts.filter(
    (a) => Number.isFinite(a.lat) && Number.isFinite(a.lng) && !a.local && distanceKm(latitude, longitude, a.lat!, a.lng!) < 300,
  );
  const target = selected ?? c.safeZones[0] ?? null;

  const markers: MapMarker[] = [
    ...c.safeZones.slice(0, 8).map((z) => ({ lat: z.lat, lng: z.lng, color: z === target ? colors.green : '#6CE9A6', label: z.name })),
    ...nearbyHazards.map((a) => ({ lat: a.lat!, lng: a.lng!, color: colors.red, label: a.title })),
    { lat: latitude, lng: longitude, color: colors.blue, label: 'You', pulse: true },
  ];
  const circles: MapCircle[] = nearbyHazards.map((a) => ({ lat: a.lat!, lng: a.lng!, radius: radiusFor(a.severity || ''), color: colors.red }));

  return (
    <Screen onRefresh={c.refresh}>
      <LeafletMap
        center={{ lat: latitude, lng: longitude }}
        markers={markers}
        circles={circles}
        lines={target ? [{ points: [[latitude, longitude], [target.lat, target.lng]], color: colors.green, dashed: true }] : []}
        style={{ height: 320 }}
      />
      <Row style={{ justifyContent: 'space-between' }}>
        <Text variant="small" color={colors.textMuted}>
          {c.coords.live ? `You · ${formatCoords(c.coords)}` : 'Location unavailable — showing an approximate position'}
        </Text>
        {nearbyHazards.length ? <Badge label={`${nearbyHazards.length} hazards`} tone="red" /> : null}
      </Row>

      {target ? (
        <Card tone="green">
          <Text variant="label">Nearest safe zone</Text>
          <Text variant="h3">{target.name}</Text>
          <Text variant="small" color={colors.textMuted}>
            {[target.type?.replace('_', ' '), target.distance, target.address].filter(Boolean).join(' · ')}
          </Text>
          <Button title="Navigate" icon="navigate" onPress={() => openDirections(target)} />
        </Card>
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        {CATEGORIES.map((k) => (
          <Chip
            key={k.key}
            label={k.label}
            active={category === k.key}
            onPress={() => {
              setCategory(k.key);
              setSelected(null);
              c.loadSafeZones(k.key);
            }}
          />
        ))}
      </ScrollView>

      <SectionHeader title="Safe places nearby" />
      {c.zonesLoading ? <Loading label="Searching OpenStreetMap…" /> : null}
      {!c.zonesLoading && c.safeZoneAdvice ? <Banner tone="amber" icon="information-circle-outline" title="No verified safe zone" body={c.safeZoneAdvice} /> : null}
      {!c.zonesLoading && c.safeZones.length ? (
        <Card style={{ gap: 0, paddingVertical: space.sm }}>
          {c.safeZones.map((z, i) => (
            <View key={`${z.lat}-${z.lng}-${i}`}>
              <ListItem
                icon={ZONE_ICON[z.type || ''] || 'location-outline'}
                tone={z === target ? 'green' : 'neutral'}
                title={z.name}
                subtitle={[z.type?.replace('_', ' '), z.distance].filter(Boolean).join(' · ')}
                onPress={() => setSelected(z)}
                right={<Button title="Go" small variant="secondary" onPress={() => openDirections(z)} />}
              />
            </View>
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}
