import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, View } from 'react-native';
import { api } from '../lib/api';
import { colors, space } from '../theme';
import { Badge, Banner, Button, Row, Text } from './ui';

type Box = { x1: number; y1: number; x2: number; y2: number };
type Prediction = { class_name: string; confidence: number; box: Box };
export type Detection = { name: 'fire' | 'smoke'; confidence: number; at: string };

const INTERVAL_MS = 700;

/**
 * Live fire/smoke detection: grabs camera frames and sends them to
 * POST /api/fire-smoke/detect (YOLO service), then draws the returned boxes.
 */
export function FireSmokeDetector({ onDetection }: { onDetection?: (d: Detection) => void }) {
  const [permission, requestPermission] = useCameraPermissions();
  const camRef = useRef<CameraView>(null);
  const [active, setActive] = useState(false);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState('Camera stopped');
  const [error, setError] = useState('');
  const [preds, setPreds] = useState<Prediction[]>([]);
  const [src, setSrc] = useState({ w: 0, h: 0 });
  const [view, setView] = useState({ w: 0, h: 0 });
  const activeRef = useRef(false);
  const lastAlert = useRef(0);
  const onDetRef = useRef(onDetection);
  onDetRef.current = onDetection;

  const loop = useCallback(async () => {
    while (activeRef.current) {
      const started = Date.now();
      try {
        const pic = await camRef.current?.takePictureAsync({ base64: true, quality: 0.45, shutterSound: false });
        if (!pic?.base64 || !activeRef.current) throw new Error('Camera is not ready');
        const data = await api<{ width: number; height: number; predictions: Prediction[] }>('/api/fire-smoke/detect', {
          method: 'POST',
          body: { image_b64: `data:image/jpeg;base64,${pic.base64}` },
          timeoutMs: 15000,
        });
        if (!activeRef.current) break;
        const found = (data.predictions || []).filter((p) => ['fire', 'smoke'].includes(String(p.class_name).toLowerCase()));
        setSrc({ w: Number(data.width) || pic.width, h: Number(data.height) || pic.height });
        setPreds(found);
        setStatus('Connected · scanning');
        setError('');
        if (found.length && Date.now() - lastAlert.current > 5000) {
          lastAlert.current = Date.now();
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          const top = found.sort((a, b) => b.confidence - a.confidence)[0];
          onDetRef.current?.({ name: String(top.class_name).toLowerCase() as 'fire' | 'smoke', confidence: top.confidence, at: new Date().toISOString() });
        }
      } catch (e: any) {
        if (!activeRef.current) break;
        setStatus('Inference unavailable');
        setError(e?.message || 'Detection request failed');
        await new Promise((r) => setTimeout(r, 1500));
      }
      const wait = INTERVAL_MS - (Date.now() - started);
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    }
  }, []);

  useEffect(() => {
    if (active && ready) {
      activeRef.current = true;
      loop();
    }
    return () => {
      activeRef.current = false;
    };
  }, [active, ready, loop]);

  const start = async () => {
    setError('');
    if (!permission?.granted) {
      const res = await requestPermission();
      if (!res.granted) {
        setError('Camera permission was denied. Allow camera access and try again.');
        return;
      }
    }
    setStatus('Starting camera…');
    setActive(true);
  };

  const stop = () => {
    activeRef.current = false;
    setActive(false);
    setReady(false);
    setPreds([]);
    setStatus('Camera stopped');
  };

  // CameraView fills its frame like "cover": map source pixels onto the view.
  const scale = src.w && view.w ? Math.max(view.w / src.w, view.h / src.h) : 0;
  const ox = (view.w - src.w * scale) / 2;
  const oy = (view.h - src.h * scale) / 2;
  const names = Array.from(new Set(preds.map((p) => p.class_name.toLowerCase())));

  return (
    <View style={{ gap: space.md }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row gap={space.sm}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: active ? colors.green : colors.textDim }} />
          <Text variant="small" color={colors.textMuted}>{status}</Text>
        </Row>
        <Row gap={space.sm}>
          {names.map((n) => (
            <Badge key={n} label={`${n} detected`} tone={n === 'fire' ? 'red' : 'blue'} />
          ))}
        </Row>
      </Row>

      <View style={styles.frame} onLayout={(e: LayoutChangeEvent) => setView({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {active ? (
          <CameraView ref={camRef} style={StyleSheet.absoluteFill} facing="back" animateShutter={false} onCameraReady={() => setReady(true)} />
        ) : (
          <View style={styles.placeholder}>
            <Text variant="small" color={colors.textDim} center>
              Point the camera at the area to monitor.{'\n'}Frames are analysed by the ResQAI fire and smoke model.
            </Text>
          </View>
        )}
        {scale > 0 &&
          preds.map((p, i) => {
            const c = p.class_name.toLowerCase() === 'fire' ? colors.red : colors.blue;
            const left = ox + p.box.x1 * scale;
            const top = oy + p.box.y1 * scale;
            return (
              <View key={i} pointerEvents="none" style={[styles.box, { left, top, width: (p.box.x2 - p.box.x1) * scale, height: (p.box.y2 - p.box.y1) * scale, borderColor: c }]}>
                <View style={[styles.tag, { backgroundColor: c }]}>
                  <Text style={{ fontSize: 11 }} weight="bold" color={colors.white}>
                    {p.class_name.toUpperCase()} {(p.confidence * 100).toFixed(0)}%
                  </Text>
                </View>
              </View>
            );
          })}
      </View>

      {error ? <Banner tone="red" icon="alert-circle-outline" title="Detection issue" body={error} /> : null}

      {active ? (
        <Button title="Stop camera" variant="secondary" icon="stop-circle-outline" onPress={stop} />
      ) : (
        <Button title="Start camera" variant="danger" icon="videocam-outline" onPress={start} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { aspectRatio: 3 / 4, overflow: 'hidden', backgroundColor: '#000', borderRadius: 32 },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl },
  box: { position: 'absolute', borderWidth: 2, borderRadius: 4 },
  tag: { position: 'absolute', top: -20, left: -2, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
});
