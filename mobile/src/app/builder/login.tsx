import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable } from 'react-native';
import { FormScreen } from '../../components/layout';
import { Button, Input, Row, Text } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { api } from '../../lib/api';
import { colors, space } from '../../theme';

export default function Login() {
  const { signIn } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!email.trim() || !password) return setError('Email and password are required.');
    setLoading(true);
    setError('');
    try {
      const data = await api<{ token: string; user: any }>('/api/auth/login', { method: 'POST', body: { email: email.trim(), password }, auth: false });
      await signIn(data.token, data.user);
      router.replace('/builder');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <FormScreen
      icon="construct-outline"
      title="Welcome back"
      subtitle="Sign in to manage your rescue systems."
      footer={
        <>
          <Button title="Sign in" onPress={submit} loading={loading} />
          <Row gap={space.xs} style={{ justifyContent: 'center' }}>
            <Text variant="small" color={colors.textMuted}>New to ResQAI?</Text>
            <Pressable onPress={() => router.replace('/builder/register')} hitSlop={8}>
              <Text variant="small" weight="semibold" style={{ textDecorationLine: 'underline' }}>Create an account</Text>
            </Pressable>
          </Row>
        </>
      }
    >
        <Input label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="you@organisation.org" />
        <Input label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" placeholder="••••••" onSubmitEditing={submit} />
        {error ? <Text variant="small" color={colors.red}>{error}</Text> : null}
        <Pressable onPress={() => router.push('/builder/forgot')} hitSlop={8} style={{ alignSelf: 'flex-end' }}>
          <Text variant="small" color={colors.textMuted}>Forgot password?</Text>
        </Pressable>
    </FormScreen>
  );
}
