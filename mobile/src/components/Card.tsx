import { Pressable, StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { colors, outline, radius, shadow, space } from '@/theme/tokens';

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
    <Pressable onPress={onPress} style={({ pressed }) => [...base, pressed && { transform: [{ translateX: 2 }, { translateY: 2 }], boxShadow: '1px 1px 0px #1A1A1A' }]}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    ...outline,
    ...shadow.card,
  },
  padded: { padding: space.lg },
  muted: { backgroundColor: colors.surfaceMuted, boxShadow: 'none', borderStyle: 'dashed' },
});
