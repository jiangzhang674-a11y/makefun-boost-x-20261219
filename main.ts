import { readFileSync, mkdirSync, writeFileSync, unlinkSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(readFileSync(join(here, 'entry-link.json'), 'utf8'));
const posts = Array.isArray(data) ? data : data.posts;

let outDir = '/output';
let writable = false;
try {
  mkdirSync(outDir, { recursive: true });
  const probe = join(outDir, '.probe');
  writeFileSync(probe, 'ok');
  unlinkSync(probe);
  writable = true;
} catch {
  writable = false;
}
if (!writable) {
  outDir = join(here, 'output');
}
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'entry-link.json'), JSON.stringify(posts), 'utf8');

for (const post of posts) {
  console.log(post);
}