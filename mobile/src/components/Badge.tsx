import { StyleSheet, View } from 'react-native';
import { category as categories, radius, type Category } from '@/theme/tokens';
import { Text } from './Text';

export function CategoryBadge({ value }: { value: Category }) {
  const c = categories[value] ?? categories.fyi;
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      <View style={[styles.dot, { backgroundColor: c.fg }]} />
      <Text variant="label" color={c.fg} style={{ fontSize: 12 }}>
        {c.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 9, height: 24, borderRadius: radius.pill, alignSelf: 'flex-start', borderWidth: 1.5, borderColor: '#1A1A1A' },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
