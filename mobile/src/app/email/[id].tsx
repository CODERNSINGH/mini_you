/** Email detail: AI summary + editable suggested reply → save as draft or send. */
import { Feather } from '@expo/vector-icons';
import { useMutation } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Avatar, Button, CategoryBadge, IconButton, Mascot, Text } from '@/components';
import { api } from '@/lib/api';
import { ago } from '@/lib/format';
import { useInbox } from '@/lib/queries';
import { RequireAuth } from '@/components/RequireAuth';
import { colors, outline, radius, shadow, space } from '@/theme/tokens';

function EmailDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const email = useInbox().data?.items.find((e) => e.id === id);
  const [reply, setReply] = useState(email?.suggested_reply ?? '');
  const [done, setDone] = useState<'sent' | 'drafted' | null>(null);

  const mutate = useMutation({
    mutationFn: (send: boolean) =>
      api.reply({
        to: email!.from_email!,
        subject: email!.subject?.startsWith('Re:') ? email!.subject : `Re: ${email!.subject}`,
        body: reply,
        threadId: email!.thread_id ?? undefined,
        send,
      }),
    onSuccess: (r) => setDone(r.status),
  });

  const close = () => (router.canGoBack() ? router.back() : router.replace('/inbox'));

  if (!email) {
    return (
      <View style={[styles.root, { paddingTop: insets.top + space.md }]}>
        <IconButton icon="x" label="Close" onPress={close} />
        <Text variant="body" muted style={{ marginTop: space.xl }}>This email is no longer available.</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[styles.root, { paddingTop: insets.top + space.md, paddingBottom: insets.bottom + space.xxl }]}>
        <View style={styles.top}>
          <CategoryBadge value={email.category} />
          <IconButton icon="x" label="Close" onPress={close} />
        </View>

        <Text variant="title" style={{ marginTop: space.lg }}>{email.subject}</Text>

        <View style={styles.from}>
          <Avatar name={email.from_name} size={40} />
          <View style={{ flex: 1 }}>
            <Text variant="bodyMedium">{email.from_name}</Text>
            <Text variant="small" muted>{email.from_email}</Text>
          </View>
          <Text variant="small" muted>{ago(email.received_at)}</Text>
        </View>

        <View style={styles.summary}>
          <View style={styles.summaryHead}>
            <Text variant="overline">Mini's summary</Text>
          </View>
          <View style={styles.summaryMascot} pointerEvents="none"><Mascot pose="mail" size={78} /></View>
          <Text variant="body" style={{ fontSize: 16, lineHeight: 24 }}>{email.summary}</Text>
        </View>

        {email.suggested_reply !== null && (
          <>
            <View style={styles.replyHead}>
              <Feather name="corner-up-left" size={15} color={colors.textMuted} />
              <Text variant="label" muted>Suggested reply · edit before sending</Text>
            </View>
            <TextInput value={reply} onChangeText={setReply} multiline style={styles.reply} placeholder="Write a reply…" placeholderTextColor={colors.textSubtle} />

            {done ? (
              <View style={styles.done}>
                <Feather name="check-circle" size={18} color={colors.success} />
                <Text variant="bodyMedium" color={colors.success}>{done === 'sent' ? 'Reply sent' : 'Saved to Gmail drafts'}</Text>
              </View>
            ) : (
              <View style={styles.actions}>
                <Button label="Save draft" variant="outline" icon="edit-3" style={{ flex: 1 }} onPress={() => mutate.mutate(false)} loading={mutate.isPending && mutate.variables === false} disabled={!reply.trim()} />
                <Button label="Send" icon="send" style={{ flex: 1 }} onPress={() => mutate.mutate(true)} loading={mutate.isPending && mutate.variables === true} disabled={!reply.trim()} />
              </View>
            )}
            {mutate.error && <Text variant="small" color={colors.danger} style={{ marginTop: space.sm }}>{(mutate.error as Error).message}</Text>}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { paddingHorizontal: space.lg, backgroundColor: colors.bg, flexGrow: 1 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  from: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.lg },
  summary: { marginTop: 56, padding: space.lg, paddingTop: space.lg, borderRadius: radius.lg, backgroundColor: colors.yellow, ...outline, ...shadow.card, gap: space.sm },
  summaryMascot: { position: 'absolute', right: 10, top: -66 },
  summaryHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  replyHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: space.xl, marginBottom: space.sm },
  reply: { minHeight: 220, padding: space.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.ink, ...shadow.small, fontFamily: 'Inter_400Regular', fontSize: 15, lineHeight: 22, color: colors.text, textAlignVertical: 'top' },
  actions: { flexDirection: 'row', gap: space.sm, marginTop: space.md },
  done: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: space.md, padding: space.md, borderRadius: radius.md, backgroundColor: '#DDF5E8', ...outline },
});

export default function EmailDetailRoute() {
  return (
    <RequireAuth>
      <EmailDetail />
    </RequireAuth>
  );
}
