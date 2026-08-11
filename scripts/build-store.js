#!/usr/bin/env node
/**
 * Build an unsigned AppX package for Microsoft Store submission.
 *
 * Loads identity values from store.env (or the process environment), writes a
 * resolved electron-builder config, then runs the AppX target.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const envFile = path.join(root, 'store.env');
const exampleFile = path.join(root, 'store.env.example');

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;

  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"'))
      || (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

function yamlQuote(value) {
  return JSON.stringify(String(value));
}

const requiredKeys = [
  'APPX_IDENTITY_NAME',
  'APPX_PUBLISHER',
  'APPX_PUBLISHER_DISPLAY_NAME',
  'APPX_APPLICATION_ID',
];

loadEnvFile(envFile);

const missing = requiredKeys.filter((key) => !String(process.env[key] || '').trim());
if (missing.length > 0) {
  console.error('Missing Microsoft Store identity values:');
  for (const key of missing) {
    console.error(`  - ${key}`);
  }
  console.error('');
  console.error(`Copy ${path.basename(exampleFile)} to store.env and fill values from Partner Center → Product Identity.`);
  console.error('See docs/microsoft-store.md for the full publishing checklist.');
  process.exit(1);
}

const identity = {
  identityName: process.env.APPX_IDENTITY_NAME.trim(),
  publisher: process.env.APPX_PUBLISHER.trim(),
  publisherDisplayName: process.env.APPX_PUBLISHER_DISPLAY_NAME.trim(),
  applicationId: process.env.APPX_APPLICATION_ID.trim(),
};

if (!/^[A-Za-z][A-Za-z0-9.-]*$/.test(identity.identityName)) {
  console.error('APPX_IDENTITY_NAME must start with a letter and contain only letters, numbers, periods, and dashes.');
  process.exit(1);
}

if (!/^[A-Za-z][A-Za-z0-9.]*$/.test(identity.applicationId)) {
  console.error('APPX_APPLICATION_ID must start with a letter and contain only letters, numbers, and periods.');
  process.exit(1);
}

if (identity.publisher.includes('00000000-0000-0000-0000-000000000000')) {
  console.warn('Warning: APPX_PUBLISHER still looks like a placeholder.');
  console.warn('Replace it with the CN=… value from Partner Center before Store submission.');
  console.warn('');
}

process.env.CSC_IDENTITY_AUTO_DISCOVERY = process.env.CSC_IDENTITY_AUTO_DISCOVERY || 'false';

const resolvedConfig = `appId: com.lucilvio.devhub
productName: Dev Hub
copyright: Copyright © 2026 Lucilvio Lima
npmRebuild: false

directories:
  output: release
  buildResources: build-resources

files:
  - electron/**/*
  - src/**/*
  - assets/**/*
  - package.json

asar: true
asarUnpack:
  - "**/node_modules/node-pty/**"

win:
  target:
    - target: appx
      arch:
        - x64
  icon: assets/icon.ico

appx:
  identityName: ${yamlQuote(identity.identityName)}
  publisher: ${yamlQuote(identity.publisher)}
  publisherDisplayName: ${yamlQuote(identity.publisherDisplayName)}
  applicationId: ${yamlQuote(identity.applicationId)}
  displayName: Dev Hub
  backgroundColor: "#0f1117"
  languages:
    - en-US
  capabilities:
    - runFullTrust
    - internetClient
  setBuildNumber: true
  artifactName: "\${productName}-\${version}-store.\${ext}"
`;

const tempConfigPath = path.join(os.tmpdir(), `dev-hub-store-${process.pid}.yml`);
fs.writeFileSync(tempConfigPath, resolvedConfig, 'utf8');

console.log('Building Microsoft Store AppX package…');
console.log(`  identityName: ${identity.identityName}`);
console.log(`  publisher: ${identity.publisher}`);
console.log(`  publisherDisplayName: ${identity.publisherDisplayName}`);
console.log(`  applicationId: ${identity.applicationId}`);
console.log('');

try {
  const result = spawnSync(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    ['electron-builder', '--win', 'appx', '--config', tempConfigPath],
    {
      cwd: root,
      stdio: 'inherit',
      env: process.env,
      shell: process.platform === 'win32',
    },
  );
  process.exit(result.status == null ? 1 : result.status);
} finally {
  try {
    fs.unlinkSync(tempConfigPath);
  } catch {
    // ignore cleanup errors
  }
}
