import * as Speech from 'expo-speech';

export type Lang = 'en' | 'hi' | 'bn';
const LOCALES: Record<Lang, string> = { en: 'en-US', hi: 'hi-IN', bn: 'bn-IN' };

export function localeFor(lang: Lang) {
  return LOCALES[lang] || 'en-US';
}

/** Strip markdown-ish formatting the AI tends to return before reading it aloud. */
export function cleanForSpeech(text: string) {
  return text
    .replace(/\*\*|__|#+\s|`/g, '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function speak(text: string, lang: Lang = 'en', onDone?: () => void) {
  Speech.stop();
  const clean = cleanForSpeech(text);
  if (!clean) return onDone?.();
  Speech.speak(clean, {
    language: localeFor(lang),
    rate: 0.92,
    pitch: 1.0,
    onDone,
    onStopped: onDone,
    onError: () => onDone?.(),
  });
}

export function stopSpeaking() {
  Speech.stop();
}
