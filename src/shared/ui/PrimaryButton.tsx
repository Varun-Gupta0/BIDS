import { Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

export function PrimaryButton({ label, onPress, disabled }: Props) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        disabled={disabled}
        onPressIn={() => {
          scale.value = withSpring(0.95, { damping: 14, stiffness: 240 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 12, stiffness: 220 });
        }}
        onPress={onPress}
        className={[
          'rounded-xl px-4 py-3',
          disabled ? 'bg-[#3A3A3A]' : 'bg-bids-yellow',
        ].join(' ')}
      >
        <View className="absolute inset-0 rounded-xl opacity-20" />
        <Text className={['text-center font-semibold', disabled ? 'text-[#A0A0A0]' : 'text-black'].join(' ')}>
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}
