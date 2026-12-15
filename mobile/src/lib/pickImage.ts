import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';

export type PickedImage = { uri: string; base64: string; mimeType: string };

/** Pick a floor-plan photo from the library or camera, returned as raw base64. */
export async function pickImage(source: 'library' | 'camera'): Promise<PickedImage | null> {
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], base64: true, quality: 0.6, allowsEditing: false };
  if (source === 'camera') {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Camera access needed', 'Allow camera access to photograph your floor plan.');
      return null;
    }
  }
  const res = source === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
  if (res.canceled || !res.assets?.[0]?.base64) return null;
  const a = res.assets[0];
  return { uri: a.uri, base64: a.base64!, mimeType: a.mimeType || 'image/jpeg' };
}
