import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { crx } from '@crxjs/vite-plugin';
import manifest from './manifest.config';
import path from 'path';
import { fileURLToPath } from 'url';
import { extensionContextDuplicationPlugin } from './vite.extension-context-plugin';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  // Extension pages live at chrome-extension://<id>/src/popup|options/index.html.
  // Relative base ensures script/link URLs resolve within the extension origin.
  base: './',
  plugins: [
    extensionContextDuplicationPlugin(),
    react(),
    crx({ manifest }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: process.env.NODE_ENV === 'development',
    // Disable HTML modulepreload tags and JS preload polyfill (extension cross-world warnings).
    modulePreload: false,
  },
});
