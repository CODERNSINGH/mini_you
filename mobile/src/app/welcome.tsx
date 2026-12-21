import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Button, Orb, Text } from '@/components';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { colors, radius, space } from '@/theme/tokens';

const APPS: { icon: keyof typeof Feather.glyphMap; label: string }[] = [
  { icon: 'mail', label: 'Gmail' },
  { icon: 'calendar', label: 'Calendar' },
  { icon: 'video', label: 'Meet' },
  { icon: 'hard-drive', label: 'Drive' },
  { icon: 'file-text', label: 'Docs' },
  { icon: 'grid', label: 'Sheets' },
];

const GoogleG = () => (
  <Svg width={18} height={18} viewBox="0 0 48 48">
    <Path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <Path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <Path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <Path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </Svg>
);

export default function Welcome() {
  const insets = useSafeAreaInsets();
  const { user, signInWithGoogle, signInDemo } = useAuth();
  const [busy, setBusy] = useState<'google' | 'demo' | null>(null);
  const [googleEnabled, setGoogleEnabled] = useState(true);

  useEffect(() => {
    api.config().then((c) => setGoogleEnabled(c.googleEnabled)).catch(() => undefined);
  }, []);

  const run = (kind: 'google' | 'demo', fn: () => Promise<void>) => async () => {
    setBusy(kind);
    try {
      await fn();
    } catch (err: any) {
      const msg = err?.message ?? 'Please try again.';
      Platform.OS === 'web' ? globalThis.alert?.(msg) : Alert.alert('Sign-in failed', msg);
    } finally {
      setBusy(null);
    }
  };

  if (user) return <Redirect href="/" />;

  return (
    <View style={[styles.root, { paddingTop: insets.top + space.md, paddingBottom: insets.bottom + space.lg }]}>
      <LinearGradient colors={['#F3EEFF', '#FAFAF9']} style={StyleSheet.absoluteFill} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 0.6 }} />

      <View style={styles.brand}>
        <View style={styles.brandDot} />
        <Text variant="heading" style={{ letterSpacing: -0.6 }}>MiniU</Text>
        <View style={styles.tag}><Text variant="label" style={{ fontSize: 11 }} muted>24/7 AI assistant</Text></View>
      </View>

      <View style={styles.hero}>
        <Orb size={210} />
      </View>

      <View style={{ gap: space.sm }}>
        <Text variant="display" style={{ fontSize: 40, lineHeight: 44 }}>Your mini you.{'\n'}Working 24/7.</Text>
        <Text variant="body" muted style={{ fontSize: 16, lineHeight: 24 }}>
          MiniU reads your inbox, runs your calendar and briefs your day — across all of Google Workspace. One prompt away.
        </Text>
      </View>

      <View style={styles.apps}>
        {APPS.map((a) => (
          <View key={a.label} style={styles.app}>
            <Feather name={a.icon} size={13} color={colors.text} />
            <Text variant="label" style={{ fontSize: 12 }}>{a.label}</Text>
          </View>
        ))}
      </View>

      <View style={{ gap: space.sm, marginTop: 'auto' }}>
        <Button
          label="Continue with Google"
          leading={<View style={styles.gWrap}><GoogleG /></View>}
          onPress={run('google', async () => {
            if (!googleEnabled) throw new Error('Google sign-in is not configured on this server yet. Try the live demo instead.');
            await signInWithGoogle();
          })}
          loading={busy === 'google'}
        />
        <Button label="Try the live demo" variant="outline" iconRight="arrow-right" onPress={run('demo', signInDemo)} loading={busy === 'demo'} />
        <Text variant="small" muted center style={{ marginTop: space.xs, fontSize: 12 }}>
          Powered by gpt-oss-120b on Groq · Your data stays encrypted
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: space.xl },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.ink },
  tag: { marginLeft: 4, paddingHorizontal: 8, height: 22, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.7)', borderWidth: 1, borderColor: colors.border, justifyContent: 'center' },
  hero: { alignItems: 'center', justifyContent: 'center', flex: 1, minHeight: 240 },
  apps: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: space.lg },
  app: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 11, height: 30, borderRadius: radius.pill, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  gWrap: { width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
});
