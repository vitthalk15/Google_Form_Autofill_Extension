import { defineManifest } from '@crxjs/vite-plugin';
import packageJson from './package.json';

export default defineManifest({
  manifest_version: 3,
  name: 'Google form Autofill',
  version: packageJson.version,
  description:
    'Cross-browser Chromium extension that autofills Google Forms from locally stored Personal Answer Memory',
  permissions: ['storage', 'activeTab'],
  host_permissions: ['https://docs.google.com/forms/*'],
  background: {
    service_worker: 'src/background/service-worker.ts',
    type: 'module',
  },
  action: {
    default_popup: 'src/popup/index.html',
    default_title: 'Google form Autofill',
  },
  options_page: 'src/options/index.html',
  content_scripts: [
    {
      matches: ['https://docs.google.com/forms/*'],
      js: ['src/content/content.ts'],
      run_at: 'document_idle',
    },
  ],
  icons: {
    '16': 'public/icons/icon16.png',
    '48': 'public/icons/icon48.png',
    '128': 'public/icons/icon128.png',
  },
});
