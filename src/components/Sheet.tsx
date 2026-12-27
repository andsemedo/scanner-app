import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/lib/theme';

export type SheetAction = {
  label: string;
  hint?: string;
  danger?: boolean;
  onPress: () => void;
};

type Props = { title: string; actions: SheetAction[] | null; onClose: () => void };

/** A list of actions at the bottom of the screen. Hidden while `actions` is null. */
export function Sheet({ title, actions, onClose }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent visible={actions !== null} animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close menu" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {actions?.map((action) => (
          <Pressable
            key={action.label}
            accessibilityRole="button"
            onPress={() => {
              onClose();
              // iOS cannot open a system screen until this one has closed.
              setTimeout(action.onPress, 400);
            }}
            style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
            <Text style={[styles.label, action.danger && styles.danger]}>{action.label}</Text>
            {action.hint ? <Text style={styles.hint}>{action.hint}</Text> : null}
          </Pressable>
        ))}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: colors.scrim },
  sheet: { backgroundColor: colors.surface, paddingTop: 20 },
  title: { fontSize: 14, color: colors.muted, paddingHorizontal: 20, marginBottom: 8 },
  action: { minHeight: 52, justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 10 },
  pressed: { backgroundColor: colors.background },
  label: { fontSize: 17, color: colors.text },
  hint: { fontSize: 14, color: colors.muted, marginTop: 2 },
  danger: { color: colors.danger },
});
