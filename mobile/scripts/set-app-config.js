// One-time helper: sets the app's name, link scheme, theme setting, and Android package name.
// Usage:  node scripts/set-app-config.js yourname
const fs = require('fs');
const path = require('path');

const owner = (process.argv[2] || '').toLowerCase().replace(/[^a-z0-9]/g, '');
if (!/^[a-z][a-z0-9]{2,}$/.test(owner)) {
  console.error(
    'Give a name made of letters and numbers (at least 3, starting with a letter).\n' +
      'Example: node scripts/set-app-config.js johnmark',
  );
  process.exit(1);
}

const file = path.join(__dirname, '..', 'app.json');
const config = JSON.parse(fs.readFileSync(file, 'utf8'));
const expo = config.expo ?? config;

expo.name = 'PresyoCheck';
expo.slug = 'presyocheck';
expo.version = expo.version || '1.0.0';
expo.scheme = 'presyocheck';
expo.orientation = 'portrait';
expo.userInterfaceStyle = 'automatic';
expo.android = { ...(expo.android || {}), package: `com.${owner}.presyocheck` };

fs.writeFileSync(file, JSON.stringify(config, null, 2) + '\n');
console.log('Updated app.json');
console.log('  name:', expo.name, '| slug:', expo.slug, '| scheme:', expo.scheme);
console.log('  Android package:', expo.android.package);