#!/usr/bin/env node
// Chapter builder.
//   node tools/build.mjs m2/c1            checks claims, writes c1-verify.md, c1-roteiro.md, c1-probe.md, c1-spec.md, c1.html
//   node tools/build.mjs m2/c1 --check    only the claim and citation checks (no writes)
//   node tools/build.mjs --index          rewrites INDEX.md from every m*/c*.chapter.mjs
//   node tools/nav.mjs                    rewrites index.html and the navigation bars of every chapter (no rebuild)
//   node tools/build.mjs m2/c1 --synth    writes scripts/synth-m2-c1.js for the blocks without a WAV
//   node tools/build.mjs m2/c1 --audio    concatenates the WAVs into audio/c1-completo.mp3
//   node tools/build.mjs m2/c1 --svgcheck writes scripts/check-svg-m2-c1.js (overlap check of the diagrams)
// Chapter data lives in m<N>/c<N>.chapter.mjs (see examples/ in the plugin for the shape).
// All course-specific values come from course.config.mjs.
//
// Verification date and commits. The first full build after `verifiedAt` changes pins the refs of
// every repo in m<N>/c<N>.verified.json. Later rebuilds keep that pin in the header, the verify file
// and INDEX.md, and still re-run the mechanical checks at the current refs: a pass there is reported
// as drift, a failure stops the build. So a rebuild never claims a verification that did not happen.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { erSvg, archSvg, seqSvg } from './diagrams.mjs';
import { navAll } from './nav.mjs';
import cfg from '../course.config.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const sh = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28, ...opts });
const REPOS = cfg.repos.map((r) => r.name);
const TTS = cfg.tts?.enabled !== false;

const CSS = fs.readFileSync(path.join(ROOT, 'template/chapter.css'), 'utf8');
const EXTRA_CSS = `
  .dg .halo{paint-order:stroke;stroke:#fff;stroke-width:3px;stroke-linejoin:round}
  .legend{display:flex;gap:22px;flex-wrap:wrap;font-size:13px;color:var(--muted);padding:8px 14px;border-top:1px solid var(--line);background:#fbfcfd}
  .legend i{display:inline-block;width:34px;border-top:2px solid #16202c;vertical-align:middle;margin-right:6px}
  .legend i.x{border-top-style:dashed}.legend i.b{border-top:2px dashed #c2410c}
  .legend i.c{width:30px;height:12px;border:1.5px dashed #16202c;border-radius:3px}
  .claimtag{font-size:12px;color:var(--muted)}
`;

// ------------------------------------------------------------------ git helpers
const refCache = {};
function repoCfg(repo) {
  const r = cfg.repos.find((x) => x.name === repo);
  if (!r) throw new Error(`repo not in course.config.mjs: ${repo}`);
  return r;
}
function repoDir(repo) {
  const d = path.resolve(ROOT, repoCfg(repo).dir);
  if (!fs.existsSync(d)) throw new Error(`repo not found: ${repo} (${d})`);
  return d;
}
function mainRef(repo) {
  if (refCache[repo]) return refCache[repo];
  for (const r of [repoCfg(repo).ref, 'origin/main', 'origin/master'].filter(Boolean)) {
    try {
      sh('git', ['-C', repoDir(repo), 'rev-parse', '--verify', r], { stdio: 'pipe' });
      return (refCache[repo] = r);
    } catch {}
  }
  throw new Error(`no ${repoCfg(repo).ref || 'origin/main'} in ${repo}`);
}
function shortHash(repo) {
  return sh('git', ['-C', repoDir(repo), 'rev-parse', '--short=9', mainRef(repo)]).trim();
}
const fileCache = {};
function fileAtMain(repo, file) {
  const k = repo + ':' + file;
  if (k in fileCache) return fileCache[k];
  try {
    return (fileCache[k] = sh('git', ['-C', repoDir(repo), 'show', `${mainRef(repo)}:${file}`], { stdio: 'pipe' }));
  } catch {
    return (fileCache[k] = null);
  }
}
const treeCache = {};
function tree(repo) {
  if (!treeCache[repo]) {
    treeCache[repo] = sh('git', ['-C', repoDir(repo), 'ls-tree', '-r', '--name-only', mainRef(repo)]).split('\n');
  }
  return treeCache[repo];
}
const norm = (s) => s.replace(/\s+/g, ' ').trim();

// ------------------------------------------------------------------ claim checks
function checkClaim(c) {
  const out = { ok: true, how: '' };
  if (c.code) {
    const list = Array.isArray(c.code) ? c.code : [c.code];
    const hows = [];
    for (const k of list) {
      const txt = fileAtMain(k.repo, k.file);
      if (txt == null) return { ok: false, how: `arquivo ausente em ${mainRef(k.repo)}: ${k.repo}/${k.file}` };
      const lines = txt.split('\n');
      const [a, b] = k.lines || [1, lines.length];
      if (b > lines.length) return { ok: false, how: `${k.file} tem ${lines.length} linhas, citou ${a}-${b}` };
      const seg = norm(lines.slice(a - 1, b).join(' '));
      const needles = k.contains == null ? [] : Array.isArray(k.contains) ? k.contains : [k.contains];
      for (const n of needles) {
        if (!seg.includes(norm(n))) return { ok: false, how: `"${n}" não está em ${k.file}:${a}-${b}` };
      }
      hows.push(`${k.file}:${a}-${b}@${shortHash(k.repo)}`);
    }
    out.how = 'código reaberto: ' + hows.join('; ');
  } else if (c.note || c.dossier) {
    const kind = c.note ? 'nota' : 'dossiê';
    const base = c.note ? cfg.notesDir : cfg.dossierDir;
    if (!base) return { ok: false, how: `${kind} citada, mas course.config.mjs não define ${c.note ? 'notesDir' : 'dossierDir'}` };
    const name = c.note || c.dossier;
    const p = path.resolve(ROOT, base, name.endsWith('.md') ? name : name + '.md');
    if (!fs.existsSync(p)) return { ok: false, how: `${kind} ausente: ${name}` };
    const txt = norm(fs.readFileSync(p, 'utf8'));
    const needles = Array.isArray(c.contains) ? c.contains : [c.contains];
    for (const n of needles) if (n && !txt.includes(norm(n))) return { ok: false, how: `"${n}" não está em ${kind} ${name}` };
    out.how = `${kind} reaberta: ${name}`;
  } else if (c.shot) {
    const p = path.join(ROOT, c.shot);
    if (!fs.existsSync(p)) return { ok: false, how: `captura ausente: ${c.shot}` };
    out.how = `captura: ${c.shot}${c.reopened ? ' — ' + c.reopened : ''}`;
  } else if (c.reopened) {
    out.how = c.reopened;
  } else {
    return { ok: false, how: 'sem fonte reaberta (code, note, dossier, shot ou reopened)' };
  }
  return out;
}

// every "File.ext:123" or "File.ext:123-456" cited inside <code> must exist in a configured repo
function checkCitations(html, repos) {
  const bad = [];
  const exts = (cfg.citeExtensions || ['cs', 'tsx', 'ts', 'js', 'json', 'md', 'sql']).join('|');
  const re = new RegExp(`<code>([A-Za-z0-9_.\\-\\/]+\\.(?:${exts})):(\\d+)(?:-(\\d+))?`, 'g');
  let m;
  const seen = new Set();
  while ((m = re.exec(html))) {
    const key = m[0];
    if (seen.has(key)) continue;
    seen.add(key);
    const base = path.basename(m[1]);
    const hi = Number(m[3] || m[2]);
    let found = false;
    for (const r of repos) {
      const cands = tree(r).filter((f) => f === m[1] || f.endsWith('/' + m[1]) || path.basename(f) === base);
      for (const f of cands) {
        const t = fileAtMain(r, f);
        if (t && t.split('\n').length >= hi) {
          found = true;
          break;
        }
      }
      if (found) break;
    }
    if (!found) bad.push(key.replace('<code>', ''));
  }
  return bad;
}

// ------------------------------------------------------------------ rendering
function renderTokens(html, ch, used) {
  return html
    .replace(/\{\{audio:(\w+)\}\}/g, (_, id) => {
      const b = ch.blocks.find((x) => x.id === id);
      if (!b) throw new Error(`audio token ${id} has no block`);
      used.add(id);
      if (!TTS) return '';
      return `<div class="block"><audio controls preload="none" src="audio/${ch.prefix}-${id}.wav"></audio><span class="t">${id} — ${esc(b.label)}</span></div>`;
    })
    .replace(/\{\{fig:([^|}]+)\|([^|}]*)\|([^}]*)\}\}/g, (_, src, alt, cap) => {
      if (!fs.existsSync(path.join(ROOT, `m${ch.module}`, src))) throw new Error(`missing shot ${src}`);
      return `<figure><img src="${src}" alt="${esc(alt)}"><figcaption>${cap}</figcaption></figure>`;
    });
}

const LEGEND_ER = `<div class="legend"><span><i></i>mesma base (chave estrangeira)</span><span><i class="x"></i>id de outro serviço, sem FK</span><span><i class="b"></i>aresta não verificada (pergunta)</span><span><i class="c"></i>calculado, não guardado</span></div>`;
const LEGEND_ARCH = `<div class="legend"><span><i></i>chamada lida no código ou vista na captura</span><span><i class="b"></i>chamada não verificada (pergunta)</span><span>números = tabela abaixo</span></div>`;

function renderChapter(ch, pin, durationLabel) {
  const used = new Set();
  const T = (h) => renderTokens(h, ch, used);
  const dur = !TTS ? '' : durationLabel ? `narração ${durationLabel} · ` : 'narração a gerar · ';
  const refs = Object.entries(pin.refs).map(([r, h]) => `<code>${esc(r)}@${h}</code>`).join(' ');
  let s = `<!DOCTYPE html>
<html lang="${cfg.lang || 'pt-BR'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>M${ch.module} C${ch.chapter} — ${esc(ch.title)} · ${esc(cfg.title)}</title>
<style>${CSS}${EXTRA_CSS}</style>
</head>
<body>

<header class="top">
  <h1>Módulo ${ch.module} · Capítulo ${ch.chapter} — ${esc(ch.title)}</h1>
  <span class="meta">${dur}${esc(ch.env)} · verificado em ${pin.verifiedAt} · ${refs}</span>
  ${TTS ? `<audio controls preload="none" src="audio/${ch.prefix}-completo.mp3"></audio>` : ''}
</header>

<main>

<section>
  <h2>1 · Objetivo</h2>
  <p class="lead">${T(ch.objetivo)}</p>
  ${T(ch.objetivoAudio || '')}
</section>

<section>
  <h2>2 · Vocabulário</h2>
  <table class="vocab">
    <tr><th>Sigla</th><th>Termo completo</th><th>O que é</th></tr>
${ch.vocab.map((v) => `    <tr><td>${v[0]}</td><td>${v[1]}</td><td>${v[2]}</td></tr>`).join('\n')}
  </table>
</section>

<section>
  <h2>3 · Por que o negócio precisa disso</h2>
  ${T(ch.negocio)}
</section>

<section>
  <h2>4 · Passo a passo na tela</h2>
  ${ch.marksNote === false ? '' : '<p class="note">As marcas vermelhas destas imagens foram adicionadas na captura, por CSS injetado e removido depois. Elas não existem na tela do ' + esc(cfg.product) + '.</p>'}
${ch.passo.map((p, i) => `  <h3>4.${i + 1} ${p.h}</h3>\n  ${T(p.html)}`).join('\n\n')}
</section>

<section>
  <h2>5 · O que acontece por baixo</h2>
  ${T(ch.baixo.intro || '')}
`;
  let sub = 1;
  if (ch.baixo.er) {
    const e = ch.baixo.er;
    s += `  <h3>5.${sub++} Como os termos se relacionam</h3>
  <p class="q-lead">${e.q}</p>
  <figure class="diagram">
${erSvg({ id: 'er', ...e })}
  ${LEGEND_ER}
  <figcaption>${e.caption}</figcaption>
  </figure>
  <ul class="read">
${e.read.map((r) => `    <li>${T(r)}</li>`).join('\n')}
  </ul>
`;
  }
  if (ch.baixo.arch) {
    const a = ch.baixo.arch;
    s += `  <h3>5.${sub++} Quem contribui com o quê</h3>
  <p class="q-lead">${a.q}</p>
  <figure class="diagram">
${archSvg({ id: 'arch', ...a })}
  ${LEGEND_ARCH}
  <figcaption>${a.caption}</figcaption>
  </figure>
  <table>
    <tr><th>#</th><th>Chamada</th><th>O que entrega</th><th>Onde se vê</th></tr>
${a.table.map((r) => `    <tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join('\n')}
  </table>
  ${T(a.after || '')}
`;
  }
  if (ch.baixo.seq) {
    const q = ch.baixo.seq;
    s += `  <h3>5.${sub++} ${q.h || 'Sequência'}</h3>
  <p class="q-lead">${q.q}</p>
  <figure class="diagram">
${seqSvg({ id: 'seq', ...q })}
  <figcaption>${q.caption}</figcaption>
  </figure>
  ${T(q.after || '')}
`;
  }
  s += `${T(ch.baixo.outro || '')}
</section>

<section>
  <h2>6 · Como isso quebra</h2>
  ${T(ch.quebra)}
</section>

<section>
  <h2>7 · Verificação</h2>
  ${T(ch.verifAudio || '')}
  <ol class="q">
${ch.perguntas.map((p) => `    <li>${p.q}\n      <details><summary>resposta</summary>${p.a}</details></li>`).join('\n')}
  </ol>
  <p><strong>${esc(cfg.env?.practiceLabel || 'Tarefa')}</strong>: ${ch.tarefa}</p>
</section>

<section>
  <h2>8 · Fontes</h2>
  <ul>
${ch.fontes.map((f) => `    <li>${f}</li>`).join('\n')}
  </ul>
  <p class="note">${ch.fonteNota || 'O que esta página afirma sobre comportamento de tela vem da captura em ' + esc(cfg.env?.name || 'ambiente de teste') + ', não das páginas de especificação. Onde as duas discordam, vale a tela. Cada afirmação foi conferida contra a fonte reaberta: veja <code>c' + ch.chapter + '-verify.md</code>.'}</p>
</section>

</main>

<footer>
  ${esc(cfg.title)} · Módulo ${ch.module} "${esc(ch.moduleTitle)}" · Capítulo ${ch.chapter} de ${ch.of}${TTS ? ` ·
  narração sintetizada localmente (voz ${esc(cfg.tts.voice)}, ${esc(cfg.tts.engine || 'Piper')}).` : '.'}
</footer>

</body>
</html>
`;
  for (const b of ch.blocks) if (!used.has(b.id)) throw new Error(`block ${b.id} is not placed in the page`);
  return s;
}

function plain(h) {
  return h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

// ------------------------------------------------------------------ commands
async function load(spec) {
  const [m, c] = spec.split('/');
  const f = path.join(ROOT, m, `${c}.chapter.mjs`);
  const mod = await import(pathToFileURL(f).href + '?t=' + Date.now());
  const ch = mod.default;
  ch.module = Number(m.slice(1));
  ch.chapter = Number(c.slice(1));
  ch.prefix = c;
  ch.dir = path.join(ROOT, m);
  return ch;
}

function hashes() {
  return Object.fromEntries(REPOS.map((r) => [r, shortHash(r)]));
}

// The verification pin (see the header comment).
function pinFile(ch) {
  return path.join(ch.dir, `c${ch.chapter}.verified.json`);
}
function readPin(ch) {
  const f = pinFile(ch);
  if (!fs.existsSync(f)) return null;
  const p = JSON.parse(fs.readFileSync(f, 'utf8'));
  return p.verifiedAt === ch.verifiedAt ? p : null;
}
function pinFor(ch, current, write) {
  if (!ch.verifiedAt) throw new Error('chapter has no verifiedAt');
  const old = readPin(ch);
  if (old) {
    const drift = Object.entries(current).filter(([r, h]) => old.refs[r] !== h);
    if (drift.length) console.log(`  drift: checks pass at ${drift.map(([r, h]) => `${r}@${h}`).join(', ')}; the page keeps the pin of ${old.verifiedAt}`);
    return old;
  }
  const pin = { verifiedAt: ch.verifiedAt, refs: current };
  if (write) fs.writeFileSync(pinFile(ch), JSON.stringify(pin, null, 2) + '\n');
  return pin;
}
const refsMd = (pin) => Object.entries(pin.refs).map(([r, h]) => `\`${r}@${h}\``).join(', ');

function runChecks(ch) {
  const results = ch.claims.map((c) => ({ c, r: checkClaim(c) }));
  const failed = results.filter((x) => !x.r.ok);
  const html = JSON.stringify(ch).replace(/\\"/g, '"');
  const bad = checkCitations(html, ch.citeRepos || REPOS);
  return { results, failed, badCites: bad };
}

function verifyMd(ch, results, pin) {
  let s = `# M${ch.module} C${ch.chapter} — verificação das afirmações\n\n`;
  s += `Feita em ${pin.verifiedAt}, antes do áudio, contra fontes reabertas: ${refsMd(pin)}, as notas, o dossiê e as capturas deste capítulo. As linhas marcadas "código reaberto", "nota reaberta" e "dossiê reaberta" foram checadas por \`tools/build.mjs\` (o trecho citado existe nas linhas citadas); as demais foram conferidas à mão e dizem como. A coluna "Fonte reaberta" mostra o commit da última rechecagem mecânica, que pode ser posterior à verificação.\n\n`;
  s += `| # | Afirmação | Fonte reaberta | Veredito |\n|---|---|---|---|\n`;
  results.forEach(({ c, r }, i) => {
    s += `| ${i + 1} | ${plain(c.claim).replace(/\|/g, '\\|')} | ${r.how.replace(/\|/g, '\\|')} | ${c.verdict || 'confirmado'}${c.fix ? ' — ' + c.fix : ''} |\n`;
  });
  return s;
}

function roteiroMd(ch) {
  let s = `# M${ch.module} C${ch.chapter} — roteiro de narração\n\nVoz \`${cfg.tts?.voice || '-'}\`. Um bloco por arquivo \`audio/${ch.prefix}-<bloco>.wav\`.\n\n`;
  for (const b of ch.blocks) s += `## ${b.id} — ${b.label}\n\n${b.text}\n\n`;
  return s;
}

function probeMd(ch) {
  let s = `# M${ch.module} C${ch.chapter} — sondagem\n\nO que a sondagem achou, com desvios em relação ao \`PLAN.md\` (vale o código e a tela).\n\n`;
  for (const p of ch.probe || ['Sem desvios registrados.']) s += `- ${p}\n`;
  return s;
}
function specMd(ch) {
  let s = `# M${ch.module} C${ch.chapter} — ${ch.title}: especificação\n\n**Objetivo.** ${plain(ch.objetivo)}\n\n**Seções.** vocabulário (${ch.vocab.length} termos); passo a passo (${ch.passo.map((p) => plain(p.h)).join('; ')}); seção 5 (${['er', 'arch', 'seq'].filter((k) => ch.baixo[k]).join(', ')}); como quebra; ${ch.perguntas.length} perguntas e uma tarefa.\n\n**Blocos de narração.** ${ch.blocks.map((b) => b.id + ' ' + b.label).join('; ')}.\n\n**Fontes.**\n`;
  for (const f of ch.fontes) s += `- ${plain(f)}\n`;
  return s;
}
function synthScript(ch, spec) {
  const missing = ch.blocks.filter((b) => !fs.existsSync(path.join(ch.dir, 'audio', `${ch.prefix}-${b.id}.wav`)));
  const dir = path.join(ch.dir, 'audio') + '/';
  const m = spec.split('/')[0];
  const SERVER = `http://127.0.0.1:${cfg.server?.port || 8100}`;
  const TTSURL = `http://127.0.0.1:${cfg.tts?.port || 8099}`;
  const body = `// Generated by tools/build.mjs --synth ${spec}. Reads the roteiro from the course server,
// synthesizes the blocks whose WAV does not exist yet (at most 6 per run). Resumable.
async (page) => {
  const DIR = ${JSON.stringify(dir)};
  const BASE = '${SERVER}/${m}/';
  const md = await (await page.request.get(BASE + '${ch.prefix}-roteiro.md')).text();
  const blocks = {};
  for (const part of md.split(/^## /m).slice(1)) {
    const [head, ...rest] = part.split('\\n');
    blocks['${ch.prefix}-' + head.split(' — ')[0].trim()] = rest.join('\\n').trim();
  }
  const todo = [];
  for (const id of Object.keys(blocks)) {
    const r = await page.request.get(BASE + 'audio/' + id + '.wav');
    if (r.status() !== 200) todo.push(id);
  }
  await page.goto('${TTSURL}/test.html', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  const results = [];
  for (const id of todo.slice(0, 6)) {
    try {
      const info = await page.evaluate(([t, v]) => window.synth(t, v, 0), [blocks[id], ${JSON.stringify(cfg.tts?.voice || '')}]);
      const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 180000 }),
        page.evaluate(() => window.download('block.wav')),
      ]);
      await download.saveAs(DIR + id + '.wav');
      results.push({ id, ok: true, ms: info.ms });
    } catch (err) {
      results.push({ id, ok: false, error: String(err.message).slice(0, 160) });
      break;
    }
  }
  return { results, blocks: Object.keys(blocks).length, todoBefore: todo.length };
}
`;
  const f = path.join(ROOT, 'scripts', `synth-${spec.replace('/', '-')}.js`);
  fs.writeFileSync(f, body);
  return { file: f, missing: missing.length };
}

function audio(ch) {
  const a = path.join(ch.dir, 'audio');
  const sil = path.join(ROOT, 'audio/silence.wav');
  if (!fs.existsSync(sil)) {
    fs.mkdirSync(path.dirname(sil), { recursive: true });
    // 0.8 s of mono silence at 22050 Hz, the format of the Piper medium voices.
    sh('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=22050:cl=mono', '-t', '0.8', sil]);
  }
  const lines = [];
  ch.blocks.forEach((b, i) => {
    const f = path.join(a, `${ch.prefix}-${b.id}.wav`);
    if (!fs.existsSync(f)) throw new Error(`missing ${f}`);
    lines.push(`file '${f}'`);
    if (i < ch.blocks.length - 1) lines.push(`file '${sil}'`);
  });
  const list = path.join(a, `${ch.prefix}-concat.txt`);
  fs.writeFileSync(list, lines.join('\n') + '\n');
  const out = path.join(a, `${ch.prefix}-completo.mp3`);
  sh('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-codec:a', 'libmp3lame', '-q:a', '4', out]);
  const d = parseFloat(sh('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out]));
  return d;
}
function durLabel(ch) {
  const f = path.join(ch.dir, 'audio', `${ch.prefix}-completo.mp3`);
  if (!fs.existsSync(f)) return null;
  const d = parseFloat(sh('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]));
  return `${Math.floor(d / 60)} min ${String(Math.round(d % 60)).padStart(2, '0')} s`;
}

function indexEntry(ch, pin) {
  const i = ch.index;
  return `## M${ch.module} C${ch.chapter} — ${ch.title}
- arquivo: m${ch.module}/c${ch.chapter}.html · duração: ${durLabel(ch) || i.duracao || (TTS ? 'a gerar' : 'sem narração')}
- pré-requisitos: ${i.prereq}
- conceitos: ${i.conceitos}
- telas: ${i.telas}
- endpoints: ${i.endpoints}
- código: ${i.codigo}
- tickets: ${i.tickets}
- termos de busca: ${i.busca}
- perguntas abertas: ${i.abertas}
- verificado em: ${pin.verifiedAt}, ${refsMd(pin)}
`;
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === '--index') {
    const entries = [];
    const cur = hashes();
    for (const m of fs.readdirSync(ROOT).filter((x) => /^m\d+$/.test(x)).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)))) {
      for (const f of fs.readdirSync(path.join(ROOT, m)).filter((x) => /^c\d+\.chapter\.mjs$/.test(x)).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1)))) {
        const ch = await load(`${m}/${f.split('.')[0]}`);
        const pin = readPin(ch) || { verifiedAt: `${ch.verifiedAt} (sem pin: build completo pendente)`, refs: cur };
        entries.push(indexEntry(ch, pin));
      }
    }
    const head = `# Índice do ${cfg.title}, para estudar por ticket

Uma entrada por capítulo. Para saber o que estudar antes de pegar um ticket, procure nos campos "termos de busca", "conceitos", "telas", "endpoints" e "código" as palavras do ticket. Gerado por \`node tools/build.mjs --index\` a partir dos arquivos \`m*/c*.chapter.mjs\`.

`;
    fs.writeFileSync(path.join(ROOT, 'INDEX.md'), head + entries.join('\n'));
    console.log(`INDEX.md: ${entries.length} entries`);
    return;
  }
  const spec = args[0];
  const ch = await load(spec);
  const SRV = `http://127.0.0.1:${cfg.server?.port || 8100}`;
  if (args.includes('--synth')) return console.log(JSON.stringify(synthScript(ch, spec)));
  if (args.includes('--svgcheck')) {
    const t = `// Generated by tools/build.mjs --svgcheck ${spec}: text overlaps and shots of every svg.dg (delete tmp-svgcheck/ afterwards).
async (page) => {
  await page.goto('${SRV}/${spec}.html', { waitUntil: 'load' });
  await page.addScriptTag({ url: '${SRV}/scripts/svg-lib.js' });
  const res = await page.evaluate(() => window.__svgCheck());
  for (const r of res) await page.locator('svg#' + r.id).screenshot({ path: '${ROOT}/tmp-svgcheck/${spec.replace('/', '')}-' + r.id + '.png' });
  return res;
}
`;
    const f = path.join(ROOT, 'scripts', `check-svg-${spec.replace('/', '-')}.js`);
    fs.writeFileSync(f, t);
    return console.log(f);
  }
  if (args.includes('--audio')) return console.log('mp3 seconds', audio(ch));
  const { results, failed, badCites } = runChecks(ch);
  console.log(`claims: ${results.length}, failed: ${failed.length}, unresolved citations: ${badCites.length}`);
  failed.forEach((f) => console.log('  FAIL', plain(f.c.claim).slice(0, 90), '→', f.r.how));
  badCites.forEach((b) => console.log('  CITE?', b));
  if (failed.length || badCites.length) process.exit(1);
  if (args.includes('--check')) {
    pinFor(ch, hashes(), false); // reports drift, writes nothing
    return;
  }
  const pin = pinFor(ch, hashes(), true);
  fs.writeFileSync(path.join(ch.dir, `c${ch.chapter}-verify.md`), verifyMd(ch, results, pin));
  if (!ch.handwritten) fs.writeFileSync(path.join(ch.dir, `c${ch.chapter}-roteiro.md`), roteiroMd(ch));
  if (!ch.handwritten) fs.writeFileSync(path.join(ch.dir, `c${ch.chapter}-probe.md`), probeMd(ch));
  if (!ch.handwritten) fs.writeFileSync(path.join(ch.dir, `c${ch.chapter}-spec.md`), specMd(ch));
  if (!ch.handwritten) fs.writeFileSync(path.join(ch.dir, `c${ch.chapter}.html`), renderChapter(ch, pin, durLabel(ch)));
  console.log('written', spec);
  // Navigation (index link, previous/next) and index.html; tools/nav.mjs never changes the chapter header.
  console.log('navigation in', await navAll(), 'chapters');
}
main().catch((e) => {
  console.error(e.stack || e);
  process.exit(1);
});
