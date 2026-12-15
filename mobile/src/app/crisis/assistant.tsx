import React from 'react';
import { View } from 'react-native';
import { ChatPanel } from '../../components/ChatPanel';
import { useBottomInset } from '../../components/ui';
import { useApp } from '../../context/AppContext';
import { fallbackGuidance } from '../../data/crisis';
import { askAI } from '../../lib/api';
import { colors } from '../../theme';

export default function Assistant() {
  const { lang } = useApp();
  const inset = useBottomInset();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingBottom: inset }}>
      <ChatPanel
        intro="I'm ResQAI. Tell me what is happening and where — I'll give you clear, step-by-step guidance. You can also tap the mic and speak."
        suggestions={['There is smoke in my building', 'Someone collapsed and is not breathing', 'Water is rising on my street', 'I feel unsafe walking home']}
        onSend={async (msg) => {
          try {
            const res = await askAI(`You are ResQAI, an emergency response AI. Be concise and direct. User says: "${msg}"`, lang);
            return res || fallbackGuidance(msg);
          } catch {
            return fallbackGuidance(msg);
          }
        }}
      />
    </View>
  );
}
