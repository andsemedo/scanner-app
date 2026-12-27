import { useRef, useState } from 'react';
import { Alert } from 'react-native';

import type { SheetAction } from '@/components/Sheet';

import { pickPhotos, scanPages, takePhoto, type ScanMode } from './capture';

const describe = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Runs one slow job at a time, with a message on screen and an alert if it fails. */
export function useTask() {
  const [busy, setBusy] = useState<string | null>(null);
  const running = useRef(false);

  async function run(message: string, failure: string, job: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    setBusy(message);
    // Let the message appear before work that blocks the screen.
    await new Promise((resolve) => setTimeout(resolve, 50));
    try {
      await job();
    } catch (error) {
      Alert.alert(failure, describe(error));
    } finally {
      running.current = false;
      setBusy(null);
    }
  }

  return { busy, run };
}

type Run = ReturnType<typeof useTask>['run'];

/** The ways to get pages in. `onImages` receives at least one image. */
export function captureActions(run: Run, onImages: (uris: string[]) => Promise<void>) {
  const capture = (failure: string, source: () => Promise<string[]>) =>
    run('Saving pages…', failure, async () => {
      const uris = await source();
      if (uris.length) await onImages(uris);
    });

  const camera = () => capture('Could not take the photo', takePhoto);
  const photos = () => capture('Could not import the photos', pickPhotos);
  const scan = (mode: ScanMode) =>
    run('Saving pages…', 'Could not save the scan', async () => {
      let uris: string[];
      try {
        uris = await scanPages(mode);
      } catch (error) {
        Alert.alert('The document scanner did not open', describe(error), [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Use plain camera', onPress: camera },
        ]);
        return;
      }
      if (uris.length) await onImages(uris);
    });

  const scanChoices: SheetAction[] = [
    { label: 'Single page', hint: 'Scan one page and finish', onPress: () => scan('single') },
    {
      label: 'Batch',
      hint: 'Scan several pages into one document',
      onPress: () => scan('batch'),
    },
  ];

  return { scanChoices, photos };
}
