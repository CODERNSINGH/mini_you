import { Redirect, Tabs } from 'expo-router';
import { TabBar } from '@/components/TabBar';
import { useAuth } from '@/lib/auth';

export default function TabsLayout() {
  const { user } = useAuth();
  if (!user) return <Redirect href="/welcome" />;
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="inbox" />
      <Tabs.Screen name="ask" />
      <Tabs.Screen name="calendar" />
      <Tabs.Screen name="agents" />
    </Tabs>
  );
}
