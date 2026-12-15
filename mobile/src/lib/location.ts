import * as Location from 'expo-location';

export type Coords = { latitude: number; longitude: number; live: boolean };

// Same fallback the web portal uses when geolocation is unavailable (Kolkata).
export const FALLBACK_COORDS: Coords = { latitude: 22.5726, longitude: 88.3639, live: false };

export async function getCoords(): Promise<Coords> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return FALLBACK_COORDS;
    const last = await Location.getLastKnownPositionAsync({ maxAge: 30000 });
    const pos =
      last ??
      (await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
        new Promise<null>((r) => setTimeout(() => r(null), 8000)),
      ]));
    if (!pos) return FALLBACK_COORDS;
    return { latitude: pos.coords.latitude, longitude: pos.coords.longitude, live: true };
  } catch {
    return FALLBACK_COORDS;
  }
}

export function formatCoords(c: { latitude: number; longitude: number }) {
  return `${c.latitude.toFixed(4)}, ${c.longitude.toFixed(4)}`;
}

export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
