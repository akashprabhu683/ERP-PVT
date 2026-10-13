// =============================================================================
// QUIET LEDGER — Design Token System
// Paper-like, typography-led, number-first, calm and precise.
// =============================================================================

export const Colors = {
  // ── Core Backgrounds ────────────────────────────────────────────────────────
  background: '#F5F6F4',      // Paper ground — every screen's canvas
  surface: '#FFFFFF',         // Card / panel surface
  surfaceSubtle: '#F0F1EF',   // Inset / table-zebra stripe
  surfaceHover: '#E8EAE6',    // Hover state for rows / list items
  surfaceRaised: '#FFFFFF',   // Elevated surface (modal, popover)

  // ── Hairlines & Borders ─────────────────────────────────────────────────────
  border: '#DFE2DD',          // Default hairline separator
  borderDark: '#C8CCC6',      // Stronger divider for section breaks
  borderFocus: '#2A44D8',     // Input focus ring colour

  // ── Typography ───────────────────────────────────────────────────────────────
  text: '#121417',            // Primary — headings, key numbers, labels
  textSecondary: '#3A3F45',   // Body text, descriptions
  textMuted: '#5F666D',       // Captions, placeholders, secondary metadata
  textDisabled: '#9BA3AB',    // Disabled fields
  textInverse: '#FFFFFF',     // On dark / coloured surfaces

  // ── Accent (Accent Blue — use sparingly) ────────────────────────────────────
  primary: '#2A44D8',         // Active nav, CTAs, links, focus rings
  primaryLight: '#4B63E6',    // Hover tint for primary
  primaryDark: '#1A2FA0',     // Pressed / active primary
  primarySoft: '#EEF1FD',     // Tinted background under accent elements
  primaryBorder: '#C2CAEE',   // Border for accent-tinted regions

  // ── Semantic Status — Attendance ─────────────────────────────────────────────
  present: '#1E7B4F',         // Present — measured green
  presentDark: '#155A39',
  presentSoft: '#EAF4EE',
  presentBorder: '#B0D9C1',

  absent: '#C0392B',          // Absent — muted crimson
  absentDark: '#922B21',
  absentSoft: '#FAEAE8',
  absentBorder: '#E8B4AE',

  od: '#1A6EA8',              // On Duty — institutional blue
  odDark: '#134F7A',
  odSoft: '#E6F2FA',
  odBorder: '#A8CEEA',

  // ── Semantic Status — Workflow ───────────────────────────────────────────────
  pending: '#9A5B00',         // Pending/Late — amber-brown, readable
  pendingSoft: '#FBF3E6',
  pendingBorder: '#DEBB85',

  submitted: '#2A44D8',       // Submitted = accent
  submittedSoft: '#EEF1FD',
  submittedBorder: '#C2CAEE',

  rejected: '#C0392B',        // Rejected = absent crimson
  rejectedSoft: '#FAEAE8',
  rejectedBorder: '#E8B4AE',

  accepted: '#1E7B4F',        // Accepted = present green
  acceptedSoft: '#EAF4EE',
  acceptedBorder: '#B0D9C1',

  finalStatus: '#3A3F45',     // Finalized / locked — secondary text
  finalSoft: '#F0F1EF',
  finalBorder: '#C8CCC6',

  // ── Utility Semantic ─────────────────────────────────────────────────────────
  amber: '#9A5B00',           // Alias for pending
  amberSoft: '#FBF3E6',
  amberBorder: '#DEBB85',

  purple: '#5A3EA6',          // HOD / advanced role indicator
  purpleSoft: '#F0ECF9',

  // ── Shadows ──────────────────────────────────────────────────────────────────
  shadowColor: '#121417',
};

// =============================================================================
// TYPOGRAPHY tokens — font families with system fallbacks
// Geist is used when loaded via Expo Google Fonts; falls back to system-ui
// =============================================================================
export const Typography = {
  // Body / UI text — Geist or clean system sans
  fontFamily: 'System',
  // Tabular numbers, code, IDs — Geist Mono or system monospace
  fontFamilyMono: 'System',

  // Type Scale (sp)
  xs: 10,
  sm: 12,
  base: 14,
  md: 15,
  lg: 17,
  xl: 20,
  xxl: 24,
  xxxl: 30,

  // Weight scale
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
  extrabold: '800' as const,

  // Line heights (multiplier × fontSize)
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
};

// =============================================================================
// RADIUS tokens
// =============================================================================
export const Radius = {
  xs: 4,
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
  full: 999,
};

// =============================================================================
// ROW HEIGHT tokens — consistent ledger row sizing
// =============================================================================
export const RowHeight = {
  compact: 44,    // Dense table rows (student list)
  base: 52,       // Standard list items
  comfortable: 60, // Cards / rich list items
  header: 56,     // App header
  bottomNav: 58,  // Mobile bottom tab bar
  sidebar: 250,   // Sidebar width
};
