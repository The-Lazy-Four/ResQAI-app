import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import { InstrumentSerif_400Regular, InstrumentSerif_400Regular_Italic } from '@expo-google-fonts/instrument-serif';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import React, { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from '../context/AppContext';
import { HotelProvider } from '../context/HotelContext';
import { stackScreenOptions } from '../navigation';
import { BackButton } from '../components/BackButton';
import { colors } from '../theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

const navTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: colors.bg, card: colors.bg, text: colors.text, border: colors.border, primary: colors.text },
};
SystemUI.setBackgroundColorAsync(colors.bg).catch(() => {});

function Root() {
  const { ready } = useApp();
  const [fontsLoaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, InstrumentSerif_400Regular, InstrumentSerif_400Regular_Italic });
  const done = ready && fontsLoaded;

  useEffect(() => {
    if (done) SplashScreen.hideAsync().catch(() => {});
  }, [done]);

  if (!done) return null;

  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="crisis" options={{ headerShown: false }} />
      <Stack.Screen name="hotel" options={{ headerShown: false }} />
      <Stack.Screen name="builder" options={{ headerShown: false }} />
      <Stack.Screen name="console" options={{ title: 'Data console' }} />
      <Stack.Screen name="settings" options={{ title: 'Settings', presentation: 'modal', headerLeft: () => <BackButton icon="close" /> }} />
      <Stack.Screen name="about" options={{ title: 'About' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <HotelProvider>
          <ThemeProvider value={navTheme}>
            <StatusBar style="dark" />
            <Root />
          </ThemeProvider>
        </HotelProvider>
      </AppProvider>
    </SafeAreaProvider>
  );
}
