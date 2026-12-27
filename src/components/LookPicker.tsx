import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Look } from '@/lib/documents';
import { colors } from '@/lib/theme';

const LOOKS: { look: Look; label: string }[] = [
  { look: 'color', label: 'Color' },
  { look: 'grayscale', label: 'Grayscale' },
  { look: 'blackwhite', label: 'Black & white' },
];

type Props = { value: Look; label: string; onChange: (look: Look) => void };

export function LookPicker({ value, label, onChange }: Props) {
  return (
    <View style={styles.track} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {LOOKS.map((option) => {
        const selected = option.look === value;
        return (
          <Pressable
            key={option.look}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(option.look)}
            style={[styles.option, selected && styles.selected]}>
            <Text style={[styles.label, selected && styles.selectedLabel]} numberOfLines={1}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', gap: 4, padding: 6 },
  option: {
    flex: 1,
    minHeight: 44,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { backgroundColor: colors.selected },
  label: { fontSize: 14, color: colors.muted },
  selectedLabel: { color: colors.primary, fontWeight: '600' },
});
