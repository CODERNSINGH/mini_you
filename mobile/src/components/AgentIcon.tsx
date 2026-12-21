import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import { agentPalette, colors, radius } from '@/theme/tokens';
import { Text } from './Text';

/** Gradient square with the agent's glyph — the visual identity of a mini agent. */
export function AgentIcon({ id, size = 40 }: { id: string; size?: number }) {
  const a = agentPalette[id] ?? agentPalette.inbox;
  return (
    <LinearGradient colors={a.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: size * 0.32, alignItems: 'center', justifyContent: 'center' }}>
      <Feather name={a.icon as any} size={size * 0.45} color="#fff" />
    </LinearGradient>
  );
}

/** Small pill showing which agent handled something. */
export function AgentChip({ id }: { id: string }) {
  const a = agentPalette[id] ?? agentPalette.inbox;
  return (
    <View style={styles.chip}>
      <LinearGradient colors={a.colors} style={styles.dot} />
      <Text variant="label" style={{ fontSize: 12 }} muted>
        {a.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, height: 26, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
