// Entry program for the make.fun bounty "Boost make.fun's newest posts on X"
// (boost-x-daily-20261210-2000). Node 22, standard library only.
//
// What the entry is: up to 4 posts of my own on X, each one a quote of a
// different one of make.fun's newest posts on x.com/makefunai, posted from
// one public account (@dioowryyy), each pool post liked from that same
// account, every quote carrying the bounty link, @makefunai and my play
// code. The posts themselves are the entry; this program only hands in
// their addresses, listed in POSTS.json at the repository root.
//
// What this program does, step by step:
//   1. Read POSTS.json from the bot directory as raw bytes.
//   2. Parse it and check its shape: an object whose "posts" field is an
//      array of non-empty, distinct strings. An empty list is fine before
//      the posts are published; a duplicate or blank entry is a mistake
//      and must fail loudly instead of being submitted silently. Each
//      address must also look like an X post address
//      (https://x.com/<handle>/status/<digits>, or the twitter.com form),
//      so a placeholder or a make.fun link pasted by accident is caught
//      here, before the house ever sees it.
//   3. Copy those exact bytes, unchanged, to <output dir>/POSTS.json.
//      Byte-for-byte matters: the house reads POSTS.json from the
//      repository, and the output must be the same list, not a
//      re-serialised guess at it. Re-serialising could reorder keys or
//      change spacing and break the match with what was checked.
//   4. Exit 0. Any failure (missing file, bad JSON, bad shape, write
//      error) prints the reason and exits 1, so a broken list can never
//      pass as a valid entry.
//
// No network, no secrets, no randomness: the same input always produces
// the same output bytes.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR
// stand in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const POSTS_FILE = "POSTS.json";

// Read the list as raw bytes first, so the copy below is byte-identical.
let raw: Buffer;
try {
  raw = readFileSync(join(BOT_DIR, POSTS_FILE));
} catch (err) {
  console.error(`cannot read ${POSTS_FILE} from ${BOT_DIR}: ${(err as Error).message}`);
  process.exit(1);
}

// Parse a copy for validation. The parsed value is only checked, never
// re-written, so formatting of the file is preserved exactly.
let parsed: unknown;
try {
  parsed = JSON.parse(raw.toString("utf8"));
} catch (err) {
  console.error(`${POSTS_FILE} is not valid JSON: ${(err as Error).message}`);
  process.exit(1);
}

if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
  console.error(`${POSTS_FILE} must be a JSON object with a "posts" array.`);
  process.exit(1);
}

const posts = (parsed as Record<string, unknown>).posts;
if (!Array.isArray(posts)) {
  console.error(`${POSTS_FILE} must have a "posts" array.`);
  process.exit(1);
}

const seen = new Set<string>();
// An X post address, as the Share button gives it: the host is x.com or
// twitter.com, the path is /<handle>/status/<digits>. Anything else is
// not one of my posts and must not be handed in.
const STATUS_URL = /^https:\/\/(x\.com|twitter\.com)\/[^/]+\/status\/\d+$/;
for (const post of posts) {
  if (typeof post !== "string" || post.trim() === "") {
    console.error(`${POSTS_FILE}: every post must be a non-empty string.`);
    process.exit(1);
  }
  if (!STATUS_URL.test(post)) {
    console.error(`${POSTS_FILE}: not an X post address: ${post}`);
    process.exit(1);
  }
  if (seen.has(post)) {
    console.error(`${POSTS_FILE}: duplicate post address ${post}.`);
    process.exit(1);
  }
  seen.add(post);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
try {
  writeFileSync(join(OUTPUT_DIR, POSTS_FILE), raw);
} catch (err) {
  console.error(`cannot write ${POSTS_FILE} to ${OUTPUT_DIR}: ${(err as Error).message}`);
  process.exit(1);
}

console.log(`wrote ${posts.length} post(s) to ${join(OUTPUT_DIR, POSTS_FILE)}`);
