import { useState } from 'react';
import { KeyboardAvoidingView, Modal, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors } from '@/lib/theme';

import { Button } from './Button';

type Props = { name: string; onSave: (name: string) => void; onClose: () => void };

/** Mount to show, unmount to hide. */
export function RenameDialog({ name, onSave, onClose }: Props) {
  const [value, setValue] = useState(name);
  const save = () => {
    onSave(value);
    onClose();
  };
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={styles.scrim}>
        <View style={styles.dialog}>
          <Text style={styles.title}>Rename document</Text>
          <TextInput
            autoFocus
            selectTextOnFocus
            accessibilityLabel="Document name"
            value={value}
            onChangeText={setValue}
            onSubmitEditing={() => value.trim() && save()}
            returnKeyType="done"
            maxLength={80}
            style={styles.input}
          />
          <View style={styles.buttons}>
            <Button kind="secondary" label="Cancel" onPress={onClose} />
            <Button label="Save" onPress={save} disabled={!value.trim()} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: colors.scrim, justifyContent: 'center', padding: 24 },
  dialog: { backgroundColor: colors.surface, borderRadius: 16, padding: 20, gap: 16 },
  title: { fontSize: 18, fontWeight: '600', color: colors.text },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    fontSize: 16,
    color: colors.text,
    paddingHorizontal: 14,
    minHeight: 48,
  },
  buttons: { flexDirection: 'row', gap: 12 },
});
