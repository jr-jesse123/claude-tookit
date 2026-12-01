#!/usr/bin/env node
// Renders the browser scripts of scripts-templates/ into scripts/ with the values of
// course.config.mjs. Run once after copying the kit and after changing ports, voice or search terms.
// The Playwright scripts run through a "run code" tool as a bare function body, so they cannot
// import the config themselves; this fills their placeholders instead.
//   node tools/init.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cfg from '../course.config.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const values = {
  __COURSE_DIR__: ROOT,
  __PORT__: String(cfg.server?.port || 8100),
  __TTS_PORT__: String(cfg.tts?.port || 8099),
  __VOICE__: cfg.tts?.voice || '',
  __TTS_SENTENCE__: cfg.tts?.smokeSentence || 'Teste da narração do curso.',
  __SEARCH_TICKET__: cfg.navCheck?.ticket || '',
  __SEARCH_TERM__: cfg.navCheck?.term || '',
};
const src = path.join(ROOT, 'scripts-templates');
const out = path.join(ROOT, 'scripts');
fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(src)) {
  let s = fs.readFileSync(path.join(src, f), 'utf8');
  for (const [k, v] of Object.entries(values)) s = s.split(k).join(v.replace(/'/g, "\\'"));
  const left = s.match(/__[A-Z_]+__/g);
  if (left) console.log(`  ${f}: unfilled ${[...new Set(left)].join(', ')}`);
  fs.writeFileSync(path.join(out, f), s);
}
for (const d of ['dossier', 'tmp-nav', 'tmp-svgcheck']) fs.mkdirSync(path.join(ROOT, d), { recursive: true });
console.log(`scripts/ rendered from scripts-templates/ (${fs.readdirSync(src).length} files)`);
