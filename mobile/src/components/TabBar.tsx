import { Feather } from '@expo/vector-icons';
import type { BottomTabBarProps } from 'expo-router/tabs';
import * as Haptics from 'expo-haptics';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow } from '@/theme/tokens';
import { Orb } from './Orb';
import { Text } from './Text';

const ICONS: Record<string, keyof typeof Feather.glyphMap> = {
  index: 'home',
  inbox: 'inbox',
  calendar: 'calendar',
  agents: 'cpu',
};
const LABELS: Record<string, string> = { index: 'Home', inbox: 'Inbox', calendar: 'Calendar', agents: 'Agents' };

/** Floating pill tab bar with a raised "Ask" orb in the middle — MiniU is always one tap away. */
export function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 14) }]}>
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const onPress = () => {
            if (Platform.OS !== 'web') Haptics.selectionAsync();
            if (!focused) navigateToTab(route.key);
          };

          if (route.name === 'ask') {
            return (
              <Pressable key={route.key} onPress={onPress} accessibilityLabel="Ask MiniU" style={styles.askBtn}>
                <Orb size={34} />
              </Pressable>
            );
          }
          return (
            <Pressable key={route.key} onPress={onPress} style={styles.tab} accessibilityRole="tab" accessibilityState={{ selected: focused }}>
              <Feather name={ICONS[route.name] ?? 'circle'} size={20} color={focused ? colors.ink : colors.textSubtle} />
              <Text variant="label" style={{ fontSize: 10.5, marginTop: 2 }} color={focused ? colors.ink : colors.textSubtle}>
                {LABELS[route.name]}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingHorizontal: 16 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    height: 66,
    width: '100%',
    maxWidth: 420,
    ...shadow.float,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', height: '100%' },
  askBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 6,
  },
});
