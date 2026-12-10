import { bySlug, groups, kinds, type L, type Project } from './content/projects';
import { getLang, onLang, t, ui } from './content/copy';
import PALETTE from './content/logoPalette.json';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SLATS = 9;
const EASE = 'cubic-bezier(.75,0,.15,1)';

/**
 * Project popup. Opening it from a cover: horizontal blinds turn shut over the page (the same drum idea as
 * the works wheel), the cover flies into the popup's hero with a swing, then the popup unrolls downward from
 * it and the text rises in. Closing plays it backwards. Deep link: #/project/<slug>. Traps focus.
 */
export class ProjectSheet {
  el: HTMLElement;
  blinds: HTMLElement;
  scroller!: HTMLElement;
  current: Project | null = null;
  returnFocus: HTMLElement | null = null;
  demos: Record<string, string> = {};
  onOpenChange: (open: boolean, p: Project | null) => void = () => {};
  origin: HTMLElement | null = null;
  private token = 0;

  constructor() {
    this.blinds = document.createElement('div');
    this.blinds.className = 'pop-blinds';
    this.blinds.innerHTML = Array.from({ length: SLATS }, () => '<i></i>').join('');
    this.blinds.onclick = () => this.close();
    this.el = document.createElement('aside');
    this.el.className = 'sheet';
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-labelledby', 'sheet-title');
    this.el.tabIndex = -1;
    document.body.append(this.blinds, this.el);
    this.el.addEventListener('keydown', (e) => this.trap(e));
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.current) this.close(); });
    addEventListener('hashchange', () => this.fromHash());
    onLang(() => this.current && this.render(this.current));
    fetch('/__demos').then((r) => (r.ok ? r.json() : {})).then((d) => { this.demos = d || {}; if (this.current) this.render(this.current); }).catch(() => {});
  }

  fromHash() {
    const m = location.hash.match(/^#\/project\/([\w-]+)/);
    if (m) { const p = bySlug(m[1]); if (p) this.show(p); }
    else if (this.current) this.hide();
  }

  open(slug: string, from?: HTMLElement) {
    this.origin = from || null;
    if (location.hash !== `#/project/${slug}`) location.hash = `/project/${slug}`;
    else this.fromHash();
  }
  close() {
    if (location.hash.startsWith('#/project/')) history.pushState('', document.title, location.pathname + location.search);
    this.hide();
  }

  private show(p: Project) {
    const first = !this.current;
    if (first) this.returnFocus = document.activeElement as HTMLElement;
    this.current = p;
    this.render(p);
    this.scroller.scrollTop = 0;
    const tk = ++this.token;
    this.stopAll();
    document.body.classList.add('sheet-open');
    this.blinds.style.setProperty('--accent', p.accent);
    if (first && !reduced) this.enter(p, this.origin, tk);
    else this.el.classList.add('shown');
    requestAnimationFrame(() => this.el.focus({ preventScroll: true }));
    this.onOpenChange(true, p);
  }
  private hide() {
    if (!this.current) return;
    const to = this.origin;
    const tk = ++this.token;
    const was = this.current;
    this.current = null;
    this.origin = null;
    const done = () => {
      if (tk !== this.token) return;
      this.stopAll();
      document.body.classList.remove('sheet-open');
      this.el.classList.remove('shown');
      this.onOpenChange(false, null);
    };
    this.returnFocus?.focus?.({ preventScroll: true });
    if (reduced) return done();
    this.leave(to, tk, was).then(done);
  }

  // ---------- transition ----------
  private anims: Animation[] = [];
  private ghostEl: HTMLElement | null = null;
  private stopAll() {
    if (!this.current) this.galStop();
    this.anims.forEach((a) => a.cancel());
    this.anims = [];
    this.ghostEl?.remove();
    this.ghostEl = null;
    this.el.classList.remove('flying');
    this.el.style.clipPath = '';
  }
  private run(el: Element, frames: Keyframe[], opts: KeyframeAnimationOptions) {
    const a = el.animate(frames, { fill: 'forwards', ...opts });
    this.anims.push(a);
    return a;
  }
  private slats(open: boolean, centre: number) {
    const list = Array.from(this.blinds.children) as HTMLElement[];
    const row = Math.max(0, Math.min(SLATS - 1, Math.floor((centre / innerHeight) * SLATS)));
    let last: Animation | null = null;
    list.forEach((s, k) => {
      const delay = Math.abs(k - row) * 38;
      last = this.run(s, open
        ? [{ transform: 'rotateX(-92deg)' }, { transform: 'rotateX(0deg)' }]
        : [{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(92deg)' }],
      { duration: open ? 520 : 420, delay: open ? delay : 120 + delay, easing: open ? 'cubic-bezier(.3,.7,.2,1)' : 'cubic-bezier(.6,0,.8,.4)' });
    });
    return last as Animation | null;
  }
  /** clip-path that shows only the hero strip of the popup (the popup "rolled up" into its cover) */
  private rolled() {
    const hero = this.el.querySelector<HTMLElement>('.sheet-hero');
    const below = Math.max(0, this.el.clientHeight - (hero?.offsetHeight || 0));
    return `inset(0px 0px ${below}px 0px round 22px)`;
  }
  private ghost(src: string, r: DOMRect) {
    const g = document.createElement('div');
    g.className = 'sheet-ghost';
    g.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    g.innerHTML = `<img src="${src}" alt="">`;
    document.body.appendChild(g);
    this.ghostEl = g;
    return g;
  }
  private flight(a: DOMRect, b: DOMRect, swing: number) {
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const sx = b.width / a.width, sy = b.height / a.height;
    return [
      { transform: 'translate(0px,0px) perspective(1400px) rotateX(0deg) scale(1,1)', borderRadius: '18px' },
      { transform: `translate(${dx * 0.5}px,${dy * 0.5 - 30}px) perspective(1400px) rotateX(${swing}deg) scale(${(1 + sx) / 2},${(1 + sy) / 2})`, borderRadius: '20px', offset: 0.5 },
      { transform: `translate(${dx}px,${dy}px) perspective(1400px) rotateX(0deg) scale(${sx},${sy})`, borderRadius: '22px 22px 0 0' },
    ];
  }
  private enter(p: Project, from: HTMLElement | null, tk: number) {
    const fr = from && from.isConnected ? from.getBoundingClientRect() : null;
    const visibleFrom = fr && fr.bottom > 0 && fr.top < innerHeight ? fr : null;
    this.slats(true, visibleFrom ? visibleFrom.top + visibleFrom.height / 2 : innerHeight / 2);
    // the cover flies up into the top of the popup and dissolves into the logo's colours
    const heroImg = this.el.querySelector<HTMLElement>('.sheet-hero');
    const src = p.cover || (p.shots && p.shots[0]);
    const unroll = (delay: number) => {
      this.el.style.clipPath = this.rolled();
      const a = this.run(this.el, [{ clipPath: this.rolled() }, { clipPath: 'inset(0px 0px 0px 0px round 22px)' }], { duration: 640, delay, easing: EASE });
      a.onfinish = () => { if (tk === this.token) { this.el.style.clipPath = ''; a.cancel(); } };
      setTimeout(() => tk === this.token && this.el.classList.add('shown'), delay + 120);
    };
    if (visibleFrom && heroImg && src) {
      this.el.classList.add('flying');
      this.el.style.clipPath = 'inset(0px 0px 100% 0px)';
      const g = this.ghost(src, visibleFrom);
      from!.style.visibility = 'hidden';
      const fly = this.run(g, this.flight(visibleFrom, heroImg.getBoundingClientRect(), -16), { duration: 760, delay: 120, easing: EASE });
      fly.onfinish = () => {
        if (tk !== this.token) return;
        from!.style.visibility = '';
        this.el.classList.remove('flying');
        unroll(0);
        g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, delay: 60, fill: 'forwards' }).onfinish = () => { g.remove(); if (this.ghostEl === g) this.ghostEl = null; };
      };
    } else {
      this.run(this.el, [{ opacity: 0, transform: 'translate(-50%, -46%) scale(.97)' }, { opacity: 1, transform: 'translate(-50%, -50%) scale(1)' }], { duration: 520, delay: 160, easing: 'cubic-bezier(.2,.7,.1,1)' });
      unroll(160);
    }
  }
  private leave(to: HTMLElement | null, tk: number, p: Project): Promise<void> {
    return new Promise((resolve) => {
      this.el.classList.remove('shown');
      this.scroller.scrollTo({ top: 0 });
      const heroImg = this.el.querySelector<HTMLElement>('.sheet-hero');
      const src = p.cover || (p.shots && p.shots[0]);
      const tr = to && to.isConnected ? to.getBoundingClientRect() : null;
      const visibleTo = tr && tr.bottom > 0 && tr.top < innerHeight ? tr : null;
      const roll = this.run(this.el, [{ clipPath: 'inset(0px 0px 0px 0px round 22px)' }, { clipPath: this.rolled() }], { duration: 420, easing: EASE });
      roll.onfinish = () => {
        if (tk !== this.token) return resolve();
        if (visibleTo && heroImg && src) {
          const g = this.ghost(src, heroImg.getBoundingClientRect());
          g.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, fill: 'backwards' });
          this.el.style.visibility = 'hidden';
          to!.style.visibility = 'hidden';
          // fly from the hero back into the card
          const back = this.flightBack(heroImg.getBoundingClientRect(), visibleTo);
          this.run(g, back, { duration: 620, easing: EASE }).onfinish = () => { to!.style.visibility = ''; this.el.style.visibility = ''; resolve(); };
          this.slats(false, visibleTo.top + visibleTo.height / 2);
        } else {
          this.run(this.el, [{ opacity: 1 }, { opacity: 0 }], { duration: 220 });
          const last = this.slats(false, innerHeight / 2);
          if (last) last.onfinish = () => resolve(); else resolve();
        }
      };
    });
  }
  private flightBack(a: DOMRect, b: DOMRect) {
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const sx = b.width / a.width, sy = b.height / a.height;
    return [
      { transform: 'translate(0px,0px) perspective(1400px) rotateX(0deg) scale(1,1)', borderRadius: '22px 22px 0 0' },
      { transform: `translate(${dx * 0.55}px,${dy * 0.55 - 24}px) perspective(1400px) rotateX(14deg) scale(${(1 + sx) / 2},${(1 + sy) / 2})`, borderRadius: '20px', offset: 0.5 },
      { transform: `translate(${dx}px,${dy}px) perspective(1400px) rotateX(0deg) scale(${sx},${sy})`, borderRadius: '18px' },
    ];
  }

  private render(p: Project) {
    const pt = getLang() === 'pt';
    const tt = (en: string, ptx: string) => (pt ? ptx : en);
    const demo = p.demo && this.demos[p.demo];
    // the big invitation: the live experience, or an open demo with fictional data
    const cta = p.access
      ? `<div class="sheet-cta-wrap rv" style="--d:3">
          <a class="sheet-cta" href="${p.access.href}" target="_blank" rel="noopener">
            <span class="cta-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg></span>
            <span class="cta-label">${t(p.access.label)}</span>
            <svg class="cta-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>
          </a>
          ${p.access.note ? `<small>${t(p.access.note)}</small>` : ''}
        </div>`
      : '';
    const links = [
      p.live && !p.access ? `<a class="btn ghost" href="${p.live}" target="_blank" rel="noopener">${tt('Website', 'Site')} ↗</a>` : '',
      demo ? `<a class="btn ghost" href="${demo}" target="_blank" rel="noopener">${t(ui.openLocal)} ↗</a>` : '',
      p.repo ? `<a class="btn ghost" href="${p.repo}" target="_blank" rel="noopener">${t(ui.code)} ↗</a>` : '',
    ].join('');
    this.el.style.setProperty('--accent', p.accent);
    // the top of the popup: no screenshot, just the logo on a soft fade of its own colours
    const own = (PALETTE as Record<string, string[]>)[p.slug];
    const pal = own?.length ? own : [p.accent]; // white logos fall back to the project's accent
    (['--c1', '--c2', '--c3'] as const).forEach((v, i) => this.el.style.setProperty(v, pal[i % pal.length]));
    const title = p.logo
      ? `<h2 id="sheet-title" class="rv has-logo" style="--d:0"><img src="${p.logo}" alt="${p.title}" decoding="async"></h2>`
      : `<h2 id="sheet-title" class="rv" style="--d:0">${p.title}</h2>`;
    const group = groups.find((g) => g.id === p.group);
    this.el.innerHTML = `
      <button type="button" class="sheet-close" aria-label="${t(ui.close)}"><span>${t(ui.close)}</span> ✕</button>
      <div class="sheet-scroll" data-lenis-prevent>
        <header class="sheet-hero${p.logo ? ' has-logo' : ''}">
          <i class="sheet-glow" aria-hidden="true"></i>
          <div class="sheet-hero-text">
            ${title}
            <span class="sheet-kicker rv" style="--d:1">${group ? `${t(group.title)} · ` : ''}${t(kinds[p.kind])} · ${p.year}</span>
            <p class="sheet-summary rv" style="--d:2">${t(p.summary)}</p>
            ${cta}
            ${links ? `<div class="sheet-links rv" style="--d:4">${links}</div>` : ''}
          </div>
        </header>
        <div class="sheet-gal rv" style="--d:4">${this.galleryHTML(p)}</div>
        <div class="sheet-bento">
          <i class="bento-orbs" aria-hidden="true"><b></b><b></b><b></b></i>
          ${this.bento(p, tt)}
        </div>
      </div>`;
    this.scroller = this.el.querySelector('.sheet-scroll') as HTMLElement;
    this.wireGallery(p);
    this.wireBento();
    this.el.querySelector<HTMLButtonElement>('.sheet-close')!.onclick = () => this.close();
  }

  /**
   * The project, told in uneven glass boxes: the challenge, who it is for and where it runs, a few numbers,
   * what the learner practises, how it works, where it stands and what it is made of.
   */
  private bento(p: Project, tt: (en: string, pt: string) => string) {
    const ok = (x?: L) => !!x && !!t(x) && t(x) !== 'TODO';
    const I: Record<string, string> = {
      q: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.5v.6"/><path d="M12 17h.01"/>',
      who: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19c.6-3 2.8-4.6 5.5-4.6s4.9 1.6 5.5 4.6"/><circle cx="17" cy="9.5" r="2.4"/><path d="M15.5 14.6c2.4-.2 4.4 1.1 5 3.9"/>',
      learn: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z"/>',
      how: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>',
      out: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
      stack: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    };
    const head = (ico: string, label: string) => `<h4><svg viewBox="0 0 24 24" aria-hidden="true">${I[ico]}</svg>${label}</h4>`;
    const box = (cls: string, span: number, body: string, d: number) => `<article class="bx ${cls} rv" style="--span:${span};--d:${d}">${body}</article>`;
    const out: string[] = [];
    let d = 5;
    if (ok(p.problem)) out.push(box('bx-problem', 7, `${head('q', tt('The challenge', 'O desafio'))}<p class="bx-big">${t(p.problem)}</p>`, d++));
    out.push(box('bx-who', ok(p.problem) ? 5 : 12, `${head('who', tt('Who it’s for', 'Para quem'))}<p>${t(p.audience)}</p>${p.platform ? `${head('stack', tt('Where it runs', 'Onde funciona'))}<p>${t(p.platform)}</p>` : ''}`, d++));
    const facts = (p.facts || []).slice(0, 3);
    facts.forEach(([n, label], k) => out.push(box(`bx-fact f${k}`, 4, `<b class="fact-n">${n}</b><span>${t(label)}</span>`, d++)));
    // what the learner practises: in the numbers' row when there is room, else opening the next row
    const rest = 12 - facts.length * 4;
    const learnSpan = rest >= 4 ? rest : 5;
    if (ok(p.learn)) out.push(box('bx-learn', learnSpan, `${head('learn', tt('What learners practise', 'O que se aprende'))}<p class="bx-mid">${t(p.learn!)}</p><svg class="bx-deco" viewBox="0 0 24 24" aria-hidden="true">${I.learn}</svg>`, d++));
    const feats = (p.features || []).map((f) => `<li>${t(f)}</li>`).join('');
    // rows: [challenge 7 | who 5] [numbers + learn] [how 7 | where it stands 5] [stack]; with three numbers
    // learn opens the third row beside "how", and the stack sits beside "where it stands"
    const three = rest < 4 && ok(p.learn);
    if (ok(p.process) || feats) out.push(box('bx-how', 7, `${head('how', tt('How it works', 'Como funciona'))}${ok(p.process) ? `<p>${t(p.process)}</p>` : ''}${feats ? `<ul class="feats">${feats}</ul>` : ''}`, d++));
    out.push(box('bx-out', 5, `${head('out', tt('Where it stands', 'Resultado'))}<p>${t(p.outcome)}</p><span class="bx-pill">${t(p.stage)}</span>`, d++));
    out.push(box('bx-stack', three ? 7 : 12, `${head('stack', tt('Under the hood', 'Por dentro (para os curiosos)'))}<ul class="tags">${p.tech.map((x) => `<li>${x}</li>`).join('')}</ul><p class="bx-role"><small>${t(ui.role)}</small>${t(p.role)}</p>`, d++));
    return out.join('');
  }
  /** glass that catches the light under the pointer */
  private wireBento() {
    this.el.querySelectorAll<HTMLElement>('.bx').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.setProperty('--mx', `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
        b.style.setProperty('--my', `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
      });
    });
  }

  // ---------- gallery: desktop screens only ----------
  private images(p: Project) {
    const shots = (p.shots || []).filter((s) => !s.includes('-phone'));
    return shots.length ? shots : p.cover ? [p.cover] : [];
  }
  /**
   * The gallery: a carousel that moves on its own (smoothly, one screen every few seconds) with clear
   * arrows, dots and swipe/drag to go through the screens; the centred one opens full screen.
   */
  private galleryHTML(p: Project) {
    const imgs = this.images(p);
    const pt = getLang() === 'pt';
    if (!imgs.length) return '';
    const alt = (i: number) => `${p.title} — ${pt ? 'tela' : 'screen'} ${i + 1} ${pt ? 'de' : 'of'} ${imgs.length}`;
    const many = imgs.length > 1;
    const arrow = (d: 'prev' | 'next') => `<button type="button" class="gal-${d}" aria-label="${d === 'prev' ? (pt ? 'Tela anterior' : 'Previous screen') : (pt ? 'Próxima tela' : 'Next screen')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d === 'prev' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg></button>`;
    return `
      <div class="gal${many ? ' many' : ''}" role="region" aria-roledescription="carousel" aria-label="${pt ? 'Telas do projeto' : 'Project screens'}">
        <div class="gal-view">
          <div class="gal-track">${imgs.map((src, i) => `<button type="button" class="gal-slide${i === 0 ? ' on' : ''}${src.includes('-paper') ? ' contain' : ''}" data-i="${i}" aria-label="${alt(i)}"><img src="${src}" alt="" decoding="async" draggable="false"></button>`).join('')}</div>
          ${many ? arrow('prev') + arrow('next') : ''}
        </div>
        ${many ? `<div class="gal-dots">${imgs.map((_, i) => `<button type="button" class="${i === 0 ? 'on' : ''}" data-i="${i}" aria-label="${alt(i)}"><i></i></button>`).join('')}</div>` : ''}
        ${p.shotsNote ? `<p class="gal-note">${t(p.shotsNote)}</p>` : ''}
      </div>`;
  }
  private galIndex = 0;
  private galTimer = 0;
  private galStop = () => {};
  private wireGallery(p: Project) {
    this.galStop();
    const imgs = this.images(p);
    this.galIndex = 0;
    const gal = this.el.querySelector<HTMLElement>('.gal');
    if (!gal) return;
    const view = gal.querySelector<HTMLElement>('.gal-view')!, track = gal.querySelector<HTMLElement>('.gal-track')!;
    const slides = Array.from(track.children) as HTMLElement[];
    const dots = Array.from(gal.querySelectorAll<HTMLElement>('.gal-dots button'));
    slides[0].querySelector('img')!.onerror = () => { this.el.querySelector('.sheet-gal')?.remove(); };
    const n = imgs.length, DWELL = 3600;
    let drag = 0, paused = false, held = false;
    const offset = (i: number) => {
      const w = slides[0].offsetWidth, gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      return (view.clientWidth - w) / 2 - i * (w + gap);
    };
    const place = (animate: boolean) => {
      track.style.transition = animate ? '' : 'none';
      track.style.transform = `translateX(${(offset(this.galIndex) + drag).toFixed(1)}px)`;
    };
    const show = (i: number, animate = true) => {
      this.galIndex = (i + n) % n;
      slides.forEach((s, k) => { s.classList.toggle('on', k === this.galIndex); s.tabIndex = k === this.galIndex ? 0 : -1; });
      dots.forEach((d, k) => d.classList.toggle('on', k === this.galIndex));
      place(animate);
      schedule();
    };
    // autoplay: a steady rhythm, paused while the visitor is looking closely (hover, focus, a finger down, a lightbox)
    const schedule = () => {
      clearTimeout(this.galTimer);
      gal.classList.remove('ticking'); void gal.offsetWidth;
      if (n < 2 || paused || held || reduced) return;
      gal.classList.add('ticking');
      this.galTimer = window.setTimeout(() => { if (this.current && document.contains(gal)) show(this.galIndex + 1); }, DWELL);
    };
    const pause = (v: boolean) => { paused = v; schedule(); };
    gal.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pause(true); });
    gal.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') pause(false); });
    gal.addEventListener('focusin', () => pause(true));
    gal.addEventListener('focusout', () => pause(false));
    gal.querySelector<HTMLElement>('.gal-prev')?.addEventListener('click', () => show(this.galIndex - 1));
    gal.querySelector<HTMLElement>('.gal-next')?.addEventListener('click', () => show(this.galIndex + 1));
    dots.forEach((d) => (d.onclick = () => show(+d.dataset.i!)));
    // drag / swipe
    let x0 = 0, y0 = 0, id = -1, moved = false, horiz = false;
    view.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement).closest('.gal-prev,.gal-next') || e.button > 0) return;
      id = e.pointerId; x0 = e.clientX; y0 = e.clientY; moved = false; horiz = false; held = true; schedule();
    });
    view.addEventListener('pointermove', (e) => {
      if (e.pointerId !== id) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      if (!horiz && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { horiz = true; view.setPointerCapture(id); }
      if (!horiz) return;
      moved = true; drag = dx; place(false);
    });
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1; held = false;
      const dx = drag; drag = 0;
      if (moved && Math.abs(dx) > 50) show(this.galIndex + (dx < 0 ? 1 : -1));
      else if (moved) show(this.galIndex);
      else {
        const s = (e.target as HTMLElement).closest<HTMLElement>('.gal-slide');
        if (s && +s.dataset.i! !== this.galIndex) show(+s.dataset.i!);
        else if (s) { pause(true); this.lightbox(p, this.galIndex, (i) => show(i, false), () => pause(false)); }
        else schedule();
      }
    };
    view.addEventListener('pointerup', up);
    view.addEventListener('pointercancel', up);
    slides.forEach((s) => s.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pause(true); this.lightbox(p, this.galIndex, (i) => show(i, false), () => pause(false)); }
      if (e.key === 'ArrowRight') show(this.galIndex + 1);
      if (e.key === 'ArrowLeft') show(this.galIndex - 1);
    }));
    const onResize = () => place(false);
    addEventListener('resize', onResize);
    this.galStop = () => { clearTimeout(this.galTimer); removeEventListener('resize', onResize); };
    requestAnimationFrame(() => show(0, false));
  }
  private lightbox(p: Project, start: number, sync: (i: number) => void, onClose?: () => void) {
    const imgs = this.images(p);
    const pt = getLang() === 'pt';
    const box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', `${p.title} — ${pt ? 'galeria' : 'gallery'}`);
    box.innerHTML = `
      <img alt="">
      <span class="lb-count"></span>
      <button type="button" class="lb-close" aria-label="${pt ? 'Fechar' : 'Close'}">✕</button>
      ${imgs.length > 1 ? `<button type="button" class="lb-prev" aria-label="${pt ? 'Anterior' : 'Previous'}">‹</button><button type="button" class="lb-next" aria-label="${pt ? 'Próxima' : 'Next'}">›</button>` : ''}`;
    document.body.append(box);
    const im = box.querySelector('img')!;
    let i = start;
    const go = (k: number) => { i = (k + imgs.length) % imgs.length; im.src = imgs[i]; im.alt = `${p.title} — ${i + 1} / ${imgs.length}`; box.querySelector('.lb-count')!.textContent = `${i + 1} / ${imgs.length}`; sync(i); };
    const close = () => { removeEventListener('keydown', key, true); box.remove(); (this.el.querySelector('.gal-slide.on') as HTMLElement | null)?.focus({ preventScroll: true }); onClose?.(); };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); close(); }
      else if (e.key === 'ArrowRight') go(i + 1);
      else if (e.key === 'ArrowLeft') go(i - 1);
    };
    addEventListener('keydown', key, true);
    box.querySelector<HTMLElement>('.lb-close')!.onclick = close;
    box.querySelector<HTMLElement>('.lb-prev')?.addEventListener('click', (e) => { e.stopPropagation(); go(i - 1); });
    box.querySelector<HTMLElement>('.lb-next')?.addEventListener('click', (e) => { e.stopPropagation(); go(i + 1); });
    box.addEventListener('click', (e) => { if (e.target === box) close(); });
    let x0 = 0;
    box.addEventListener('touchstart', (e) => (x0 = e.touches[0].clientX), { passive: true });
    box.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1)); });
    go(start);
    box.querySelector<HTMLElement>('.lb-close')!.focus();
  }

  private trap(e: KeyboardEvent) {
    if (e.key !== 'Tab') return;
    const f = Array.from(this.el.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])'));
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === this.el)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
}
