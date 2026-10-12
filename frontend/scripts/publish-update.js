/**
 * Dual-Mode OTA Update Publisher Script
 * Usage:
 *   node scripts/publish-update.js          # Normal Update (Silent Background)
 *   node scripts/publish-update.js --critical # Critical Hotfix (Force Reload)
 */

const fs = require('fs');
const path = require('path');

const isCritical = process.argv.includes('--critical');
const packageJsonPath = path.join(__dirname, '..', 'package.json');
const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));

// Bump patch version
const versionParts = pkg.version.split('.').map(Number);
versionParts[2] += 1;
const newVersion = versionParts.join('.');
pkg.version = newVersion;
fs.writeFileSync(packageJsonPath, JSON.stringify(pkg, null, 2) + '\n');

console.log('==================================================');
console.log(`🚀 Publishing ${isCritical ? '🚨 CRITICAL HOTFIX' : '✨ NORMAL'} OTA Update v${newVersion}`);
console.log(`📦 Strategy: ${isCritical ? 'Mandatory Immediate Reload' : 'Silent Background Download'}`);
console.log('==================================================');

const manifest = {
  version: newVersion,
  isCritical,
  timestamp: new Date().toISOString(),
  releaseNotes: isCritical
    ? `Critical system update v${newVersion} applied.`
    : `Performance and visual improvements v${newVersion}.`,
};

const outputDir = path.join(__dirname, '..', 'dist-updates');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

fs.writeFileSync(path.join(outputDir, 'update-manifest.json'), JSON.stringify(manifest, null, 2));

console.log(`✅ Update manifest generated at dist-updates/update-manifest.json`);
console.log(`💡 Next time faculties open the app, this update will be ${isCritical ? 'forced immediately' : 'silently applied in background'}.`);
console.log('==================================================\n');
