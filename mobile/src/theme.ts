// Light, warm, minimal. Black is the action colour; red is kept for emergencies only.
export const colors = {
  bg: '#F3F2EE',
  surface: '#FFFFFF',
  surfaceAlt: '#ECEAE5',
  border: '#E4E1DA',
  borderStrong: '#D3CFC6',
  text: '#121212',
  textMuted: '#6B6965',
  textDim: '#A19E98',
  ink: '#121212',
  onInk: '#FFFFFF',
  red: '#E5484D',
  redSoft: '#FCEBEA',
  green: '#2F9E6B',
  greenSoft: '#E6F4EC',
  amber: '#C98A16',
  amberSoft: '#FBF1DC',
  blue: '#3E63DD',
  blueSoft: '#E9EEFC',
  violet: '#6E56CF',
  violetSoft: '#EEEAFB',
  white: '#FFFFFF',
  // Aliases kept so shared components stay monochrome.
  brand: '#121212',
  brandSoft: '#ECEAE5',
  // Exit markers on the evacuation map.
  lime: '#2F9E6B',
  limeDeep: '#2F9E6B',
  limeSoft: '#E6F4EC',
};

/** Solid fills (kept as gradients of one colour so styles stay monochrome). */
export const gradients = {
  brand: 'linear-gradient(#121212, #121212)',
  sos: 'linear-gradient(#121212, #121212)',
};

export const font = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  serif: 'InstrumentSerif_400Regular',
  serifItalic: 'InstrumentSerif_400Regular_Italic',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 12, md: 18, lg: 28, pill: 999 };

/** Soft, low shadow used for floating white surfaces. */
export const shadow = {
  boxShadow: '0px 6px 24px rgba(20, 18, 14, 0.07)',
} as const;

export type Tone = 'red' | 'green' | 'amber' | 'blue' | 'violet' | 'neutral';

export function toneColor(tone: Tone) {
  switch (tone) {
    case 'red':
      return { fg: colors.red, bg: colors.redSoft };
    case 'green':
      return { fg: colors.green, bg: colors.greenSoft };
    case 'amber':
      return { fg: colors.amber, bg: colors.amberSoft };
    case 'blue':
      return { fg: colors.blue, bg: colors.blueSoft };
    case 'violet':
      return { fg: colors.violet, bg: colors.violetSoft };
    default:
      return { fg: colors.text, bg: colors.surfaceAlt };
  }
}

export function severityTone(severity?: string): Tone {
  const s = String(severity || '').toLowerCase();
  if (['critical', 'high', 'danger'].includes(s)) return 'red';
  if (['medium', 'moderate', 'warning'].includes(s)) return 'amber';
  if (['low', 'safe'].includes(s)) return 'green';
  return 'blue';
}
