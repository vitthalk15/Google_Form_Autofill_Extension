import type { Plugin } from 'vite';

const CS_ENTRY_MARKERS = ['/content/', '/background/'];
const UI_ENTRY_MARKERS = ['/popup/', '/options/'];

type ExtensionContext = 'cs' | 'ui';

function detectContextFromImporter(importer: string | undefined): ExtensionContext | null {
  if (!importer) return null;

  if (importer.includes('extctx=cs')) return 'cs';
  if (importer.includes('extctx=ui')) return 'ui';

  const normalized = importer.replace(/\\/g, '/');
  if (CS_ENTRY_MARKERS.some((marker) => normalized.includes(marker))) return 'cs';
  if (UI_ENTRY_MARKERS.some((marker) => normalized.includes(marker))) return 'ui';

  return null;
}

function isSharedModulePath(filePath: string): boolean {
  const normalized = filePath.replace(/\\/g, '/');
  return (
    normalized.includes('/src/shared/') ||
    normalized.includes('/src/storage/') ||
    normalized.includes('/src/matching/') ||
    normalized.includes('/src/nlp/')
  );
}

/**
 * Duplicates shared modules for extension-page (popup/options) and
 * content-script/service-worker contexts so Rollup emits separate chunks
 * instead of one URL reused across Chromium extension worlds.
 */
export function extensionContextDuplicationPlugin(): Plugin {
  return {
    name: 'extension-context-duplication',
    enforce: 'pre',
    async resolveId(source, importer, options) {
      const context = detectContextFromImporter(importer);
      if (!context) return null;

      const resolved = await this.resolve(source, importer, {
        ...options,
        skipSelf: true,
      });
      if (!resolved) return null;

      const resolvedId = typeof resolved === 'string' ? resolved : resolved.id;
      const [baseId, existingQuery = ''] = resolvedId.split('?');
      if (!baseId || !isSharedModulePath(baseId)) return null;

      const params = new URLSearchParams(existingQuery);
      if (params.get('extctx') === context) return null;

      params.set('extctx', context);
      return `${baseId}?${params.toString()}`;
    },
  };
}
