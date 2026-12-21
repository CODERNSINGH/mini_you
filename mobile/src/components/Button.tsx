import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { colors, radius } from '@/theme/tokens';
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

const palette: Record<Variant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: colors.ink, fg: colors.inverse },
  secondary: { bg: colors.surfaceMuted, fg: colors.ink },
  outline: { bg: colors.surface, fg: colors.ink, border: colors.borderStrong },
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
        { backgroundColor: p.bg, borderColor: p.border ?? 'transparent', opacity: disabled ? 0.4 : pressed ? 0.85 : 1 },
        pressed && { transform: [{ scale: 0.98 }] },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={p.fg} />
      ) : (
        <View style={styles.row}>
          {leading}
          {icon && <Feather name={icon} size={size === 'sm' ? 14 : 17} color={p.fg} />}
          <Text variant={size === 'sm' ? 'label' : 'bodyMedium'} color={p.fg}>
            {label}
          </Text>
          {iconRight && <Feather name={iconRight} size={size === 'sm' ? 14 : 17} color={p.fg} />}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  md: { height: 52, paddingHorizontal: 22 },
  sm: { height: 34, paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
