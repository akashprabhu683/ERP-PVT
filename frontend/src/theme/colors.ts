// =============================================================================
// CAMPUS ERP — Design System Tokens (APP UI Spec)
// Warm ecru paper canvas, editorial Playfair serif headings, deep pine green
// and golden amber accents, soft muted semantic badges.
// =============================================================================

import { Platform } from 'react-native';

export const Colors = {
  // ── Core Canvas & Surfaces ───────────────────────────────────────────────────
  background: '#FAF7F2',      // Warm vintage ecru / cream paper canvas
  surface: '#FFFFFF',         // Crisp white card & panel surface
  surfaceSubtle: '#F4EFE6',   // Inset container / soft row highlight
  surfaceHover: '#EFE8DC',    // Hover & pressed state
  surfaceRaised: '#FFFFFF',   // Modal, sheet, popover

  // ── Hairlines & Borders ─────────────────────────────────────────────────────
  border: '#E8E2D8',          // Soft warm hairline border
  borderDark: '#D4CDC1',      // Medium divider & frame border
  borderFocus: '#1B4D3E',     // Deep pine green focus border

  // ── Typography ───────────────────────────────────────────────────────────────
  text: '#1C1917',            // Deep warm ink charcoal — headings, primary labels
  textSecondary: '#5C564E',   // Warm slate body text & descriptions
  textMuted: '#78716C',       // Captions, subtitles, inactive elements
  textDisabled: '#A8A29E',    // Disabled controls & placeholders
  textInverse: '#FFFFFF',     // Pure white on dark / coloured buttons

  // ── Primary Brand Accent (Deep Pine Forest Green) ───────────────────────────
  primary: '#1B4D3E',         // Active tabs, step indicators, confirm actions
  primaryLight: '#2D6B58',    // Hover / highlight tint
  primaryDark: '#133A2E',     // Pressed active state
  primarySoft: '#E2F2E9',     // Soft mint background under active elements
  primaryBorder: '#1B4D3E',   // Active selection border

  // ── Hero CTA Button Accent (Warm Golden Amber / Ochre) ───────────────────────
  amber: '#EAA338',           // Primary action buttons: "Take attendance", "Start roll call"
  amberLight: '#F3B556',      // Button hover tint
  amberDark: '#C98520',       // Button pressed state
  amberSoft: '#FCE9C8',       // Soft golden peach pill
  amberBorder: '#EAA338',     // Highlight ring

  cta: '#EAA338',             // Direct alias for main CTA buttons
  ctaText: '#1C1917',         // Dark ink text on amber buttons

  // ── Semantic Status — Attendance ─────────────────────────────────────────────
  present: '#16533D',         // Present solid button
  presentDark: '#0E3A2A',
  presentSoft: '#D8ECE4',     // Present soft mint pill
  presentBorder: '#B2D8C7',
  presentText: '#0D5C52',     // Green text on soft pill

  absent: '#9E2A2B',          // Absent solid brick red button
  absentDark: '#781E20',
  absentSoft: '#F9DFDC',      // Absent soft blush pink pill
  absentBorder: '#EAAFB0',
  absentText: '#9E2A2B',      // Crimson text on soft pill

  od: '#8D5B00',              // On Duty solid ochre button
  odDark: '#664200',
  odSoft: '#FCE9C8',          // On Duty soft golden peach pill
  odBorder: '#E6C68A',
  odText: '#8D5B00',          // Amber text on soft pill

  unmarked: '#EBE5D9',        // Unmarked soft sand pill
  unmarkedSoft: '#EBE5D9',
  unmarkedBorder: '#EAA338',  // Golden border highlight for unmarked student cards
  unmarkedText: '#4A453E',

  warningBanner: '#FDE8C7',   // Golden alert banner fill
  warningBannerText: '#7D4E00', // Deep ochre warning text

  // ── Semantic Status — Workflow ───────────────────────────────────────────────
  pending: '#8D5B00',
  pendingDark: '#664200',
  pendingSoft: '#FCE9C8',
  pendingBorder: '#E6C68A',

  submitted: '#8D5B00',
  submittedSoft: '#FCE9C8',
  submittedBorder: '#E6C68A',

  accepted: '#0D5C52',
  acceptedSoft: '#D8ECE4',
  acceptedBorder: '#B2D8C7',

  rejected: '#9E2A2B',
  rejectedSoft: '#FCE8E2',
  rejectedBorder: '#EAAFB0',

  finalStatus: '#1F4A42',
  finalSoft: '#D4E4E1',
  finalBorder: '#A6C5BD',

  notTakenSoft: '#EFEBE3',
  notTakenText: '#6B655B',

  // ── Chalkboard Decorative Palette ────────────────────────────────────────────
  chalkboardWood: '#8B5A33',
  chalkboardWoodBorder: '#734622',
  chalkboardWoodLedge: '#734622',
  chalkboardSurface: '#1E3A2F',
  chalkboardSurfaceBorder: '#172E25',
  chalkYellow: '#FCE794',
  chalkWhite: '#F1F5F9',

  // ── Module Hub Card Icons ────────────────────────────────────────────────────
  moduleAttendanceBg: '#D8ECE4',
  moduleAttendanceIcon: '#0D5C52',
  moduleCCBg: '#FCE9C8',
  moduleCCIcon: '#8D5B00',
  moduleQPBg: '#EDE6F6',
  moduleQPIcon: '#5B3B8C',

  // ── Utility Roles & Shadows ──────────────────────────────────────────────────
  purple: '#5B3B8C',
  purpleSoft: '#EDE6F6',
  shadowColor: '#1C1917',

  // ── Landing & Mobile Spec Tokens ──────────────────────────────────────────
  paper: '#FAF6EE',            // Primary paper canvas (#FAF6EE)
  sand: '#EFE7D6',             // Warm sand secondary tone (#EFE7D6)
  chalkboardGreen: '#1E3A34',  // Deep chalkboard green (#1E3A34)
  chalkboard: '#1E3A34',       // Alias for chalkboard green
  wood: '#8A5D3B',             // Framed chalkboard wood border (#8A5D3B)
  woodDark: '#7A5232',         // Wood shelf ledge & dark trim (#7A5232)
  marigold: '#E9A93B',         // Primary action buttons (#E9A93B)
  ink: '#1F2A27',              // Primary dark typography (#1F2A27)
  muted: '#5B6660',            // Secondary muted body & notes (#5B6660)
  landingBorder: '#CFC8B8',    // Border for landing cards & outline buttons (#CFC8B8)
  linkGreen: '#1E5E4F',        // High-contrast green links (#1E5E4F)
  brick: '#A63A2B',            // Semantic brick red accent (#A63A2B)
  chalkboardText: '#F2EFE6',   // Chalk text color on dark green board (#F2EFE6)
  chalkboardMuted: '#C9D8D0',  // Chalk subtitle & list headers (#C9D8D0)

  // ── Super Admin Specific Theme Tokens ────────────────────────────────────────
  sidebarGreen: '#1E3A34',     // Left sidebar base (#1E3A34)
  sidebarSelected: '#2B4C44',  // Selected item background (#2B4C44)
  sidebarHeader: '#8FA79E',    // Section header text (#8FA79E)
  sidebarIdle: '#C9D8D0',      // Idle nav item text (#C9D8D0)
  successGreen: '#1E5E4F',     // Success green (#1E5E4F)
  adminBorder: '#CFC8B8',      // Card and container border (#CFC8B8)
};

// =============================================================================
// TYPOGRAPHY tokens — Editorial Serif Headings + Modern UI Sans + Chalk Script
// =============================================================================
export const Typography = {
  // Body / UI text — Modern sans
  fontFamily: Platform.select({
    web: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    default: 'System',
  }),

  // Headings & Editorial Titles — Playfair Display Serif
  fontFamilySerif: Platform.select({
    web: "'Playfair Display', Georgia, serif",
    default: 'serif',
  }),

  // Chalkboard handwriting script — Caveat
  fontFamilyCursive: Platform.select({
    web: "'Caveat', 'Patrick Hand', cursive",
    default: 'cursive',
  }),

  // Tabular numbers & codes
  fontFamilyMono: Platform.select({
    web: "ui-monospace, 'SF Mono', Menlo, monospace",
    default: 'monospace',
  }),

  // Landing & Spec Font Families (Fraunces, DM Sans, Caveat)
  fontFamilyHeading: Platform.select({
    web: "'Fraunces', 'Playfair Display', Georgia, serif",
    ios: 'Fraunces',
    android: 'Fraunces',
    default: 'serif',
  }),
  fontFamilyBody: Platform.select({
    web: "'DM Sans', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    ios: 'DM Sans',
    android: 'DM Sans',
    default: 'System',
  }),
  fontFamilyChalk: Platform.select({
    web: "'Caveat', cursive",
    ios: 'Caveat',
    android: 'Caveat',
    default: 'cursive',
  }),

  // Type Scale (sp)
  xs: 10,
  sm: 12,
  base: 14,
  md: 15,
  lg: 17,
  xl: 20,
  xxl: 24,
  xxxl: 30,
  headline: 32,
  display: 34,

  // Weight scale
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
  extrabold: '800' as const,

  // Specific font weight aliases for landing design
  headingSemiBold: '600' as const,
  headingBold: '700' as const,
  bodyRegular: '400' as const,
  bodyMedium: '500' as const,
  bodyBold: '700' as const,
  chalkMedium: '500' as const,
  chalkBold: '700' as const,

  // Line heights
  lineHeightTight: 1.2,
  lineHeightBase: 1.4,
  lineHeightRelaxed: 1.6,
};

// =============================================================================
// SPACING tokens
// =============================================================================
export const Spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  section: 40,

  // Landing layout specific spacing
  mobileTopPad: 52,
  cardBorderWidth: 9.5,
  shelfHeight: 8,
  btnHeight: 54,
  btnRadius: 10,
  btnGap: 10,
};

// =============================================================================
// RADIUS tokens
// =============================================================================
export const Radius = {
  xs: 6,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
};

// =============================================================================
// ROW HEIGHT tokens
// =============================================================================
export const RowHeight = {
  compact: 48,
  base: 56,
  comfortable: 64,
  header: 56,
  bottomNav: 60,
  sidebar: 250,
};
