// Build the published copy of the site: only the files the live site loads, with every script and page compressed
// (names shortened, comments and spacing removed) and a copyright line at the top. The readable sources stay in the
// private repository. Usage: node tools/site-build/build.mjs <site folder> <output folder>
import { promises as fs } from 'fs';
import path from 'path';
import { minify as terser } from 'terser';
import { minify as htmlMin } from 'html-minifier-terser';

const [src = '.', out = '_site'] = process.argv.slice(2);
const NOTICE = '© 2026 Phill Hammersley. HammerTime Physics. All rights reserved. Not to be copied, shared or reused without permission.';
// what the live site serves; everything else (build sources, tools, database code, tests, notes) is left out
const TOP = /^(index|revise|pastpapers)\.html$|^[\w-]+\.js$|^hammertime\.css$/;
const DIRS = ['generators'];

// top-level names are kept (the pages share functions and data between their scripts); everything inside is shortened
const JS = { compress: { passes: 2 }, mangle: true, format: { comments: false, preamble: `/*! ${NOTICE} */` } };
const JS_INLINE = { compress: { passes: 2 }, mangle: true, format: { comments: false } };
const HTML = { collapseWhitespace: true, conservativeCollapse: true, removeComments: true, minifyCSS: true, minifyJS: JS_INLINE, keepClosingSlash: true, caseSensitive: true };

async function one(rel){
  const from = path.join(src, rel), to = path.join(out, rel), text = await fs.readFile(from, 'utf8');
  let res = text;
  if (rel.endsWith('.js')) res = (await terser(text, JS)).code;
  else if (rel.endsWith('.html')) res = `<!-- ${NOTICE} -->\n` + await htmlMin(text, HTML);
  else if (rel.endsWith('.css')) res = `/*! ${NOTICE} */\n` + (await htmlMin(`<style>${text}</style>`, { minifyCSS: true })).replace(/^<style>|<\/style>$/g, '');
  await fs.mkdir(path.dirname(to), { recursive: true });
  await fs.writeFile(to, res);
  return [rel, text.length, res.length];
}
await fs.rm(out, { recursive: true, force: true });
const files = (await fs.readdir(src)).filter(f => TOP.test(f));
for (const d of DIRS) for (const f of await fs.readdir(path.join(src, d))) if (/\.html$/.test(f)) files.push(path.join(d, f));
let a = 0, b = 0;
for (const f of files){ const [, x, y] = await one(f); a += x; b += y; }
await fs.writeFile(path.join(out, '.nojekyll'), '');
console.log(`${files.length} files, ${(a / 1e6).toFixed(2)} MB → ${(b / 1e6).toFixed(2)} MB`);
