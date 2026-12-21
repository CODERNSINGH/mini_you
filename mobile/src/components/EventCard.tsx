import { Feather } from '@expo/vector-icons';
import { Linking, StyleSheet, View } from 'react-native';
import { formatTime, relativeStart } from '@/lib/format';
import type { CalendarEvent } from '@/lib/types';
import { colors, radius, space } from '@/theme/tokens';
import { Avatar } from './Avatar';
import { Button } from './Button';
import { Card } from './Card';
import { Text } from './Text';

/** Meeting card used on Home ("Next up") and in the Calendar timeline. */
export function EventCard({ event, highlight }: { event: CalendarEvent; highlight?: boolean }) {
  const past = new Date(event.end).getTime() < Date.now();
  return (
    <Card style={[styles.card, past && { opacity: 0.55 }]}>
      <View style={[styles.bar, { backgroundColor: event.meetLink ? colors.blue : colors.red }]} />
      <View style={{ flex: 1, gap: 6 }}>
        <View style={styles.row}>
          <Text variant="label" muted>
            {formatTime(event.start)} – {formatTime(event.end)}
          </Text>
          {highlight && !past && (
            <View style={styles.soon}><Text variant="label" style={{ fontSize: 11 }} color="#B4690E">{relativeStart(event.start)}</Text></View>
          )}
        </View>
        <Text variant="heading" style={{ fontSize: 16 }}>{event.title}</Text>
        {(event.location || event.meetLink) && (
          <View style={styles.row}>
            <Feather name={event.meetLink ? 'video' : 'map-pin'} size={13} color={colors.textMuted} />
            <Text variant="small" muted numberOfLines={1}>{event.meetLink ? 'Google Meet' : event.location}</Text>
          </View>
        )}
        <View style={[styles.row, { justifyContent: 'space-between', marginTop: 4 }]}>
          <View style={styles.faces}>
            {event.attendees.slice(0, 4).map((a, i) => (
              <View key={a} style={{ marginLeft: i ? -8 : 0, borderRadius: 14, borderWidth: 2, borderColor: colors.surface }}>
                <Avatar name={a.split('@')[0].replace(/[._]/g, ' ')} size={24} />
              </View>
            ))}
            {event.attendees.length > 4 && <Text variant="small" muted style={{ marginLeft: 6 }}>+{event.attendees.length - 4}</Text>}
          </View>
          {event.meetLink && !past && (
            <Button label="Join" icon="video" size="sm" variant={highlight ? 'primary' : 'secondary'} onPress={() => Linking.openURL(event.meetLink!)} />
          )}
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', gap: space.md, marginBottom: space.sm },
  bar: { width: 5, borderRadius: 3, borderWidth: 1.5, borderColor: colors.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  faces: { flexDirection: 'row', alignItems: 'center', minHeight: 24 },
  soon: { backgroundColor: '#FFF3DF', paddingHorizontal: 8, height: 20, borderRadius: radius.pill, justifyContent: 'center' },
});
