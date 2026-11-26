import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { REPO_ROOT, mkIsolatedTempDir, rmDirSafe } from './env.ts';
import { runPnpm, type CommandResult } from './cli.ts';

export interface WranglerDryRunResult extends CommandResult {
  outDir: string;
  outputFiles: string[];
}

export async function runWranglerDryRun(
  pkgFilter: string,
  options: { timeoutMs?: number; env?: Record<string, string | undefined> } = {},
): Promise<WranglerDryRunResult> {
  const tmpDir = mkIsolatedTempDir('paulibaby-wrangler-');
  const outDir = path.join(tmpDir, 'out');
  try {
    const result = await runPnpm(
      ['--filter', pkgFilter, 'exec', 'wrangler', 'deploy', '--dry-run', '--outdir', outDir],
      { timeoutMs: options.timeoutMs ?? 45_000, env: options.env },
    );
    const outputFiles = fs.existsSync(outDir) ? fs.readdirSync(outDir) : [];
    return {
      ...result,
      outDir,
      outputFiles,
    };
  } finally {
    rmDirSafe(tmpDir);
  }
}

export interface RouterWorkerHarness {
  fetch: (request: Request) => Promise<Response>;
  dispose: () => void;
}

interface EsbuildModule {
  build: (options: Record<string, unknown>) => Promise<unknown>;
}

export async function createRouterWorkerHarness(): Promise<RouterWorkerHarness> {
  const reqVite = createRequire(
    createRequire(path.resolve(REPO_ROOT, 'apps/agent/package.json')).resolve('vite'),
  );
  const esbuild = reqVite('esbuild') as EsbuildModule;
  const tmpDir = mkIsolatedTempDir('paulibaby-router-');
  const outFile = path.join(tmpDir, 'router.mjs');

  await esbuild.build({
    entryPoints: [path.resolve(REPO_ROOT, 'apps/router/src/index.ts')],
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'es2022',
    tsconfigRaw: '{}',
    outfile: outFile,
  });

  const mod = (await import(pathToFileURL(outFile).href)) as {
    default: { fetch: (req: Request, env: Record<string, unknown>, ctx: unknown) => Promise<Response> };
  };

  return {
    async fetch(request: Request): Promise<Response> {
      const ctx = {
        waitUntil: (_p: Promise<unknown>) => {},
        passThroughOnException: () => {},
      };
      return await mod.default.fetch(request, {}, ctx);
    },
    dispose(): void {
      rmDirSafe(tmpDir);
    },
  };
}
