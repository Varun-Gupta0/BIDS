import { PropsWithChildren } from 'react';
import { View } from 'react-native';

export function Card({ children }: PropsWithChildren) {
  return (
    <View className="mb-3 rounded-[14px] bg-bids-card p-4 shadow-sm border border-[#2A2A2A]">
      {children}
    </View>
  );
}
