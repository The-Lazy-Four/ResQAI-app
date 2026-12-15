import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, ScrollViewInstance, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Chip, EmptyState, Row, Text } from '../../components/ui';
import { ChatMessage, useHotel } from '../../context/HotelContext';
import { colors, font, space } from '../../theme';

const ROLE_COLOR = { guest: colors.blue, admin: colors.red, staff: colors.green, system: colors.textDim };

/** Shared guest / staff / command chat (chat.js in the web module). */
export default function HotelChat() {
  const { role: roleParam } = useLocalSearchParams<{ role?: string }>();
  const role = (roleParam === 'admin' || roleParam === 'staff' ? roleParam : 'guest') as ChatMessage['role'];
  const h = useHotel();
  const [text, setText] = useState('');
  const [target, setTarget] = useState<ChatMessage['target']>(role === 'guest' ? 'admin' : 'all');
  const ref = useRef<ScrollViewInstance>(null);

  const from = role === 'guest' ? `Room ${h.guest?.roomNumber ?? '—'}` : role === 'admin' ? 'Command' : h.staff?.name ?? 'Staff';

  // Admin sees everything; staff sees broadcasts and staff-targeted; guests see broadcasts and their own.
  const visible = h.chat.filter((m) => {
    if (role === 'admin') return true;
    if (m.target === 'all') return true;
    if (role === 'staff') return m.target === 'staff' || m.role === 'staff';
    return m.role === 'guest' && m.from === from;
  });

  const send = () => {
    const t = text.trim();
    if (!t) return;
    h.sendChat({ role, from, text: t, target });
    setText('');
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={ref} style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: space.lg, gap: space.md }} onContentSizeChange={() => ref.current?.scrollToEnd({ animated: true })}>
          {!visible.length ? <EmptyState icon="chatbubbles-outline" title="No messages yet" body="Messages between guests, staff and the command center appear here." /> : null}
          {visible.map((m) => {
            const mine = m.role === role && m.from === from;
            return (
              <View key={m.id} style={[styles.bubble, mine ? styles.mine : null]}>
                <Row gap={6}>
                  <Text variant="small" weight="semibold" color={ROLE_COLOR[m.role]}>{m.from}</Text>
                  <Text variant="small" color={colors.textDim}>→ {m.target === 'all' ? 'Everyone' : m.target === 'admin' ? 'Command' : 'Staff'}</Text>
                </Row>
                <Text>{m.text}</Text>
                <Text variant="small" color={colors.textDim}>{new Date(m.ts).toLocaleTimeString()}</Text>
              </View>
            );
          })}
        </ScrollView>
        <Row gap={space.sm} style={{ paddingHorizontal: 20, paddingTop: space.sm }}>
          <Text variant="small" color={colors.textDim}>To</Text>
          {(['all', 'admin', 'staff'] as const).map((t) => (
            <Chip key={t} label={t === 'all' ? 'Everyone' : t === 'admin' ? 'Command' : 'Staff'} active={target === t} onPress={() => setTarget(t)} />
          ))}
        </Row>
        <View style={styles.composer}>
          <TextInput value={text} onChangeText={setText} placeholder="Type a message" placeholderTextColor={colors.textDim} style={styles.input} onSubmitEditing={send} />
          <Pressable onPress={send} style={styles.send}>
            <Ionicons name="arrow-up" size={20} color={colors.onInk} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  bubble: { backgroundColor: colors.surface, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 12, gap: 4, alignSelf: 'flex-start', maxWidth: '88%' },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.surfaceAlt },
  composer: { flexDirection: 'row', gap: space.sm, margin: 12, padding: 6, borderRadius: 30, backgroundColor: colors.surface, boxShadow: '0px 8px 28px rgba(20,18,14,0.10)' },
  input: { flex: 1, height: 44, paddingHorizontal: space.md, color: colors.text, fontFamily: font.regular, fontSize: 15 },
  send: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
});
