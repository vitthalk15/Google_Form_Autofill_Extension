/**
 * Creates a production release ZIP from dist/.
 *
 * Output: releases/Form-Memory-Autofill-v<version>.zip
 * ZIP root contains manifest.json, assets/, public/icons/, etc.
 */
import { readFileSync, mkdirSync, existsSync, readdirSync, statSync } from 'fs';
import { join, relative, dirname } from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const distDir = join(root, 'dist');
const releasesDir = join(root, 'releases');

const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf-8'));
const version = pkg.version;
const zipName = `Form-Memory-Autofill-v${version}.zip`;
const zipPath = join(releasesDir, zipName);

const EXCLUDED_FROM_ZIP = new Set([
  'node_modules',
  'src',
  'tests',
  '.git',
  '.github',
  'coverage',
  '.env',
]);

function assertDistReady() {
  if (!existsSync(distDir)) {
    throw new Error('dist/ not found. Run npm run build first.');
  }

  const manifestPath = join(distDir, 'manifest.json');
  if (!existsSync(manifestPath)) {
    throw new Error('dist/manifest.json not found.');
  }

  const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8'));
  if (manifest.manifest_version !== 3) {
    throw new Error(`Expected manifest_version 3, got ${manifest.manifest_version}`);
  }
  if ('update_url' in manifest) {
    throw new Error('dist/manifest.json must not contain update_url for cross-browser release.');
  }

  const iconPath = join(distDir, 'public/icons/icon128.png');
  if (!existsSync(iconPath)) {
    throw new Error('dist/public/icons/icon128.png not found.');
  }

  const swPath = join(distDir, 'service-worker-loader.js');
  if (!existsSync(swPath)) {
    throw new Error('dist/service-worker-loader.js not found.');
  }
}

function listDistFiles(dir, base = dir) {
  const entries = readdirSync(dir);
  const files = [];
  for (const entry of entries) {
    if (EXCLUDED_FROM_ZIP.has(entry)) continue;
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      files.push(...listDistFiles(full, base));
    } else {
      files.push(relative(base, full));
    }
  }
  return files;
}

function createZipWindows() {
  mkdirSync(releasesDir, { recursive: true });
  if (existsSync(zipPath)) {
    execSync(`Remove-Item -LiteralPath "${zipPath}" -Force`, { shell: 'powershell.exe' });
  }

  const distGlob = join(distDir, '*');
  execSync(
    `Compress-Archive -Path "${distGlob}" -DestinationPath "${zipPath}" -Force`,
    { shell: 'powershell.exe', stdio: 'inherit' },
  );
}

function createZipUnix() {
  mkdirSync(releasesDir, { recursive: true });
  if (existsSync(zipPath)) {
    execSync(`rm -f "${zipPath}"`);
  }
  execSync(`cd "${distDir}" && zip -r "${zipPath}" .`, { stdio: 'inherit' });
}

assertDistReady();
const distFiles = listDistFiles(distDir);
console.log(`Packaging ${distFiles.length} files from dist/ → releases/${zipName}`);

if (process.platform === 'win32') {
  createZipWindows();
} else {
  createZipUnix();
}

console.log(`Release created: ${zipPath}`);
