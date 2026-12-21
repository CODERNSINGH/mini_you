import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Button, Card, IconButton, Mascot, Screen, Skeleton, Text } from '@/components';
import { api } from '@/lib/api';
import { ago } from '@/lib/format';
import { useCreateNote, useDeleteNote, useNotes } from '@/lib/queries';
import { RequireAuth } from '@/components/RequireAuth';
import { colors, radius, space } from '@/theme/tokens';

function Notes() {
  const { data, isLoading } = useNotes();
  const create = useCreateNote();
  const remove = useDeleteNote();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  const save = () => {
    if (!title.trim()) return;
    create.mutate({ title: title.trim(), body }, { onSuccess: () => { setTitle(''); setBody(''); } });
  };

  const exportToDocs = async (id: string) => {
    const { url } = await api.exportNote(id);
    Linking.openURL(url);
  };

  return (
    <Screen contentStyle={{ paddingBottom: 60 }}>
      <View style={styles.top}>
        <IconButton icon="arrow-left" label="Back" onPress={() => router.back()} />
        <Text variant="heading">Notes</Text>
        <View style={{ width: 40 }} />
      </View>

      <Card style={{ gap: space.sm }}>
        <TextInput value={title} onChangeText={setTitle} placeholder="Title" placeholderTextColor={colors.textSubtle} style={[styles.input, styles.title]} />
        <TextInput value={body} onChangeText={setBody} placeholder="Write something to remember…" placeholderTextColor={colors.textSubtle} multiline style={[styles.input, { minHeight: 70 }]} />
        <Button label="Save note" size="sm" icon="plus" onPress={save} loading={create.isPending} disabled={!title.trim()} style={{ alignSelf: 'flex-end' }} />
      </Card>

      <View style={{ marginTop: space.xl, gap: space.sm }}>
        {isLoading ? (
          <Skeleton height={90} />
        ) : !data?.length ? (
          <View style={{ alignItems: 'center', gap: space.sm }}>
            <Mascot pose="think" size={110} />
            <Text variant="body" muted center>No notes yet. Tip: ask Mini "remember to…"</Text>
          </View>
        ) : (
          data.map((n) => (
            <Card key={n.id}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}>
                <View style={{ flex: 1 }}>
                  <Text variant="bodyMedium">{n.title}</Text>
                  {!!n.body && <Text variant="body" muted style={{ marginTop: 4 }}>{n.body}</Text>}
                  <Text variant="small" style={{ marginTop: space.sm, color: colors.textSubtle }}>{ago(n.updated_at)}</Text>
                </View>
                <Pressable onPress={() => exportToDocs(n.id)} hitSlop={8} style={styles.icon} accessibilityLabel="Export to Google Docs">
                  <Feather name="file-text" size={15} color={colors.ink} />
                </Pressable>
                <Pressable onPress={() => remove.mutate(n.id)} hitSlop={8} style={styles.icon} accessibilityLabel="Delete note">
                  <Feather name="trash-2" size={15} color={colors.textMuted} />
                </Pressable>
              </View>
            </Card>
          ))
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.xl },
  input: { fontFamily: 'Inter_400Regular', fontSize: 15, color: colors.text, textAlignVertical: 'top' },
  title: { fontFamily: 'Inter_600SemiBold', fontSize: 17 },
  icon: { width: 32, height: 32, borderRadius: radius.sm, backgroundColor: colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' },
});

export default function NotesRoute() {
  return (
    <RequireAuth>
      <Notes />
    </RequireAuth>
  );
}
