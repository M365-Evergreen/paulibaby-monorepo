import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const E2E_DIR = path.dirname(fileURLToPath(import.meta.url));
const ALL_TIERS = [1, 2, 3, 4];

function parseArgs(argv) {
  const requested = [];
  let quiet = false;
  for (const arg of argv) {
    if (arg === '--quiet') {
      quiet = true;
      continue;
    }
    const match = /^--tier=([1-4])$/.exec(arg);
    if (match) {
      const n = Number(match[1]);
      if (!requested.includes(n)) requested.push(n);
      continue;
    }
    if (arg === '--help' || arg === '-h') {
      console.log('Usage: node e2e/run-e2e.mjs [--tier=1|2|3|4] [--quiet]');
      process.exit(0);
    }
    console.error(`Unknown argument: ${arg}`);
    process.exit(2);
  }
  return {
    tiers: requested.length > 0 ? requested : ALL_TIERS,
    quiet,
  };
}

function getTierFiles(tier) {
  const tierDir = path.join(E2E_DIR, `tier${tier}`);
  if (!fs.existsSync(tierDir)) return [];
  return fs
    .readdirSync(tierDir)
    .filter((f) => f.endsWith('.test.ts'))
    .sort()
    .map((f) => path.join(tierDir, f));
}

function parseNodeTestSummary(output) {
  const pick = (label) => {
    const re = new RegExp(`^\\s*ℹ\\s+${label}\\s+(\\d+)\\s*$`, 'gm');
    let last = 0;
    let m;
    while ((m = re.exec(output)) !== null) {
      last = Number(m[1]);
    }
    return last;
  };
  return {
    tests: pick('tests'),
    suites: pick('suites'),
    pass: pick('pass'),
    fail: pick('fail'),
    cancelled: pick('cancelled'),
    skipped: pick('skipped'),
  };
}

function runTier(tier, quiet) {
  const files = getTierFiles(tier);
  if (files.length === 0) {
    return Promise.resolve({
      tier,
      exitCode: 1,
      durationMs: 0,
      summary: { tests: 0, suites: 0, pass: 0, fail: 0, cancelled: 0, skipped: 0 },
      error: `No .test.ts files found in e2e/tier${tier}`,
    });
  }

  console.log(`\n=== Running Tier ${tier} (${files.length} file${files.length === 1 ? '' : 's'}) ===`);
  const start = Date.now();
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      ['--test', '--test-reporter=spec', ...files],
      {
        cwd: path.resolve(E2E_DIR, '..'),
        stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env, FORCE_COLOR: '0' },
      },
    );

    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      const text = chunk.toString();
      stdout += text;
      if (!quiet) process.stdout.write(text);
    });
    child.stderr.on('data', (chunk) => {
      const text = chunk.toString();
      stderr += text;
      if (!quiet) process.stderr.write(text);
    });

    child.on('close', (code) => {
      const durationMs = Date.now() - start;
      const summary = parseNodeTestSummary(stdout);
      resolve({
        tier,
        exitCode: code ?? 1,
        durationMs,
        summary,
        error: code === 0 ? null : stderr.trim() || null,
      });
    });
  });
}

const { tiers, quiet } = parseArgs(process.argv.slice(2));
const results = [];

for (const tier of tiers) {
  results.push(await runTier(tier, quiet));
}

console.log('\n==================== E2E SUMMARY ====================');
let totalTests = 0;
let totalPass = 0;
let totalFail = 0;
let overallExit = 0;

for (const r of results) {
  totalTests += r.summary.tests;
  totalPass += r.summary.pass;
  totalFail += r.summary.fail;
  if (r.exitCode !== 0 || r.summary.fail > 0) overallExit = 1;
  const status = r.exitCode === 0 ? 'PASS' : 'FAIL';
  console.log(
    `Tier ${r.tier}: ${status} | tests=${r.summary.tests} pass=${r.summary.pass} fail=${r.summary.fail} skipped=${r.summary.skipped} (${(r.durationMs / 1000).toFixed(2)}s)`,
  );
  if (r.error && quiet) {
    console.log(`  stderr: ${r.error.split('\n')[0]}`);
  }
}

console.log(`TOTAL : tests=${totalTests} pass=${totalPass} fail=${totalFail}`);
console.log('=====================================================');
process.exit(overallExit);
