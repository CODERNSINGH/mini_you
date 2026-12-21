/**
 * Ask — the "one prompt away" surface.
 * Each reply shows which mini agents worked on it and any tappable results (Meet links, docs, drafts).
 */
import { Feather } from '@expo/vector-icons';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Linking, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AgentChip, IconButton, Mascot, Text } from '@/components';
import { api } from '@/lib/api';
import { keys, useChatHistory } from '@/lib/queries';
import type { ChatAction, ChatMessage } from '@/lib/types';
import { colors, outline, radius, shadow, space } from '@/theme/tokens';

const STARTERS = [
  { icon: 'sun', color: colors.yellow, title: 'Plan my day', prompt: 'Plan my day — meetings, priorities and what needs a reply.' },
  { icon: 'calendar', color: colors.red, title: 'Reschedule a meeting', prompt: "Rahul wants to move tomorrow's 1:1 to Thursday 11am. Reschedule it with a Meet link and draft him a reply." },
  { icon: 'mail', color: colors.blue, title: 'Reply to Priya', prompt: "Draft a reply to Priya's roadmap email: cut the tour to 3 steps, Android widget is Q2." },
  { icon: 'search', color: colors.green, title: 'Find a file', prompt: 'Find the Q1 roadmap in my Drive.' },
] as const;

/** react-native-web renders multiline inputs as 2-row textareas by default. */
const WEB_SINGLE_ROW = (Platform.OS === 'web' ? { rows: 1 } : {}) as object;

const ACTION_ICON: Record<ChatAction['type'], keyof typeof Feather.glyphMap> = {
  meeting: 'video', doc: 'file-text', sheet: 'grid', draft: 'edit-3', sent: 'send', note: 'bookmark',
};

function ActionCard({ action }: { action: ChatAction }) {
  return (
    <Pressable disabled={!action.url} onPress={() => action.url && Linking.openURL(action.url)} style={styles.action}>
      <View style={styles.actionIcon}><Feather name={ACTION_ICON[action.type]} size={14} color={colors.ink} /></View>
      <Text variant="label" style={{ flex: 1 }} numberOfLines={1}>{action.label}</Text>
      {action.url ? <Feather name="arrow-up-right" size={15} color={colors.textMuted} /> : <Feather name="check" size={15} color={colors.success} />}
    </Pressable>
  );
}

function Bubble({ msg }: { msg: ChatMessage }) {
  if (msg.role === 'user') {
    return (
      <View style={styles.userBubble}>
        <Text variant="body" color="#fff">{msg.content}</Text>
      </View>
    );
  }
  return (
    <View style={styles.assistant}>
      <View style={styles.avatar}><Mascot pose="face" size={34} animated={false} /></View>
      <View style={{ flex: 1, gap: space.sm }}>
        <Text variant="body" style={{ lineHeight: 23 }}>{msg.content}</Text>
        {!!msg.actions?.length && <View style={{ gap: 6 }}>{msg.actions.map((a, i) => <ActionCard key={i} action={a} />)}</View>}
        {!!msg.agents.length && (
          <View style={styles.chips}>{msg.agents.map((a) => <AgentChip key={a} id={a} />)}</View>
        )}
      </View>
    </View>
  );
}

function Thinking() {
  const steps = ['Reading your workspace…', 'Asking the right agents…', 'Putting it together…'];
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % steps.length), 1600);
    return () => clearInterval(t);
  }, []);
  return (
    <View style={[styles.assistant, { alignItems: 'center' }]}>
      <Mascot pose="think" size={64} />
      <View style={styles.thinkingBubble}><Text variant="label">{steps[i]}</Text></View>
    </View>
  );
}

export default function Ask() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ prompt?: string }>();
  const qc = useQueryClient();
  const history = useChatHistory();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const handledPrompt = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (history.data) setMessages(history.data);
  }, [history.data]);

  const send = useMutation({
    mutationFn: api.chat,
    onMutate: (prompt) => {
      const now = new Date().toISOString();
      setMessages((m) => [...m, { id: `u-${now}`, role: 'user', content: prompt, agents: [], created_at: now }]);
    },
    onSuccess: (res) => {
      const now = new Date().toISOString();
      setMessages((m) => [...m, { id: `a-${now}`, role: 'assistant', content: res.reply, agents: res.agents, actions: res.actions, created_at: now }]);
      // Actions may have changed calendar / inbox / notes — refresh those screens.
      qc.invalidateQueries({ queryKey: ['calendar'] });
      qc.invalidateQueries({ queryKey: keys.agents });
      qc.invalidateQueries({ queryKey: keys.notes });
    },
    onError: (err: Error) => {
      const now = new Date().toISOString();
      setMessages((m) => [...m, { id: `e-${now}`, role: 'assistant', content: `⚠️ ${err.message}`, agents: [], created_at: now }]);
    },
  });

  const submit = (text = input) => {
    const prompt = text.trim();
    if (!prompt || send.isPending) return;
    setInput('');
    send.mutate(prompt);
  };

  // Prompts passed from Home suggestions run automatically, once.
  useEffect(() => {
    if (params.prompt && handledPrompt.current !== params.prompt && !history.isLoading) {
      handledPrompt.current = params.prompt;
      submit(params.prompt);
      router.setParams({ prompt: undefined });
    }
  }, [params.prompt, history.isLoading]);

  const clear = async () => {
    await api.clearChat();
    setMessages([]);
    qc.setQueryData(keys.chat, []);
  };

  const empty = messages.length === 0 && !send.isPending;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.top, { paddingTop: insets.top + space.sm }]}>
        <Text variant="heading">Ask MiniU</Text>
        {!empty && <IconButton icon="rotate-ccw" label="New chat" onPress={clear} />}
      </View>

      {empty ? (
        <View style={styles.empty}>
          <Mascot pose="wave" size={150} />
          <Text variant="title" center style={{ marginTop: space.md }}>What can I do for you?</Text>
          <Text variant="body" muted center style={{ marginTop: 6, maxWidth: 300 }}>
            Email, meetings, files, notes — just ask. I'll bring in the right agents.
          </Text>
          <View style={styles.starters}>
            {STARTERS.map((s) => (
              <Pressable key={s.title} onPress={() => submit(s.prompt)} style={({ pressed }) => [styles.starter, pressed && { opacity: 0.85 }]}>
                <View style={[styles.starterIcon, { backgroundColor: s.color }]}><Feather name={s.icon} size={15} color={colors.ink} /></View>
                <Text variant="label" style={{ marginTop: 10 }}>{s.title}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          renderItem={({ item }) => <Bubble msg={item} />}
          contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: space.xl }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          ListFooterComponent={send.isPending ? <Thinking /> : undefined}
          showsVerticalScrollIndicator={false}
        />
      )}

      <View style={[styles.composerWrap, { paddingBottom: insets.bottom + 96 }]}>
        <View style={styles.composer}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder="Message MiniU…"
            placeholderTextColor={colors.textSubtle}
            style={styles.input}
            multiline
            {...WEB_SINGLE_ROW}
            onSubmitEditing={() => submit()}
            blurOnSubmit
            returnKeyType="send"
          />
          <Pressable onPress={() => submit()} disabled={!input.trim() || send.isPending} style={[styles.send, (!input.trim() || send.isPending) && { opacity: 0.25 }]} accessibilityLabel="Send">
            <Feather name="arrow-up" size={18} color="#fff" />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg, paddingBottom: space.sm, minHeight: 56 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.lg },
  starters: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: space.xl, justifyContent: 'center' },
  starter: { width: '47%', padding: space.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.ink, ...shadow.small },
  starterIcon: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center', ...outline },
  avatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.yellow, ...outline, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  thinkingBubble: { backgroundColor: colors.surface, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, borderBottomLeftRadius: 4, ...outline },
  userBubble: { alignSelf: 'flex-end', maxWidth: '85%', backgroundColor: colors.blue, ...outline, ...shadow.small, paddingHorizontal: 16, paddingVertical: 11, borderRadius: 22, borderBottomRightRadius: 6 },
  assistant: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.ink },
  actionIcon: { width: 28, height: 28, borderRadius: 8, backgroundColor: colors.yellow, borderWidth: 1.5, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  composerWrap: { paddingHorizontal: space.lg, paddingTop: space.xs },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, backgroundColor: colors.surface, borderRadius: 28, borderWidth: 2, borderColor: colors.ink, paddingLeft: 18, paddingRight: 6, paddingVertical: 6 },
  input: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 15, color: colors.text, maxHeight: 120, paddingVertical: 10 },
  send: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.red, ...outline, alignItems: 'center', justifyContent: 'center' },
});
