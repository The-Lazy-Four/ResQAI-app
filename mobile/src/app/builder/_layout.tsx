import { Stack } from 'expo-router';
import React from 'react';
import { stackScreenOptions } from '../../navigation';

export default function BuilderLayout() {
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="index" options={{ title: 'Rescue builder' }} />
      <Stack.Screen name="login" options={{ title: 'Sign in' }} />
      <Stack.Screen name="register" options={{ title: 'Create account' }} />
      <Stack.Screen name="forgot" options={{ title: 'Reset password' }} />
      <Stack.Screen name="reset" options={{ title: 'New password' }} />
      <Stack.Screen name="create" options={{ title: 'New rescue system' }} />
      <Stack.Screen name="directory" options={{ title: 'Rescue systems' }} />
      <Stack.Screen name="admin/[id]" options={{ title: 'Admin panel' }} />
      <Stack.Screen name="portal/[code]" options={{ title: 'Emergency portal' }} />
    </Stack>
  );
}
