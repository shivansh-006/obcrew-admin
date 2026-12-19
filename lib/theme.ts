/**
 * Single source of truth for OBCrew Admin (OBPARK INC Board-Approved Palette).
 * Synchronized with tailwind.config.js and app/globals.css.
 */
export const OBCREW_COLORS = {
  lime: '#D5E24A',
  limeHover: '#C6D43B',
  charcoal: '#2A2720',
  charcoalHover: '#1B1915',
  canvas: '#D0DDD4',
  surface: '#FFFFFF',
  surfaceTint: '#EAF2EF',
  sage: '#839D92',
  ink: '#263431',
  muted: '#78857F',
  border: '#A3B197',
  success: '#23865A',
  successHover: '#1C6D49',
  warning: '#E99A35',
  warningText: '#B57018',
  error: '#D94B45',
  errorHover: '#C03D37',
  dark: '#101817',
} as const;

export type ObcrewColorKey = keyof typeof OBCREW_COLORS;
