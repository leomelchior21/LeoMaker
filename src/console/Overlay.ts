import type { Experience, FrameState } from './Experience';
import { clamp01, smooth, stepK, CHAPTERS } from './Experience';
import { LAYOUT, DIM, type PartName } from './ConsoleModel';
import { MODE_CONFIG } from './RenderModes';
import { Sketchbook } from './Sketchbook';
import { chapters, steps, getLang, onLang, setLang, t, ui, type ModeId } from '../content/copy';

const MODES: ModeId[] = ['hero', 'design', 'technology', 'pedagogy'];
const NS = 'http://www.w3.org/2000/svg';
type Pt = { x: number; y: number; z?: number };
type V3 = [number, number, number];

function svg<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, parent?: Element) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, String(attrs[k]));
  parent?.appendChild(e);
  return e as SVGElementTagNameMap[K];
}
const pad = (n: number, l = 2) => String(Math.floor(n)).padStart(l, '0');
const L = (en: string, pt: string) => ({ en, pt });

/** Chapter visibility 0..1 as a function of T. */
export function chapterK(c: number, T: number) {
  if (c === 0) return 1 - smooth(0.5, 0.85, T);
  if (c === CHAPTERS - 1) return smooth(8.55, 8.8, T);
  return smooth(c + 0.04, c + 0.2, T) * (1 - smooth(c + 0.8, c + 0.96, T));
}

export class Overlay {
  layers = {} as Record<ModeId, HTMLElement>;
  bgs = {} as Record<ModeId, HTMLElement>;
  svgs = {} as Record<ModeId, SVGSVGElement>;
  wipeLine!: HTMLElement;
  refs: Record<string, any> = {};
  lastSig = '';

  constructor(public x: Experience) {
    onLang(() => this.build());
  }

  mountBackgrounds() {
    const stage = this.x.stage;
    for (const m of [...MODES].reverse()) {
      const bg = document.createElement('div');
      bg.className = `mbg mbg-${m}`;
      bg.setAttribute('aria-hidden', 'true');
      stage.prepend(bg);
      this.bgs[m] = bg;
    }
    this.wipeLine = document.createElement('div');
    this.wipeLine.className = 'wipe-line';
    this.wipeLine.setAttribute('aria-hidden', 'true');
    stage.appendChild(this.wipeLine);
    this.build();
  }

  resize() {
    for (const m of MODES) this.svgs[m]?.setAttribute('viewBox', `0 0 ${this.x.w} ${this.x.h}`);
  }

  // ---------- DOM ----------
  build() {
    const stage = this.x.stage;
    for (const m of MODES) this.layers[m]?.remove();
    this.refs = {};
    for (const m of MODES) {
      const el = document.createElement('div');
      el.className = `mlayer ml-${m}`;
      el.dataset.mode = m;
      if (m !== 'hero') el.setAttribute('aria-hidden', 'true');
      el.innerHTML = this.layerHTML(m);
      stage.insertBefore(el, this.wipeLine);
      this.layers[m] = el;
      const s = el.querySelector('svg.anno') as SVGSVGElement;
      s.setAttribute('viewBox', `0 0 ${this.x.w} ${this.x.h}`);
      this.svgs[m] = s;
      el.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((b) => (b.onclick = () => setLang(b.dataset.lang as 'en' | 'pt')));
      el.querySelectorAll<HTMLButtonElement>('[data-goto]').forEach((b) => (b.onclick = () => this.x.scrollToChapter(Number(b.dataset.goto))));
      const arrow = el.querySelector<HTMLButtonElement>('.hero-arrow');
      // the arrow invites the next step: take it apart at the start, open the locker at the end
      if (arrow) arrow.onclick = () => (this.x.T < 4 ? this.x.scrollToChapter(1) : document.querySelector('#locker')?.scrollIntoView({ behavior: 'smooth' }));
    }
    this.buildDesign();
    this.buildTechnology();
    this.buildPedagogy();
    this.lastSig = '';
  }

  private layerHTML(m: ModeId) {
    const lang = getLang();
    const idx = chapters.map((c, i) => `<button type="button" data-goto="${i}" aria-label="${t(c.kicker)}">${c.id}</button>`).join('');
    // one sentence per stop, in the layer of that stop's mode (the closing one lives in the hero poster)
    const chHTML = steps.map((st, i) => (st.mode !== m || m === 'hero' ? '' : `<article class="ch st-${st.id}" data-step="${i + 1}">
        <p class="kicker">${st.id} — ${t(st.label)}</p>
        <h2>${t(st.sentence)}</h2>
      </article>`)).join('');
    const touch = matchMedia('(pointer: coarse)').matches;
    const hero = m === 'hero' ? `
      <div class="hero-title"><h1>Leo Maker<br>/ ${lang === 'pt' ? 'Portfólio' : 'Portfolio'}</h1></div>
      <div class="hero-statement hs-final" aria-label="${t(L('Form. Function. Purpose.', 'Forma. Função. Propósito.'))}">
        <p><span class="muted">${t(L('Form.', 'Forma.'))}</span> <span class="muted">${t(L('Function.', 'Função.'))}</span> <span class="hl">${t(L('Purpose.', 'Propósito.'))}</span></p>
      </div>
      <div class="spin-hint" aria-hidden="true">
        <svg viewBox="0 0 64 28"><path class="sh-arc" d="M8 17c6 6 42 6 48 0"/><path class="sh-tip" d="M51 13l5 4-6 2"/><path class="sh-tip" d="M13 13l-5 4 6 2"/><circle class="sh-dot" cx="32" cy="22" r="3.2"/></svg>
        <span>${t(touch ? ui.swipeSpin : ui.dragSpin)}</span>
      </div>
      <div class="hero-credits">© 2026 Leo Maker<br>${t(L('Design · Technology', 'Design · Tecnologia'))}<br>· ${t(L('Education', 'Educação'))}</div>
      <button class="hero-arrow" type="button" aria-label="${t(ui.scroll)}"><svg viewBox="0 0 24 40" aria-hidden="true"><path d="M12 2v32M4 26l8 9 8-9"/></svg></button>` : '';
    const titleBlock = m === 'design' ? `
      <div class="titleblock" aria-hidden="true">
        <div class="tb-row tb-title"><b>LM-01 Handheld — ${t(L('Shell', 'Carcaça'))}</b></div>
        <div class="tb-grid">
          <span>${t(L('Sheet', 'Folha'))}</span><b>01/04</b><span>${t(L('Scale', 'Escala'))}</span><b>1:1</b>
          <span>${t(L('Drawn', 'Desenho'))}</span><b>L. Maker</b><span>${t(L('Unit', 'Unid.'))}</span><b>mm</b>
          <span>Material</span><b>PETG</b><span>Rev</span><b>04</b>
        </div>
      </div>` : '';
    return `
      <header class="ml-top">
        <span class="brand">${t(ui.brand)}</span>
        <span class="tag">${t(ui.tagline)}</span>
        <div class="lang" role="group" aria-label="Language"><button type="button" data-lang="en" aria-pressed="${lang === 'en'}">EN</button><button type="button" data-lang="pt" aria-pressed="${lang === 'pt'}">PT</button></div>
      </header>
      ${hero}
      <div class="chapters">${chHTML}</div>
      ${titleBlock}
      <svg class="anno" aria-hidden="true" preserveAspectRatio="none"></svg>
      <div class="labels" aria-hidden="true"></div>
      <nav class="ml-index" aria-label="${t(L('Chapters', 'Capítulos'))}">${idx}</nav>
      <div class="ml-rule" aria-hidden="true"><i></i></div>
      <footer class="ml-bottom">
        <span class="f-mode"></span>
        <span class="f-mid">LM-01 ${t(L('Handheld', 'Portátil'))} · Rev 04</span>
        <span class="f-prog">000 / 100</span>
      </footer>`;
  }

  private label(m: ModeId, cls: string, html: string) {
    const d = document.createElement('div');
    d.className = `lbl ${cls}`;
    d.innerHTML = html;
    this.layers[m].querySelector('.labels')!.appendChild(d);
    return d;
  }

  private buildDesign() {
    const s = this.svgs.design;
    const g1 = svg('g', { class: 'dims' }, s);
    const mk = (cls = 'dl', parent: Element = g1) => svg('path', { class: cls, pathLength: 1 }, parent);
    this.refs.dims = {
      g: g1,
      w: { line: mk(), e1: mk('ext'), e2: mk('ext'), lbl: this.label('design', 'dim', '90.0') },
      h: { line: mk(), e1: mk('ext'), e2: mk('ext'), lbl: this.label('design', 'dim', '150.0') },
      c1: mk('cl'), c2: mk('cl'), c3: mk('cl'),
      r: { line: mk(), lbl: this.label('design', 'callout', 'R 23.0') },
      d: { line: mk(), lbl: this.label('design', 'callout', 'Ø 25.0 D-PAD') },
      s: { line: mk(), lbl: this.label('design', 'callout', t(L('WALL 2.0 · PARTING LINE', 'PAREDE 2.0 · LINHA DE JUNÇÃO'))) },
    };
    const g2 = svg('g', { class: 'ux' }, s);
    this.refs.ux = {
      g: g2,
      reachL: mk('dl reach', g2), reachR: mk('dl reach', g2),
      hitA: mk('hit', g2), hitB: mk('hit', g2), hitD: mk('hit', g2),
      l1: this.label('design', 'callout', t(L('THUMB REACH · R 52', 'ALCANCE DO POLEGAR · R 52'))),
      l2: this.label('design', 'callout', t(L('HIT AREA ≥ 9 MM', 'ÁREA DE TOQUE ≥ 9 MM'))),
      l3: this.label('design', 'callout', t(L('FEEDBACK < 16 MS · HIGH CONTRAST', 'RESPOSTA < 16 MS · ALTO CONTRASTE'))),
      lead3: mk('dl', g2), lead2: mk('dl', g2),
    };
  }

  /** Chapters 05–06: the program the board runs, typed out beside it while it is populated (a MicroPython-style sketch). */
  private buildTechnology() {
    const pt = getLang() === 'pt';
    const c = (en: string, p: string) => (pt ? p : en);
    const src = [
      'from lm01 import pad, screen, speaker',
      'import time',
      '',
      `x, y = 48, 40          # ${c('state: the dot', 'estado: o ponto')}`,
      '',
      'while True:',
      `    # ${c('input: read the D-pad', 'entrada: lê o D-pad')}`,
      '    if pad.left():  x -= 1',
      '    if pad.right(): x += 1',
      `    if pad.a():         # ${c('logic: a decision', 'lógica: uma decisão')}`,
      `        speaker.beep(440, 30)  # ${c('output', 'saída')}`,
      `    # ${c('output: draw one frame', 'saída: desenha um quadro')}`,
      '    screen.clear()',
      '    screen.dot(x, y)',
      '    screen.show()',
      `    time.sleep_ms(16)   # ~60 ${c('fps', 'quadros/s')}`,
    ];
    const card = document.createElement('div');
    card.className = 'code-card';
    card.setAttribute('aria-hidden', 'true');
    card.innerHTML = `<div class="cc-bar"><i></i><i></i><i></i><span>main.py</span><b>LM-01 · MicroPython</b></div><pre class="cc-code"></pre>`;
    this.layers.technology.appendChild(card);
    const pre = card.querySelector('pre') as HTMLElement;
    const lines = src.map((txt) => {
      const row = document.createElement('span');
      row.className = 'cc-line';
      pre.appendChild(row);
      return { txt, row, toks: tokens(txt), shown: -1 };
    });
    this.refs.code = { card, lines, total: src.reduce((n, l) => n + l.length + 1, 0), t0: -1, loop: [6, 15] };
  }

  private buildPedagogy() {
    this.refs.book = new Sketchbook(this.layers.pedagogy, this.x);
  }

  // ---------- per frame ----------
  private P(part: PartName, local?: V3 | null): Pt {
    return this.x.project(this.x.anchor(part, local || undefined));
  }

  update(s: FrameState) {
    const { a, b, k } = s.mode;
    const W = s.w;
    // layer clipping synced with the canvas scissor
    for (const m of MODES) {
      const L = this.layers[m], B = this.bgs[m];
      const on = m === a || (m === b && k > 0);
      L.style.visibility = on ? 'visible' : 'hidden';
      B.style.visibility = on ? 'visible' : 'hidden';
      let clip = 'none';
      if (k > 0 && k < 1 && a !== b) {
        if (m === b) clip = `inset(0 ${(W - k * W).toFixed(1)}px 0 0)`;
        else if (m === a) clip = `inset(0 0 0 ${(k * W).toFixed(1)}px)`;
      }
      L.style.clipPath = clip;
      B.style.clipPath = clip;
      const z = m === b && k > 0 ? 3 : 2;
      L.style.zIndex = String(z + 10);
      B.style.zIndex = String(z);
      L.setAttribute('aria-hidden', String(!(on && (k < 0.5 ? m === a : m === b))));
    }
    if (k >= 1) { this.layers[a].style.visibility = 'hidden'; this.bgs[a].style.visibility = 'hidden'; }
    const wl = this.wipeLine;
    if (k > 0 && k < 1) {
      wl.style.display = 'block';
      wl.style.transform = `translateX(${(k * W).toFixed(1)}px)`;
      wl.style.background = MODE_CONFIG[a].dark ? '#F2F2EE' : MODE_CONFIG.pedagogy.ink;
    } else wl.style.display = 'none';

    const T = s.T;
    const chapterNow = Math.min(CHAPTERS - 1, Math.floor(T));
    // text + chrome (only touch the DOM when visible values change)
    for (const m of MODES) {
      const L = this.layers[m];
      if (L.style.visibility === 'hidden') continue;
      L.querySelectorAll<HTMLElement>('.ch').forEach((el) => {
        const kk = stepK(Number(el.dataset.step), T);
        el.style.opacity = kk.toFixed(3);
        el.style.transform = `translateY(${((1 - kk) * 16).toFixed(1)}px)`;
        el.style.pointerEvents = kk > 0.5 ? 'auto' : 'none';
        el.classList.toggle('hidden', kk <= 0.01);
      });
      const fm = L.querySelector('.f-mode') as HTMLElement;
      const txt = `${pad(chapterNow)} — ${t(ui.modeNames[m])}`;
      if (fm.textContent !== txt) fm.textContent = txt;
      const fp = L.querySelector('.f-prog') as HTMLElement;
      const pg = `${pad(s.p * 100, 3)} / 100`;
      if (fp.textContent !== pg) fp.textContent = pg;
      (L.querySelector('.ml-rule i') as HTMLElement).style.transform = `scaleY(${s.p.toFixed(4)})`;
      L.querySelectorAll<HTMLElement>('[data-goto]').forEach((bt) => bt.classList.toggle('on', Number(bt.dataset.goto) === chapterNow));
    }
    // hero layer specifics
    const H = this.layers.hero;
    if (H.style.visibility !== 'hidden') {
      const k0 = chapterK(0, T), k7 = chapterK(CHAPTERS - 1, T);
      const s5 = stepK(5, T);
      // "Form. Function. Purpose." closes the story (the opening is just the name and the object)
      const hf = H.querySelector('.hs-final') as HTMLElement;
      hf.style.opacity = s5.toFixed(3);
      hf.style.transform = `translateY(${((1 - s5) * 24).toFixed(1)}px)`;
      // an invitation to turn the console, until the visitor has done it once
      const hint = H.querySelector('.spin-hint') as HTMLElement;
      const kh = this.x.spun ? 0 : smooth(8.75, 8.95, T);
      hint.style.opacity = kh.toFixed(3);
      hint.classList.toggle('on', kh > 0.5);
      (H.querySelector('.hero-title') as HTMLElement).style.opacity = Math.max(k0, k7).toFixed(3);
      (H.querySelector('.hero-credits') as HTMLElement).style.opacity = k0.toFixed(3);
      const arrow = H.querySelector('.hero-arrow') as HTMLElement;
      const ka = Math.max(k0 * (1 - smooth(0.05, 0.3, T)), smooth(8.7, 8.9, T));
      arrow.style.opacity = ka.toFixed(3);
      arrow.style.pointerEvents = ka > 0.5 ? 'auto' : 'none';
    }
    if (this.layers.design.style.visibility !== 'hidden') this.updateDesign(s);
    if (this.layers.technology.style.visibility !== 'hidden') this.updateTechnology(s);
    if (this.layers.pedagogy.style.visibility !== 'hidden') this.updatePedagogy(s);
  }

  private place(el: HTMLElement, p: Pt, op: number, dx = 0, dy = 0) {
    el.style.transform = `translate(${(p.x + dx).toFixed(1)}px, ${(p.y + dy).toFixed(1)}px)`;
    el.style.opacity = op.toFixed(3);
  }
  private draw(path: SVGPathElement, d: string, k: number) {
    path.setAttribute('d', d);
    path.style.strokeDasharray = '1 1';
    path.style.strokeDashoffset = String(1 - clamp01(k));
    path.style.opacity = k > 0.001 ? '1' : '0';
  }

  private updateDesign(s: FrameState) {
    const T = s.T, D = this.refs.dims;
    const k1 = smooth(2.55, 3.0, T) * (1 - smooth(3.72, 3.9, T));
    const kd = (i: number) => smooth(2.55 + i * 0.06, 2.95 + i * 0.06, T) * (1 - smooth(3.72, 3.9, T));
    D.g.style.opacity = k1 > 0 ? '1' : '0';
    const pf = (pt: V3) => this.P('shell_front', pt);
    const pb = (pt: V3) => this.P('shell_back', pt);
    const zf = 1.5, HX = DIM.HX, HY = DIM.HY;
    // width 90.0 under the bottom edge
    {
      const a = pf([-HX, -HY, zf]), b2 = pf([HX, -HY, zf]);
      const a2 = pf([-HX, -HY - 1.3, zf]), b3 = pf([HX, -HY - 1.3, zf]);
      const a3 = pf([-HX, -HY - 1.6, zf]), b4 = pf([HX, -HY - 1.6, zf]);
      const kk = kd(0);
      this.draw(D.w.e1, `M${a.x},${a.y}L${a3.x},${a3.y}`, kk);
      this.draw(D.w.e2, `M${b2.x},${b2.y}L${b4.x},${b4.y}`, kk);
      this.draw(D.w.line, `M${a2.x},${a2.y}L${b3.x},${b3.y}` + tick(a2) + tick(b3), kk);
      this.place(D.w.lbl, { x: (a2.x + b3.x) / 2, y: (a2.y + b3.y) / 2 }, kk, 0, 10);
    }
    // height 150.0 on the left edge
    {
      const a = pf([-HX, -HY, zf]), b2 = pf([-HX, HY, zf]);
      const a2 = pf([-HX - 1.3, -HY, zf]), b3 = pf([-HX - 1.3, HY, zf]);
      const a3 = pf([-HX - 1.6, -HY, zf]), b4 = pf([-HX - 1.6, HY, zf]);
      const kk = kd(1);
      this.draw(D.h.e1, `M${a.x},${a.y}L${a3.x},${a3.y}`, kk);
      this.draw(D.h.e2, `M${b2.x},${b2.y}L${b4.x},${b4.y}`, kk);
      this.draw(D.h.line, `M${a2.x},${a2.y}L${b3.x},${b3.y}` + tick(a2) + tick(b3), kk);
      this.place(D.h.lbl, { x: (a2.x + b3.x) / 2, y: (a2.y + b3.y) / 2 }, kk, -8, 0);
    }
    // centerlines
    const c1a = pf([0, -HY - 0.8, zf]), c1b = pf([0, HY + 0.8, zf]);
    const c2a = pf([-HX - 0.8, 4.15, zf]), c2b = pf([HX + 0.8, 4.15, zf]);
    const c3a = pf([LAYOUT.dpad.x - 1.9, LAYOUT.dpad.y, zf]), c3b = pf([LAYOUT.dpad.x + 1.9, LAYOUT.dpad.y, zf]);
    for (const [el, p, q] of [[D.c1, c1a, c1b], [D.c2, c2a, c2b], [D.c3, c3a, c3b]] as const) {
      el.setAttribute('d', `M${p.x},${p.y}L${q.x},${q.y}`);
      el.style.opacity = String(kd(2) * 0.85);
    }
    // R 23.0 callout on the big corner
    {
      const ang = -Math.PI / 4;
      const cx = HX - DIM.R, cy = -HY + DIM.R;
      const p = pf([cx + Math.cos(ang) * DIM.R, cy + Math.sin(ang) * DIM.R, zf]);
      const c = pf([cx, cy, zf]);
      const q = { x: p.x + (p.x - c.x) * 0.9 + 30, y: p.y + (p.y - c.y) * 0.9 + 10 };
      const kk = kd(3);
      this.draw(D.r.line, `M${c.x},${c.y}L${p.x},${p.y}L${q.x},${q.y}L${q.x + 70},${q.y}`, kk);
      this.place(D.r.lbl, { x: q.x + 4, y: q.y - 16 }, kk);
    }
    // Ø D-pad
    {
      const p = pf([LAYOUT.dpad.x - 1.25, LAYOUT.dpad.y + 0.6, zf + 0.15]);
      const q = { x: p.x - 60, y: p.y - 60 };
      const kk = s.portrait ? 0 : kd(4); // would run off a phone screen
      this.draw(D.d.line, `M${p.x},${p.y}L${q.x},${q.y}L${q.x - 90},${q.y}`, kk);
      this.place(D.d.lbl, { x: q.x - 90, y: q.y - 16 }, kk);
    }
    // parting line callout (between the shells)
    {
      const p = pb([HX, 2.0, -0.05]);
      const q = { x: p.x + 46, y: p.y + 96 }; // down-right: the copy sits above
      const kk = s.portrait ? 0 : kd(5); // would run off a phone screen
      this.draw(D.s.line, `M${p.x},${p.y}L${q.x},${q.y}L${q.x + 150},${q.y}`, kk);
      this.place(D.s.lbl, { x: q.x + 2, y: q.y - 16 }, kk);
    }
    // chapter 03 UX overlay
    const U = this.refs.ux;
    const k2 = (i: number) => smooth(3.1 + i * 0.07, 3.45 + i * 0.07, T) * (1 - smooth(3.7, 3.84, T));
    const kl = (i: number) => (s.portrait ? 0 : k2(i)); // callout labels: desktop only
    U.g.style.opacity = k2(0) > 0 ? '1' : '0';
    const pc = (pt: V3) => this.P('controls', pt);
    const arc = (cx: number, cy: number, r: number, a0: number, a1: number, part: (p: V3) => Pt, z: number) => {
      let d = '';
      for (let i = 0; i <= 40; i++) {
        const a = a0 + (a1 - a0) * (i / 40);
        const p = part([cx + Math.cos(a) * r, cy + Math.sin(a) * r, z]);
        d += (i ? 'L' : 'M') + p.x.toFixed(1) + ',' + p.y.toFixed(1);
      }
      return d;
    };
    this.draw(U.reachL, arc(-5.6, -6.8, 5.2, 0.35, 1.45, pc, 1.7), k2(0));
    this.draw(U.reachR, arc(6.2, -7.0, 5.4, Math.PI - 1.45, Math.PI - 0.3, pc, 1.7), k2(0));
    const circ = (cx: number, cy: number, r: number) => arc(cx, cy, r, 0, Math.PI * 2, pc, 1.68);
    this.draw(U.hitA, circ(LAYOUT.a.x, LAYOUT.a.y, 0.9), k2(1));
    this.draw(U.hitB, circ(LAYOUT.b.x, LAYOUT.b.y, 0.9), k2(1));
    this.draw(U.hitD, circ(LAYOUT.dpad.x, LAYOUT.dpad.y, 1.75), k2(1));
    const lp = pc([-5.6 + Math.cos(1.0) * 5.2, -6.8 + Math.sin(1.0) * 5.2, 1.7]);
    this.place(U.l1, lp, kl(0), -230, 30);
    const ap = pc([LAYOUT.a.x + 0.9, LAYOUT.a.y, 1.68]);
    const aq = { x: ap.x + 150, y: ap.y + 70 };
    this.draw(U.lead2, `M${ap.x},${ap.y}L${aq.x},${aq.y}L${aq.x + 120},${aq.y}`, kl(2));
    this.place(U.l2, aq, kl(2), 2, -16);
    const lc = this.P('lcd_module', [2.6, 6.4, 1.3]);
    const lq = { x: lc.x + 70, y: lc.y - 50 };
    this.draw(U.lead3, `M${lc.x},${lc.y}L${lq.x},${lq.y}L${lq.x + 210},${lq.y}`, kl(3));
    this.place(U.l3, lq, kl(3), 2, -16);
  }

  private updateTechnology(s: FrameState) {
    const C = this.refs.code, T = s.T;
    // with the board from the moment it arrives (05) until the signals stop (06)
    const kc = smooth(5.08, 5.24, T) * (1 - smooth(6.8, 6.96, T));
    C.card.style.opacity = kc.toFixed(3);
    C.card.style.transform = `translateX(${((1 - kc) * 28).toFixed(1)}px)`;
    C.card.style.visibility = kc > 0.005 ? 'visible' : 'hidden';
    if (kc <= 0.005) { C.t0 = -1; return; }
    if (C.t0 < 0) C.t0 = s.time;
    // written while the board is built: the typing follows the parts placement, part for line
    let left = this.x.reduced ? C.total : clamp01((T - 5.36) / 0.56) * C.total;
    const done = left >= C.total;
    // once typed, the program runs: the line being executed is lit, looping like the real thing
    const steps = [7, 8, 9, 10, 12, 13, 14, 15];
    const run = done ? steps[Math.floor((s.time - C.t0) * 6) % steps.length] : -1;
    let caret = false;
    C.lines.forEach((ln: any, i: number) => {
      const before = left;
      const n = Math.max(0, Math.min(ln.txt.length, Math.floor(before)));
      left -= ln.txt.length + 1;
      const typing = !done && !caret && before >= 0 && before < ln.txt.length + 1;
      if (typing) caret = true;
      const sig = n * 4 + (typing ? 1 : 0) + (i === run ? 2 : 0);
      if (sig === ln.shown) return;
      ln.shown = sig;
      ln.row.innerHTML = paint(ln.toks, n) + (typing ? '<i class="cc-caret"></i>' : '') + '\n';
      ln.row.classList.toggle('run', i === run);
    });
  }

  private updatePedagogy(s: FrameState) {
    (this.refs.book as Sketchbook).update(s);
  }

}

type Tok = { t: string; c: string };
const KW = new Set(['from', 'import', 'while', 'True', 'False', 'if', 'else', 'def', 'return']);
/** A tiny Python highlighter: comments, strings, numbers, calls, keywords. */
function tokens(line: string): Tok[] {
  const out: Tok[] = [];
  const re = /(#.*$)|("[^"]*"|'[^']*')|(\d+)|([A-Za-z_]\w*)(?=\()|([A-Za-z_]\w*)|(\s+)|(.)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line))) {
    const [all, com, str, num, call, word] = m;
    out.push({ t: all, c: com ? 'c' : str ? 's' : num ? 'n' : call ? 'f' : word && KW.has(word) ? 'k' : '' });
  }
  return out;
}
/** The first n characters of a highlighted line, as HTML. */
function paint(toks: Tok[], n: number) {
  let html = '', left = n;
  for (const tk of toks) {
    if (left <= 0) break;
    const part = tk.t.slice(0, left).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    left -= tk.t.length;
    html += tk.c ? `<span class="t${tk.c}">${part}</span>` : part;
  }
  return html;
}

function tick(p: Pt) {
  const s = 6;
  return `M${p.x - s},${p.y + s}L${p.x + s},${p.y - s}`;
}
export { CHAPTERS };
