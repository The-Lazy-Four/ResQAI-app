import { router } from 'expo-router';
import React, { useState } from 'react';
import { FormScreen } from '../../components/layout';
import { Button, Input, Text } from '../../components/ui';
import { useHotel } from '../../context/HotelContext';
import { api } from '../../lib/api';
import { colors } from '../../theme';

export default function AdminLogin() {
  const { setAdminToken } = useHotel();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!password.trim()) return setError('Please enter your password.');
    setLoading(true);
    setError('');
    try {
      // POST /api/echo-plus/admin-login
      const data = await api<{ success: boolean; token?: string; error?: string }>('/api/echo-plus/admin-login', {
        method: 'POST',
        body: { password: password.trim() },
        auth: false,
        allowError: true,
      });
      if (!data?.success || !data.token) throw new Error(data?.error || 'Invalid password.');
      setAdminToken(data.token);
      router.replace('/hotel/admin');
    } catch (e: any) {
      setError(e.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <FormScreen
      icon="shield-checkmark-outline"
      title="Command center"
      subtitle="Trigger alerts, run drills and coordinate staff across the property."
      footer={<Button title="Sign in" onPress={submit} loading={loading} />}
    >
      <Input label="Admin password" value={password} onChangeText={setPassword} secureTextEntry placeholder="••••••" onSubmitEditing={submit} />
      {error ? <Text variant="small" color={colors.red}>{error}</Text> : null}
    </FormScreen>
  );
}
