import React from 'react';
import { View } from 'react-native';
import { colors, space } from '../theme';
import { Text } from './ui';

/** Renders AI output (light markdown: **bold**, headings, numbered and bulleted lists). */
export function RichText({ text, color = colors.text }: { text: string; color?: string }) {
  const lines = String(text || '').replace(/\r/g, '').split('\n');
  return (
    <View style={{ gap: 6 }}>
      {lines.map((raw, i) => {
        const line = raw.trimEnd();
        if (!line.trim()) return <View key={i} style={{ height: 4 }} />;
        const heading = /^#{1,6}\s+/.test(line);
        const numbered = line.match(/^\s*(\d+)[.)]\s+(.*)$/);
        const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
        if (numbered) {
          return (
            <View key={i} style={{ flexDirection: 'row', gap: space.sm }}>
              <Text weight="semibold" color={colors.textMuted} style={{ minWidth: 18 }}>{numbered[1]}.</Text>
              <Inline text={numbered[2]} color={color} />
            </View>
          );
        }
        if (bullet) {
          return (
            <View key={i} style={{ flexDirection: 'row', gap: space.sm }}>
              <Text color={colors.textMuted}>•</Text>
              <Inline text={bullet[1]} color={color} />
            </View>
          );
        }
        return <Inline key={i} text={line.replace(/^#{1,6}\s+/, '')} color={color} bold={heading} />;
      })}
    </View>
  );
}

function Inline({ text, color, bold }: { text: string; color: string; bold?: boolean }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <Text color={color} weight={bold ? 'semibold' : undefined} style={{ flex: 1 }}>
      {parts.map((p, i) =>
        p.startsWith('**') && p.endsWith('**') ? (
          <Text key={i} weight="semibold" color={color}>{p.slice(2, -2)}</Text>
        ) : (
          p
        ),
      )}
    </Text>
  );
}
