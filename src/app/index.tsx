import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BusyOverlay } from '@/components/BusyOverlay';
import { Button } from '@/components/Button';
import { RenameDialog } from '@/components/RenameDialog';
import { Sheet } from '@/components/Sheet';
import { searchDocuments, type ScannedDocument } from '@/lib/documents';
import {
  createDocument,
  deleteDocument,
  pageFile,
  renameDocument,
  useDocuments,
} from '@/lib/library';
import { colors } from '@/lib/theme';
import { captureActions, useTask } from '@/lib/useTask';

const openDocument = (id: string) =>
  router.push({ pathname: '/document/[id]', params: { id } });

export default function DocumentsScreen() {
  const insets = useSafeAreaInsets();
  const documents = useDocuments();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<ScannedDocument | null>(null);
  const [choosingScan, setChoosingScan] = useState(false);
  const [renaming, setRenaming] = useState<ScannedDocument | null>(null);
  const { busy, run } = useTask();

  const { scanChoices, photos } = captureActions(run, async (uris) =>
    openDocument(await createDocument(uris))
  );

  const confirmDelete = (doc: ScannedDocument) =>
    Alert.alert('Delete this document?', `"${doc.name}" will be removed from this phone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteDocument(doc.id) },
    ]);

  return (
    <View style={styles.screen}>
      {documents.length > 0 && (
        <TextInput
          accessibilityLabel="Search documents"
          placeholder="Search documents"
          placeholderTextColor={colors.muted}
          value={query}
          onChangeText={setQuery}
          clearButtonMode="while-editing"
          style={styles.search}
        />
      )}
      <FlatList
        data={searchDocuments(documents, query)}
        keyExtractor={(doc) => doc.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>
              {documents.length ? 'No matching documents' : 'No documents yet'}
            </Text>
            <Text style={styles.emptyText}>
              {documents.length
                ? 'Try another name.'
                : 'Tap Scan and point the camera at a page. The edges are found for you.'}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <DocumentRow
            doc={item}
            onPress={() => openDocument(item.id)}
            onMore={() => setSelected(item)}
          />
        )}
      />
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <Button kind="secondary" label="Import photos" onPress={photos} />
        <Button label="Scan" onPress={() => setChoosingScan(true)} />
      </View>
      <Sheet
        title="What are you scanning?"
        actions={choosingScan ? scanChoices : null}
        onClose={() => setChoosingScan(false)}
      />
      <Sheet
        title={selected?.name ?? ''}
        actions={
          selected && [
            { label: 'Rename', onPress: () => setRenaming(selected) },
            { label: 'Delete', danger: true, onPress: () => confirmDelete(selected) },
          ]
        }
        onClose={() => setSelected(null)}
      />
      {renaming && (
        <RenameDialog
          name={renaming.name}
          onSave={(name) => renameDocument(renaming.id, name)}
          onClose={() => setRenaming(null)}
        />
      )}
      <BusyOverlay message={busy} />
    </View>
  );
}

type RowProps = { doc: ScannedDocument; onPress: () => void; onMore: () => void };

function DocumentRow({ doc, onPress, onMore }: RowProps) {
  const count = doc.pages.length;
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        onLongPress={onMore}
        style={({ pressed }) => [styles.rowMain, pressed && styles.pressed]}>
        <Image
          source={count ? { uri: pageFile(doc.pages[0]).uri } : null}
          style={styles.thumbnail}
          contentFit="cover"
          contentPosition="top"
        />
        <View style={styles.rowText}>
          <Text style={styles.name} numberOfLines={2}>
            {doc.name}
          </Text>
          <Text style={styles.details}>
            {new Date(doc.updatedAt).toLocaleDateString()}, {count} {count === 1 ? 'page' : 'pages'}
          </Text>
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`More actions for ${doc.name}`}
        onPress={onMore}
        style={({ pressed }) => [styles.more, pressed && styles.pressed]}>
        <Text style={styles.moreIcon}>⋮</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  search: {
    marginHorizontal: 16,
    marginBottom: 8,
    minHeight: 46,
    paddingHorizontal: 14,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  list: { flexGrow: 1, paddingHorizontal: 16, paddingVertical: 8, gap: 10 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 8 },
  emptyTitle: { fontSize: 20, fontWeight: '600', color: colors.text },
  emptyText: { fontSize: 16, lineHeight: 23, color: colors.muted, textAlign: 'center' },
  row: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', padding: 10, gap: 14 },
  pressed: { backgroundColor: colors.background },
  thumbnail: { width: 54, height: 70, borderRadius: 4, backgroundColor: colors.border },
  rowText: { flex: 1, gap: 4 },
  name: { fontSize: 16, fontWeight: '600', color: colors.text },
  details: { fontSize: 14, color: colors.muted },
  more: { width: 48, alignItems: 'center', justifyContent: 'center' },
  moreIcon: { fontSize: 22, color: colors.muted },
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
