import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { colors, radius, shadow } from '@/theme/tokens';
import { Text } from './Text';

type Variant = 'primary' | 'secondary' | 'ghost' | 'outline';

interface Props {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  icon?: keyof typeof Feather.glyphMap;
  iconRight?: keyof typeof Feather.glyphMap;
  leading?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  size?: 'md' | 'sm';
  style?: ViewStyle;
}

const palette: Record<Variant, { bg: string; fg: string; border?: string; pop?: boolean }> = {
  primary: { bg: colors.red, fg: colors.inverse, border: colors.ink, pop: true },
  secondary: { bg: colors.yellow, fg: colors.ink, border: colors.ink, pop: true },
  outline: { bg: colors.surface, fg: colors.ink, border: colors.ink, pop: true },
  ghost: { bg: 'transparent', fg: colors.ink },
};

/** Pill button — the core call-to-action shape of the MiniU UI. */
export function Button({ label, onPress, variant = 'primary', icon, iconRight, leading, loading, disabled, size = 'md', style }: Props) {
  const p = palette[variant];
  const handlePress = () => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress?.();
  };
  return (
    <Pressable
      accessibilityRole="button"
      onPress={handlePress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.base,
        size === 'sm' ? styles.sm : styles.md,
        { backgroundColor: p.bg, borderColor: p.border ?? 'transparent', opacity: disabled ? 0.45 : 1 },
        p.pop && !disabled && (size === 'sm' ? shadow.small : shadow.card),
        pressed && p.pop && { transform: [{ translateX: 2 }, { translateY: 2 }], boxShadow: 'none' },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={p.fg} />
      ) : (
        <View style={styles.row}>
          {leading}
          {icon && <Feather name={icon} size={size === 'sm' ? 14 : 17} color={p.fg} />}
          <Text variant={size === 'sm' ? 'label' : 'heading'} color={p.fg} style={size === 'sm' ? undefined : { fontSize: 17 }}>
            {label}
          </Text>
          {iconRight && <Feather name={iconRight} size={size === 'sm' ? 14 : 17} color={p.fg} />}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  md: { height: 52, paddingHorizontal: 22 },
  sm: { height: 34, paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
