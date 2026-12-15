import { Linking } from 'react-native';

export function openDirections(z: { lat: number; lng: number }) {
  Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${z.lat},${z.lng}`);
}

export function call(number: string) {
  Linking.openURL(`tel:${number.replace(/\s+/g, '')}`);
}
