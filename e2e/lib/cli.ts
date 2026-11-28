import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { REPO_ROOT, killProcessTree } from './env.ts';

export interface CommandResult {
  exitCode: number;
  stdout: string;
  stderr: string;
  combined: string;
  durationMs: number;
}

export interface RunPnpmOptions {
  cwd?: string;
  timeoutMs?: number;
  env?: Record<string, string | undefined>;
}

const UNSAFE_SCRIPT_PATTERNS: ReadonlyArray<{ label: string; pattern: RegExp }> = [
  { label: 'wrangler publish', pattern: /\bwrangler\s+publish\b/i },
  {
    label: 'live wrangler deploy (without --dry-run)',
    pattern: /\bwrangler\s+deploy\b(?!.*(?:^|\s)--dry-run(?:\s|$))/i,
  },
  { label: 'git push', pattern: /\bgit\s+push\b/i },
];

function splitCommandSegments(scriptCommand: string): string[] {
  return scriptCommand
    .split(/\s*(?:&&|\|\||[;|\r\n])\s*/)
    .map((segment) => segment.trim())
    .filter((segment) => segment.length > 0);
}

export function isScriptCommandSafe(scriptCommand: string): {
  safe: boolean;
  reason?: string;
} {
  const segments = splitCommandSegments(scriptCommand);
  for (const segment of segments) {
    for (const rule of UNSAFE_SCRIPT_PATTERNS) {
      if (rule.pattern.test(segment)) {
        return {
          safe: false,
          reason: `Contains forbidden R4 command (${rule.label}): "${scriptCommand}"`,
        };
      }
    }
  }
  return { safe: true };
}

export function assertPackageScriptSafe(
  pkgDir: string,
  scriptName: string,
): string {
  const pkgJsonPath = path.join(pkgDir, 'package.json');
  if (!fs.existsSync(pkgJsonPath)) {
    throw new Error(`[R4-SAFETY-GUARD] Missing package.json at ${pkgJsonPath}`);
  }
  const pkg = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8')) as {
    scripts?: Record<string, string>;
  };
  const script = pkg.scripts?.[scriptName];
  if (typeof script !== 'string') {
    throw new Error(
      `[R4-SAFETY-GUARD] Script "${scriptName}" is missing in ${pkgJsonPath}`,
    );
  }
  const check = isScriptCommandSafe(script);
  if (!check.safe) {
    throw new Error(
      `[R4-SAFETY-GUARD] Refusing to execute unsafe "${scriptName}" in ${pkgJsonPath}: ${check.reason}`,
    );
  }
  return script;
}

export async function runPnpm(
  args: string[],
  options: RunPnpmOptions = {},
): Promise<CommandResult> {
  const cwd = options.cwd ?? REPO_ROOT;
  const timeoutMs = options.timeoutMs ?? 60_000;
  const start = Date.now();

  const mergedEnv: NodeJS.ProcessEnv = { ...process.env };
  if (options.env) {
    for (const [key, val] of Object.entries(options.env)) {
      if (val === undefined) {
        delete mergedEnv[key];
      } else {
        mergedEnv[key] = val;
      }
    }
  }

  return await new Promise<CommandResult>((resolve) => {
    const child = spawn('cmd', ['/c', 'pnpm', ...args], {
      cwd,
      env: mergedEnv,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });

    let stdout = '';
    let stderr = '';
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      killProcessTree(child.pid);
    }, timeoutMs);

    child.stdout.on('data', (chunk: Buffer) => {
      stdout += chunk.toString();
    });

    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString();
    });

    child.on('error', (err) => {
      clearTimeout(timer);
      const durationMs = Date.now() - start;
      const errMsg = err instanceof Error ? err.message : String(err);
      resolve({
        exitCode: 1,
        stdout,
        stderr: `${stderr}\n${errMsg}`.trim(),
        combined: `${stdout}\n${stderr}\n${errMsg}`.trim(),
        durationMs,
      });
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      const durationMs = Date.now() - start;
      const timeoutNote = timedOut ? `\n[TIMEOUT after ${timeoutMs}ms]` : '';
      const finalStderr = `${stderr}${timeoutNote}`.trim();
      resolve({
        exitCode: timedOut ? 124 : (code ?? 1),
        stdout,
        stderr: finalStderr,
        combined: `${stdout}\n${finalStderr}`.trim(),
        durationMs,
      });
    });
  });
}

export async function runPackageScript(
  pkgFilter: string,
  pkgRelDir: string,
  scriptName: string,
  options: RunPnpmOptions = {},
): Promise<CommandResult> {
  const pkgDir = path.resolve(REPO_ROOT, pkgRelDir);
  assertPackageScriptSafe(pkgDir, scriptName);
  return await runPnpm(['--filter', pkgFilter, scriptName], options);
}
