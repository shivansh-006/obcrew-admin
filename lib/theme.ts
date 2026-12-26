/**
 * Single source of truth for OBCrew Admin (OBPARK INC Enterprise Command Palette).
 * Synchronized with tailwind.config.js and app/globals.css.
 */
export const OBCREW_COLORS = {
  // Primary Brand & Command Surfaces
  void: '#0B1211',
  dark: '#101817',
  charcoalDeep: '#0E1715',
  charcoal: '#1A2623',
  charcoalHover: '#121C1A',
  charcoalSoft: '#23332F',

  // Signature Lime & Sage Accents
  lime: '#D5E24A',
  limeHover: '#C6D43B',
  sage: '#839D92',

  // Ambient Canvas & Data-Legible Surfaces
  canvas: '#D0DDD4',
  surface: '#FFFFFF',
  surfaceData: '#F7FAF8',
  surfaceTint: '#EAF2EF',
  border: '#A3B197',

  // High-Contrast Typography Ink
  ink: '#101817',
  inkSecondary: '#394A43',
  muted: '#52645D',
  textLight: '#F3F7F4',
  textLightMuted: '#A5B7AE',

  // Semantic Telemetry States
  success: '#1B744C',
  successHover: '#155C3C',
  warning: '#E99A35',
  warningText: '#93550B',
  error: '#C83731',
  errorHover: '#A92B26',
  cyan: '#1E6F78',
} as const;

export type ObcrewColorKey = keyof typeof OBCREW_COLORS;
