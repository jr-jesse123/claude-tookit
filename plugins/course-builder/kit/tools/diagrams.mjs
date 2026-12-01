// SVG generators for section 5 of a chapter: ER diagram, service view, sequence.
// Same visual language as m1/c1.html (class .dg). Layout is automatic so that
// text never overlaps; tools/check-svg.js verifies it in the browser.

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const W_A = 6.1; // approx px per char, 11.5px sans
const W_S = 6.4; // 10.5px mono
const W_H = 7.6; // 13px bold sans
const W_L = 6.4; // lbl mono 10.5px

const BAND = {
  // Colour keys for the bands (one band per service or data owner). Pick one per service and
  // keep it across chapters, so the learner recognises a service by its colour.
  blue: { fill: '#eef4fb', stroke: '#c9daee', ink: '#1f5fa8' },
  green: { fill: '#eefaf2', stroke: '#bfe3cc', ink: '#1b7f4b' },
  purple: { fill: '#f5f0fb', stroke: '#dccdf0', ink: '#6b3fa0' },
  amber: { fill: '#fff7e6', stroke: '#f0dca8', ink: '#9a6b00' },
  slate: { fill: '#f2f6fa', stroke: '#d3dde8', ink: '#16202c' },
  other: { fill: '#f6f6f6', stroke: '#dddddd', ink: '#444444' },
};
export const bandColor = (k) => BAND[k] || BAND.other;

const MARK = (id, color) =>
  `<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${color}"/></marker>`;

// ---------------------------------------------------------------- ER

function entitySize(e) {
  const lines = [];
  if (e.table) lines.push({ c: 's', t: e.table });
  for (const f of e.fields || []) lines.push({ c: 'a', t: f });
  if (e.note) lines.push({ c: 'i', t: e.note });
  let w = e.name.length * W_H + 24;
  for (const l of lines) w = Math.max(w, l.t.length * (l.c === 's' ? W_S : W_A) + 24);
  w = Math.max(190, Math.ceil(w / 10) * 10);
  const h = 30 + lines.length * 18 + 8;
  return { w, h, lines };
}

/**
 * spec: { id, title, bands:[{id,label,sub,color,entities:[{id,name,table?,fields?,note?,calc?}]}],
 *         relations:[{from,to,kind:'fk'|'vfk'|'calc'|'q',card:['1','N'],label?,title}] }
 */
export function erSvg(spec) {
  const id = spec.id;
  const gap = 52;
  const padX = 20;
  const headerH = 62;
  const laneTop = 18; // lanes for long routes
  const nLanes = spec.relations.filter((r) => {
    const a = bandIdx(spec, r.from), b = bandIdx(spec, r.to);
    return Math.abs(a - b) > 1;
  }).length;
  const top = laneTop + nLanes * 14 + 10;

  // sizes and positions
  const pos = {};
  let x = 16;
  const bands = spec.bands.map((b, bi) => {
    const sizes = b.entities.map(entitySize);
    const innerW = Math.max(...sizes.map((s) => s.w));
    // room on the left for the labels of side lanes (same band, entities not adjacent)
    const sideLbl = Math.max(
      0,
      ...spec.relations
        .filter((r) => {
          const ia = b.entities.findIndex((e) => e.id === r.from), ib = b.entities.findIndex((e) => e.id === r.to);
          return ia >= 0 && ib >= 0 && Math.abs(ia - ib) > 1 && r.label;
        })
        .map((r) => r.label.length * W_L + 16),
    );
    const bw = innerW + padX * 2 + sideLbl;
    let y = top + headerH;
    b.entities.forEach((e, i) => {
      pos[e.id] = { x: x + padX + sideLbl, y, w: innerW, h: sizes[i].h, band: bi, idx: i, sz: sizes[i], e, calc: !!e.calc };
      y += sizes[i].h + gap;
    });
    const bh = y - gap + 18 - top;
    const out = { b, x, y: top, w: bw, h: bh, bi };
    // gutter width from labels of relations touching this band's right side
    x += bw;
    const gl = Math.max(
      0,
      ...spec.relations
        .filter((r) => {
          const a = bandIdx(spec, r.from), b = bandIdx(spec, r.to);
          return Math.abs(a - b) === 1 && Math.min(a, b) === bi;
        })
        .map((r) => (r.label || '').length * W_L),
    );
    out.gut = Math.max(84, Math.ceil(gl + 36));
    x += out.gut;
    return out;
  });
  const totalW = x - bands[bands.length - 1].gut + 16;
  const totalH = Math.max(...bands.map((b) => b.y + b.h)) + 16;

  // anchor slots
  const slots = {};
  const slot = (key) => (slots[key] = (slots[key] || 0) + 1) - 1;

  const rels = spec.relations
    .map((r, ri) => {
      const A = pos[r.from], B = pos[r.to];
      if (!A || !B) throw new Error(`ER ${id}: unknown entity in relation ${r.from} -> ${r.to}`);
      const cls = r.kind === 'q' ? 'relB' : r.kind === 'vfk' || r.kind === 'calc' ? 'rel x' : 'rel';
      const cardCls = 'card';
      const [c1, c2] = r.card || ['', ''];
      let path, lx, ly, c1p, c2p, anchor = 'start';
      if (A.band === B.band) {
        const up = A.y < B.y;
        const lo = up ? A : B, hi = up ? B : A;
        const adjacent = Math.abs(A.idx - B.idx) === 1;
        const sx = lo.x + lo.w / 2 + (adjacent ? slot('v' + lo.e.id + hi.e.id) * 24 - 0 : 0);
        if (adjacent) {
          const y1 = lo.y + lo.h, y2 = hi.y;
          path = `M${sx},${y1} V${y2}`;
          lx = sx + 8; ly = (y1 + y2) / 2 + 4;
          c1p = up ? [sx + 6, y1 + 14] : [sx + 6, y2 - 6];
          c2p = up ? [sx + 6, y2 - 6] : [sx + 6, y1 + 14];
        } else {
          const rx = lo.x - 8 - slot('side' + A.band) * 7;
          const y1 = (up ? A : B).y + 20 + slot('sy' + (up ? A : B).e.id) * 14;
          const y2 = (up ? B : A).y + 20 + slot('sy' + (up ? B : A).e.id) * 14;
          path = `M${lo.x},${y1} H${rx} V${y2} H${hi.x}`;
          // label left of the side lane, in the room reserved for it, so it never crosses the entities
          lx = rx - 5; ly = (y1 + y2) / 2 + 4; anchor = 'end';
          c1p = [lo.x - 12, y1 - 5];
          c2p = [hi.x - 12, y2 - 5];
          if (!up) [c1p, c2p] = [c2p, c1p];
        }
        // c1p is next to A (from) and c2p next to B (to) in both branches above. (The first version
        // swapped them again here when A sat below B, printing the cardinalities on the wrong ends.)
        const fromP = c1p;
        const toP = c2p;
        return { r, cls, path, lx, ly, cards: [[c1, fromP], [c2, toP]], anchor, ri, arrow: r.arrow };
      }
      const left = A.band < B.band;
      const L = left ? A : B, R = left ? B : A;
      const gapBands = Math.abs(A.band - B.band);
      const yA = A.y + 22 + slot('r' + A.e.id) * 16;
      const yB = B.y + 22 + slot('r' + B.e.id) * 16;
      const xa = A.x + (left ? A.w : 0);
      const xb = B.x + (left ? 0 : B.w);
      if (gapBands === 1) {
        const gb = bands[L.band];
        const gx0 = gb.x + gb.w;
        const xm = gx0 + gb.gut / 2 + (slot('g' + L.band) % 3 - 1) * 10;
        path = `M${xa},${yA} H${xm} V${yB} H${xb}`;
        lx = Math.min(xa, xb) + 6; ly = yA - 5;
        lx = xm; ly = Math.min(yA, yB) - 5 - 13 * slot('lab' + L.band); anchor = 'middle';
        const fromP = [xa + (left ? 5 : -14), yA - 5];
        const toP = [xb + (left ? -14 : 5), yB - 5];
        return { r, cls, path, lx, ly, anchor, cards: [[c1, fromP], [c2, toP]], ri, arrow: r.arrow };
      }
      // long route through a top lane
      const lane = laneTop + slot('lane') * 14;
      const ga = bands[A.band], gb2 = bands[B.band];
      const xo = left ? ga.x + ga.w + 10 + slot('lo' + A.band) * 8 : ga.x - 10 - slot('lo' + A.band) * 8;
      const xi = left ? gb2.x - 10 - slot('li' + B.band) * 8 : gb2.x + gb2.w + 10 + slot('li' + B.band) * 8;
      path = `M${xa},${yA} H${xo} V${lane} H${xi} V${yB} H${xb}`;
      lx = Math.min(xo, xi) + 8; ly = lane - 4;
      const fromP = [xa + (left ? 5 : -14), yA - 5];
      const toP = [xb + (left ? -14 : 5), yB - 5];
      return { r, cls, path, lx, ly, cards: [[c1, fromP], [c2, toP]], ri, arrow: r.arrow, lane: true };
    });

  let s = `<svg class="dg" id="${id}" style="max-width:${Math.ceil(totalW)}px" viewBox="0 0 ${Math.ceil(totalW)} ${Math.ceil(totalH)}" role="img" aria-labelledby="${id}-t">\n`;
  s += `<title id="${id}-t">${esc(spec.title)}</title>\n<defs>${MARK(id + '-ah', '#16202c')}${MARK(id + '-ahb', '#c2410c')}</defs>\n`;
  for (const bd of bands) {
    const c = bandColor(bd.b.color);
    s += `<g id="${id}-band-${bd.b.id}"><title>${esc(bd.b.title || bd.b.label)}</title>\n`;
    s += `<rect x="${bd.x}" y="${bd.y}" width="${bd.w}" height="${bd.h}" rx="10" fill="${c.fill}" stroke="${c.stroke}"/>\n`;
    s += `<text class="bl" x="${bd.x + 14}" y="${bd.y + 24}" style="fill:${c.ink}">${esc(bd.b.label)}</text>\n`;
    if (bd.b.sub) s += `<text class="s" x="${bd.x + 14}" y="${bd.y + 40}">${esc(bd.b.sub)}</text>\n`;
    s += `</g>\n`;
  }
  for (const k of Object.keys(pos)) {
    const p = pos[k];
    const e = p.e;
    s += `<g id="${id}-e-${e.id}"><title>${esc(e.title || e.name)}</title>\n`;
    s += `<rect class="box${e.calc ? ' calc' : ''}" x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="6"/>\n`;
    s += `<line class="sep" x1="${p.x}" y1="${p.y + 26}" x2="${p.x + p.w}" y2="${p.y + 26}"/>\n`;
    s += `<text class="h" x="${p.x + 12}" y="${p.y + 18}">${esc(e.name)}</text>\n`;
    let yy = p.y + 44;
    for (const l of p.sz.lines) {
      s += `<text class="${l.c}" x="${p.x + 12}" y="${yy}">${esc(l.t)}</text>\n`;
      yy += 18;
    }
    s += `</g>\n`;
  }
  rels.forEach((rr, i) => {
    const r = rr.r;
    const marker = rr.arrow ? ` marker-end="url(#${id}-ah${r.kind === 'q' ? 'b' : ''})"` : '';
    s += `<g id="${id}-r-${i + 1}"><title>${esc(r.title || '')}</title>\n`;
    s += `<path class="${rr.cls}" d="${rr.path}"${marker}/>\n`;
    for (const [t, p] of rr.cards) if (t) s += `<text class="card" x="${p[0]}" y="${p[1]}">${esc(t)}</text>\n`;
    if (r.label)
      s += `<text class="${r.kind === 'q' ? 'lblB' : 'lbl'} halo" x="${rr.lx}" y="${rr.ly}"${rr.anchor === 'middle' || rr.anchor === 'end' ? ` text-anchor="${rr.anchor}"` : ''}>${esc(r.label)}</text>\n`;
    s += `</g>\n`;
  });
  s += `</svg>`;
  return s;
}
function bandIdx(spec, entId) {
  return spec.bands.findIndex((b) => b.entities.some((e) => e.id === entId));
}

// ---------------------------------------------------------------- service view

/**
 * spec: { id,title, cols:[[node,...],[node,...],...], calls:[{n,from,to,label,kind?:'q'|'code',title}] }
 * node: { id, name, sub?, lines?:[], color }
 */
export function archSvg(spec) {
  const id = spec.id;
  const colGap = 150;
  const rowGap = 26;
  const pos = {};
  let x = 16;
  const colInfo = spec.cols.map((col, ci) => {
    const sizes = col.map((n) => {
      const lines = [];
      if (n.sub) lines.push({ c: 's', t: n.sub });
      for (const l of n.lines || []) lines.push({ c: 'a', t: l });
      let w = n.name.length * W_H + 24;
      for (const l of lines) w = Math.max(w, l.t.length * (l.c === 's' ? W_S : W_A) + 24);
      return { w: Math.max(170, Math.ceil(w / 10) * 10), h: 34 + lines.length * 18 + 8, lines };
    });
    const w = Math.max(...sizes.map((s) => s.w));
    let y = 16;
    col.forEach((n, i) => {
      pos[n.id] = { x, y, w, h: sizes[i].h, n, sz: sizes[i], col: ci };
      y += sizes[i].h + rowGap;
    });
    const info = { x, w, h: y - rowGap };
    x += w + colGap;
    return info;
  });
  const totalW = x - colGap + 16;
  const totalH = Math.max(...colInfo.map((c) => c.h)) + 16;
  // vertically centre single-node columns relative to tallest column
  const H = totalH - 16;
  spec.cols.forEach((col, ci) => {
    const used = colInfo[ci].h - 16;
    const off = Math.round((H - used) / 2);
    col.forEach((n) => (pos[n.id].y += Math.max(0, off - 0)));
  });

  const slotUse = {};
  const slotOf = (k) => (slotUse[k] = (slotUse[k] || 0) + 1) - 1;
  let s = `<svg class="dg" id="${id}" style="max-width:${Math.ceil(totalW)}px" viewBox="0 0 ${Math.ceil(totalW)} ${Math.ceil(totalH + 8)}" role="img" aria-labelledby="${id}-t">\n`;
  s += `<title id="${id}-t">${esc(spec.title)}</title>\n<defs>${MARK(id + '-ah', '#16202c')}${MARK(id + '-ahb', '#c2410c')}</defs>\n`;
  for (const k of Object.keys(pos)) {
    const p = pos[k];
    const c = bandColor(p.n.color);
    s += `<g id="${id}-n-${p.n.id}"><title>${esc(p.n.title || p.n.name)}</title>\n`;
    s += `<rect class="box${p.n.calc ? ' calc' : ''}" x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="6" style="fill:${c.fill}"/>\n`;
    s += `<line class="sep" x1="${p.x}" y1="${p.y + 26}" x2="${p.x + p.w}" y2="${p.y + 26}"/>\n`;
    s += `<text class="h" x="${p.x + 12}" y="${p.y + 18}">${esc(p.n.name)}</text>\n`;
    let yy = p.y + 44;
    for (const l of p.sz.lines) {
      s += `<text class="${l.c}" x="${p.x + 12}" y="${yy}">${esc(l.t)}</text>\n`;
      yy += 18;
    }
    s += `</g>\n`;
  }
  for (const c of spec.calls) {
    const A = pos[c.from], B = pos[c.to];
    if (!A || !B) throw new Error(`arch ${id}: unknown node in call ${c.from} -> ${c.to}`);
    const right = A.col < B.col;
    const xa = right ? A.x + A.w : A.x;
    const xb = right ? B.x : B.x + B.w;
    const ya = A.y + 40 + slotOf('o' + c.from) * 22;
    const yb = B.y + 40 + slotOf('i' + c.to) * 22;
    const cls = c.kind === 'q' ? 'relB' : 'rel';
    const mid = (xa + xb) / 2;
    const my = (ya + yb) / 2;
    s += `<g id="${id}-c-${c.n}"><title>${esc(c.title || c.label)}</title>\n`;
    s += `<path class="${cls}" d="M${xa},${ya} C${mid},${ya} ${mid},${yb} ${xb},${yb}" marker-end="url(#${id}-ah${c.kind === 'q' ? 'b' : ''})"/>\n`;
    s += `<circle cx="${mid}" cy="${my}" r="10" fill="#fff" stroke="${c.kind === 'q' ? '#c2410c' : '#16202c'}"/>`;
    s += `<text class="hc" x="${mid}" y="${my + 4}" style="font-size:11px">${esc(c.n)}</text>\n`;
    s += `</g>\n`;
  }
  s += `</svg>`;
  return s;
}

// ---------------------------------------------------------------- sequence

/**
 * spec: { id,title, parts:[{id,name,sub?,color}], msgs:[{from,to,text,kind?:'q'|'dash'|'self'|'note'}] }
 * kind 'note': text box over from..to (to optional), no arrow.
 */
export function seqSvg(spec) {
  const id = spec.id;
  const n = spec.parts.length;
  // spacing so that the longest message fits between its participants
  const idx = {};
  spec.parts.forEach((p, i) => (idx[p.id] = i));
  let minGap = 190;
  for (const m of spec.msgs) {
    const a = idx[m.from], b = idx[m.to ?? m.from];
    if (a === undefined) throw new Error(`seq ${id}: unknown participant ${m.from}`);
    if (m.kind === 'self' || m.kind === 'note') continue;
    const d = Math.abs(a - b) || 1;
    minGap = Math.max(minGap, (m.text.length * W_L + 30) / d);
  }
  const cx = spec.parts.map((_, i) => 110 + i * minGap);
  let totalW = cx[n - 1] + 110;
  for (const m of spec.msgs) if (m.kind === 'self') totalW = Math.max(totalW, cx[idx[m.from]] + 42 + m.text.length * W_L + 16);
  let y = 96;
  const rows = [];
  for (const m of spec.msgs) {
    if (m.kind === 'note') {
      const lines = m.text.split('\n');
      const a = idx[m.from], b = idx[m.to ?? m.from];
      const x0 = Math.min(cx[a], cx[b]) - 70, x1 = Math.max(cx[a], cx[b]) + 70;
      const w = Math.max(x1 - x0, Math.max(...lines.map((l) => l.length * W_A)) + 24);
      const h = lines.length * 16 + 14;
      rows.push({ m, y, x0, w, h });
      y += h + 22;
    } else if (m.kind === 'self') {
      rows.push({ m, y });
      y += 46;
    } else {
      rows.push({ m, y });
      y += 40;
    }
  }
  const totalH = y + 10;
  let s = `<svg class="dg" id="${id}" style="max-width:${Math.ceil(totalW)}px" viewBox="0 0 ${Math.ceil(totalW)} ${Math.ceil(totalH)}" role="img" aria-labelledby="${id}-t">\n`;
  s += `<title id="${id}-t">${esc(spec.title)}</title>\n<defs>${MARK(id + '-ah', '#16202c')}${MARK(id + '-ahb', '#c2410c')}</defs>\n`;
  spec.parts.forEach((p, i) => {
    const c = bandColor(p.color);
    const w = Math.max(150, Math.max(p.name.length * W_H, (p.sub || '').length * W_S) + 20);
    s += `<g id="${id}-p-${p.id}"><title>${esc(p.title || p.name)}</title>\n`;
    s += `<rect class="box${p.calc ? ' calc' : ''}" x="${cx[i] - w / 2}" y="16" width="${w}" height="50" rx="6" style="fill:${c.fill}"/>\n`;
    s += `<text class="hc" x="${cx[i]}" y="37">${esc(p.name)}</text>`;
    if (p.sub) s += `<text class="sc" x="${cx[i]}" y="56">${esc(p.sub)}</text>`;
    s += `\n<line class="life" x1="${cx[i]}" y1="66" x2="${cx[i]}" y2="${totalH - 6}"/></g>\n`;
  });
  rows.forEach((r, i) => {
    const m = r.m;
    const a = idx[m.from], b = idx[m.to ?? m.from];
    const q = m.kind === 'q';
    s += `<g id="${id}-m-${i + 1}"><title>${esc(m.title || m.text)}</title>\n`;
    if (m.kind === 'note') {
      s += `<rect x="${r.x0}" y="${r.y}" width="${r.w}" height="${r.h}" rx="6" fill="#fffdf5" stroke="#f0dca8"/>\n`;
      m.text.split('\n').forEach((l, j) => {
        s += `<text class="a" x="${r.x0 + 12}" y="${r.y + 18 + j * 16}">${esc(l)}</text>\n`;
      });
    } else if (m.kind === 'self') {
      const x0 = cx[a];
      s += `<path class="rel" d="M${x0},${r.y} H${x0 + 34} V${r.y + 22} H${x0 + 2}" marker-end="url(#${id}-ah)"/>\n`;
      s += `<text class="lbl" x="${x0 + 42}" y="${r.y + 14}">${esc(m.text)}</text>\n`;
    } else {
      const x0 = cx[a], x1 = cx[b];
      const dir = x1 > x0 ? 1 : -1;
      const cls = q ? 'relB' : m.kind === 'dash' ? 'rel x' : 'rel';
      s += `<line class="${cls}" x1="${x0}" y1="${r.y}" x2="${x1 - dir * 2}" y2="${r.y}" marker-end="url(#${id}-ah${q ? 'b' : ''})"/>\n`;
      const tx = Math.min(x0, x1) + 8;
      s += `<text class="${q ? 'lblB' : 'lbl'}" x="${tx}" y="${r.y - 6}">${esc(m.text)}</text>\n`;
    }
    s += `</g>\n`;
  });
  s += `</svg>`;
  return s;
}
