import { router } from 'expo-router';
import React, { useState } from 'react';
import { Pressable } from 'react-native';
import { FormScreen } from '../../components/layout';
import { Button, Input, Row, Text } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { api } from '../../lib/api';
import { colors, space } from '../../theme';

export default function Register() {
  const { signIn } = useApp();
  const [form, setForm] = useState({ firstName: '', lastName: '', organization: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    setError('');
    if (!form.email.trim() || !form.password) return setError('Email and password are required.');
    if (form.password.length < 6) return setError('Password must be at least 6 characters.');
    if (form.password !== form.confirm) return setError('Passwords do not match.');
    setLoading(true);
    try {
      const data = await api<{ token: string; user: any }>('/api/auth/register', {
        method: 'POST',
        auth: false,
        body: { email: form.email.trim(), password: form.password, firstName: form.firstName.trim(), lastName: form.lastName.trim(), organization: form.organization.trim() },
      });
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
      icon="person-add-outline"
      title="Create your account"
      subtitle="Build and run a rescue system for your organisation."
      footer={
        <>
          <Button title="Create account" onPress={submit} loading={loading} />
          <Row gap={space.xs} style={{ justifyContent: 'center' }}>
            <Text variant="small" color={colors.textMuted}>Already registered?</Text>
            <Pressable onPress={() => router.replace('/builder/login')} hitSlop={8}>
              <Text variant="small" weight="semibold" style={{ textDecorationLine: 'underline' }}>Sign in</Text>
            </Pressable>
          </Row>
        </>
      }
    >
        <Row gap={space.sm}>
          <Input label="First name" value={form.firstName} onChangeText={set('firstName')} containerStyle={{ flex: 1 }} />
          <Input label="Last name" value={form.lastName} onChangeText={set('lastName')} containerStyle={{ flex: 1 }} />
        </Row>
        <Input label="Organisation" value={form.organization} onChangeText={set('organization')} placeholder="Optional" />
        <Input label="Email" value={form.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
        <Input label="Password" value={form.password} onChangeText={set('password')} secureTextEntry placeholder="At least 6 characters" />
        <Input label="Confirm password" value={form.confirm} onChangeText={set('confirm')} secureTextEntry onSubmitEditing={submit} />
        {error ? <Text variant="small" color={colors.red}>{error}</Text> : null}
    </FormScreen>
  );
}
