/**
 * MiniU design tokens — "warm cartoon".
 * Cream paper canvas, bold ink outlines, flat primary colours and hard offset shadows,
 * like a comic strip. The mascot ("Mini") carries the personality; the UI stays calm around it.
 */
export const colors = {
  bg: '#FFF6E6',
  surface: '#FFFFFF',
  surfaceMuted: '#FFEFD3',
  surfaceSunken: '#F4E4C6',
  border: '#1A1A1A', // cartoon outline
  hairline: '#EBDDC4', // quiet separators inside cards
  borderStrong: '#1A1A1A',

  ink: '#1A1A1A',
  text: '#1A1A1A',
  textMuted: '#6B5E4B',
  textSubtle: '#A8987D',
  inverse: '#FFFFFF',

  red: '#FF5A3C',
  yellow: '#FFC93C',
  blue: '#3D7BFF',
  green: '#2DB57A',
  pink: '#FF8FB1',
  orange: '#FF9F1C',

  success: '#1F9D57',
  danger: '#E5484D',
  live: '#2DB57A',
} as const;

export const category = {
  urgent: { fg: '#C8321B', bg: '#FFE1DA', label: 'Urgent' },
  action: { fg: '#8A5A00', bg: '#FFEFB8', label: 'Needs reply' },
  fyi: { fg: '#2457C9', bg: '#E0EAFF', label: 'FYI' },
  promo: { fg: '#6B5E4B', bg: '#F4E4C6', label: 'Promo' },
} as const;
export type Category = keyof typeof category;

/** Each mini agent has a flat colour identity. */
export const agentPalette: Record<string, { color: string; icon: string; label: string }> = {
  inbox: { color: colors.blue, icon: 'mail', label: 'Inbox' },
  calendar: { color: colors.red, icon: 'calendar', label: 'Calendar' },
  drive: { color: colors.green, icon: 'folder', label: 'Drive' },
  docs: { color: colors.pink, icon: 'file-text', label: 'Docs & Sheets' },
  notes: { color: colors.yellow, icon: 'edit-3', label: 'Notes' },
  briefing: { color: colors.orange, icon: 'sun', label: 'Briefing' },
};

export const radius = { xs: 8, sm: 12, md: 16, lg: 20, xl: 26, pill: 999 } as const;
export const space = { xxs: 4, xs: 8, sm: 12, md: 16, lg: 20, xl: 24, xxl: 32, xxxl: 48 } as const;

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  display: 'Fredoka_600SemiBold',
  displayBold: 'Fredoka_700Bold',
} as const;

export const type = {
  display: { fontFamily: fonts.displayBold, fontSize: 38, lineHeight: 42, letterSpacing: -0.6 },
  title: { fontFamily: fonts.displayBold, fontSize: 28, lineHeight: 34, letterSpacing: -0.3 },
  heading: { fontFamily: fonts.display, fontSize: 19, lineHeight: 24, letterSpacing: -0.1 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, letterSpacing: -0.1 },
  bodyMedium: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22, letterSpacing: -0.1 },
  small: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18, letterSpacing: -0.05 },
  overline: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, letterSpacing: 0.9, textTransform: 'uppercase' as const },
} as const;
export type TypeVariant = keyof typeof type;

/** Hard offset "comic" shadows (RN 0.76+ boxShadow works on iOS, Android and web). */
export const shadow = {
  card: { boxShadow: '3px 3px 0px #1A1A1A' },
  float: { boxShadow: '4px 4px 0px #1A1A1A' },
  small: { boxShadow: '2px 2px 0px #1A1A1A' },
} as const;

/** Standard cartoon outline. */
export const outline = { borderWidth: 2, borderColor: colors.ink } as const;
