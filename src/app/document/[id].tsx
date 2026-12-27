import { Image } from 'expo-image';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BusyOverlay } from '@/components/BusyOverlay';
import { Button } from '@/components/Button';
import { LookPicker } from '@/components/LookPicker';
import { RenameDialog } from '@/components/RenameDialog';
import { Sheet, type SheetAction } from '@/components/Sheet';
import type { Look, Page, ScannedDocument } from '@/lib/documents';
import { saveImages, savePdf, shareImage, sharePdf } from '@/lib/export';
import {
  addPages,
  deletePage,
  movePage,
  pageFile,
  renameDocument,
  rotatePage,
  setLook,
  useDocuments,
} from '@/lib/library';
import { colors } from '@/lib/theme';
import { captureActions, useTask } from '@/lib/useTask';

export default function DocumentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const doc = useDocuments().find((other) => other.id === id);
  if (!doc) return <Text style={styles.missing}>This document was deleted.</Text>;
  return <DocumentView doc={doc} />;
}

function DocumentView({ doc }: { doc: ScannedDocument }) {
  const insets = useSafeAreaInsets();
  const [sheet, setSheet] = useState<{ title: string; actions: SheetAction[] } | null>(null);
  const [renaming, setRenaming] = useState(false);
  const { busy, run } = useTask();
  const { scan, photos } = captureActions(run, (uris) => addPages(doc.id, uris));
  const count = doc.pages.length;
  const imageWord = count === 1 ? 'image' : 'images';

  const changeLook = (pages: Page[], look: Look) =>
    run('Changing the look…', 'Could not change the look', () => setLook(doc.id, pages, look));

  const openAddSheet = () =>
    setSheet({
      title: 'Add pages',
      actions: [
        { label: 'Scan with camera', onPress: scan },
        { label: 'Import photos', onPress: photos },
      ],
    });

  const openSaveSheet = () => {
    const actions: SheetAction[] = [];
    const share = () => run('Creating PDF…', 'Could not share the PDF', () => sharePdf(doc));
    if (Platform.OS === 'ios') {
      actions.push({
        label: 'Save or share PDF',
        hint: 'Pick Save to Files to keep it on your phone',
        onPress: share,
      });
    } else {
      actions.push(
        {
          label: 'Save PDF',
          hint: 'Choose a folder on your phone',
          onPress: () =>
            run('Creating PDF…', 'Could not save the PDF', async () => {
              if (await savePdf(doc)) Alert.alert('PDF saved');
            }),
        },
        { label: 'Share PDF', hint: 'Send it with email, WhatsApp or another app', onPress: share }
      );
    }
    actions.push({
      label: `Save as ${imageWord}`,
      hint: 'One JPEG per page in your photo gallery',
      onPress: () =>
        run(`Saving ${imageWord}…`, `Could not save the ${imageWord}`, async () => {
          await saveImages(doc);
          Alert.alert(count === 1 ? 'Image saved' : 'Images saved');
        }),
    });
    setSheet({ title: 'Save or share', actions });
  };

  const openPageSheet = (index: number) => {
    const page = doc.pages[index];
    const actions: SheetAction[] = [
      {
        label: 'Rotate',
        onPress: () =>
          run('Rotating…', 'Could not rotate the page', () => rotatePage(doc.id, page)),
      },
      {
        label: 'Share as image',
        onPress: () => run('Preparing…', 'Could not share the image', () => shareImage(doc, index)),
      },
    ];
    if (count > 1 && doc.pages.some((other) => other.look !== page.look)) {
      actions.push({
        label: 'Use this look on all pages',
        onPress: () => changeLook(doc.pages, page.look),
      });
    }
    if (index > 0) {
      actions.push({ label: 'Move earlier', onPress: () => movePage(doc.id, page, -1) });
    }
    if (index < count - 1) {
      actions.push({ label: 'Move later', onPress: () => movePage(doc.id, page, 1) });
    }
    actions.push({
      label: 'Delete page',
      danger: true,
      onPress: () =>
        Alert.alert(`Delete page ${index + 1}?`, undefined, [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: () => deletePage(doc.id, page) },
        ]),
    });
    setSheet({ title: `Page ${index + 1}`, actions });
  };

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: doc.name }} />
      <FlatList
        data={doc.pages}
        keyExtractor={(page) => page.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <Pressable
            accessibilityRole="button"
            onPress={() => setRenaming(true)}
            style={styles.rename}>
            <Text style={styles.link}>Rename document</Text>
          </Pressable>
        }
        ListEmptyComponent={<Text style={styles.missing}>No pages. Add one to continue.</Text>}
        renderItem={({ item, index }) => (
          <View style={styles.page}>
            <Image
              accessibilityLabel={`Page ${index + 1}`}
              source={{ uri: pageFile(item).uri }}
              style={{ width: '100%', aspectRatio: item.width / item.height }}
              contentFit="contain"
            />
            <View style={styles.pageControls}>
              <LookPicker
                value={item.look}
                label={`Look of page ${index + 1}`}
                onChange={(look) => changeLook([item], look)}
              />
              <View style={styles.pageBar}>
                <Text style={styles.pageNumber}>
                  Page {index + 1} of {count}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Edit page ${index + 1}`}
                  onPress={() => openPageSheet(index)}
                  style={styles.edit}>
                  <Text style={styles.link}>Edit</Text>
                </Pressable>
              </View>
            </View>
          </View>
        )}
      />
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <Button kind="secondary" label="Add pages" onPress={openAddSheet} />
        <Button label="Save or share" onPress={openSaveSheet} disabled={!count} />
      </View>
      <Sheet
        title={sheet?.title ?? ''}
        actions={sheet?.actions ?? null}
        onClose={() => setSheet(null)}
      />
      {renaming && (
        <RenameDialog
          name={doc.name}
          onSave={(name) => renameDocument(doc.id, name)}
          onClose={() => setRenaming(false)}
        />
      )}
      <BusyOverlay message={busy} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  missing: { fontSize: 16, color: colors.muted, textAlign: 'center', padding: 32 },
  list: { paddingHorizontal: 16, paddingBottom: 24, gap: 16 },
  rename: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  link: { fontSize: 16, fontWeight: '600', color: colors.primary },
  page: {
    backgroundColor: colors.surface,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  pageControls: { borderTopWidth: 1, borderTopColor: colors.border },
  pageBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 14,
  },
  pageNumber: { fontSize: 14, color: colors.muted },
  edit: { minHeight: 48, paddingHorizontal: 18, justifyContent: 'center' },
  footer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
});
