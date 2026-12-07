import { bySlug, kinds, type Project } from './content/projects';
import { getLang, onLang, t, ui } from './content/copy';

/** Side sheet for a project. Deep link: #/project/<slug>. Traps focus, restores it on close. */
export class ProjectSheet {
  el: HTMLElement;
  backdrop: HTMLElement;
  current: Project | null = null;
  returnFocus: HTMLElement | null = null;
  demos: Record<string, string> = {};
  onOpenChange: (open: boolean, p: Project | null) => void = () => {};

  constructor() {
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'sheet-backdrop';
    this.backdrop.onclick = () => this.close();
    this.el = document.createElement('aside');
    this.el.className = 'sheet';
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-labelledby', 'sheet-title');
    this.el.tabIndex = -1;
    document.body.append(this.backdrop, this.el);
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

  open(slug: string) {
    if (location.hash !== `#/project/${slug}`) location.hash = `/project/${slug}`;
    else this.fromHash();
  }
  close() {
    if (location.hash.startsWith('#/project/')) history.pushState('', document.title, location.pathname + location.search);
    this.hide();
  }

  private show(p: Project) {
    if (!this.current) this.returnFocus = document.activeElement as HTMLElement;
    this.current = p;
    this.render(p);
    document.body.classList.add('sheet-open');
    requestAnimationFrame(() => this.el.focus());
    this.onOpenChange(true, p);
  }
  private hide() {
    this.current = null;
    document.body.classList.remove('sheet-open');
    this.returnFocus?.focus?.({ preventScroll: true });
    this.onOpenChange(false, null);
  }

  private render(p: Project) {
    const lang = getLang();
    const demo = p.demo && this.demos[p.demo];
    const pct = (n: number) => `${Math.round(n * 100)}%`;
    const links = [
      p.live ? `<a class="btn primary" href="${p.live}" target="_blank" rel="noopener">${t(ui.openLive)} ↗</a>` : '',
      demo ? `<a class="btn" href="${demo}" target="_blank" rel="noopener">${t(ui.openLocal)} ↗</a>` : '',
      p.repo ? `<a class="btn" href="${p.repo}" target="_blank" rel="noopener">${t(ui.code)} ↗</a>` : '',
    ].join('');
    const section = (title: string, body: string) => (body && body !== 'TODO' ? `<section><h4>${title}</h4><p>${body}</p></section>` : '');
    this.el.style.setProperty('--accent', p.accent);
    this.el.innerHTML = `
      <div class="sheet-head">
        <span class="sheet-kicker">${t(kinds[p.kind])} · ${p.year}</span>
        <button type="button" class="sheet-close" aria-label="${t(ui.close)}">${t(ui.close)} ✕</button>
      </div>
      <h2 id="sheet-title">${p.title}</h2>
      <p class="sheet-summary">${t(p.summary)}</p>
      ${this.galleryHTML(p)}
      <div class="sheet-links">${links}</div>
      <dl class="sheet-meta">
        <div><dt>${t(ui.role)}</dt><dd>${t(p.role)}</dd></div>
        <div><dt>${t(ui.audience)}</dt><dd>${t(p.audience)}</dd></div>
        <div><dt>${t(ui.stage)}</dt><dd>${t(p.stage)}</dd></div>
        ${p.path ? `<div><dt>${t(ui.folder)}</dt><dd><code>CODE/${p.path}</code></dd></div>` : ''}
      </dl>
      ${section(t(ui.problem), t(p.problem))}
      ${section(t(ui.process), t(p.process))}
      ${section(t(ui.outcome), t(p.outcome))}
      <section><h4>${t(ui.stack)}</h4><ul class="tags">${p.tech.map((x) => `<li>${x}</li>`).join('')}</ul></section>
      <section class="disc-bars"><h4>${lang === 'pt' ? 'Disciplinas' : 'Disciplines'}</h4>
        ${(['design', 'technology', 'pedagogy'] as const).map((k) => `<div class="bar"><span>${{ design: 'Design', technology: lang === 'pt' ? 'Tecnologia' : 'Technology', pedagogy: lang === 'pt' ? 'Pedagogia' : 'Pedagogy' }[k]}</span><i style="--w:${pct(p.disciplines[k])}"></i><b>${pct(p.disciplines[k])}</b></div>`).join('')}
      </section>`;
    this.wireGallery(p);
    this.el.querySelector<HTMLButtonElement>('.sheet-close')!.onclick = () => this.close();
  }

  // ---------- gallery ----------
  private images(p: Project) {
    return p.shots && p.shots.length ? p.shots : p.cover ? [p.cover] : [];
  }
  private galleryHTML(p: Project) {
    const imgs = this.images(p);
    const pt = getLang() === 'pt';
    if (!imgs.length) return `<div class="sheet-cover"><div class="cover-type" style="--accent:${p.accent}"><span>${p.title}</span></div></div>`;
    const alt = (i: number) => `${p.title} — ${pt ? 'tela' : 'screen'} ${i + 1} ${pt ? 'de' : 'of'} ${imgs.length}`;
    return `
      <div class="gal">
        <button type="button" class="gal-main${imgs[0].includes('-phone') ? ' phone' : ''}" aria-label="${pt ? 'Ampliar imagem' : 'Enlarge image'}">
          <img src="${imgs[0]}" alt="${alt(0)}" decoding="async">
          ${imgs.length > 1 ? `<span class="gal-count">1 / ${imgs.length}</span>` : ''}
        </button>
        ${imgs.length > 1 ? `<div class="gal-strip" role="list">${imgs.map((src, i) => `<button type="button" role="listitem" class="gal-th${i === 0 ? ' on' : ''}${src.includes('-phone') ? ' phone' : ''}" data-i="${i}" aria-label="${alt(i)}"><img src="${src}" alt="" loading="lazy" decoding="async"></button>`).join('')}</div>` : ''}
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
    img.onerror = () => { main.outerHTML = `<div class="sheet-cover"><div class="cover-type" style="--accent:${p.accent}"><span>${p.title}</span></div></div>`; };
    const show = (i: number) => {
      this.galIndex = (i + imgs.length) % imgs.length;
      img.src = imgs[this.galIndex];
      main.classList.toggle('phone', imgs[this.galIndex].includes('-phone'));
      const c = main.querySelector('.gal-count'); if (c) c.textContent = `${this.galIndex + 1} / ${imgs.length}`;
      this.el.querySelectorAll('.gal-th').forEach((b, k) => b.classList.toggle('on', k === this.galIndex));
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
