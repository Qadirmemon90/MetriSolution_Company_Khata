// npm run dev: starts the Firebase emulators, fills them with sample data and serves the app locally.
// npm run test:rules: runs the Firestore rules tests on the emulator.
// The Firestore emulator needs Java 21 or later. Uses the one on PATH, JAVA_HOME, or a JDK installed by JetBrains IDEs.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, join } from 'node:path';

const version = bin => {
  const out = spawnSync(join(bin, 'java'), ['-version'], { encoding: 'utf8' });
  return Number(`${out.stderr || ''}${out.stdout || ''}`.match(/version "(\d+)/)?.[1] || 0);
};
const jdks = join(homedir(), '.jdks');
const bin = ['', ...(process.env.JAVA_HOME ? [join(process.env.JAVA_HOME, 'bin')] : []), ...(existsSync(jdks) ? readdirSync(jdks).map(d => join(jdks, d, 'bin')) : [])]
  .find(dir => version(dir) >= 21);
if (bin === undefined) {
  console.error('Java 21 or later is needed for the Firestore emulator. Install it from https://adoptium.net and run this again.');
  process.exit(1);
}
const env = { ...process.env };
const pathKey = Object.keys(env).find(k => k.toUpperCase() === 'PATH') || 'PATH';
if (bin) env[pathKey] = bin + delimiter + env[pathKey];
const [project, only, command] = process.argv[2] === 'rules'
  ? ['demo-metri-rules', 'firestore', 'node --test tests/rules/firestore.rules.mjs']
  : ['demo-metri', 'auth,firestore', 'node scripts/preview.mjs'];
spawn(`npx --yes firebase-tools@15 --project ${project} emulators:exec --only ${only} "${command}"`, { stdio: 'inherit', shell: true, env })
  .on('exit', code => process.exit(code ?? 0));
