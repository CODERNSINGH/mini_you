import { Feather } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { agentPalette, colors, radius } from '@/theme/tokens';
import { Text } from './Text';

/** Flat-colour outlined tile with the agent's glyph — the visual identity of a mini agent. */
export function AgentIcon({ id, size = 40 }: { id: string; size?: number }) {
  const a = agentPalette[id] ?? agentPalette.inbox;
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: a.color, borderWidth: 2, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
      <Feather name={a.icon as any} size={size * 0.45} color={colors.ink} />
    </View>
  );
}

/** Small pill showing which agent handled something. */
export function AgentChip({ id }: { id: string }) {
  const a = agentPalette[id] ?? agentPalette.inbox;
  return (
    <View style={styles.chip}>
      <View style={[styles.dot, { backgroundColor: a.color }]} />
      <Text variant="label" style={{ fontSize: 12 }}>
        {a.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, height: 28, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.ink },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1.5, borderColor: colors.ink },
});
