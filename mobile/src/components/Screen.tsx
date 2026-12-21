import { Feather } from '@expo/vector-icons';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, space } from '@/theme/tokens';
import { Text } from './Text';

/** Standard scrolling screen with safe-area padding and room for the floating tab bar. */
export function Screen({ children, refreshing, onRefresh, contentStyle, ...rest }: ScrollViewProps & { refreshing?: boolean; onRefresh?: () => void; contentStyle?: object }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      {...rest}
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={[{ paddingTop: insets.top + space.md, paddingBottom: insets.bottom + 120, paddingHorizontal: space.lg }, contentStyle]}
      showsVerticalScrollIndicator={false}
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.textMuted} /> : undefined}
    >
      {children}
    </ScrollView>
  );
}

/** Large editorial page header. */
export function Header({ overline, title, subtitle, right }: { overline?: string; title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <View style={styles.header}>
      <View style={{ flex: 1, gap: 6 }}>
        {overline && <Text variant="overline" muted>{overline}</Text>}
        <Text variant="title">{title}</Text>
        {subtitle && <Text variant="body" muted>{subtitle}</Text>}
      </View>
      {right}
    </View>
  );
}

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.section}>
      <Text variant="heading">{title}</Text>
      {action && (
        <Pressable onPress={onAction} hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          <Text variant="label" muted>{action}</Text>
          <Feather name="chevron-right" size={14} color={colors.textMuted} />
        </Pressable>
      )}
    </View>
  );
}

export function IconButton({ icon, onPress, label }: { icon: keyof typeof Feather.glyphMap; onPress?: () => void; label: string }) {
  return (
    <Pressable accessibilityLabel={label} onPress={onPress} hitSlop={8} style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.7 }]}>
      <Feather name={icon} size={18} color={colors.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, marginBottom: space.xl },
  section: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.xxl, marginBottom: space.sm },
  iconBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center', boxShadow: '2px 2px 0px #1A1A1A' },
});
