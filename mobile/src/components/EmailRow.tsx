import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { timeAgo } from '@/lib/format';
import type { EmailSummary } from '@/lib/types';
import { colors, space } from '@/theme/tokens';
import { Avatar } from './Avatar';
import { CategoryBadge } from './Badge';
import { Card } from './Card';
import { Text } from './Text';

/** One AI-summarised email. Tap opens the detail sheet with the suggested reply. */
export function EmailRow({ email }: { email: EmailSummary }) {
  return (
    <Card onPress={() => router.push({ pathname: '/email/[id]', params: { id: email.id } })} style={styles.card}>
      <View style={styles.top}>
        <Avatar name={email.from_name} size={36} />
        <View style={{ flex: 1 }}>
          <View style={styles.row}>
            <Text variant="bodyMedium" numberOfLines={1} style={{ flex: 1 }}>{email.from_name}</Text>
            {email.unread && <View style={styles.unread} />}
            <Text variant="small" muted>{timeAgo(email.received_at)}</Text>
          </View>
          <Text variant="small" numberOfLines={1} muted>{email.subject}</Text>
        </View>
      </View>
      <Text variant="body" style={{ marginTop: space.sm }} numberOfLines={3}>{email.summary}</Text>
      <View style={{ marginTop: space.sm }}>
        <CategoryBadge value={email.category} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: space.sm },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  unread: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#3A5CCC' },
});
