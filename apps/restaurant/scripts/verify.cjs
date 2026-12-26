// Run from `pnpm --filter restaurant verify`; preserve the failing command's exit code.
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const pnpm = process.env.npm_execpath;
if (!pnpm) {
  console.error('Run this command through pnpm: pnpm --filter restaurant verify');
  process.exit(1);
}
for (const script of ['check-types', 'test']) {
  console.log(`\n[restaurant verify] ${script}`);
  const result = spawnSync(process.execPath, [pnpm, 'run', script], {
    cwd: root,
    stdio: 'inherit',
    env: process.env,
    windowsHide: true,
  });
  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}
console.log('\n[restaurant verify] Typecheck and Node tests passed. Native/backend checks are separate.');
