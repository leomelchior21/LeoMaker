import { projects, kinds, type Kind, type Project } from '../content/projects';
import { about, getLang, onLang, t, ui } from '../content/copy';
import { clamp01 } from '../console/Experience';

const L = (en: string, pt: string) => ({ en, pt });
const pad = (n: number) => String(n).padStart(2, '0');

/**
 * The premium work area: a vertical stack of covers in perspective (the focused one flat),
 * a giant number and title, then a complete index of everything in the CODE workspace.
 */
export class Works {
  featured: Project[];
  stackEl!: HTMLElement;
  cards: HTMLElement[] = [];
  idx = -1;
  filter: Kind | 'all' = 'all';
  demos: Record<string, string> = {};

  constructor(public section: HTMLElement, public openProject: (slug: string) => void) {
    this.featured = projects.filter((p) => !p.archive && p.slug !== 'orixas');
    this.build();
    onLang(() => this.build());
    fetch('/__demos').then((r) => (r.ok ? r.json() : {})).then((d) => { this.demos = d || {}; this.renderIndex(); }).catch(() => {});
    const loop = () => { this.update(); requestAnimationFrame(loop); };
    loop();
  }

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
        <p class="kicker">${t(L('Chapter 09 / Work', 'Capítulo 09 / Trabalhos'))} — Creative Learning Experience</p>
        <h2>${t(L('Things I built so that other people could learn.', 'Coisas que construí para que outras pessoas aprendessem.'))}</h2>
        <p class="wk-count">${projects.length} ${t(L('projects', 'projetos'))} · 2019–2026 · ${t(L('design, code, pedagogy and fabrication by Leo', 'design, código, pedagogia e fabricação por Leo'))}</p>
      </div>
      <div class="wk-stack-wrap" style="height:${n * 62 + 100}vh">
        <div class="wk-stage">
          <div class="wk-left">
            <span class="wk-rule"></span>
            <ul class="wk-words"><li>${t(L('Learn', 'Aprender'))}</li><li>${t(L('Make', 'Fazer'))}</li><li>${t(L('Play', 'Jogar'))}</li><li>${t(L('Share', 'Compartilhar'))}</li></ul>
            <p class="wk-num">01</p>
            <span class="wk-rule"></span>
            <h3 class="wk-title"></h3>
            <ul class="wk-tags"></ul>
            <div class="wk-actions"></div>
          </div>
          <div class="wk-stack" role="list"></div>
          <div class="wk-right" aria-hidden="true">
            <p class="wk-est">${t(L('Since', 'Desde'))}<br>2019</p>
            <span class="wk-rule"></span>
            <p class="wk-vert"></p>
            <p class="wk-foot">${t(L('Design', 'Design'))}<br>${t(L('Technology', 'Tecnologia'))}<br>${t(L('Pedagogy', 'Pedagogia'))}</p>
            <span class="wk-rule"></span>
          </div>
          <p class="wk-progress" aria-hidden="true"></p>
        </div>
      </div>
      <div class="wk-index">
        <div class="wk-index-head">
          <h3>${t(L('Index — everything in the workspace', 'Índice — tudo o que está no workspace'))}</h3>
          <div class="wk-filters" role="group" aria-label="${t(L('Filter', 'Filtrar'))}">
            <button type="button" data-f="all" aria-pressed="true">${t(L('All', 'Todos'))}</button>
            ${(Object.keys(kinds) as Kind[]).map((k) => `<button type="button" data-f="${k}" aria-pressed="false">${t(kinds[k])}</button>`).join('')}
          </div>
        </div>
        <ol class="wk-rows"></ol>
        <p class="wk-note">${t(L('“Open local demo” works while the portfolio runs on localhost (npm run dev): each project is served straight from its folder in CODE. Online links open the published versions.', '“Abrir demo local” funciona enquanto o portfólio roda em localhost (npm run dev): cada projeto é servido direto da sua pasta em CODE. Os links online abrem as versões publicadas.'))}</p>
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
    this.stackEl = this.section.querySelector('.wk-stack') as HTMLElement;
    this.cards = this.featured.map((p, i) => {
      const c = document.createElement('button');
      c.type = 'button';
      c.className = 'wk-card';
      c.setAttribute('role', 'listitem');
      c.setAttribute('aria-label', `${p.title} — ${t(p.summary)}`);
      c.style.setProperty('--accent', p.accent);
      c.innerHTML = this.cover(p, true);
      c.onclick = () => (this.idx === i ? this.openProject(p.slug) : this.scrollToCard(i));
      this.stackEl.appendChild(c);
      return c;
    });
    this.section.querySelectorAll<HTMLButtonElement>('[data-f]').forEach((b) => (b.onclick = () => {
      this.filter = b.dataset.f as any;
      this.section.querySelectorAll<HTMLButtonElement>('[data-f]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      this.renderIndex();
    }));
    void lang;
    this.idx = -1;
    this.renderIndex();
  }

  private links(p: Project, compact = false) {
    const demo = p.demo && this.demos[p.demo];
    const a = (href: string, label: string, cls = '') => `<a class="${cls}" href="${href}" target="_blank" rel="noopener">${label} ↗</a>`;
    return [
      p.live ? a(p.live, compact ? t(L('Live', 'Online')) : t(ui.openLive), 'live') : '',
      demo ? a(demo, compact ? t(L('Local', 'Local')) : t(ui.openLocal), 'local') : '',
      p.repo ? a(p.repo, compact ? t(L('Code', 'Código')) : t(ui.code)) : '',
    ].join('');
  }

  renderIndex() {
    const rows = this.section.querySelector('.wk-rows');
    if (!rows) return;
    const list = projects.filter((p) => this.filter === 'all' || p.kind === this.filter);
    rows.innerHTML = list.map((p, i) => `
      <li class="wk-row${p.archive ? ' archive' : ''}" style="--accent:${p.accent}">
        <button type="button" class="wk-row-main" data-open="${p.slug}">
          <span class="r-n">${pad(i + 1)}</span>
          <span class="r-t">${p.title}</span>
          <span class="r-s">${t(p.summary)}</span>
          <span class="r-k">${t(kinds[p.kind])}</span>
          <span class="r-st">${t(p.stage)}</span>
          <span class="r-y">${p.year}</span>
        </button>
        <span class="r-l">${this.links(p, true)}</span>
        <span class="r-thumb" aria-hidden="true">${this.cover(p)}</span>
      </li>`).join('');
    rows.querySelectorAll<HTMLElement>('[data-open]').forEach((b) => (b.onclick = () => this.openProject(b.dataset.open!)));
    // refresh actions for the current card
    const cur = this.idx;
    this.idx = -1;
    if (cur >= 0) this.setActive(cur);
  }

  scrollToCard(i: number) {
    const wrap = this.section.querySelector('.wk-stack-wrap') as HTMLElement;
    const r = wrap.getBoundingClientRect();
    const total = r.height - innerHeight;
    const y = r.top + scrollY + (total * i) / Math.max(1, this.featured.length - 1);
    (window as any).__lenis ? (window as any).__lenis.scrollTo(y, { duration: 1.1 }) : scrollTo({ top: y, behavior: 'smooth' });
  }

  private setActive(i: number) {
    if (i === this.idx) return;
    this.idx = i;
    const p = this.featured[i];
    const lang = getLang();
    const left = this.section.querySelector('.wk-left') as HTMLElement;
    (left.querySelector('.wk-num') as HTMLElement).textContent = pad(i + 1);
    const title = left.querySelector('.wk-title') as HTMLElement;
    title.innerHTML = p.title.split(/\s+/).join('<br>');
    title.style.setProperty('--len', String(Math.max(...p.title.split(/\s+/).map((w) => w.length))));
    (left.querySelector('.wk-tags') as HTMLElement).innerHTML = [t(kinds[p.kind]), t(p.audience), t(p.stage)].map((x) => `<li>${x}</li>`).join('');
    (left.querySelector('.wk-actions') as HTMLElement).innerHTML = `<button type="button" class="wk-open" data-open="${p.slug}">${lang === 'pt' ? 'Ver projeto' : 'View project'} →</button>${this.links(p)}`;
    left.querySelector<HTMLElement>('.wk-open')!.onclick = () => this.openProject(p.slug);
    const d = p.disciplines;
    (this.section.querySelector('.wk-vert') as HTMLElement).textContent = t(p.summary).split(/[:.]/)[0];
    this.section.style.setProperty('--accent', p.accent);
    (this.section.querySelector('.wk-foot') as HTMLElement).innerHTML = `Design ${Math.round(d.design * 100)}<br>${lang === 'pt' ? 'Tecnologia' : 'Technology'} ${Math.round(d.technology * 100)}<br>${lang === 'pt' ? 'Pedagogia' : 'Pedagogy'} ${Math.round(d.pedagogy * 100)}`;
  }

  update() {
    const wrap = this.section.querySelector('.wk-stack-wrap') as HTMLElement | null;
    if (!wrap) return;
    const r = wrap.getBoundingClientRect();
    if (r.bottom < -100 || r.top > innerHeight + 100) return;
    const total = r.height - innerHeight;
    const q = clamp01(-r.top / Math.max(1, total));
    const n = this.featured.length;
    const f = q * (n - 1);
    const i = Math.round(f);
    this.setActive(i);
    const mobile = innerWidth < 760;
    this.cards.forEach((c, k) => {
      const d = k - f;
      const ad = Math.abs(d);
      if (ad > 3.2) { c.style.visibility = 'hidden'; return; }
      c.style.visibility = 'visible';
      const y = Math.sign(d) * (Math.min(ad, 1) * (mobile ? 27 : 33) + Math.max(0, ad - 1) * (mobile ? 15 : 19));
      const rot = Math.sign(d) * Math.min(ad, 1.3) * 40;
      const sc = 1 - Math.min(ad, 3) * 0.12;
      c.style.transform = `translate(-50%, -50%) translateY(${y.toFixed(2)}vh) rotateX(${rot.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
      c.style.zIndex = String(100 - Math.round(ad * 10));
      c.style.filter = ad < 0.5 ? 'none' : `blur(${Math.min(6, (ad - 0.4) * 4).toFixed(1)}px) brightness(${(1 - Math.min(ad, 2) * 0.18).toFixed(2)})`;
      c.style.opacity = String(Math.max(0, 1 - Math.max(0, ad - 2.2)));
      c.tabIndex = ad < 0.5 ? 0 : -1;
    });
    (this.section.querySelector('.wk-progress') as HTMLElement).textContent = `${pad(i + 1)} / ${pad(n)}`;
  }
}
