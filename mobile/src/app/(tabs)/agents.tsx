/** Mini agents — what MiniU has "grown" and what each agent has been doing. */
import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { AgentIcon, Card, Header, Mascot, Screen, SectionTitle, Skeleton, Text } from '@/components';
import { ago, timeAgo } from '@/lib/format';
import { useAgents } from '@/lib/queries';
import type { AgentRun } from '@/lib/types';
import { colors, radius, space } from '@/theme/tokens';

const TRIGGER: Record<AgentRun['trigger'], string> = { chat: 'You asked', email: 'New email', cron: 'Scheduled' };

function LiveDot() {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1600, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return (
    <View style={{ width: 10, height: 10, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={{
          position: 'absolute', width: 10, height: 10, borderRadius: 5, backgroundColor: colors.live,
          opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] }),
          transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 2.4] }) }],
        }}
      />
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.live }} />
    </View>
  );
}

export default function Agents() {
  const { data, isLoading, isRefetching, refetch } = useAgents();
  const agents = data?.agents ?? [];
  const runs = data?.runs ?? [];
  const totalRuns = agents.reduce((s, a) => s + a.runs, 0);

  return (
    <Screen refreshing={isRefetching} onRefresh={refetch}>
      <Header overline="Always on" title="Mini agents" subtitle="Mini's little team — each helper owns one part of your workspace." right={<Mascot pose="think" size={84} />} />

      <Card style={styles.status}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <LiveDot />
          <Text variant="bodyMedium">All agents live · 24/7</Text>
        </View>
        <View style={styles.statRow}>
          <View style={{ flex: 1 }}>
            <Text variant="title" style={{ fontSize: 24 }}>{agents.length || '–'}</Text>
            <Text variant="small" muted>Agents</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="title" style={{ fontSize: 24 }}>{totalRuns}</Text>
            <Text variant="small" muted>Tasks done</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="title" style={{ fontSize: 24 }}>{agents.reduce((s, a) => s + a.tools.length, 0)}</Text>
            <Text variant="small" muted>Tools</Text>
          </View>
        </View>
      </Card>

      <View style={styles.grid}>
        {isLoading
          ? [0, 1, 2, 3].map((i) => <Skeleton key={i} height={150} style={{ width: '48.5%' }} />)
          : agents.map((a) => (
              <Card key={a.id} style={styles.agent}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <AgentIcon id={a.id} size={38} />
                  <LiveDot />
                </View>
                <Text variant="bodyMedium" style={{ marginTop: space.md }}>{a.name}</Text>
                <Text variant="small" muted numberOfLines={2} style={{ marginTop: 2, minHeight: 36 }}>{a.description}</Text>
                <Text variant="label" style={{ marginTop: space.sm, fontSize: 12 }} muted>
                  {a.runs} run{a.runs === 1 ? '' : 's'}{a.lastRun ? ` · ${ago(a.lastRun)}` : ''}
                </Text>
              </Card>
            ))}
      </View>

      <SectionTitle title="Activity" />
      {runs.length === 0 && !isLoading ? (
        <Card muted style={{ alignItems: 'center', gap: space.sm }}>
          <Mascot pose="sleep" size={100} />
          <Text variant="body" muted center>No activity yet — ask Mini something.</Text>
        </Card>
      ) : (
        <Card padded={false}>
          {runs.slice(0, 12).map((r, i) => (
            <View key={r.id} style={[styles.run, i > 0 && styles.runBorder]}>
              <AgentIcon id={r.agent} size={30} />
              <View style={{ flex: 1 }}>
                <Text variant="label" numberOfLines={1}>{r.summary ?? r.agent}</Text>
                <Text variant="small" muted style={{ fontSize: 12 }}>
                  {TRIGGER[r.trigger]}{r.duration_ms ? ` · ${(r.duration_ms / 1000).toFixed(1)}s` : ''}
                </Text>
              </View>
              <Text variant="small" muted>{timeAgo(r.created_at)}</Text>
            </View>
          ))}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  status: { gap: space.md, backgroundColor: colors.yellow },
  statRow: { flexDirection: 'row', paddingTop: space.md, borderTopWidth: 1, borderTopColor: colors.hairline },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: '3%' as any, rowGap: 10, marginTop: space.md },
  agent: { width: '48.5%', padding: space.md, borderRadius: radius.lg },
  run: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, paddingVertical: 12 },
  runBorder: { borderTopWidth: 1, borderTopColor: colors.hairline },
});
