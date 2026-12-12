import { useColorScheme } from 'react-native';

// Marca 4 · Racha: Aqua Splash como color principal, naranja como resalte.
export const brand = {
  aqua: '#85CED1',
  aquaStrong: '#3FA9AE',
  orange: '#FF4A1C',
  ink: '#0B0B0C',
};

const dark = {
  mode: 'dark' as const,
  bg: '#0B0B0C',
  surface: '#18181A',
  line: '#2A2A2D',
  text: '#F5F5F2',
  muted: '#A0A09A',
  pending: '#8A8A84',
  current: '#10282A',
  currentBorder: brand.aqua,
};

const light = {
  mode: 'light' as const,
  bg: '#F5F5F2',
  surface: '#FFFFFF',
  line: '#E3E3DE',
  text: '#0B0B0C',
  muted: '#5E5E5A',
  pending: '#77776F',
  current: '#E6F5F6',
  currentBorder: brand.aquaStrong,
};

export type Theme = typeof dark | typeof light;

export function useTheme(): Theme {
  return useColorScheme() === 'light' ? light : dark;
}

export const fonts = {
  display: 'Archivo_800ExtraBold',
  displayBold: 'Archivo_700Bold',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemi: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
};
