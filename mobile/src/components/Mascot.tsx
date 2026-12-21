/**
 * "Mini" — MiniU's mascot. An original cartoon kid in a yellow hoodie, drawn in SVG.
 *
 * Poses map to what the assistant is doing:
 *   wave       greeting / welcome
 *   think      working on your request
 *   mail       reading your inbox
 *   calendar   your schedule
 *   celebrate  done / inbox zero
 *   sleep      nothing left today
 *   idle       default
 *   face       head only — for small avatars (chat, tab bar, cards)
 */
import { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

export type MascotPose = 'idle' | 'wave' | 'think' | 'mail' | 'calendar' | 'celebrate' | 'sleep' | 'face';

const INK = '#1A1A1A';
const SKIN = '#FFD9B8';
const HAIR = '#2A211C';
const HOODIE = '#FFC93C';
const RED = '#FF5A3C';
const MOUTH = '#8A2A1E';
const W = 4; // outline width

/** A sleeve + hand: thick ink stroke underneath, yellow on top = outlined cartoon arm. */
function Arm({ d, hand }: { d: string; hand: [number, number] }) {
  return (
    <G>
      <Path d={d} stroke={INK} strokeWidth={22} strokeLinecap="round" fill="none" />
      <Path d={d} stroke={HOODIE} strokeWidth={14} strokeLinecap="round" fill="none" />
      <Circle cx={hand[0]} cy={hand[1]} r={9} fill={SKIN} stroke={INK} strokeWidth={3} />
    </G>
  );
}

const ARMS_DOWN = (
  <>
    <Arm d="M62 174 Q48 190 52 206" hand={[52, 208]} />
    <Arm d="M138 174 Q152 190 148 206" hand={[148, 208]} />
  </>
);

const HOLDING = (
  <>
    <Arm d="M62 174 Q56 190 70 196" hand={[72, 196]} />
    <Arm d="M138 174 Q144 190 130 196" hand={[128, 196]} />
  </>
);

function Body() {
  return (
    <G>
      <Path d="M50 218 C50 172 70 152 100 152 C130 152 150 172 150 218 Z" fill={HOODIE} stroke={INK} strokeWidth={W} strokeLinejoin="round" />
      {/* hoodie strings + pocket */}
      <Path d="M90 158 L88 176 M110 158 L112 176" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <Path d="M76 198 Q100 206 124 198" stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" />
      {/* little red "U" badge */}
      <Circle cx={128} cy={180} r={7} fill={RED} stroke={INK} strokeWidth={2.5} />
    </G>
  );
}

function Head({ pose }: { pose: MascotPose }) {
  const asleep = pose === 'sleep';
  return (
    <G transform={asleep ? 'rotate(-8 100 92)' : undefined}>
      {/* ears */}
      <Circle cx={41} cy={98} r={10} fill={SKIN} stroke={INK} strokeWidth={W} />
      <Circle cx={159} cy={98} r={10} fill={SKIN} stroke={INK} strokeWidth={W} />
      {/* face */}
      <Ellipse cx={100} cy={94} rx={60} ry={56} fill={SKIN} stroke={INK} strokeWidth={W} />
      {/* hair: rounded cap with three spikes */}
      <Path
        d="M42 86 C38 44 70 28 100 30 C132 28 164 44 158 86 C152 72 142 64 130 64 L124 50 L114 64 L102 46 L92 64 L80 52 L72 66 C60 66 48 74 42 86 Z"
        fill={HAIR}
        stroke={INK}
        strokeWidth={W}
        strokeLinejoin="round"
      />
      {/* brows */}
      <Path d="M68 80 Q78 74 88 80" stroke={INK} strokeWidth={3.5} strokeLinecap="round" fill="none" />
      <Path d="M112 80 Q122 74 132 80" stroke={INK} strokeWidth={3.5} strokeLinecap="round" fill="none" />
      {/* eyes */}
      {asleep ? (
        <>
          <Path d="M70 100 Q78 107 86 100" stroke={INK} strokeWidth={3.5} strokeLinecap="round" fill="none" />
          <Path d="M114 100 Q122 107 130 100" stroke={INK} strokeWidth={3.5} strokeLinecap="round" fill="none" />
        </>
      ) : (
        <>
          <Ellipse cx={78} cy={99} rx={9} ry={11} fill="#fff" stroke={INK} strokeWidth={3} />
          <Ellipse cx={122} cy={99} rx={9} ry={11} fill="#fff" stroke={INK} strokeWidth={3} />
          <Circle cx={pose === 'think' ? 82 : 80} cy={pose === 'think' ? 96 : 101} r={5} fill={INK} />
          <Circle cx={pose === 'think' ? 126 : 124} cy={pose === 'think' ? 96 : 101} r={5} fill={INK} />
          <Circle cx={pose === 'think' ? 84 : 82} cy={pose === 'think' ? 94 : 99} r={1.6} fill="#fff" />
          <Circle cx={pose === 'think' ? 128 : 126} cy={pose === 'think' ? 94 : 99} r={1.6} fill="#fff" />
        </>
      )}
      {/* cheeks */}
      <Circle cx={64} cy={118} r={8} fill="#FF8F7A" opacity={0.55} />
      <Circle cx={136} cy={118} r={8} fill="#FF8F7A" opacity={0.55} />
      {/* mouth */}
      {pose === 'celebrate' || pose === 'wave' ? (
        <Path d="M84 118 Q100 142 116 118 Z" fill={MOUTH} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      ) : pose === 'think' ? (
        <Ellipse cx={106} cy={125} rx={5} ry={6} fill={MOUTH} stroke={INK} strokeWidth={3} />
      ) : asleep ? (
        <Path d="M95 125 Q100 129 105 125" stroke={INK} strokeWidth={3} strokeLinecap="round" fill="none" />
      ) : (
        <Path d="M87 120 Q100 133 113 120" stroke={INK} strokeWidth={3.5} strokeLinecap="round" fill="none" />
      )}
    </G>
  );
}

function Props({ pose }: { pose: MascotPose }) {
  switch (pose) {
    case 'wave':
      return (
        <>
          <Arm d="M62 174 Q48 190 52 206" hand={[52, 208]} />
          <Arm d="M138 172 Q160 152 164 126" hand={[165, 118]} />
          <Path d="M178 104 Q185 112 179 122 M186 96 Q196 110 188 126" stroke={INK} strokeWidth={3} strokeLinecap="round" fill="none" />
        </>
      );
    case 'think':
      return (
        <>
          <Arm d="M62 174 Q48 190 52 206" hand={[52, 208]} />
          <Arm d="M138 174 Q150 160 126 148" hand={[120, 146]} />
          <Circle cx={162} cy={54} r={4} fill="#fff" stroke={INK} strokeWidth={2.5} />
          <Circle cx={172} cy={38} r={6} fill="#fff" stroke={INK} strokeWidth={2.5} />
          <Circle cx={186} cy={18} r={10} fill="#fff" stroke={INK} strokeWidth={2.5} />
        </>
      );
    case 'mail':
      return (
        <>
          {HOLDING}
          <Rect x={66} y={166} width={68} height={44} rx={4} fill="#fff" stroke={INK} strokeWidth={W} />
          <Path d="M66 168 L100 192 L134 168" stroke={INK} strokeWidth={3} fill="none" strokeLinejoin="round" />
          <Circle cx={100} cy={192} r={6} fill={RED} stroke={INK} strokeWidth={2.5} />
          <Circle cx={72} cy={196} r={9} fill={SKIN} stroke={INK} strokeWidth={3} />
          <Circle cx={128} cy={196} r={9} fill={SKIN} stroke={INK} strokeWidth={3} />
        </>
      );
    case 'calendar':
      return (
        <>
          {HOLDING}
          <Rect x={66} y={160} width={68} height={54} rx={6} fill="#fff" stroke={INK} strokeWidth={W} />
          <Path d="M68 162 H132 V176 H68 Z" fill={RED} />
          <Path d="M66 176 H134" stroke={INK} strokeWidth={3} />
          <Path d="M82 154 V166 M118 154 V166" stroke={INK} strokeWidth={4} strokeLinecap="round" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3].map((c) => (
              <Rect key={`${r}${c}`} x={76 + c * 13} y={182 + r * 10} width={7} height={6} rx={1.5} fill={r === 1 && c === 2 ? RED : '#D9CBB0'} />
            )),
          )}
          <Circle cx={72} cy={200} r={9} fill={SKIN} stroke={INK} strokeWidth={3} />
          <Circle cx={128} cy={200} r={9} fill={SKIN} stroke={INK} strokeWidth={3} />
        </>
      );
    case 'celebrate':
      return (
        <>
          <Arm d="M62 172 Q40 152 36 126" hand={[35, 118]} />
          <Arm d="M138 172 Q160 152 164 126" hand={[165, 118]} />
          <Rect x={20} y={40} width={8} height={14} rx={2} fill={RED} transform="rotate(-20 24 47)" />
          <Rect x={172} y={36} width={8} height={14} rx={2} fill="#3D7BFF" transform="rotate(25 176 43)" />
          <Circle cx={34} cy={80} r={4} fill="#2DB57A" />
          <Circle cx={170} cy={76} r={4} fill={HOODIE} stroke={INK} strokeWidth={1.5} />
          <Rect x={150} y={14} width={7} height={12} rx={2} fill="#2DB57A" transform="rotate(-35 153 20)" />
          <Rect x={44} y={12} width={7} height={12} rx={2} fill={HOODIE} transform="rotate(30 47 18)" />
        </>
      );
    case 'sleep':
      return (
        <>
          {ARMS_DOWN}
          <Path d="M152 40 H166 L152 54 H166" stroke={INK} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <Path d="M172 18 H182 L172 28 H182" stroke={INK} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      );
    default:
      return ARMS_DOWN;
  }
}

interface Props {
  pose?: MascotPose;
  size?: number;
  /** Gentle bounce. Faster while thinking. */
  animated?: boolean;
}

export function Mascot({ pose = 'idle', size = 160, animated = true }: Props) {
  const bob = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!animated) return;
    const half = pose === 'think' ? 380 : pose === 'sleep' ? 1600 : 900;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: half, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: half, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [animated, pose, bob]);

  const face = pose === 'face';
  const lift = face ? size * 0.04 : size * 0.025;
  const translateY = bob.interpolate({ inputRange: [0, 1], outputRange: [0, -lift] });
  const height = face ? size : size * 1.1;

  return (
    <Animated.View style={{ width: size, height, transform: [{ translateY }] }}>
      <Svg width={size} height={height} viewBox={face ? '28 22 144 140' : '0 0 200 220'}>
        {!face && <Body />}
        <Head pose={face ? 'idle' : pose} />
        {!face && <Props pose={pose} />}
      </Svg>
    </Animated.View>
  );
}
