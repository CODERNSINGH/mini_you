import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Card, Header, Mascot, Screen, Skeleton, Text } from '@/components';
import { EmailRow } from '@/components/EmailRow';
import { useInbox } from '@/lib/queries';
import { category, colors, radius, space, type Category } from '@/theme/tokens';

type Filter = 'all' | Category;
const FILTERS: Filter[] = ['all', 'urgent', 'action', 'fyi', 'promo'];

export default function Inbox() {
  const { data, isLoading, isRefetching, refetch, error } = useInbox();
  const [filter, setFilter] = useState<Filter>('all');

  const items = data?.items ?? [];
  const visible = filter === 'all' ? items : items.filter((e) => e.category === filter);
  const count = (f: Filter) => (f === 'all' ? items.length : items.filter((e) => e.category === f).length);

  return (
    <Screen refreshing={isRefetching} onRefresh={refetch}>
      <Header
        overline="Summarised by MiniU"
        title="Inbox"
        subtitle={data ? `${items.length} emails triaged · ${data.unread} unread` : 'Reading your latest email…'}
        right={<Mascot pose="mail" size={84} />}
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.lg, marginBottom: space.lg }} contentContainerStyle={{ gap: 8, paddingHorizontal: space.lg }}>
        {FILTERS.map((f) => {
          const active = f === filter;
          return (
            <Pressable key={f} onPress={() => setFilter(f)} style={[styles.pill, active && styles.pillActive]}>
              <Text variant="label" color={active ? '#fff' : colors.text}>{f === 'all' ? 'All' : category[f].label}</Text>
              <Text variant="label" color={active ? 'rgba(255,255,255,0.6)' : colors.textSubtle}>{count(f)}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {error ? (
        <Card muted><Text variant="body" muted>Couldn't load your inbox. Pull to retry.</Text></Card>
      ) : isLoading ? (
        <View style={{ gap: space.sm }}>
          {[0, 1, 2].map((i) => <Skeleton key={i} height={136} />)}
          <Text variant="small" muted center style={{ marginTop: space.sm }}>Mini is reading and summarising your inbox…</Text>
        </View>
      ) : visible.length ? (
        visible.map((e) => <EmailRow key={e.id} email={e} />)
      ) : (
        <Card muted style={{ alignItems: 'center', gap: space.sm }}>
          <Mascot pose="celebrate" size={120} />
          <Text variant="heading">Nothing here!</Text>
          <Text variant="body" muted center>Mini cleared this pile. Enjoy the quiet.</Text>
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 36, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.ink },
  pillActive: { backgroundColor: colors.red, borderColor: colors.ink, boxShadow: '2px 2px 0px #1A1A1A' },
});
