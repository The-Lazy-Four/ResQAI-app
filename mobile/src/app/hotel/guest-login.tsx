import { router } from 'expo-router';
import React, { useState } from 'react';
import { FormScreen } from '../../components/layout';
import { Button, Input, Screen, Text } from '../../components/ui';
import { useHotel } from '../../context/HotelContext';
import { colors } from '../../theme';

export default function GuestLogin() {
  const { hotel, setGuest } = useHotel();
  const [name, setName] = useState('');
  const [room, setRoom] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  if (!hotel) {
    return (
      <Screen>
        <Text color={colors.textMuted}>No hotel selected.</Text>
        <Button title="Choose a hotel" onPress={() => router.replace('/hotel/hotels')} />
      </Screen>
    );
  }

  const submit = () => {
    setError('');
    if (!name.trim() || !room.trim() || !code.trim()) return setError('Please fill in all fields.');
    const c = code.trim().toLowerCase();
    // Same rule as the web module: the room's secret code, or "guest" as a demo code.
    const found = hotel.rooms.find((r) => r.roomNumber === room.trim() && (r.secretCode.toLowerCase() === c || c === 'guest') && r.status === 'occupied');
    if (!found) return setError('Invalid room or secret code. Please try again.');
    setGuest({ ...found, guestName: name.trim() });
    router.dismissTo('/hotel');
    router.push('/hotel/guest');
  };

  return (
    <FormScreen
      icon="key-outline"
      title={hotel.name}
      subtitle={`${hotel.city}, ${hotel.country}. Your secret code is on your key card.`}
      footer={<Button title="Sign in" onPress={submit} />}
    >
      <Input label="Your name" value={name} onChangeText={setName} placeholder="Full name" />
      <Input label="Room number" value={room} onChangeText={setRoom} placeholder="e.g. 203" keyboardType="number-pad" />
      <Input label="Secret code" value={code} onChangeText={setCode} placeholder="From your key card" autoCapitalize="characters" secureTextEntry onSubmitEditing={submit} />
      {error ? <Text variant="small" color={colors.red}>{error}</Text> : null}
    </FormScreen>
  );
}
