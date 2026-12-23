// Copies dist/ (the deployed site) to public/. With --check it only reports differences.
import { cpSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';

const files = dir => readdirSync(dir, { recursive: true }).map(String).filter(f => statSync(join(dir, f)).isFile()).sort();
const source = files('dist'), copy = files('public');

if (process.argv.includes('--check')) {
  const different = [...new Set([...source, ...copy])].filter(f =>
    !source.includes(f) || !copy.includes(f) || !readFileSync(join('dist', f)).equals(readFileSync(join('public', f))));
  if (different.length) {
    console.error(`public/ does not match dist/: ${different.join(', ')}\nRun: npm run sync`);
    process.exit(1);
  }
} else {
  for (const f of copy) if (!source.includes(f)) rmSync(join('public', f));
  cpSync('dist', 'public', { recursive: true });
  console.log(`Synced ${source.length} files from dist/ to public/.`);
}
