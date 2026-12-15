import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { FormScreen } from '../../components/layout';
import { Button, Input, Text } from '../../components/ui';
import { api } from '../../lib/api';
import { colors } from '../../theme';

export default function Reset() {
  const params = useLocalSearchParams<{ token?: string }>();
  const [token, setToken] = useState(params.token ?? '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError('');
    if (!token.trim()) return setError('Reset token is missing.');
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    if (password !== confirm) return setError('Passwords do not match.');
    setLoading(true);
    try {
      await api('/api/auth/reset-password', { method: 'POST', body: { token: token.trim(), password }, auth: false });
      setDone(true);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <FormScreen icon="checkmark" title="Password updated" subtitle="You can now sign in with your new password." footer={<Button title="Go to sign in" onPress={() => router.replace('/builder/login')} />}>
        {null}
      </FormScreen>
    );
  }

  return (
    <FormScreen icon="key-outline" title="New password" subtitle="Choose a password with at least 6 characters." footer={<Button title="Update password" onPress={submit} loading={loading} />}>
        {!params.token ? <Input label="Reset token" value={token} onChangeText={setToken} autoCapitalize="none" /> : null}
        <Input label="New password" value={password} onChangeText={setPassword} secureTextEntry placeholder="At least 6 characters" />
        <Input label="Confirm password" value={confirm} onChangeText={setConfirm} secureTextEntry onSubmitEditing={submit} />
        {error ? <Text variant="small" color={colors.red}>{error}</Text> : null}
    </FormScreen>
  );
}
