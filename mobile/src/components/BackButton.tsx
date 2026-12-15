import { router } from 'expo-router';
import React from 'react';
import { IconButton, IconName } from './ui';

export function BackButton({ icon = 'chevron-back' }: { icon?: IconName }) {
  return (
    <IconButton
      icon={icon}
      size={20}
      style={{ width: 40, height: 40, marginRight: 8, boxShadow: undefined, borderWidth: 1, borderColor: '#E4E1DA' }}
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
    />
  );
}
