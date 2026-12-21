/**
 * MiniU design tokens.
 * Direction: calm, editorial, ElevenLabs-inspired — warm off-white canvas, ink-black type,
 * pill buttons, hairline borders, and soft pastel gradients reserved for "AI" moments.
 */
export const colors = {
  bg: '#FAFAF9',
  surface: '#FFFFFF',
  surfaceMuted: '#F4F4F2',
  surfaceSunken: '#EFEFEC',
  border: '#ECECE9',
  borderStrong: '#DEDEDA',

  ink: '#0A0A0A',
  text: '#171717',
  textMuted: '#6E6E6A',
  textSubtle: '#A1A19C',
  inverse: '#FFFFFF',

  success: '#1F9D57',
  danger: '#E5484D',
  live: '#22C55E',
} as const;

export const category = {
  urgent: { fg: '#D93036', bg: '#FDECEC', label: 'Urgent' },
  action: { fg: '#B4690E', bg: '#FFF3DF', label: 'Needs reply' },
  fyi: { fg: '#3A5CCC', bg: '#ECF1FE', label: 'FYI' },
  promo: { fg: '#7A7A75', bg: '#F1F1EE', label: 'Promo' },
} as const;
export type Category = keyof typeof category;

/** Each mini agent has its own gradient identity. */
export const agentPalette: Record<string, { colors: [string, string]; icon: string; label: string }> = {
  inbox: { colors: ['#B9D2FF', '#5B7CFA'], icon: 'mail', label: 'Inbox' },
  calendar: { colors: ['#FFD3B8', '#FF7A45'], icon: 'calendar', label: 'Calendar' },
  drive: { colors: ['#BFF2DC', '#2FB67C'], icon: 'folder', label: 'Drive' },
  docs: { colors: ['#D7C8FF', '#7C5CF5'], icon: 'file-text', label: 'Docs & Sheets' },
  notes: { colors: ['#FFEAA8', '#F2B705'], icon: 'edit-3', label: 'Notes' },
  briefing: { colors: ['#FFC6DF', '#EC4C94'], icon: 'sun', label: 'Briefing' },
};

/** The signature orb gradient. */
export const orbColors = ['#9CC3FF', '#C7A8FF', '#FFB5D0', '#9BE7D8'] as const;

export const radius = { xs: 8, sm: 12, md: 16, lg: 22, xl: 28, pill: 999 } as const;
export const space = { xxs: 4, xs: 8, sm: 12, md: 16, lg: 20, xl: 24, xxl: 32, xxxl: 48 } as const;

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const type = {
  display: { fontFamily: fonts.semibold, fontSize: 36, lineHeight: 40, letterSpacing: -1.4 },
  title: { fontFamily: fonts.semibold, fontSize: 26, lineHeight: 32, letterSpacing: -0.8 },
  heading: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 24, letterSpacing: -0.3 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, letterSpacing: -0.1 },
  bodyMedium: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 22, letterSpacing: -0.1 },
  small: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, letterSpacing: -0.05 },
  overline: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, letterSpacing: 0.8, textTransform: 'uppercase' as const },
} as const;
export type TypeVariant = keyof typeof type;

export const shadow = {
  card: {
    shadowColor: '#0A0A0A',
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  float: {
    shadowColor: '#0A0A0A',
    shadowOpacity: 0.1,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
} as const;
