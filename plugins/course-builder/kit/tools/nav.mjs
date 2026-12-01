#!/usr/bin/env node
// Navigation for a course built with this kit.
//   node tools/nav.mjs        writes index.html (course home) and injects/refreshes the navigation bars
//                             (top, inside the sticky header, and bottom) of every m<N>/c<N>.html in place.
// Idempotent: the injected parts sit between <!--nav-->..<!--/nav--> and <!--navcss-->..<!--/navcss--> markers.
// It never rebuilds a chapter, so the "verified at" header (commit hashes) of each chapter stays as written.
// tools/build.mjs calls navAll() after it writes a chapter.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { MODULES } from './h.mjs';
import cfg from '../course.config.mjs';
const TICKET = new RegExp(cfg.ticketPattern || '[A-Z][A-Z0-9]+-\\d+', 'g');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const strip = (s) => String(s ?? '').replace(/`/g, '');

function seconds(mp3) {
  if (!fs.existsSync(mp3)) return null;
  try {
    return parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp3], { encoding: 'utf8' }));
  } catch {
    return null;
  }
}
const label = (d) => (d == null ? '' : `${Math.floor(d / 60)} min ${String(Math.round(d % 60)).padStart(2, '0')} s`);

export async function chapters() {
  const out = [];
  const mods = fs.readdirSync(ROOT).filter((x) => /^m\d+$/.test(x)).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)));
  for (const m of mods) {
    const files = fs.readdirSync(path.join(ROOT, m)).filter((x) => /^c\d+\.chapter\.mjs$/.test(x)).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)));
    for (const f of files) {
      const c = f.split('.')[0];
      const ch = (await import(pathToFileURL(path.join(ROOT, m, f)).href + '?t=' + Date.now())).default;
      const mi = Number(m.slice(1));
      const ci = Number(c.slice(1));
      const i = ch.index || {};
      const dur = seconds(path.join(ROOT, m, 'audio', `${c}-completo.mp3`));
      const tickets = (strip(i.tickets).match(TICKET) || []);
      out.push({
        m: mi,
        c: ci,
        file: `${m}/${c}.html`,
        title: ch.title,
        module: ch.moduleTitle || MODULES[mi] || '',
        dur,
        durLabel: label(dur) || i.duracao || '',
        prereq: strip(i.prereq),
        tickets,
        search: [ch.title, i.conceitos, i.telas, i.endpoints, i.tickets, i.busca, i.prereq].map(strip).join(' ').toLowerCase(),
      });
    }
  }
  return out;
}

const CSS = `<!--navcss--><style>
.cnav{display:flex;gap:14px;align-items:center;font-size:13px;flex-basis:100%;margin:-6px 0 0}
.cnav a{color:var(--accent,#1f5fa8);text-decoration:none;font-weight:600}
.cnav a:hover{text-decoration:underline}
.cnav .pos{color:var(--muted,#5b6b7c)}
.cnav .grow{flex:1}
.cnav .dis{color:var(--muted,#5b6b7c);opacity:.55}
.cnav.bottom{margin:40px 0 0;padding:16px 24px;border-top:1px solid var(--line,#dce3ea);background:#fff;font-size:14px}
.cnav.bottom .side{display:flex;flex-direction:column;gap:2px;max-width:42%}
.cnav.bottom .side small{color:var(--muted,#5b6b7c);font-weight:400}
.cnav.bottom .next{text-align:right;align-items:flex-end}
</style><!--/navcss-->`;

function bars(list, i) {
  const cur = list[i];
  const prev = list[i - 1];
  const next = list[i + 1];
  const rel = (to) => (to.m === cur.m ? `c${to.c}.html` : `../${to.file}`);
  const tag = (x) => `M${x.m} C${x.c}`;
  const top = `<!--nav--><nav class="cnav" aria-label="Navegação do curso"><a href="../index.html">← Índice do curso</a><span class="pos">${tag(cur)} · ${list.indexOf(cur) + 1} de ${list.length}</span><span class="grow"></span>${
    prev ? `<a href="${rel(prev)}" title="${esc(tag(prev) + ' — ' + prev.title)}">‹ anterior</a>` : '<span class="dis">‹ anterior</span>'
  }${next ? `<a href="${rel(next)}" title="${esc(tag(next) + ' — ' + next.title)}">próximo ›</a>` : '<span class="dis">próximo ›</span>'}</nav><!--/nav-->`;
  const side = (x, cls, arrow, word) =>
    x
      ? `<a class="side ${cls}" href="${rel(x)}"><small>${arrow === '‹' ? '‹ ' : ''}${word}${arrow === '›' ? ' ›' : ''}</small>${esc(tag(x))} · ${esc(x.title)}</a>`
      : `<span class="side ${cls} dis"><small>${word}</small>${word === 'próximo' ? 'fim do curso' : 'início do curso'}</span>`;
  const bottom = `<!--nav--><nav class="cnav bottom" aria-label="Navegação do curso">${side(prev, 'prev', '‹', 'anterior')}<span class="grow"></span><a href="../index.html">Índice do curso</a><span class="grow"></span>${side(next, 'next', '›', 'próximo')}</nav><!--/nav-->`;
  return { top, bottom };
}

function inject(file, b) {
  let h = fs.readFileSync(file, 'utf8');
  h = h.replace(/<!--navcss-->[\s\S]*?<!--\/navcss-->\n?/g, '').replace(/[ \t]*<!--nav-->[\s\S]*?<!--\/nav-->\n?/g, '');
  if (!h.includes('<header class="top">\n') || !h.includes('</head>') || !h.includes('</body>')) throw new Error('unexpected layout: ' + file);
  h = h.replace('</head>', CSS + '\n</head>');
  h = h.replace('<header class="top">\n', '<header class="top">\n  ' + b.top + '\n');
  h = h.replace('</body>', b.bottom + '\n</body>');
  fs.writeFileSync(file, h);
}

function indexHtml(list) {
  const total = list.reduce((s, x) => s + (x.dur || 0), 0);
  const mods = [...new Set(list.map((x) => x.m))];
  const body = mods
    .map((m) => {
      const cs = list.filter((x) => x.m === m);
      const t = cs.reduce((s, x) => s + (x.dur || 0), 0);
      return `<section class="mod" data-m="${m}">
  <h2>Módulo ${m} · ${esc(cs[0].module)} <small>${cs.length} capítulos · ${label(t)}</small></h2>
  <ol>
${cs
  .map(
    (x) => `    <li data-s="${esc(x.search)}"><a href="${x.file}"><b>C${x.c}</b> ${esc(x.title)}</a><span class="dur">${esc(x.durLabel)}</span><span class="pre">pré-requisitos: ${esc(x.prereq || 'nenhum')}${x.tickets.length ? ' · ' + esc(x.tickets.join(', ')) : ''}</span></li>`
  )
  .join('\n')}
  </ol>
</section>`;
    })
    .join('\n');
  return `<!DOCTYPE html>
<html lang="${cfg.lang || 'pt-BR'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(cfg.title)} — índice</title>
<style>
:root{--ink:#16202c;--muted:#5b6b7c;--line:#dce3ea;--bg:#f6f8fa;--accent:#1f5fa8}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
header{background:#fff;border-bottom:1px solid var(--line);padding:22px 24px;position:sticky;top:0;z-index:5}
h1{margin:0 0 4px;font-size:22px}
header p{margin:0 0 12px;color:var(--muted);font-size:14px}
input{width:100%;max-width:560px;padding:9px 12px;border:1px solid var(--line);border-radius:8px;font:inherit}
main{max-width:860px;margin:0 auto;padding:8px 24px 60px}
.mod h2{font-size:18px;margin:28px 0 8px}
.mod h2 small{color:var(--muted);font-weight:400;font-size:13px;margin-left:8px}
ol{list-style:none;margin:0;padding:0;background:#fff;border:1px solid var(--line);border-radius:10px}
li{display:grid;grid-template-columns:1fr auto;gap:2px 16px;padding:11px 16px;border-top:1px solid var(--line)}
li:first-child{border-top:0}
li a{color:var(--accent);text-decoration:none;font-weight:600}
li a:hover{text-decoration:underline}
li a b{color:var(--muted);font-weight:700;margin-right:6px}
.dur{color:var(--muted);font-size:13px;text-align:right;white-space:nowrap}
.pre{grid-column:1/3;color:var(--muted);font-size:12.5px}
.hidden{display:none}
.none{color:var(--muted);padding:24px 0}
footer{color:var(--muted);font-size:13px;margin-top:32px}
footer a{color:var(--accent)}
</style>
</head>
<body>
<header>
  <h1>${esc(cfg.title)}</h1>
  <p>${list.length} capítulos em ${mods.length} módulos · ${total ? label(total) + ' de narração · ' : ''}${esc(cfg.indexSubtitle || '')}</p>
  <input id="q" type="search" placeholder="${esc(cfg.searchPlaceholder || 'Buscar')}" autofocus>
</header>
<main>
${body}
<p class="none hidden" id="none">Nada encontrado. Tente uma palavra em inglês, como aparece no ticket.</p>
<footer>Para estudar por ticket, a busca acima olha título, conceitos, telas, endpoints, tickets e termos de busca de cada capítulo. O mesmo texto está em <a href="INDEX.md">INDEX.md</a>.</footer>
</main>
<script>
const q = document.getElementById('q');
const items = [...document.querySelectorAll('li[data-s]')];
const mods = [...document.querySelectorAll('.mod')];
const none = document.getElementById('none');
function run() {
  const words = q.value.toLowerCase().split(/\\s+/).filter(Boolean);
  let shown = 0;
  for (const li of items) {
    const ok = words.every((w) => li.dataset.s.includes(w));
    li.classList.toggle('hidden', !ok);
    if (ok) shown++;
  }
  for (const m of mods) m.classList.toggle('hidden', !m.querySelector('li:not(.hidden)'));
  none.classList.toggle('hidden', shown > 0);
}
q.addEventListener('input', run);
</script>
</body>
</html>
`;
}

export async function navAll() {
  const list = await chapters();
  list.forEach((x, i) => inject(path.join(ROOT, x.file), bars(list, i)));
  fs.writeFileSync(path.join(ROOT, 'index.html'), indexHtml(list));
  return list.length;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  navAll().then((n) => console.log(`index.html + navigation in ${n} chapters`));
}
