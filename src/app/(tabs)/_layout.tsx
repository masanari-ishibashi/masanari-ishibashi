import { Tabs } from 'expo-router';
import { Text, useColorScheme } from 'react-native';

// Tab bar colors are resolved here (not via className) since the navigator
// styling API takes plain values. Emoji icons keep the bar warm and avoid an
// extra icon dependency.
export default function TabsLayout() {
  const dark = useColorScheme() === 'dark';
  const palette = dark
    ? { bar: '#1c1c1a', border: '#383733', active: '#f0efeb', inactive: '#7c7972' }
    : { bar: '#ffffff', border: '#e7e5e0', active: '#1c1b18', inactive: '#8c8982' };

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.active,
        tabBarInactiveTintColor: palette.inactive,
        tabBarStyle: {
          backgroundColor: palette.bar,
          borderTopColor: palette.border,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: '記録',
          tabBarIcon: ({ focused }) => <TabEmoji emoji="📖" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="reflect"
        options={{
          title: 'ふりかえり',
          tabBarIcon: ({ focused }) => <TabEmoji emoji="🍃" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: '設定',
          tabBarIcon: ({ focused }) => <TabEmoji emoji="⚙️" focused={focused} />,
        }}
      />
    </Tabs>
  );
}

function TabEmoji({ emoji, focused }: { emoji: string; focused: boolean }) {
  return (
    <Text style={{ fontSize: 18, opacity: focused ? 1 : 0.5 }}>{emoji}</Text>
  );
}
