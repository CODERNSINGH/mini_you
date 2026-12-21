import { Text as RNText, type TextProps } from 'react-native';
import { colors, type as typeScale, type TypeVariant } from '@/theme/tokens';

interface Props extends TextProps {
  variant?: TypeVariant;
  color?: string;
  muted?: boolean;
  center?: boolean;
}

/** The only text component in the app — guarantees consistent typography. */
export function Text({ variant = 'body', color, muted, center, style, ...rest }: Props) {
  return (
    <RNText
      {...rest}
      style={[
        typeScale[variant],
        { color: color ?? (muted ? colors.textMuted : colors.text) },
        center && { textAlign: 'center' },
        style,
      ]}
    />
  );
}
