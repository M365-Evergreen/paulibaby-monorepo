import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import ts from 'typescript';
import type { Plugin } from 'vitest/config';
import { defineConfig } from 'vitest/config';

function stage3DecoratorsPlugin(): Plugin {
  return {
    name: 'stage3-decorators-transform',
    enforce: 'pre',
    transform(code, id) {
      const cleanId = id.split('?')[0];
      if (
        !cleanId.endsWith('.ts') ||
        cleanId.endsWith('.d.ts') ||
        cleanId.includes('/node_modules/') ||
        cleanId.includes('\\node_modules\\') ||
        !code.includes('@callable')
      ) {
        return null;
      }

      const result = ts.transpileModule(code, {
        fileName: cleanId,
        compilerOptions: {
          target: ts.ScriptTarget.ES2023,
          module: ts.ModuleKind.ESNext,
          moduleResolution: ts.ModuleResolutionKind.Bundler,
          experimentalDecorators: false,
          sourceMap: true,
          isolatedModules: true,
        },
      });

      return {
        code: result.outputText,
        map: result.sourceMapText ? JSON.parse(result.sourceMapText) : null,
      };
    },
  };
}

export default defineConfig({
  plugins: [stage3DecoratorsPlugin(), react()],
  resolve: {
    alias: {
      '#packages': fileURLToPath(new URL('../../packages', import.meta.url)),
      'cloudflare:workers': fileURLToPath(
        new URL('./backend/src/__tests__/mocks/cloudflare-workers.ts', import.meta.url)
      ),
      'cloudflare:email': fileURLToPath(
        new URL('./backend/src/__tests__/mocks/cloudflare-email.ts', import.meta.url)
      ),
    },
  },
  test: {
    root: fileURLToPath(new URL('.', import.meta.url)),
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: [
      'backend/src/__tests__/**/*.test.{ts,tsx}',
      'frontend/src/__tests__/**/*.test.{ts,tsx}',
    ],
    server: {
      deps: {
        inline: ['agents', '@cloudflare/ai-chat'],
      },
    },
    clearMocks: true,
    testTimeout: 30_000,
    hookTimeout: 30_000,
    pool: 'threads',
    maxWorkers: 2,
  },
});
