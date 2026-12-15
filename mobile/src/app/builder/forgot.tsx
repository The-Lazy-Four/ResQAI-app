import { router } from 'expo-router';
import React, { useState } from 'react';
import { FormScreen } from '../../components/layout';
import { Banner, Button, Input, Text } from '../../components/ui';
import { api } from '../../lib/api';
import { colors } from '../../theme';

export default function Forgot() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ message: string; token?: string } | null>(null);

  const submit = async () => {
    if (!email.trim()) return setError('Email is required.');
    setLoading(true);
    setError('');
    try {
      const data = await api<{ message: string; resetLink?: string }>('/api/auth/forgot-password', { method: 'POST', body: { email: email.trim() }, auth: false });
      // The backend returns the reset link directly (no email service); pull the token out of it.
      const token = data.resetLink ? new URL(data.resetLink).searchParams.get('token') ?? undefined : undefined;
      setResult({ message: data.message, token });
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <FormScreen
      icon="lock-open-outline"
      title="Reset password"
      subtitle="Enter the email you registered with. If it exists, you can set a new password right away."
      footer={
        result?.token ? (
          <Button title="Set a new password" onPress={() => router.replace({ pathname: '/builder/reset', params: { token: result.token! } })} />
        ) : (
          <Button title="Continue" onPress={submit} loading={loading} />
        )
      }
    >
      <Input label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" onSubmitEditing={submit} />
      {error ? <Text variant="small" color={colors.red}>{error}</Text> : null}
      {result ? <Banner tone={result.token ? 'green' : 'neutral'} icon="mail-outline" title={result.message} /> : null}
    </FormScreen>
  );
}
