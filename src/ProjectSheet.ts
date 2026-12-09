import { bySlug, kinds, type Project } from './content/projects';
import { getLang, onLang, t, ui } from './content/copy';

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
    this.leave(to, tk).then(done);
  }

  // ---------- transition ----------
  private anims: Animation[] = [];
  private ghostEl: HTMLElement | null = null;
  private stopAll() {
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
    const heroImg = this.el.querySelector<HTMLElement>('.sheet-hero > img');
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
  private leave(to: HTMLElement | null, tk: number): Promise<void> {
    return new Promise((resolve) => {
      this.el.classList.remove('shown');
      this.scroller.scrollTo({ top: 0 });
      const heroImg = this.el.querySelector<HTMLImageElement>('.sheet-hero > img');
      const tr = to && to.isConnected ? to.getBoundingClientRect() : null;
      const visibleTo = tr && tr.bottom > 0 && tr.top < innerHeight ? tr : null;
      const roll = this.run(this.el, [{ clipPath: 'inset(0px 0px 0px 0px round 22px)' }, { clipPath: this.rolled() }], { duration: 420, easing: EASE });
      roll.onfinish = () => {
        if (tk !== this.token) return resolve();
        if (visibleTo && heroImg) {
          const g = this.ghost(heroImg.src, heroImg.getBoundingClientRect());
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
    const demo = p.demo && this.demos[p.demo];
    const links = [
      p.live ? `<a class="btn primary" href="${p.live}" target="_blank" rel="noopener">${t(ui.openLive)} ↗</a>` : '',
      demo ? `<a class="btn" href="${demo}" target="_blank" rel="noopener">${t(ui.openLocal)} ↗</a>` : '',
      p.repo ? `<a class="btn" href="${p.repo}" target="_blank" rel="noopener">${t(ui.code)} ↗</a>` : '',
    ].join('');
    const section = (title: string, body: string) => (body && body !== 'TODO' ? `<section><h4>${title}</h4><p>${body}</p></section>` : '');
    this.el.style.setProperty('--accent', p.accent);
    const heroSrc = p.cover || (p.shots && p.shots[0]) || '';
    const title = p.logo
      ? `<h2 id="sheet-title" class="rv has-logo" style="--d:1"><img src="${p.logo}" alt="${p.title}" decoding="async"></h2>`
      : `<h2 id="sheet-title" class="rv" style="--d:1">${p.title}</h2>`;
    this.el.innerHTML = `
      <button type="button" class="sheet-close" aria-label="${t(ui.close)}"><span>${t(ui.close)}</span> ✕</button>
      <div class="sheet-scroll" data-lenis-prevent>
        <header class="sheet-hero">
          ${heroSrc ? `<img src="${heroSrc}" alt="" decoding="async">` : `<div class="cover-type" style="--accent:${p.accent}"><span>${p.title}</span></div>`}
          <div class="sheet-hero-text">
            <span class="sheet-kicker rv" style="--d:0">${t(kinds[p.kind])} · ${p.year} · ${t(p.stage)}</span>
            ${title}
            <p class="sheet-summary rv" style="--d:2">${t(p.summary)}</p>
            ${links ? `<div class="sheet-links rv" style="--d:3">${links}</div>` : ''}
          </div>
        </header>
        <div class="sheet-gal rv" style="--d:3">${this.galleryHTML(p)}</div>
        <div class="sheet-body">
          <dl class="sheet-meta rv" style="--d:4">
            <div><dt>${t(ui.role)}</dt><dd>${t(p.role)}</dd></div>
            <div><dt>${t(ui.audience)}</dt><dd>${t(p.audience)}</dd></div>
            <div><dt>${t(ui.stage)}</dt><dd>${t(p.stage)}</dd></div>
            ${p.path ? `<div><dt>${t(ui.folder)}</dt><dd><code>CODE/${p.path}</code></dd></div>` : ''}
          </dl>
          <div class="sheet-text rv" style="--d:5">
            ${section(t(ui.problem), t(p.problem))}
            ${section(t(ui.process), t(p.process))}
            ${section(t(ui.outcome), t(p.outcome))}
            <section><h4>${t(ui.stack)}</h4><ul class="tags">${p.tech.map((x) => `<li>${x}</li>`).join('')}</ul></section>
          </div>
        </div>
      </div>`;
    this.scroller = this.el.querySelector('.sheet-scroll') as HTMLElement;
    this.wireGallery(p);
    this.el.querySelector<HTMLButtonElement>('.sheet-close')!.onclick = () => this.close();
  }

  // ---------- gallery: desktop screens only ----------
  private images(p: Project) {
    const shots = (p.shots || []).filter((s) => !s.includes('-phone'));
    return shots.length ? shots : p.cover ? [p.cover] : [];
  }
  private galleryHTML(p: Project) {
    const imgs = this.images(p);
    const pt = getLang() === 'pt';
    if (!imgs.length) return '';
    const alt = (i: number) => `${p.title} — ${pt ? 'tela' : 'screen'} ${i + 1} ${pt ? 'de' : 'of'} ${imgs.length}`;
    return `
      <div class="gal">
        <button type="button" class="gal-main${imgs[0].includes('-paper') ? ' contain' : ''}" aria-label="${pt ? 'Ampliar imagem' : 'Enlarge image'}">
          <img src="${imgs[0]}" alt="${alt(0)}" decoding="async">
          ${imgs.length > 1 ? `<span class="gal-count">1 / ${imgs.length}</span>` : ''}
        </button>
        ${imgs.length > 1 ? `<div class="gal-strip" role="list">${imgs.map((src, i) => `<button type="button" role="listitem" class="gal-th${i === 0 ? ' on' : ''}${src.includes('-paper') ? ' contain' : ''}" data-i="${i}" aria-label="${alt(i)}"><img src="${src}" alt="" loading="lazy" decoding="async"></button>`).join('')}</div>` : ''}
        ${p.shotsNote ? `<p class="gal-note">${t(p.shotsNote)}</p>` : ''}
      </div>`;
  }
  private galIndex = 0;
  private wireGallery(p: Project) {
    const imgs = this.images(p);
    this.galIndex = 0;
    const main = this.el.querySelector<HTMLButtonElement>('.gal-main');
    if (!main) return;
    const img = main.querySelector('img')!;
    img.onerror = () => { main.closest('.sheet-gal')?.remove(); };
    const show = (i: number) => {
      this.galIndex = (i + imgs.length) % imgs.length;
      img.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 260 });
      img.src = imgs[this.galIndex];
      main.classList.toggle('contain', imgs[this.galIndex].includes('-paper'));
      const c = main.querySelector('.gal-count'); if (c) c.textContent = `${this.galIndex + 1} / ${imgs.length}`;
      this.el.querySelectorAll<HTMLElement>('.gal-th').forEach((b, k) => {
        b.classList.toggle('on', k === this.galIndex);
        if (k === this.galIndex) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      });
    };
    this.el.querySelectorAll<HTMLButtonElement>('.gal-th').forEach((b) => (b.onclick = () => show(+b.dataset.i!)));
    main.onclick = () => this.lightbox(p, this.galIndex, show);
  }
  private lightbox(p: Project, start: number, sync: (i: number) => void) {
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
    const close = () => { removeEventListener('keydown', key, true); box.remove(); (this.el.querySelector('.gal-main') as HTMLElement | null)?.focus(); };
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
