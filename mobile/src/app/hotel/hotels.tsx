import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { PageHero } from '../../components/layout';
import { EmptyState, Screen, Text } from '../../components/ui';
import { useHotel } from '../../context/HotelContext';
import { HOTELS } from '../../data/hotelData';
import { colors, font, radius, shadow, space } from '../../theme';

export default function Hotels() {
  const { selectHotel } = useHotel();
  const [q, setQ] = useState('');
  const query = q.trim().toLowerCase();
  const list = HOTELS.filter((h) => !query || h.name.toLowerCase().includes(query) || h.city.toLowerCase().includes(query));
  return (
    <Screen>
      <PageHero title="Where are you staying?" />
      <View style={styles.search}>
        <Ionicons name="search" size={18} color={colors.textMuted} />
        <TextInput value={q} onChangeText={setQ} placeholder="Hotel or city" placeholderTextColor={colors.textDim} autoCorrect={false} style={styles.searchInput} />
      </View>
      {list.length ? (
        list.map((h) => (
          <Pressable
            key={h.id}
            onPress={() => {
              selectHotel(h);
              router.push('/hotel/guest-login');
            }}
            style={({ pressed }) => [styles.card, pressed && { transform: [{ scale: 0.99 }] }]}
          >
            <View style={styles.mark}>
              <Text style={{ fontFamily: font.serif, fontSize: 22 }}>{h.name.replace(/^The /, '')[0]}</Text>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text weight="semibold">{h.name}</Text>
              <Text variant="small" color={colors.textMuted}>{h.city}, {h.country}</Text>
              <Text variant="small" color={colors.textDim}>{h.floors} floors · {h.type}</Text>
            </View>
            <Ionicons name="arrow-forward" size={18} color={colors.text} />
          </Pressable>
        ))
      ) : (
        <EmptyState icon="search-outline" title="No hotels match your search" />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, borderRadius: radius.pill, backgroundColor: colors.surface, paddingHorizontal: 18, ...shadow },
  searchInput: { flex: 1, fontFamily: font.regular, fontSize: 15, color: colors.text },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: radius.lg, backgroundColor: colors.surface, ...shadow },
  mark: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', marginRight: space.xs },
});
