import { bySlug, groups, kinds, ORDER, type Project } from '../content/projects';
import { about, getLang, onLang, t } from '../content/copy';
import { clamp01 } from '../console/Experience';

const L = (en: string, pt: string) => ({ en, pt });
const pad = (n: number) => String(n).padStart(2, '0');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The premium work area: a vertical stack of covers in perspective (the focused one flat),
 * a giant number and the project's logo or title.
 */
export class Works {
  featured: Project[];
  stackEl!: HTMLElement;
  cards: HTMLElement[] = [];
  idx = -1;

  lastScroll = 0;
  snapping = false;
  snapTimer = 0;
  cardH = 400;

  constructor(public section: HTMLElement, public openProject: (slug: string, from?: HTMLElement) => void) {
    // three groups, in order: open experiences, custom in-house projects, prototypes
    this.featured = groups.flatMap((g) => ORDER[g.id].map((s) => bySlug(s)!).filter(Boolean));
    // the logos swap in as the drum turns: have them ready so none flashes in late
    for (const p of this.featured) if (p.logo) new Image().src = p.logo;
    this.build();
    onLang(() => this.build());
    addEventListener('scroll', () => { if (!this.snapping) this.lastScroll = performance.now(); }, { passive: true });
    addEventListener('wheel', () => { this.lastScroll = performance.now(); }, { passive: true });
    addEventListener('touchmove', () => { this.lastScroll = performance.now(); }, { passive: true });
    addEventListener('resize', () => this.measure());
    const loop = () => { this.update(); requestAnimationFrame(loop); };
    loop();
  }
  private measure() { const c = this.cards[0]; if (c) this.cardH = c.offsetHeight || 400; }

  private cover(p: Project, big = false) {
    return p.cover
      ? `<img src="${p.cover}" alt="" loading="lazy" decoding="async" onerror="this.replaceWith(Object.assign(document.createElement('div'),{className:'cover-type',innerHTML:'<span>${p.title}</span>'}))">`
      : `<div class="cover-type${big ? ' big' : ''}"><span>${p.title}</span><small>${t(kinds[p.kind])}</small></div>`;
  }

  build() {
    const lang = getLang();
    const n = this.featured.length;
    this.section.style.setProperty('--n', String(n));
    this.section.innerHTML = `
      <div class="wk-intro">
        <h2>${t(L('What I built so that other people could learn.', 'O que construí para que outras pessoas pudessem aprender.'))}</h2>
        <p class="wk-sub">${t(L('Original projects in pedagogical sovereignty.', 'Projetos originais em soberania pedagógica.'))}</p>
        <div class="wk-groups">${groups.map((g, k) => {
          const first = this.featured.findIndex((p) => p.group === g.id), count = this.featured.filter((p) => p.group === g.id).length;
          return `<button type="button" class="wk-group-card" data-first="${first}" style="--k:${k}"><b>${pad(count)}</b><span>${t(g.title)}</span><small>${t(g.sub)}</small><i aria-hidden="true">→</i></button>`;
        }).join('')}</div>
      </div>
      <div class="wk-stack-wrap" style="height:${n * 70 + 100}vh">
        <div class="wk-stage">
          <div class="wk-left"><div class="wk-roll">
            <p class="wk-group"></p>
            <p class="wk-num">01</p>
            <span class="wk-rule"></span>
            <h3 class="wk-title"></h3>
            <p class="wk-desc"></p>
            <ul class="wk-tags"></ul>
            <div class="wk-actions"></div>
          </div></div>
          <div class="wk-stack" role="list"></div>
          <div class="wk-tilt top" aria-hidden="true"></div><div class="wk-tilt bottom" aria-hidden="true"></div>
          <div class="wk-dial" aria-hidden="true"><div class="dial-track">${this.featured.map((_, i) => `<span class="dial-major"><b>${pad(i + 1)}</b></span><span></span><span></span><span></span><span></span>`).join('')}</div><i class="dial-mark"></i></div>
          <div class="wk-right" aria-hidden="true">
            <span class="wk-rule"></span>
            <div class="wk-roll"><p class="wk-vert"></p></div>
            <span class="wk-rule"></span>
          </div>
          <p class="wk-progress" aria-hidden="true"></p>
        </div>
      </div>
      <footer class="contact" id="contact">
        <p class="kicker">${t(L('Contact', 'Contato'))}</p>
        <h2>${t(L('Let’s build something people can learn from.', 'Vamos construir algo com que as pessoas possam aprender.'))}</h2>
        <div class="contact-links">
          <a href="mailto:${about.email}">${about.email}</a>
          <a href="${about.linkedin}" target="_blank" rel="noopener">LinkedIn ↗</a>
          <span>${about.city} · ${t(L('Brazil', 'Brasil'))}</span>
        </div>
        <div class="contact-bottom">
          <span>© 2026 Leo Maker — ${t(L('Form. Function. Purpose.', 'Forma. Função. Propósito.'))}</span>
          <a href="#top" class="to-top">${t(L('Back to the top', 'Voltar ao topo'))} ↑</a>
        </div>
      </footer>`;
    this.section.querySelectorAll<HTMLElement>('.wk-group-card').forEach((b) => (b.onclick = () => this.scrollToCard(+b.dataset.first!, 1.6)));
    this.stackEl = this.section.querySelector('.wk-stack') as HTMLElement;
    this.cards = this.featured.map((p, i) => {
      const c = document.createElement('button');
      c.type = 'button';
      c.className = 'wk-card';
      c.setAttribute('role', 'listitem');
      c.setAttribute('aria-label', `${p.title} — ${t(p.summary)}`);
      c.style.setProperty('--accent', p.accent);
      c.innerHTML = this.cover(p, true);
      c.onclick = () => (this.idx === i ? this.openProject(p.slug, c) : this.scrollToCard(i));
      this.stackEl.appendChild(c);
      return c;
    });
    void lang;
    this.idx = -1;
    requestAnimationFrame(() => this.measure());
  }

  scrollToCard(i: number, duration = 1.1) {
    const wrap = this.section.querySelector('.wk-stack-wrap') as HTMLElement;
    const r = wrap.getBoundingClientRect();
    const total = r.height - innerHeight;
    const y = r.top + scrollY + (total * i) / Math.max(1, this.featured.length - 1);
    const lenis = (window as any).__lenis;
    this.snapping = true;
    clearTimeout(this.snapTimer);
    this.snapTimer = window.setTimeout(() => { this.snapping = false; this.lastScroll = performance.now(); }, duration * 1000 + 120);
    lenis ? lenis.scrollTo(y, { duration, easing: (x: number) => 1 - Math.pow(1 - x, 4) }) : scrollTo({ top: y, behavior: 'smooth' });
  }

  private setActive(i: number) {
    if (i === this.idx) return;
    this.idx = i;
    const p = this.featured[i];
    const lang = getLang();
    const left = this.section.querySelector('.wk-left') as HTMLElement;
    (left.querySelector('.wk-num') as HTMLElement).textContent = pad(i + 1);
    const g = groups.find((x) => x.id === p.group);
    const inG = this.featured.filter((x) => x.group === p.group);
    (left.querySelector('.wk-group') as HTMLElement).innerHTML = g ? `<span>${t(g.title)}</span> <em>${pad(inG.indexOf(p) + 1)}/${pad(inG.length)}</em>` : '';
    this.section.dataset.group = p.group || '';
    const title = left.querySelector('.wk-title') as HTMLElement;
    title.classList.toggle('has-logo', !!p.logo);
    title.innerHTML = p.logo
      ? `<img src="${p.logo}" alt="${p.title}" decoding="async" onerror="this.parentNode.classList.remove('has-logo');this.replaceWith(document.createTextNode('${p.title.replace(/'/g, '')}'))">`
      : p.title.split(/\s+/).join('<br>');
    title.style.setProperty('--len', String(Math.max(...p.title.split(/\s+/).map((w) => w.length))));
    // phones: a one-line idea of the project under its logo
    (left.querySelector('.wk-desc') as HTMLElement).textContent = t(p.summary).split(/(?<=\.)\s/)[0];
    (left.querySelector('.wk-tags') as HTMLElement).innerHTML = [t(kinds[p.kind]), t(p.audience), t(p.stage)].map((x) => `<li>${x}</li>`).join('');
    (left.querySelector('.wk-actions') as HTMLElement).innerHTML = `<button type="button" class="wk-open" data-open="${p.slug}">${lang === 'pt' ? 'Ver projeto' : 'View project'} →</button>`
      + (p.access ? `<a class="wk-go" href="${p.access.href}" target="_blank" rel="noopener">${t(p.access.label)} <span aria-hidden="true">↗</span></a>` : '');
    left.querySelector<HTMLElement>('.wk-open')!.onclick = () => this.openProject(p.slug, this.cards[i]);
    (this.section.querySelector('.wk-vert') as HTMLElement).textContent = t(p.summary).split(/[:.]/)[0];
    this.section.style.setProperty('--accent', p.accent);
  }

  /**
   * The rest of the work page turns on the same idea: every block sits on a large cylinder around the
   * horizontal axis, flat at the centre of the screen and tilting away as it nears the top or bottom.
   */
  private cylinder() {
    if (reducedMotion) return;
    const sr = this.section.getBoundingClientRect();
    if (sr.bottom < 0 || sr.top > innerHeight) return;
    const h = innerHeight / 2;
    this.section.querySelectorAll<HTMLElement>('.wk-intro > *, .contact > *').forEach((el) => {
      const b = el.getBoundingClientRect();
      if (b.bottom < -200 || b.top > innerHeight + 200) return;
      const d = Math.max(-1.25, Math.min(1.25, ((b.top + b.bottom) / 2 - h) / h));
      const ad = Math.abs(d);
      el.style.transform = ad < 0.02 ? '' : `perspective(1400px) rotateX(${(-d * 34).toFixed(2)}deg) translateZ(${(-ad * ad * 60).toFixed(1)}px)`;
      el.style.opacity = String(Math.max(0.12, 1 - Math.max(0, ad - 0.62) * 1.5).toFixed(3));
    });
  }

  /**
   * The wheel: covers sit on a drum turning around the horizontal axis. The one facing you is sharp; the
   * ones curving away blur (tilt-shift). When scrolling stops, the drum snaps to the nearest cover.
   */
  update() {
    const wrap = this.section.querySelector('.wk-stack-wrap') as HTMLElement | null;
    if (!wrap) return;
    this.cylinder();
    const r = wrap.getBoundingClientRect();
    if (r.bottom < -100 || r.top > innerHeight + 100) return;
    const total = r.height - innerHeight;
    const q = clamp01(-r.top / Math.max(1, total));
    const n = this.featured.length;
    const f = q * (n - 1);
    const i = Math.round(f);
    this.setActive(i);
    const STEP = 24; // degrees between covers on the drum
    const R = (this.cardH * 1.1) / (2 * Math.sin((STEP / 2) * Math.PI / 180)); // wide enough that neighbours never intersect
    this.cards.forEach((c, k) => {
      const a = (k - f) * STEP;
      const aa = Math.abs(a);
      if (aa > 86) { c.style.visibility = 'hidden'; return; }
      c.style.visibility = 'visible';
      c.style.transform = `translate(-50%, -50%) translateZ(${-R}px) rotateX(${(-a).toFixed(2)}deg) translateZ(${R}px)`;
      c.style.zIndex = String(100 - Math.round(aa));
      const blur = Math.max(0, Math.min(9, (aa - 6) / 5));
      c.style.filter = blur < 0.05 ? 'none' : `blur(${blur.toFixed(1)}px) brightness(${(1 - Math.min(aa, 70) / 120).toFixed(2)}) saturate(${(1 + Math.min(aa, 40) / 80).toFixed(2)})`;
      c.style.opacity = String(Math.max(0, Math.min(1, (86 - aa) / 22)));
      c.tabIndex = aa < 12 ? 0 : -1;
    });
    // the side texts sit on the same drum: they turn with the covers and change while edge-on
    const frac = f - i; // -0.5 … 0.5
    const roll = reducedMotion ? '' : `translateZ(-160px) rotateX(${(frac * 100).toFixed(2)}deg) translateZ(160px)`;
    const fade = reducedMotion ? '1' : String(Math.max(0, 1 - Math.pow(Math.abs(frac) * 2, 1.6)).toFixed(3));
    this.section.querySelectorAll<HTMLElement>('.wk-roll').forEach((el) => { el.style.transform = roll; el.style.opacity = fade; });
    (this.section.querySelector('.dial-track') as HTMLElement).style.transform = `translateY(${(-f * 5 * 14).toFixed(1)}px)`;
    (this.section.querySelector('.wk-progress') as HTMLElement).textContent = `${pad(i + 1)} / ${pad(n)}`;
    // snap: once scrolling settles inside the wheel, glide to the nearest cover
    const inWheel = r.top <= 1 && r.bottom >= innerHeight - 1;
    if (inWheel && !this.snapping && !document.body.classList.contains('sheet-open') && performance.now() - this.lastScroll > 170 && Math.abs(f - i) > 0.015) {
      this.scrollToCard(i, 0.55);
    }
  }
}
