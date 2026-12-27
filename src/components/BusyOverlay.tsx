import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/lib/theme';

export function BusyOverlay({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <View style={styles.overlay} accessibilityLiveRegion="polite">
      <View style={styles.box}>
        <ActivityIndicator color={colors.primary} />
        <Text style={styles.text}>{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.scrim,
  },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
  },
  text: { fontSize: 16, color: colors.text },
});
