import * as ImagePicker from 'expo-image-picker';
import DocumentScanner from 'react-native-document-scanner-plugin';

/**
 * Opens the phone's document scanner (Google ML Kit on Android, VisionKit on iPhone). It finds
 * the page edges, straightens the page and can scan several pages. Returns [] if cancelled.
 */
export async function scanPages(): Promise<string[]> {
  const { scannedImages } = await DocumentScanner.scanDocument({ croppedImageQuality: 95 });
  return scannedImages ?? [];
}

/** Plain camera with manual cropping, for phones where the document scanner is unavailable. */
export async function takePhoto(): Promise<string[]> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Allow camera access for Scanner APP in your phone settings, then try again.');
  }
  const result = await ImagePicker.launchCameraAsync({ allowsEditing: true, quality: 1 });
  return result.canceled ? [] : result.assets.map((asset) => asset.uri);
}

export async function pickPhotos(): Promise<string[]> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    orderedSelection: true,
    quality: 1,
  });
  return result.canceled ? [] : result.assets.map((asset) => asset.uri);
}
