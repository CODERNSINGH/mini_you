import { Image, View } from 'react-native';
import { colors } from '@/theme/tokens';
import { Text } from './Text';

const TINTS = ['#E8EEFF', '#FFEFE5', '#E6F7EF', '#F1EAFF', '#FFF6D9', '#FFE9F2'];

/** Photo avatar, or deterministic pastel initials. */
export function Avatar({ name, uri, size = 40 }: { name?: string | null; uri?: string | null; size?: number }) {
  const label = (name ?? '?').trim();
  if (uri) return <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2 }} />;
  const initials = label.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('');
  const tint = TINTS[[...label].reduce((s, c) => s + c.charCodeAt(0), 0) % TINTS.length];
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}>
      <Text variant="label" color={colors.text} style={{ fontSize: size * 0.36 }}>
        {initials}
      </Text>
    </View>
  );
}
