import type { ReactNode } from 'react';
import { View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

// Consistent screen background + safe-area handling for every route.
export function Screen({
  children,
  edges = ['top'],
}: {
  children: ReactNode;
  edges?: Edge[];
}) {
  return (
    <SafeAreaView edges={edges} className="flex-1 bg-bg">
      <View className="flex-1">{children}</View>
    </SafeAreaView>
  );
}
