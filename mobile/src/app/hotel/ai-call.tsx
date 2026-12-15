import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { useHotel } from '../../context/HotelContext';
import { askAI } from '../../lib/api';
import { speak, stopSpeaking } from '../../lib/speech';
import { useVoiceInput } from '../../lib/useVoiceInput';
import { colors, space } from '../../theme';

type Turn = { role: 'user' | 'ai'; text: string };

/** Hands-free voice conversation with "Rescue AI" (aicall.js in the web module). */
export default function AiCall() {
  const { lang } = useApp();
  const h = useHotel();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [state, setState] = useState<'speaking' | 'listening' | 'thinking' | 'idle'>('idle');
  const [seconds, setSeconds] = useState(0);
  const ended = useRef(false);
  const turnsRef = useRef<Turn[]>([]);
  turnsRef.current = turns;

  const g = h.guest;
  const e = h.emergency;

  const say = (text: string) => {
    setTurns((t) => [...t, { role: 'ai', text }]);
    setState('speaking');
    speak(text, lang, () => {
      if (ended.current) return;
      setState('idle');
      voice.start();
    });
  };

  const respond = async (userText: string) => {
    setTurns((t) => [...t, { role: 'user', text: userText }]);
    setState('thinking');
    const layout = h.hotel ? `Zones: ${h.hotel.mapLayout.zones.join(', ')}. Exits: ${h.hotel.mapLayout.exits.join(', ')}. Assembly point: ${h.hotel.mapLayout.assemblyPoint}. Never use elevators.` : '';
    const history = turnsRef.current.slice(-5).map((t) => `${t.role === 'ai' ? 'Rescue AI' : 'Guest'}: ${t.text}`).join('\n');
    const prompt = `You are "Rescue AI", a high-performance emergency concierge. SPEED IS CRITICAL. BE EXTREMELY BLUNT AND CONCISE.
Guest: ${g?.guestName || 'Guest'}. Location: Floor ${g?.floor ?? '?'}, Room ${g?.roomNumber ?? '?'} (${g?.zone ?? 'unknown'} wing). Emergency: ${e?.type || 'none reported'}.
${h.guestSteps.length ? `Current guidance steps: ${h.guestSteps.join(', ')}.` : ''}
Architecture: ${layout}
Rules: max 10-15 words per response. Use the map terminology. Guide them to the assembly point. Language: ${lang}.
${history ? `Conversation so far:\n${history}\n` : ''}Guest says: "${userText}"`;
    let reply = '';
    try {
      reply = await askAI(prompt, lang);
    } catch {
      /* fallback below */
    }
    if (ended.current) return;
    say(reply || 'Stay calm. Use the stairs, not the elevator, and head to the assembly point.');
  };

  const voice = useVoiceInput((t) => respond(t), lang);

  useEffect(() => {
    if (voice.listening) setState('listening');
    else setState((s) => (s === 'listening' ? 'idle' : s));
  }, [voice.listening]);

  useEffect(() => {
    const greeting = e
      ? `Rescue AI here. I see a ${e.type} alert. You are on floor ${g?.floor ?? ''}. Tell me where you are right now.`
      : 'Rescue AI here. How can I help you stay safe?';
    say(greeting);
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => {
      ended.current = true;
      clearInterval(t);
      stopSpeaking();
      voice.stop();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const end = () => {
    ended.current = true;
    stopSpeaking();
    voice.stop();
    router.back();
  };

  const label = { speaking: 'Rescue AI is speaking', listening: voice.partial || 'Listening…', thinking: 'Thinking…', idle: 'Tap the mic to speak' }[state];
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['bottom']}>
      <View style={styles.top}>
        <View style={styles.orbRing}>
          <View style={[styles.orb, state === 'listening' && { backgroundColor: colors.red }, state === 'speaking' && { backgroundColor: colors.ink }]}>
            <Ionicons name={state === 'listening' ? 'mic' : 'pulse'} size={40} color={state === 'listening' || state === 'speaking' ? colors.white : colors.text} />
          </View>
        </View>
        <Text variant="title">Rescue AI</Text>
        <Text color={colors.textMuted} style={{ fontVariant: ['tabular-nums'] }}>{mm}:{ss}</Text>
        <Text variant="small" color={colors.textMuted} center numberOfLines={2}>{label}</Text>
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: space.lg, gap: space.sm }}>
        {turns.map((t, i) => (
          <View key={i} style={[styles.turn, t.role === 'user' ? styles.user : null]}>
            <Text variant="small" color={colors.textDim}>{t.role === 'ai' ? 'Rescue AI' : 'You'}</Text>
            <Text>{t.text}</Text>
          </View>
        ))}
      </ScrollView>
      <View style={styles.controls}>
        <Pressable onPress={voice.toggle} style={[styles.ctrl, voice.listening && { backgroundColor: colors.ink }]}>
          <Ionicons name={voice.listening ? 'mic' : 'mic-outline'} size={26} color={voice.listening ? colors.onInk : colors.text} />
        </Pressable>
        <Pressable onPress={end} style={[styles.ctrl, { backgroundColor: colors.red }]}>
          <Ionicons name="call" size={26} color={colors.white} style={{ transform: [{ rotate: '135deg' }] }} />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'center', gap: space.sm, paddingVertical: space.xl, paddingHorizontal: space.xl },
  orbRing: { width: 160, height: 160, borderRadius: 80, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', marginBottom: space.md, boxShadow: '0px 10px 40px rgba(20,18,14,0.08)' },
  orb: { width: 112, height: 112, borderRadius: 56, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  turn: { backgroundColor: colors.surface, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 12, gap: 2, alignSelf: 'flex-start', maxWidth: '90%' },
  user: { alignSelf: 'flex-end', backgroundColor: colors.surfaceAlt, boxShadow: undefined },
  controls: { flexDirection: 'row', justifyContent: 'center', gap: space.xxl, padding: space.xl },
  ctrl: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, boxShadow: '0px 8px 24px rgba(20,18,14,0.10)' },
});
