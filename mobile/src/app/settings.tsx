import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { Avatar, Button, Card, IconButton, Mascot, Screen, SectionTitle, Text } from '@/components';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import type { Preferences } from '@/lib/types';
import { RequireAuth } from '@/components/RequireAuth';
import { colors, radius, space } from '@/theme/tokens';

/** react-native-web colours the active thumb separately. */
const webThumb = { activeThumbColor: '#fff' } as object;

const APPS: { icon: keyof typeof Feather.glyphMap; name: string; scope: string }[] = [
  { icon: 'mail', name: 'Gmail', scope: 'Read, triage, draft & send' },
  { icon: 'calendar', name: 'Google Calendar', scope: 'Agenda, scheduling, reminders' },
  { icon: 'video', name: 'Google Meet', scope: 'Auto-attach Meet links' },
  { icon: 'hard-drive', name: 'Google Drive', scope: 'Search files' },
  { icon: 'file-text', name: 'Google Docs', scope: 'Create docs, export notes' },
  { icon: 'grid', name: 'Google Sheets', scope: 'Create & append rows' },
];

function Row({ label, hint, children, onPress }: { label: string; hint?: string; children?: React.ReactNode; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={styles.row}>
      <View style={{ flex: 1 }}>
        <Text variant="bodyMedium">{label}</Text>
        {hint && <Text variant="small" muted>{hint}</Text>}
      </View>
      {children}
    </Pressable>
  );
}

function Stepper({ options, value, onChange, format }: { options: number[]; value: number; onChange: (v: number) => void; format: (v: number) => string }) {
  return (
    <View style={styles.segment}>
      {options.map((o) => (
        <Pressable key={o} onPress={() => onChange(o)} style={[styles.segItem, o === value && styles.segActive]}>
          <Text variant="label" style={{ fontSize: 12 }} color={o === value ? '#fff' : colors.text}>{format(o)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function Settings() {
  const { user, signOut, refreshUser } = useAuth();
  const [prefs, setPrefs] = useState<Preferences>(user!.preferences);

  const update = async (patch: Partial<Preferences>) => {
    setPrefs((p) => ({ ...p, ...patch }));
    await api.updateMe({ preferences: patch }).catch(() => undefined);
    refreshUser().catch(() => undefined);
  };

  return (
    <Screen contentStyle={{ paddingBottom: 60 }}>
      <View style={styles.top}>
        <IconButton icon="arrow-left" label="Back" onPress={() => router.back()} />
        <Text variant="heading">Settings</Text>
        <View style={{ width: 40 }} />
      </View>

      <Card style={styles.profile}>
        <Avatar name={user?.name} uri={user?.avatar_url} size={52} />
        <View style={{ flex: 1 }}>
          <Text variant="heading">{user?.name}</Text>
          <Text variant="small" muted>{user?.is_demo ? 'Demo workspace · sample Google data' : user?.email}</Text>
        </View>
      </Card>

      <SectionTitle title="Notifications" />
      <Card padded={false}>
        <Row label="New email alerts" hint="Summary pushed the moment mail arrives">
          <Switch value={prefs.emailAlerts} onValueChange={(v) => update({ emailAlerts: v })} trackColor={{ true: colors.green, false: colors.surfaceSunken }} thumbColor="#fff" {...webThumb} />
        </Row>
        <View style={styles.sep} />
        <Row label="Important only" hint="Only urgent emails and ones that need a reply">
          <Switch value={prefs.importantOnly} onValueChange={(v) => update({ importantOnly: v })} trackColor={{ true: colors.green, false: colors.surfaceSunken }} thumbColor="#fff" {...webThumb} />
        </Row>
        <View style={styles.sep} />
        <View style={styles.block}>
          <Text variant="bodyMedium">Meeting reminders</Text>
          <Text variant="small" muted style={{ marginBottom: space.sm }}>How early MiniU pings you</Text>
          <Stepper options={[5, 10, 15, 30]} value={prefs.reminderMinutes} onChange={(v) => update({ reminderMinutes: v })} format={(v) => `${v} min`} />
        </View>
        <View style={styles.sep} />
        <View style={styles.block}>
          <Text variant="bodyMedium">Daily briefing</Text>
          <Text variant="small" muted style={{ marginBottom: space.sm }}>Summary of your day, delivered at</Text>
          <Stepper options={[6, 7, 8, 9, 10]} value={prefs.briefingHour} onChange={(v) => update({ briefingHour: v })} format={(v) => `${v} AM`} />
        </View>
      </Card>

      <SectionTitle title="Connected apps" />
      <Card padded={false}>
        {APPS.map((a, i) => (
          <View key={a.name}>
            {i > 0 && <View style={styles.sep} />}
            <View style={styles.row}>
              <View style={styles.appIcon}><Feather name={a.icon} size={16} color={colors.ink} /></View>
              <View style={{ flex: 1 }}>
                <Text variant="bodyMedium">{a.name}</Text>
                <Text variant="small" muted>{a.scope}</Text>
              </View>
              <Feather name="check-circle" size={18} color={colors.success} />
            </View>
          </View>
        ))}
      </Card>

      <SectionTitle title="More" />
      <Card padded={false}>
        <Row label="Notes" hint="Quick capture, export to Google Docs" onPress={() => router.push('/notes')}>
          <Feather name="chevron-right" size={18} color={colors.textMuted} />
        </Row>
      </Card>

      <Button label="Sign out" variant="outline" icon="log-out" onPress={signOut} style={{ marginTop: space.xxl }} />
      <View style={{ alignItems: 'center', marginTop: space.xl }}>
        <Mascot pose="wave" size={90} />
        <Text variant="small" muted center style={{ marginTop: space.xs }}>MiniU v1.0 · Mini says bye for now!</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.xl },
  profile: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, paddingVertical: 14 },
  block: { paddingHorizontal: space.md, paddingVertical: 14 },
  sep: { height: 1, backgroundColor: colors.hairline, marginLeft: space.md },
  appIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.yellow, borderWidth: 1.5, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  segment: { flexDirection: 'row', backgroundColor: colors.surfaceMuted, borderWidth: 1.5, borderColor: colors.ink, borderRadius: radius.pill, padding: 3 },
  segItem: { flex: 1, height: 32, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  segActive: { backgroundColor: colors.red, borderWidth: 1.5, borderColor: colors.ink },
});

export default function SettingsRoute() {
  return (
    <RequireAuth>
      <Settings />
    </RequireAuth>
  );
}
