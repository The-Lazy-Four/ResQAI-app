import React from 'react';
import { BackButton } from './components/BackButton';
import { colors, font } from './theme';

export const stackScreenOptions = {
  headerStyle: { backgroundColor: colors.bg },
  headerTintColor: colors.text,
  headerTitleStyle: { fontFamily: font.semibold, fontSize: 16 },
  headerTitleAlign: 'center' as const,
  headerShadowVisible: false,
  headerBackVisible: false,
  headerLeft: () => React.createElement(BackButton),
  contentStyle: { backgroundColor: colors.bg },
  animation: 'ios_from_right' as const,
  animationDuration: 280,
  gestureEnabled: true,
};
