/**
 * Landing & Splash Verification Test Suite
 * Tests:
 * 1. Design Tokens (Colors, Typography, Spacing) match specifications
 * 2. Platform.OS selection logic (Web vs Mobile)
 * 3. Narrow vs Desktop width layout logic (<900px hides chalkboard panel)
 * 4. Splash Screen structure, timing (~1.2s) and session skip logic
 * 5. Mobile Landing copy, touch targets (>= 44px), and accessibility
 *
 * Run: node frontend/scripts/test-landing.js
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

let passedTests = 0;
let failedTests = 0;

function test(description, fn) {
  try {
    fn();
    console.log(`  ✓ ${description}`);
    passedTests++;
  } catch (err) {
    console.error(`  ✗ FAIL: ${description}`);
    console.error(`    ${err.message}`);
    failedTests++;
  }
}

console.log('\n=== Platform-Specific Landing & Splash Screen Verification ===\n');

// ── 1. Design Tokens Verification ──────────────────────────────────────────
test('1. Colors tokens contain all required landing colors with exact hex values', () => {
  const colorsFile = fs.readFileSync(
    path.join(__dirname, '../src/theme/colors.ts'),
    'utf8'
  );

  const requiredTokens = [
    { name: 'paper', hex: '#FAF6EE' },
    { name: 'sand', hex: '#EFE7D6' },
    { name: 'chalkboardGreen', hex: '#1E3A34' },
    { name: 'wood', hex: '#8A5D3B' },
    { name: 'woodDark', hex: '#7A5232' },
    { name: 'marigold', hex: '#E9A93B' },
    { name: 'ink', hex: '#1F2A27' },
    { name: 'muted', hex: '#5B6660' },
    { name: 'landingBorder', hex: '#CFC8B8' },
    { name: 'linkGreen', hex: '#1E5E4F' },
    { name: 'brick', hex: '#A63A2B' },
    { name: 'chalkboardText', hex: '#F2EFE6' },
    { name: 'chalkboardMuted', hex: '#C9D8D0' },
  ];

  requiredTokens.forEach((token) => {
    assert(
      colorsFile.includes(token.hex),
      `Expected colors.ts to contain ${token.name} with hex ${token.hex}`
    );
  });
});

test('2. Typography tokens define Fraunces, DM Sans, and Caveat font families and weights', () => {
  const colorsFile = fs.readFileSync(
    path.join(__dirname, '../src/theme/colors.ts'),
    'utf8'
  );

  assert(colorsFile.includes('Fraunces'), 'Expected colors.ts to define Fraunces');
  assert(colorsFile.includes('DM Sans'), 'Expected colors.ts to define DM Sans');
  assert(colorsFile.includes('Caveat'), 'Expected colors.ts to define Caveat');
  assert(colorsFile.includes('headingSemiBold'), 'Expected headingSemiBold weight');
  assert(colorsFile.includes('headingBold'), 'Expected headingBold weight');
  assert(colorsFile.includes('bodyRegular'), 'Expected bodyRegular weight');
  assert(colorsFile.includes('chalkMedium'), 'Expected chalkMedium weight');
});

test('3. Spacing tokens define landing layout metrics and touch targets (>= 44px)', () => {
  const colorsFile = fs.readFileSync(
    path.join(__dirname, '../src/theme/colors.ts'),
    'utf8'
  );

  assert(colorsFile.includes('mobileTopPad: 52'), 'Expected mobileTopPad 52px');
  assert(colorsFile.includes('cardBorderWidth: 9.5'), 'Expected cardBorderWidth 9.5px (9-10px)');
  assert(colorsFile.includes('btnHeight: 54'), 'Expected btnHeight 54px (>= 44px touch target)');
  assert(colorsFile.includes('btnRadius: 10'), 'Expected btnRadius 10px');
  assert(colorsFile.includes('btnGap: 10'), 'Expected btnGap 10px');
});

// ── 2. Platform.OS Selection Logic Verification ─────────────────────────────
test('4. LandingScreen selects landing purely by Platform.OS, never by window width', () => {
  const landingScreenFile = fs.readFileSync(
    path.join(__dirname, '../src/screens/landing/LandingScreen.tsx'),
    'utf8'
  );

  assert(
    landingScreenFile.includes("Platform.OS === 'web'"),
    'Expected LandingScreen to check Platform.OS === "web"'
  );
  assert(
    landingScreenFile.includes('<LoginScreen'),
    'Expected LandingScreen to reuse LoginScreen on web'
  );
  assert(
    landingScreenFile.includes('<LandingMobile'),
    'Expected LandingScreen to use LandingMobile on native'
  );
  // Ensure no window dimensions / width check in LandingScreen.tsx
  assert(
    !landingScreenFile.includes('useWindowDimensions'),
    'LandingScreen should NOT use window dimensions to switch between platforms'
  );
});

// ── 3. Web Split vs Narrow Chalkboard Panel Verification ────────────────────
test('5. Web LoginScreen uses 900px threshold to hide chalkboard panel on narrow window', () => {
  const loginScreenFile = fs.readFileSync(
    path.join(__dirname, '../src/screens/auth/LoginScreen.tsx'),
    'utf8'
  );

  assert(
    loginScreenFile.includes('width >= 900'),
    'Expected LoginScreen to check width >= 900 for split desktop layout'
  );
  assert(
    loginScreenFile.includes('renderLoginForm()'),
    'Expected form to be kept on narrow layout'
  );
});

// ── 4. Splash Screen Verification ───────────────────────────────────────────
test('6. SplashScreen renders full-bleed #1E3A34, 64px radius 18 mark, Fraunces 34, Caveat 28, and 1.2s timeout', () => {
  const splashFile = fs.readFileSync(
    path.join(__dirname, '../src/screens/landing/SplashScreen.tsx'),
    'utf8'
  );

  assert(splashFile.includes('1200'), 'Expected 1.2s (1200ms) timer in SplashScreen');
  assert(splashFile.includes('width: 64'), 'Expected 64px width for mark');
  assert(splashFile.includes('height: 64'), 'Expected 64px height for mark');
  assert(splashFile.includes('borderRadius: 18'), 'Expected 18px radius for mark');
  assert(splashFile.includes('Campus ERP'), 'Expected "Campus ERP" title in SplashScreen');
  assert(splashFile.includes('Morning, staff room!'), 'Expected "Morning, staff room!" subtitle');
  assert(splashFile.includes('fontSize: 34'), 'Expected 34px font size for title');
  assert(splashFile.includes('fontSize: 28'), 'Expected 28px font size for subtitle');
  assert(splashFile.includes('onSkipToHome'), 'Expected session check to skip landing straight to Home');
});

// ── 5. Mobile Landing Verification ──────────────────────────────────────────
test('7. LandingMobile contains all required copy, chalkboard rows, and pinned bottom bar', () => {
  const landingMobileFile = fs.readFileSync(
    path.join(__dirname, '../src/screens/landing/LandingMobile.tsx'),
    'utf8'
  );

  // Top
  assert(landingMobileFile.includes('Campus ERP'), 'Expected "Campus ERP"');
  // Chalkboard card
  assert(landingMobileFile.includes("Today's list"), 'Expected "Today\'s list" header');
  assert(landingMobileFile.includes('Take attendance'), 'Expected "Take attendance" row');
  assert(landingMobileFile.includes('Course coverage report'), 'Expected "Course coverage report" row');
  assert(landingMobileFile.includes('Question paper'), 'Expected "Question paper" row');
  // Hero text
  assert(landingMobileFile.includes('Your class work, right in your pocket.'), 'Expected main headline');
  assert(
    landingMobileFile.includes("Works even when the network doesn't. Everything syncs when you're back online."),
    'Expected body copy'
  );
  // Bottom bar
  assert(landingMobileFile.includes('Sign in'), 'Expected "Sign in" button');
  assert(landingMobileFile.includes('Ask for access'), 'Expected "Ask for access" button');
  assert(
    landingMobileFile.includes('New accounts need HOD approval before first sign-in.'),
    'Expected HOD approval note'
  );
  // No super admin or role chips
  assert(!landingMobileFile.includes('superadmin'), 'Expected no super admin wording');
  assert(!landingMobileFile.includes('super admin'), 'Expected no super admin wording');
  assert(!landingMobileFile.includes('Super Admin'), 'Expected no super admin wording');
  assert(!landingMobileFile.includes('roleChip'), 'Expected no role chips');
});

test('8. LandingMobile and SplashScreen respect reduce motion and safe areas', () => {
  const landingMobileFile = fs.readFileSync(
    path.join(__dirname, '../src/screens/landing/LandingMobile.tsx'),
    'utf8'
  );
  const splashFile = fs.readFileSync(
    path.join(__dirname, '../src/screens/landing/SplashScreen.tsx'),
    'utf8'
  );

  assert(
    landingMobileFile.includes('isReduceMotionEnabled'),
    'Expected LandingMobile to check isReduceMotionEnabled'
  );
  assert(
    splashFile.includes('isReduceMotionEnabled'),
    'Expected SplashScreen to check isReduceMotionEnabled'
  );
  assert(
    landingMobileFile.includes('useSafeAreaInsets'),
    'Expected LandingMobile to use useSafeAreaInsets'
  );
  assert(
    landingMobileFile.includes('maxFontSizeMultiplier={1.3}'),
    'Expected maxFontSizeMultiplier={1.3} for system font scaling accessibility'
  );
});

// ── 6. AuthNavigator Platform Routing ───────────────────────────────────────
test('9. AuthNavigator initializes starting screen based on Platform.OS', () => {
  const authNavFile = fs.readFileSync(
    path.join(__dirname, '../src/navigation/AuthNavigator.tsx'),
    'utf8'
  );

  assert(
    authNavFile.includes("Platform.OS === 'web' ? 'landing' : 'splash'"),
    'Expected AuthNavigator to start on "landing" for web and "splash" for native'
  );
  assert(
    authNavFile.includes("<LandingScreen"),
    'Expected AuthNavigator to render LandingScreen'
  );
  assert(
    authNavFile.includes("<SplashScreen"),
    'Expected AuthNavigator to render SplashScreen'
  );
});

console.log('------------------------------------------------------------');
console.log(`Landing Test Summary:`);
console.log(`  Total Passed: ${passedTests}`);
console.log(`  Total Failed: ${failedTests}`);
console.log('------------------------------------------------------------\n');

if (failedTests > 0) {
  process.exit(1);
}
