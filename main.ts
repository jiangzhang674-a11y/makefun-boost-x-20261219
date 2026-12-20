import { readFileSync, existsSync, mkdirSync, writeFileSync, unlinkSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

const STATUS_URL_RE = /^https?:\/\/(x\.com|twitter\.com)\/[^/]+\/status\/\d+$/;
const MAX_POSTS = 4;

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function loadPosts(): string[] {
  const sources = ['POSTS.json', 'entry-link.json'];
  for (const file of sources) {
    const path = join(here, file);
    if (!existsSync(path)) continue;
    try {
      const raw = readFileSync(path, 'utf8');
      const data = JSON.parse(raw);
      const candidate = Array.isArray(data) ? data : data.posts;
      if (Array.isArray(candidate)) return candidate;
      fail(`${file} does not contain a "posts" array`);
    } catch (err) {
      if (err instanceof SyntaxError) {
        fail(`${file} is not valid JSON: ${err.message}`);
      }
      throw err;
    }
  }
  fail('no readable posts file found (looked for POSTS.json, then entry-link.json)');
}

const posts = loadPosts();

if (posts.length === 0) {
  fail('posts list is empty');
}
if (posts.length > MAX_POSTS) {
  fail(`too many posts: got ${posts.length}, max ${MAX_POSTS}`);
}
for (const [i, post] of posts.entries()) {
  if (typeof post !== 'string' || !STATUS_URL_RE.test(post.trim())) {
    fail(`invalid post at index ${i}: ${JSON.stringify(post)} (expected an x.com status URL)`);
  }
}

const normalized = posts.map((post) => post.trim());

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
  console.error(`note: /output is not writable, falling back to ${outDir}`);
}
mkdirSync(outDir, { recursive: true });
const outFile = join(outDir, 'entry-link.json');
writeFileSync(outFile, JSON.stringify(normalized, null, 2) + '\n', 'utf8');

console.error(`info: ${normalized.length} post(s) written to ${outFile}`);
console.log(JSON.stringify(normalized, null, 2));