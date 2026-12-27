import * as ImagePicker from 'expo-image-picker';
import DocumentScanner from 'react-native-document-scanner-plugin';

export type ScanMode = 'single' | 'batch';

/**
 * Opens the phone's document scanner (Google ML Kit on Android, VisionKit on iPhone). It finds
 * the page edges and straightens the page. Returns [] if cancelled.
 *
 * Single mode stops after one page on Android. VisionKit has no page limit, so on iPhone the
 * person can still scan more, and every page they scan is kept.
 */
export async function scanPages(mode: ScanMode): Promise<string[]> {
  const { scannedImages } = await DocumentScanner.scanDocument({
    croppedImageQuality: 95,
    ...(mode === 'single' && { maxNumDocuments: 1 }),
  });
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
