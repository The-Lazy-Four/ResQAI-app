import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { Lang, localeFor } from './speech';

/** Speech-to-text, replacing the browser Web Speech API used by the web app. */
export function useVoiceInput(onFinal: (text: string) => void, lang: Lang = 'en') {
  const [listening, setListening] = useState(false);
  const [partial, setPartial] = useState('');
  const finalRef = useRef(onFinal);
  finalRef.current = onFinal;

  useSpeechRecognitionEvent('start', () => setListening(true));
  useSpeechRecognitionEvent('end', () => {
    setListening(false);
    setPartial('');
  });
  useSpeechRecognitionEvent('result', (e) => {
    const t = e.results?.[0]?.transcript ?? '';
    if (e.isFinal) {
      setPartial('');
      if (t.trim()) finalRef.current(t.trim());
    } else setPartial(t);
  });
  useSpeechRecognitionEvent('error', (e) => {
    setListening(false);
    if (e.error !== 'no-speech' && e.error !== 'aborted') {
      Alert.alert('Voice input', e.message || 'Speech recognition is unavailable on this device.');
    }
  });

  const start = useCallback(async () => {
    const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Microphone access needed', 'Allow microphone access to speak to ResQAI.');
      return;
    }
    ExpoSpeechRecognitionModule.start({ lang: localeFor(lang), interimResults: true, continuous: false });
  }, [lang]);

  const stop = useCallback(() => ExpoSpeechRecognitionModule.stop(), []);

  return { listening, partial, start, stop, toggle: listening ? stop : start };
}
