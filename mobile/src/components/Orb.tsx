/**
 * The MiniU orb — a slowly rotating, breathing pastel gradient.
 * It is the visual "presence" of the assistant: idle = slow drift, thinking = faster spin.
 * Built with react-native-svg + the core Animated API (works on iOS, Android and web).
 */
import { useEffect, useId, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Stop } from 'react-native-svg';

interface Props {
  size?: number;
  thinking?: boolean;
}

export function Orb({ size = 160, thinking = false }: Props) {
  // SVG gradient ids are global on web — make them unique per orb instance.
  const uid = useId().replace(/:/g, '');
  const id = (name: string) => `${name}-${uid}`;
  const spin = useRef(new Animated.Value(0)).current;
  const breathe = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    spin.setValue(0);
    const loop = Animated.loop(
      Animated.timing(spin, { toValue: 1, duration: thinking ? 2400 : 14000, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [thinking, spin]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(breathe, { toValue: 0, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [breathe]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const counter = spin.interpolate({ inputRange: [0, 1], outputRange: ['360deg', '0deg'] });
  const scale = breathe.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1.03] });

  return (
    <Animated.View style={{ width: size, height: size, transform: [{ scale }] }}>
      <Animated.View style={{ position: 'absolute', width: size, height: size, transform: [{ rotate }] }}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id={id('base')} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#A9CBFF" />
              <Stop offset="0.5" stopColor="#C9B2FF" />
              <Stop offset="1" stopColor="#FFC2D9" />
            </LinearGradient>
            <RadialGradient id={id('teal')} cx="25" cy="30" r="40" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#8EE6D2" stopOpacity="0.95" />
              <Stop offset="1" stopColor="#8EE6D2" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id={id('pink')} cx="78" cy="75" r="42" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#FF9EC4" stopOpacity="0.9" />
              <Stop offset="1" stopColor="#FF9EC4" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="50" cy="50" r="50" fill={`url(#${id('base')})`} />
          <Circle cx="50" cy="50" r="50" fill={`url(#${id('teal')})`} />
          <Circle cx="50" cy="50" r="50" fill={`url(#${id('pink')})`} />
        </Svg>
      </Animated.View>
      <Animated.View style={{ position: 'absolute', width: size, height: size, transform: [{ rotate: counter }] }}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Defs>
            <RadialGradient id={id('violet')} cx="70" cy="28" r="34" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#8F7BFF" stopOpacity="0.55" />
              <Stop offset="1" stopColor="#8F7BFF" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id={id('shine')} cx="38" cy="26" r="30" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.85" />
              <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="50" cy="50" r="50" fill={`url(#${id('violet')})`} />
          <Circle cx="50" cy="50" r="50" fill={`url(#${id('shine')})`} />
        </Svg>
      </Animated.View>
      {/* Soft inner rim so the orb reads as a sphere */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: Math.max(1, size / 80),
          borderColor: 'rgba(255,255,255,0.55)',
        }}
      />
    </Animated.View>
  );
}
