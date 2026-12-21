import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Avatar, Card, Orb, Screen, SectionTitle, Skeleton, Text } from '@/components';
import { EmailRow } from '@/components/EmailRow';
import { EventCard } from '@/components/EventCard';
import { useAuth } from '@/lib/auth';
import { useBriefing, useCalendar, useInbox, useRefreshBriefing } from '@/lib/queries';
import { colors, radius, space } from '@/theme/tokens';

const SUGGESTIONS = ['Plan my day', 'What needs a reply?', "Reschedule Rahul's 1:1", 'Find the Q1 roadmap'];

const openAsk = (prompt?: string) => router.push({ pathname: '/ask', params: prompt ? { prompt } : {} });

function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text variant="title" style={{ fontSize: 24 }}>{value}</Text>
      <Text variant="small" muted>{label}</Text>
    </View>
  );
}

function BriefingCard() {
  const { data, isLoading } = useBriefing();
  const refresh = useRefreshBriefing();

  return (
    <View style={styles.briefing}>
      <LinearGradient colors={['#EEF2FF', '#F7EEFF', '#FFF1F5']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={styles.briefingHead}>
        <Orb size={30} thinking={refresh.isPending} />
        <Text variant="label" style={{ flex: 1 }}>Daily briefing</Text>
        <Pressable onPress={() => refresh.mutate()} hitSlop={10} accessibilityLabel="Refresh briefing">
          <Feather name="refresh-cw" size={15} color={colors.textMuted} />
        </Pressable>
      </View>

      {isLoading || !data ? (
        <View style={{ gap: 10, marginTop: space.md }}>
          <Skeleton height={22} width="90%" />
          <Skeleton height={22} width="70%" />
          <Skeleton height={14} width="50%" style={{ marginTop: 8 }} />
        </View>
      ) : (
        <>
          <Text variant="heading" style={{ fontSize: 20, lineHeight: 27, marginTop: space.md, letterSpacing: -0.5 }}>
            {data.headline}
          </Text>
          <View style={styles.stats}>
            <Stat value={data.stats.meetings} label="Meetings" />
            <Stat value={data.stats.urgent} label="Urgent" />
            <Stat value={data.stats.unread} label="Unread" />
          </View>
          <View style={styles.focus}>
            {data.focus.slice(0, 3).map((f, i) => (
              <View key={f} style={styles.focusRow}>
                <View style={styles.focusNum}><Text variant="label" style={{ fontSize: 11 }}>{i + 1}</Text></View>
                <Text variant="body" style={{ flex: 1, fontSize: 14, lineHeight: 20 }}>{f}</Text>
              </View>
            ))}
          </View>
        </>
      )}
    </View>
  );
}

export default function Home() {
  const { user } = useAuth();
  const briefing = useBriefing();
  const inbox = useInbox();
  const today = useCalendar(0);

  const upcoming = (today.data ?? []).filter((e) => new Date(e.end).getTime() > Date.now());
  const needsYou = (inbox.data?.items ?? []).filter((e) => e.category === 'urgent' || e.category === 'action').slice(0, 3);
  const dateLabel = new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' });

  const onRefresh = () => {
    briefing.refetch();
    inbox.refetch();
    today.refetch();
  };

  return (
    <Screen refreshing={inbox.isRefetching} onRefresh={onRefresh}>
      <View style={styles.header}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text variant="overline" muted>{dateLabel}</Text>
          <Text variant="title">{briefing.data?.greeting ?? `Hello, ${user?.name ?? 'there'}`}</Text>
        </View>
        <Pressable onPress={() => router.push('/settings')} accessibilityLabel="Settings">
          <Avatar name={user?.name} uri={user?.avatar_url} size={42} />
        </Pressable>
      </View>

      <BriefingCard />

      {/* One prompt away */}
      <Pressable onPress={() => openAsk()} style={({ pressed }) => [styles.ask, pressed && { opacity: 0.9 }]}>
        <Orb size={26} />
        <Text variant="body" muted style={{ flex: 1 }}>Ask MiniU anything…</Text>
        <View style={styles.askGo}><Feather name="arrow-up" size={16} color="#fff" /></View>
      </Pressable>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: space.lg }} style={{ marginTop: space.sm, marginHorizontal: -space.lg, paddingLeft: space.lg }}>
        {SUGGESTIONS.map((s) => (
          <Pressable key={s} onPress={() => openAsk(s)} style={styles.chip}>
            <Text variant="label">{s}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <SectionTitle title="Next up" action="Calendar" onAction={() => router.push('/calendar')} />
      {today.isLoading ? (
        <Skeleton height={120} />
      ) : upcoming.length ? (
        <EventCard event={upcoming[0]} highlight />
      ) : (
        <Card muted><Text variant="body" muted>You're clear for the rest of today. ✨</Text></Card>
      )}

      <SectionTitle title="Needs you" action="Inbox" onAction={() => router.push('/inbox')} />
      {inbox.isLoading ? (
        <View style={{ gap: space.sm }}>
          <Skeleton height={130} />
          <Skeleton height={130} />
        </View>
      ) : needsYou.length ? (
        needsYou.map((e) => <EmailRow key={e.id} email={e} />)
      ) : (
        <Card muted><Text variant="body" muted>Inbox zero on anything important. 🎉</Text></Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: space.xl },
  briefing: { borderRadius: radius.xl, padding: space.lg, overflow: 'hidden', borderWidth: 1, borderColor: '#E9E6F5' },
  briefingHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stats: { flexDirection: 'row', marginTop: space.lg, paddingTop: space.md, borderTopWidth: 1, borderTopColor: 'rgba(10,10,10,0.06)' },
  focus: { marginTop: space.md, gap: 10 },
  focusRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  focusNum: { width: 20, height: 20, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.85)', alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  ask: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: space.lg, height: 56, paddingLeft: 14, paddingRight: 8, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  askGo: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  chip: { paddingHorizontal: 14, height: 34, borderRadius: radius.pill, backgroundColor: colors.surfaceMuted, justifyContent: 'center' },
});
