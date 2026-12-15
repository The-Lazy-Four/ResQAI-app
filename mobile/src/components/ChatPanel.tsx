import { Ionicons } from '@expo/vector-icons';
import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, ScrollViewInstance, StyleSheet, TextInput, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { speak, stopSpeaking } from '../lib/speech';
import { useVoiceInput } from '../lib/useVoiceInput';
import { colors, font, space } from '../theme';
import { RichText } from './RichText';
import { Chip, Text } from './ui';

export type ChatMsg = { role: 'user' | 'ai'; text: string; error?: boolean };

export function ChatPanel({
  onSend,
  intro,
  suggestions = [],
  placeholder = 'Describe the situation…',
}: {
  onSend: (message: string) => Promise<string>;
  intro?: string;
  suggestions?: string[];
  placeholder?: string;
}) {
  const { lang } = useApp();
  const [messages, setMessages] = useState<ChatMsg[]>(intro ? [{ role: 'ai', text: intro }] : []);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [readAloud, setReadAloud] = useState(false);
  const scrollRef = useRef<ScrollViewInstance>(null);

  const send = async (raw: string) => {
    const msg = raw.trim();
    if (!msg || busy) return;
    setInput('');
    setMessages((m) => [...m, { role: 'user', text: msg }]);
    setBusy(true);
    try {
      const reply = (await onSend(msg)) || 'No response available right now.';
      setMessages((m) => [...m, { role: 'ai', text: reply }]);
      if (readAloud) speak(reply, lang);
    } catch (e: any) {
      setMessages((m) => [...m, { role: 'ai', text: e?.message || 'Unable to reach the AI assistant.', error: true }]);
    } finally {
      setBusy(false);
    }
  };

  const voice = useVoiceInput((t) => send(t), lang);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: space.lg, gap: space.md }}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        keyboardShouldPersistTaps="handled"
      >
        {messages.map((m, i) => (
          <View key={i} style={[styles.bubble, m.role === 'user' ? styles.user : styles.ai, m.error && { backgroundColor: colors.redSoft }]}>
            {m.role === 'ai' ? <RichText text={m.text} color={m.error ? colors.red : colors.text} /> : <Text color={colors.onInk}>{m.text}</Text>}
          </View>
        ))}
        {busy ? (
          <View style={[styles.bubble, styles.ai]}>
            <Text color={colors.textMuted} variant="small">Thinking…</Text>
          </View>
        ) : null}
        {messages.length <= 1 && suggestions.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm }}>
            {suggestions.map((s) => (
              <Chip key={s} label={s} onPress={() => send(s)} />
            ))}
          </View>
        ) : null}
      </ScrollView>

      {voice.listening ? (
        <View style={styles.listening}>
          <Ionicons name="mic" size={16} color={colors.red} />
          <Text variant="small" color={colors.textMuted} style={{ flex: 1 }} numberOfLines={2}>
            {voice.partial || 'Listening…'}
          </Text>
        </View>
      ) : null}

      <View style={styles.composer}>
        <Pressable
          onPress={() => {
            if (readAloud) stopSpeaking();
            setReadAloud((r) => !r);
          }}
          style={styles.round}
          hitSlop={6}
        >
          <Ionicons name={readAloud ? 'volume-high' : 'volume-mute-outline'} size={20} color={readAloud ? colors.text : colors.textDim} />
        </Pressable>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder={placeholder}
          placeholderTextColor={colors.textDim}
          style={styles.input}
          multiline
          onSubmitEditing={() => send(input)}
        />
        {input.trim() ? (
          <Pressable onPress={() => send(input)} style={[styles.round, { backgroundColor: colors.ink }]}>
            <Ionicons name="arrow-up" size={20} color={colors.onInk} />
          </Pressable>
        ) : (
          <Pressable onPress={voice.toggle} style={[styles.round, voice.listening && { backgroundColor: colors.red }]}>
            <Ionicons name={voice.listening ? 'stop' : 'mic-outline'} size={20} color={voice.listening ? colors.white : colors.text} />
          </Pressable>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  bubble: { maxWidth: '86%', borderRadius: 24, paddingHorizontal: 16, paddingVertical: 12 },
  user: { alignSelf: 'flex-end', backgroundColor: colors.ink, borderBottomRightRadius: 8 },
  ai: { alignSelf: 'flex-start', backgroundColor: colors.surface, borderBottomLeftRadius: 8, boxShadow: '0px 4px 16px rgba(20,18,14,0.05)' },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: space.sm,
    marginHorizontal: 12,
    marginBottom: 10,
    padding: 6,
    borderRadius: 30,
    backgroundColor: colors.surface,
    boxShadow: '0px 8px 28px rgba(20,18,14,0.10)',
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    backgroundColor: 'transparent',
    borderRadius: 22,
    paddingHorizontal: space.sm,
    paddingTop: 12,
    paddingBottom: 12,
    color: colors.text,
    fontFamily: font.regular,
    fontSize: 15,
  },
  round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceAlt },
  listening: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.sm, backgroundColor: colors.redSoft, marginHorizontal: 12, marginBottom: 8, borderRadius: 999 },
});
