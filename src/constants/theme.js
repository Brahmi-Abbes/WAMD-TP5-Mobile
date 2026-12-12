/**
 * Theme Constants for PageTurner Mobile
 * Consistent warm literary palette adapted from the PageTurner web experience.
 */

export const colors = {
  // Brand accents
  primary: '#c0583e', // Terracotta
  primaryHover: '#aa4c34',
  primaryLight: '#fbeae6',
  primaryBorder: '#f0bbb1',

  // Neutrals & Surfaces
  background: '#f9f7f4', // Warm cream paper
  card: '#ffffff',
  surfaceSubtle: '#f4efe7',
  border: '#e7e2d8',
  borderLight: '#f2ede5',

  // Typography
  text: '#2e2926', // Charcoal espresso
  textMuted: '#766e65',
  textLight: '#9a9388',

  // Functional / Status
  success: '#2e6b4d', // Forest green
  successLight: '#f0f7f3',
  successBorder: '#b7dfc8',

  danger: '#a03c28', // Brick red
  dangerLight: '#fff5f3',
  dangerBorder: '#f0bbb1',

  warning: '#b45309',
  warningLight: '#fffbeb',
  warningBorder: '#fde68a',

  shadowColor: '#2e2926',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const typography = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 17,
  xl: 20,
  xxl: 24,
  title: 28,

  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
};

export const borderRadius = {
  xs: 4,
  sm: 6,
  md: 10,
  lg: 14,
  full: 9999,
};

export const shadows = {
  card: {
    shadowColor: colors.shadowColor,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  modal: {
    shadowColor: colors.shadowColor,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
  },
  subtle: {
    shadowColor: colors.shadowColor,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
};
