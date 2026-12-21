import { useEffect, useRef } from 'react';
import { Animated, type ViewStyle } from 'react-native';
import { colors, radius } from '@/theme/tokens';

/** Shimmering placeholder while AI content loads. */
export function Skeleton({ height = 16, width = '100%', style }: { height?: number; width?: number | `${number}%`; style?: ViewStyle }) {
  const pulse = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.5, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return <Animated.View style={[{ height, width, borderRadius: radius.xs, backgroundColor: colors.surfaceSunken, opacity: pulse }, style]} />;
}
