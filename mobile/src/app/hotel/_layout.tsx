import { Stack } from 'expo-router';
import React from 'react';
import { stackScreenOptions } from '../../navigation';

export default function HotelLayout() {
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="index" options={{ title: 'Hotel safety' }} />
      <Stack.Screen name="hotels" options={{ title: 'Choose your hotel' }} />
      <Stack.Screen name="guest-login" options={{ title: 'Guest sign-in' }} />
      <Stack.Screen name="guest" options={{ title: 'My stay' }} />
      <Stack.Screen name="staff-login" options={{ title: 'Staff sign-in' }} />
      <Stack.Screen name="staff" options={{ title: 'Staff duty' }} />
      <Stack.Screen name="admin-login" options={{ title: 'Command sign-in' }} />
      <Stack.Screen name="admin" options={{ title: 'Command center' }} />
      <Stack.Screen name="chat" options={{ title: 'Hotel chat' }} />
      <Stack.Screen name="ai-call" options={{ title: 'Rescue AI call', presentation: 'modal' }} />
    </Stack>
  );
}
