import type { Variants } from 'framer-motion';

export const OB_EASE = [0.32, 0.72, 0, 1] as const;

export const OB_TRANSITION = {
  fast: { duration: 0.15, ease: OB_EASE },
  base: { duration: 0.22, ease: OB_EASE },
  slow: { duration: 0.3, ease: OB_EASE },
} as const;

export const fadeInUp: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.22, ease: OB_EASE },
  },
};

export const staggerContainer: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.045,
      delayChildren: 0.02,
    },
  },
};

export const modalOverlayVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.22, ease: OB_EASE } },
  exit: { opacity: 0, transition: { duration: 0.15, ease: OB_EASE } },
};

export const modalPanelVariants: Variants = {
  hidden: { opacity: 0, scale: 0.97, y: 8 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.22, ease: OB_EASE },
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    y: 6,
    transition: { duration: 0.15, ease: OB_EASE },
  },
};

export const drawerPanelVariants: Variants = {
  hidden: { x: '100%' },
  visible: {
    x: 0,
    transition: { duration: 0.24, ease: OB_EASE },
  },
  exit: {
    x: '100%',
    transition: { duration: 0.17, ease: OB_EASE },
  },
};
