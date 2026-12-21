import { Pressable, StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { colors, radius, shadow, space } from '@/theme/tokens';

interface Props extends ViewProps {
  onPress?: () => void;
  padded?: boolean;
  muted?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Card({ onPress, padded = true, muted, style, children, ...rest }: Props) {
  const base = [styles.card, padded && styles.padded, muted && styles.muted, style];
  if (!onPress) return <View {...rest} style={base}>{children}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [...base, pressed && { opacity: 0.9, transform: [{ scale: 0.995 }] }]}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.border,
    ...shadow.card,
  },
  padded: { padding: space.lg },
  muted: { backgroundColor: colors.surfaceMuted, shadowOpacity: 0, elevation: 0 },
});
