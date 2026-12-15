import { router, Tabs } from 'expo-router';
import React from 'react';
import { FloatingTabBar, tabIcon } from '../../components/FloatingTabBar';
import { BottomInsetContext, IconButton } from '../../components/ui';
import { CrisisProvider } from '../../context/CrisisContext';
import { colors, font } from '../../theme';

export default function CrisisLayout() {
  return (
    <CrisisProvider>
      <BottomInsetContext.Provider value={92}>
        <Tabs
          tabBar={(p) => <FloatingTabBar {...p} />}
          screenOptions={{
            headerStyle: { backgroundColor: colors.bg },
            headerTintColor: colors.text,
            headerTitleStyle: { fontFamily: font.semibold, fontSize: 16 },
            headerTitleAlign: 'center',
            headerShadowVisible: false,
            headerLeft: () => (
              <IconButton icon="chevron-back" style={{ marginLeft: 16 }} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
            ),
            sceneStyle: { backgroundColor: colors.bg },
            animation: 'shift',
          }}
        >
          <Tabs.Screen name="index" options={{ headerShown: false, tabBarLabel: 'Now', tabBarIcon: tabIcon('pulse-outline', 'pulse') }} />
          <Tabs.Screen name="map" options={{ title: 'Safe places', tabBarLabel: 'Map', tabBarIcon: tabIcon('map-outline', 'map') }} />
          <Tabs.Screen name="assistant" options={{ title: 'Assistant', tabBarLabel: 'Ask', tabBarIcon: tabIcon('chatbubble-outline', 'chatbubble') }} />
          <Tabs.Screen name="detect" options={{ title: 'Fire & smoke', tabBarLabel: 'Detect', tabBarIcon: tabIcon('scan-outline', 'scan') }} />
          <Tabs.Screen name="ops" options={{ title: 'Operations', tabBarLabel: 'Ops', tabBarIcon: tabIcon('radio-outline', 'radio') }} />
        </Tabs>
      </BottomInsetContext.Provider>
    </CrisisProvider>
  );
}
