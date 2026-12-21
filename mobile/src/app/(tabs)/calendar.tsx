import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Card, Header, Mascot, Screen, Skeleton, Text } from '@/components';
import { EventCard } from '@/components/EventCard';
import { useCalendar } from '@/lib/queries';
import { colors, radius, space } from '@/theme/tokens';

const DAYS = Array.from({ length: 7 }, (_, i) => {
  const d = new Date();
  d.setDate(d.getDate() + i);
  return d;
});

export default function Calendar() {
  const [offset, setOffset] = useState(0);
  const { data, isLoading, isRefetching, refetch } = useCalendar(offset);
  const events = data ?? [];
  const meetCount = events.filter((e) => e.meetLink).length;
  const selected = DAYS[offset];

  return (
    <Screen refreshing={isRefetching} onRefresh={refetch}>
      <Header
        overline={selected.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        title={offset === 0 ? 'Today' : offset === 1 ? 'Tomorrow' : selected.toLocaleDateString('en-US', { weekday: 'long' })}
        subtitle={data ? `${events.length} event${events.length === 1 ? '' : 's'} · ${meetCount} on Google Meet` : ' '}
        right={<Mascot pose="calendar" size={84} />}
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.lg }} contentContainerStyle={{ gap: 8, paddingHorizontal: space.lg }}>
        {DAYS.map((d, i) => {
          const active = i === offset;
          return (
            <Pressable key={i} onPress={() => setOffset(i)} style={[styles.day, active && styles.dayActive]}>
              <Text variant="overline" color={active ? 'rgba(255,255,255,0.7)' : colors.textMuted} style={{ fontSize: 10 }}>
                {d.toLocaleDateString('en-US', { weekday: 'short' })}
              </Text>
              <Text variant="heading" color={active ? '#fff' : colors.text}>{d.getDate()}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={{ marginTop: space.xl }}>
        {isLoading ? (
          <View style={{ gap: space.sm }}>{[0, 1, 2].map((i) => <Skeleton key={i} height={110} />)}</View>
        ) : events.length ? (
          events.map((e) => <EventCard key={e.id} event={e} highlight={offset === 0} />)
        ) : (
          <Card muted style={{ alignItems: 'center', paddingVertical: space.xl, gap: space.md }}>
            <Mascot pose="sleep" size={120} />
            <Text variant="heading">A clear day</Text>
            <Text variant="body" muted center>No meetings scheduled. Want MiniU to book focus time?</Text>
            <Button label="Ask MiniU" size="sm" icon="zap" onPress={() => router.push({ pathname: '/ask', params: { prompt: 'Block 2 hours of focus time ' + (offset === 1 ? 'tomorrow' : 'today') } })} />
          </Card>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  day: { width: 54, height: 68, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', gap: 4, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.ink },
  dayActive: { backgroundColor: colors.red, borderColor: colors.ink, boxShadow: '2px 2px 0px #1A1A1A' },
});
