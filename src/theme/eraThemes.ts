import { BeatlesEraId, BeatlesEraMeta } from '../model/beatlesModels';

export interface EraPalette {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  background: string;
  onBackground: string;
  surface: string;
  onSurface: string;
  surfaceVariant: string;
  onSurfaceVariant: string;
  outline: string;
  displayFont: string;
  bodyFont: string;
  cardRadiusPx: number;
  isDark: boolean;
  isNowhereLandEra6: boolean;
}

export const ANTIQUE_BRASS = {
  light: '#F6DC92',
  mid: '#CFA046',
  deep: '#8C5F1C',
  rim: '#3A240E',
  ink: '#1B1209',
  parchment: '#FFF6E4',
  smokedPlate: 'rgba(26, 19, 13, 0.88)',
};

export const NOWHERE_LAND_MATCH_ACCENTS: Array<[string, string]> = [
  ['#FFE600', '#76FF03'],
  ['#00E5FF', '#B2FF59'],
  ['#FF9100', '#FF2E93'],
  ['#FFEA00', '#00E5FF'],
  ['#FF2E93', '#FFD600'],
  ['#00E676', '#FFD600'],
  ['#FF5252', '#69F0AE'],
  ['#E040FB', '#EEFF41'],
  ['#1DE9B6', '#FFAB40'],
  ['#FFD600', '#00E676'],
];

export function getEraPalette(
  era: BeatlesEraMeta,
  isNowhereLandEra6 = false,
  nowhereLandMatchIndex = 0
): EraPalette {
  if (isNowhereLandEra6) {
    const idx = Math.max(0, Math.min(NOWHERE_LAND_MATCH_ACCENTS.length - 1, nowhereLandMatchIndex));
    const [accentA, accentB] = NOWHERE_LAND_MATCH_ACCENTS[idx];
    return {
      primary: accentA,
      onPrimary: '#080E12',
      primaryContainer: '#242D16',
      onPrimaryContainer: accentA,
      secondary: accentB,
      onSecondary: '#080E12',
      background: '#0E161D',
      onBackground: '#FFFDE7',
      surface: '#121A22',
      onSurface: '#FFFDE7',
      surfaceVariant: '#1C2733',
      onSurfaceVariant: '#E6F4D7',
      outline: accentA,
      displayFont: '"Shrikhand", "Playfair Display", serif',
      bodyFont: '"Plus Jakarta Sans", sans-serif',
      cardRadiusPx: 24,
      isDark: true,
      isNowhereLandEra6: true,
    };
  }

  switch (era.id) {
    case BeatlesEraId.ERA_1_EARLY_YEARS:
      return {
        primary: '#141414',
        onPrimary: '#F2F0EA',
        primaryContainer: '#EAE6DC',
        onPrimaryContainer: '#141414',
        secondary: '#525252',
        onSecondary: '#F2F0EA',
        background: '#F2F0EA',
        onBackground: '#141414',
        surface: '#F8F6F1',
        onSurface: '#141414',
        surfaceVariant: '#EAE6DC',
        onSurfaceVariant: '#525252',
        outline: '#2B2B2B',
        displayFont: '"Playfair Display", Georgia, serif',
        bodyFont: '"Courier Prime", monospace',
        cardRadiusPx: 8,
        isDark: false,
        isNowhereLandEra6: false,
      };
    case BeatlesEraId.ERA_2_BEATLEMANIA:
      return {
        primary: '#131D33',
        onPrimary: '#FAF6EE',
        primaryContainer: '#DAE3F5',
        onPrimaryContainer: '#131D33',
        secondary: '#C43434',
        onSecondary: '#FFFFFF',
        background: '#FAF6EE',
        onBackground: '#131D33',
        surface: '#FFFFFF',
        onSurface: '#131D33',
        surfaceVariant: '#EEE6D8',
        onSurfaceVariant: '#475066',
        outline: '#BFA888',
        displayFont: '"Oswald", sans-serif',
        bodyFont: '"Plus Jakarta Sans", sans-serif',
        cardRadiusPx: 14,
        isDark: false,
        isNowhereLandEra6: false,
      };
    case BeatlesEraId.ERA_3_PSYCHEDELIC:
      return {
        primary: '#FFB800',
        onPrimary: '#18092B',
        primaryContainer: '#4B1D6E',
        onPrimaryContainer: '#FFF8EE',
        secondary: '#FF2E93',
        onSecondary: '#FFFFFF',
        background: '#18092B',
        onBackground: '#FFF8EE',
        surface: '#281146',
        onSurface: '#FFF8EE',
        surfaceVariant: '#3A1A61',
        onSurfaceVariant: '#E7D0FF',
        outline: '#00E5C3',
        displayFont: '"Shrikhand", "Playfair Display", serif',
        bodyFont: '"Plus Jakarta Sans", sans-serif',
        cardRadiusPx: 22,
        isDark: true,
        isNowhereLandEra6: false,
      };
    case BeatlesEraId.ERA_4_WHITE_ALBUM:
      return {
        primary: '#111111',
        onPrimary: '#FFFFFF',
        primaryContainer: '#F6F6F6',
        onPrimaryContainer: '#111111',
        secondary: '#666666',
        onSecondary: '#FFFFFF',
        background: '#FFFFFF',
        onBackground: '#111111',
        surface: '#FFFFFF',
        onSurface: '#111111',
        surfaceVariant: '#F2F2F2',
        onSurfaceVariant: '#555555',
        outline: '#DCDCDC',
        displayFont: '"Space Grotesk", sans-serif',
        bodyFont: '"JetBrains Mono", monospace',
        cardRadiusPx: 4,
        isDark: false,
        isNowhereLandEra6: false,
      };
    case BeatlesEraId.ERA_5_ABBEY_ROAD:
      return {
        primary: '#F2AA3C',
        onPrimary: '#1A1207',
        primaryContainer: '#3B2E1A',
        onPrimaryContainer: '#FFE5B4',
        secondary: '#7CA86B',
        onSecondary: '#0E1D11',
        background: '#1D2722',
        onBackground: '#FFF5E2',
        surface: '#27221B',
        onSurface: '#FFF5E2',
        surfaceVariant: '#332D24',
        onSurfaceVariant: '#D7CBB8',
        outline: '#B38A4B',
        displayFont: '"Fraunces", Georgia, serif',
        bodyFont: '"Plus Jakarta Sans", sans-serif',
        cardRadiusPx: 16,
        isDark: true,
        isNowhereLandEra6: false,
      };
  }
}
