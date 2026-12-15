import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow } from '../theme';
import { Text } from './ui';

type Slot = { x: number; width: number };

/** Floating white pill tab bar. A tinted highlight slides behind the active tab. */
export function FloatingTabBar({ state, descriptors, navigation }: any) {
  const insets = useSafeAreaInsets();
  const [slots, setSlots] = useState<Record<number, Slot>>({});
  const x = useState(() => new Animated.Value(0))[0];
  const w = useState(() => new Animated.Value(0))[0];
  const placed = useRef(false);

  useEffect(() => {
    const s = slots[state.index];
    if (!s) return;
    if (!placed.current) {
      x.setValue(s.x);
      w.setValue(s.width);
      placed.current = true;
      return;
    }
    Animated.parallel([
      Animated.spring(x, { toValue: s.x, useNativeDriver: false, speed: 18, bounciness: 6 }),
      Animated.spring(w, { toValue: s.width, useNativeDriver: false, speed: 18, bounciness: 6 }),
    ]).start();
  }, [state.index, slots, x, w]);

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={styles.bar}>
        {slots[state.index] ? <Animated.View style={[styles.highlight, { left: x, width: w }]} /> : null}
        {state.routes.map((route: any, i: number) => {
          const { options } = descriptors[route.key];
          const focused = state.index === i;
          const label = options.tabBarLabel ?? options.title ?? route.name;
          const color = focused ? colors.text : colors.textDim;
          return (
            <TabItem
              key={route.key}
              focused={focused}
              onLayout={(s) => setSlots((prev) => (prev[i]?.x === s.x && prev[i]?.width === s.width ? prev : { ...prev, [i]: s }))}
              onPress={() => {
                const e = navigation?.emit?.({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (focused || e?.defaultPrevented) return;
                Haptics.selectionAsync().catch(() => {});
                if (navigation?.navigate) navigation.navigate(route.name, route.params);
                else router.navigate((route.name === 'index' ? '/crisis' : `/crisis/${route.name}`) as any);
              }}
            >
              {options.tabBarIcon?.({ focused, color, size: 22 })}
              <Text style={{ fontSize: 11 }} weight={focused ? 'semibold' : 'medium'} color={color}>
                {label}
              </Text>
            </TabItem>
          );
        })}
      </View>
    </View>
  );
}

function TabItem({ focused, onPress, onLayout, children }: { focused: boolean; onPress: () => void; onLayout: (s: Slot) => void; children: React.ReactNode }) {
  const lift = useState(() => new Animated.Value(focused ? 1 : 0))[0];
  useEffect(() => {
    Animated.spring(lift, { toValue: focused ? 1 : 0, useNativeDriver: true, speed: 20, bounciness: 10 }).start();
  }, [focused, lift]);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={focused ? { selected: true } : {}}
      onPress={onPress}
      onLayout={(e) => onLayout({ x: e.nativeEvent.layout.x, width: e.nativeEvent.layout.width })}
      style={styles.item}
    >
      <Animated.View style={{ alignItems: 'center', gap: 2, transform: [{ scale: lift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }] }}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

export function tabIcon(outline: React.ComponentProps<typeof Ionicons>['name'], filled: React.ComponentProps<typeof Ionicons>['name']) {
  function TabIcon({ focused, color }: { focused: boolean; color: any }) {
    return <Ionicons name={focused ? filled : outline} color={color} size={20} />;
  }
  return TabIcon;
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  bar: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: radius.pill, padding: 6, gap: 2, ...shadow, boxShadow: '0px 10px 30px rgba(20,18,14,0.12)' },
  highlight: { position: 'absolute', top: 6, bottom: 6, borderRadius: radius.pill, backgroundColor: colors.surfaceAlt },
  item: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, height: 54, borderRadius: radius.pill, minWidth: 62 },
});
