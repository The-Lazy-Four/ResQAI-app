import { useIsFocused } from 'expo-router';
import React, { useState } from 'react';
import { View } from 'react-native';
import { Detection, FireSmokeDetector } from '../../components/FireSmokeDetector';
import { Badge, Card, Row, Screen, SectionHeader, Text } from '../../components/ui';
import { colors } from '../../theme';

export default function Detect() {
  const focused = useIsFocused();
  const [log, setLog] = useState<Detection[]>([]);
  return (
    <Screen>
      <Text color={colors.textMuted}>
        Live camera frames are analysed by the YOLO fire and smoke model on the ResQAI server. Detected regions are outlined in real time.
      </Text>
      {/* Unmount the camera when the tab is not visible. */}
      {focused ? <FireSmokeDetector onDetection={(d) => setLog((l) => [d, ...l].slice(0, 20))} /> : <View style={{ height: 200 }} />}
      {log.length ? (
        <>
          <SectionHeader title="Detection log" />
          <Card style={{ gap: 10 }}>
            {log.map((d, i) => (
              <Row key={i} style={{ justifyContent: 'space-between' }}>
                <Badge label={d.name} tone={d.name === 'fire' ? 'red' : 'blue'} />
                <Text variant="small" color={colors.textMuted}>{(d.confidence * 100).toFixed(0)}% · {new Date(d.at).toLocaleTimeString()}</Text>
              </Row>
            ))}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
