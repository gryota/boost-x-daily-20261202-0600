// Entry program for make.fun boost-x-daily-20261202-0600 (Node 22, standard
// library only). It reads POSTS.json from the repository root, checks that it
// names one to four of our own posts on X, all from the same account, then
// copies it to /output/POSTS.json and exits 0. The entry is the posts
// themselves: four quote posts by @gryiddm, each answering a different one of
// make.fun's newest posts, carrying make.fun and a play code. The house reads
// POSTS.json from the repository and the posts' reposts, quotes and likes
// from X; nothing this program writes is scored.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR
// stand in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const POST_URL = /^https?:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)(?:[?#].*)?$/;

// The X account this entry is made from: every post must be its own.
const EXPECTED_HANDLE = 'gryiddm';

function fail(message: string): never {
  console.error(`POSTS.json invalid: ${message}`);
  process.exit(1);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

const raw = readFileSync(join(BOT_DIR, 'POSTS.json'), 'utf8');
let data: unknown;
try {
  data = JSON.parse(raw);
} catch (err) {
  fail(err instanceof Error ? err.message : String(err));
}

if (!isRecord(data) || !('posts' in data)) {
  fail('expected an object with a "posts" list');
}
const posts = data['posts'];
if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
  fail('expected a "posts" list of 1 to 4 addresses');
}

const seen = new Set<string>();
let handle: string | null = null;
for (const item of posts) {
  if (typeof item !== 'string') {
    fail('every post address must be a string');
  }
  const match = POST_URL.exec(item);
  if (match === null) {
    fail(`not an X post address: ${item}`);
  }
  const postHandle = match[1];
  if (postHandle !== EXPECTED_HANDLE) {
    fail(`post is not from @${EXPECTED_HANDLE}: ${item}`);
  }
  if (handle === null) {
    handle = postHandle;
  } else if (postHandle !== handle) {
    fail('all posts must come from one X account');
  }
  const key = `${postHandle}/${match[2]}`;
  if (seen.has(key)) {
    fail(`post named twice: ${item}`);
  }
  seen.add(key);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
try {
  copyFileSync(join(BOT_DIR, 'POSTS.json'), join(OUTPUT_DIR, 'POSTS.json'));
} catch (err) {
  console.error(
    `POSTS.json could not be copied from ${BOT_DIR}: ${err instanceof Error ? err.message : String(err)}`,
  );
  process.exit(1);
}
console.log(`OK: ${posts.length} post(s) from @${handle} copied to ${OUTPUT_DIR}/POSTS.json`);
