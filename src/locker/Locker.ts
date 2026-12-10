import { about, getLang, onLang, t, ui } from '../content/copy';
import { smooth, clamp01 } from '../console/Experience';
import { stickerHTML, type Placement } from './Stickers';
import ASSETS from './assets.json';

type Item = 'profile' | 'education' | 'career' | 'awards';
type Layer = { src: string; shadow?: string; x: number; y: number; w: number; h: number };
const L = (en: string, pt: string) => ({ en, pt });
const easeIO = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The rendered objects (scripts/locker-assets): position and size in the 880 × 1280 inside. */
const LAYERS = ASSETS.layers as Record<'interior' | 'books' | 'career' | 'medals', Layer>;
/** Which object opens which part of the CV; the order is the hit-test order (front first). */
const OBJECTS: [Item, keyof typeof LAYERS][] = [['awards', 'medals'], ['education', 'books'], ['career', 'career']];
/** The medals are drawn 35% larger than rendered (user, 2026-12-10), still hanging from the same point on the shelf. */
{
  const m = LAYERS.medals, K = 1.35, hx = m.x + m.w * 0.41;
  m.w = Math.round(m.w * K); m.h = Math.round(m.h * K); m.x = Math.round(hx - m.w * 0.41);
}
/** Knocks it takes to open the door. */
const KNOCKS = 4;

/** Which jobs each part of the career panel holds. */
const EXP_GROUPS: Record<'expEdu' | 'expAd' | 'expWood', string[]> = {
  expEdu: ['Escola Lourenço Castanho', 'HIFA Educação', 'Sejunta Tecnologia', 'Escola Móbile'],
  expAd: ['NEXT Propaganda', 'Salsanova'],
  expWood: ['Marcenaria Lecarmel'],
};
const jobs = (g: keyof typeof EXP_GROUPS) => about.experience.filter((e) => EXP_GROUPS[g].includes(e.org));

// Stickers on the outside of the door (880 × 1280) and on its inside.
const FRONT: Placement[] = [
  ['mit', 92, 86, 226, -5], ['python', 352, 70, 146, 6], ['ai', 532, 96, 134, 9], ['ps', 692, 78, 134, -6],
  ['disney', 104, 800, 276, -4], ['apple', 432, 808, 150, 6], ['arduino', 620, 784, 212, -4],
  ['espm', 620, 1112, 204, -3],
];
const BACK: Placement[] = [
  ['ai', 80, 130, 150, -6], ['python', 290, 120, 150, 5], ['mit', 486, 150, 280, 3],
  ['harvardx', 70, 360, 330, 4], ['csharp', 460, 350, 150, -7], ['ps', 650, 370, 150, 8],
  ['disney', 80, 580, 330, -4], ['apple', 456, 586, 160, 6], ['arduino', 640, 570, 200, -3],
  ['tinkercad', 170, 800, 150, 6], ['espm', 400, 812, 240, 2],
];

// ---------- knock sound: a short metallic clank, synthesised ----------
let ac: AudioContext | null = null;
function clank(big: boolean) {
  try {
    ac = ac || new AudioContext();
    if (ac.state === 'suspended') ac.resume();
    const t0 = ac.currentTime;
    const out = ac.createGain(); out.gain.value = big ? 0.42 : 0.28; out.connect(ac.destination);
    const o = ac.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(big ? 120 : 150, t0); o.frequency.exponentialRampToValueAtTime(48, t0 + 0.2);
    const og = ac.createGain(); og.gain.setValueAtTime(0.9, t0); og.gain.exponentialRampToValueAtTime(0.001, t0 + 0.28);
    o.connect(og).connect(out); o.start(t0); o.stop(t0 + 0.3);
    for (const [f, d, a] of [[310, 0.5, 0.22], [742, 0.36, 0.16], [1187, 0.28, 0.1], [1873, 0.2, 0.07], [2611, 0.14, 0.05]]) {
      const p = ac.createOscillator(); p.type = 'triangle'; p.frequency.value = f * (big ? 0.86 : 1) * (0.98 + Math.random() * 0.04);
      const g = ac.createGain(); g.gain.setValueAtTime(a, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d * (big ? 1.8 : 1));
      p.connect(g).connect(out); p.start(t0); p.stop(t0 + d * 2);
    }
    const n = ac.createBufferSource(); const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.06), ac.sampleRate); const ch = buf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / ch.length, 3);
    n.buffer = buf; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 0.8;
    n.connect(bp).connect(out); n.start(t0);
  } catch { /* no audio: fine */ }
}

/** Arc segments of the knock ring (r 52 in a 120 box), one per knock. */
const ringSeg = (i: number) => {
  const a0 = ((-90 + i * 90 + 6) * Math.PI) / 180, a1 = ((-90 + (i + 1) * 90 - 6) * Math.PI) / 180;
  const p = (a: number) => `${(60 + Math.cos(a) * 52).toFixed(2)} ${(60 + Math.sin(a) * 52).toFixed(2)}`;
  return `M${p(a0)} A52 52 0 0 1 ${p(a1)}`;
};

/**
 * The school locker, in a wall of lockers. Closed, it waits for knocks: four taps on the door, each a hit
 * (shake, sparks, a clank, a ring filling around the padlock); the fourth breaks the lock and the door swings
 * open, then the view moves in close. Inside, rendered objects open the CV: the poster and the chalk text
 * (about), the books (education), the tablet on the toolbox (career) and the medals (awards, languages).
 */
export class Locker {
  stage: HTMLElement;
  zoomEl!: HTMLElement;
  cab!: HTMLElement;
  door!: HTMLElement;
  inside!: HTMLElement;
  panel!: HTMLElement;
  modal!: HTMLElement;
  ring!: HTMLElement;
  fx!: HTMLElement;
  padlock!: HTMLElement;
  focused: Item | null = null;
  focusBtn: HTMLElement | null = null;
  hovered: Item | null = null;
  lightOn = true;
  hits = 0;
  unlocking = false;
  openedAt = 0;
  opened = false;
  scrollAtFocus = 0;
  sClosed = 0.5;
  sOpen = 0.7;
  openShift = 0;
  lastWiggle = 0;
  alpha = new Map<Item, { data: Uint8ClampedArray; w: number; h: number; l: Layer }>();

  constructor(public section: HTMLElement, public openProject: (slug: string) => void, public goWorks: () => void) {
    this.stage = section.querySelector('.lk-stage') as HTMLElement;
    this.build();
    this.loadAlpha();
    onLang(() => { const f = this.focused; this.build(); if (f) this.focus(f, null); });
    addEventListener('resize', () => this.layout());
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.focused) this.unfocus(); });
        const loop = () => { this.update(); requestAnimationFrame(loop); };
    loop();
  }

  build() {
    const isOpen = !!this.openedAt;
    this.stage.innerHTML = `
      <div class="lk-wall" aria-hidden="true"></div>
      <div class="lk-zoom">
        <div class="lk-cab">
          ${this.wallHTML()}
          <div class="lk-frame" aria-hidden="true"><i class="hinge h1"></i><i class="hinge h2"></i><i class="hinge h3"></i></div>
          <div class="lk-inside ${this.lightOn ? 'lit' : ''}">
            <img class="lk-bg" src="${LAYERS.interior.src}" alt="" width="880" height="1280" draggable="false">
            <button class="lk-hit lk-lamp" data-act="lamp" aria-label="${t(L('Toggle the locker light', 'Ligar/desligar a luz do armário'))}"></button>
            ${this.posterHTML()}
            ${this.whoHTML()}
            ${this.objectsHTML()}
            ${this.labelsHTML()}
            <div class="lk-shade" aria-hidden="true"></div>
          </div>
          <div class="lk-door" style="${isOpen ? 'transform: rotateY(108deg)' : ''}">
            <div class="door-face door-front">${this.doorFrontHTML()}</div>
            <div class="door-face door-back">${this.doorBackHTML()}</div>
          </div>
        </div>
      </div>
      <div class="lk-fx" aria-hidden="true"></div>
      <div class="lk-ring${isOpen ? ' gone' : ''}" aria-hidden="true">
        <svg viewBox="0 0 120 120">
          <circle class="rg-glow" cx="60" cy="60" r="52"/>
          ${[0, 1, 2, 3].map((i) => `<path class="rg-seg${i < this.hits ? ' on' : ''}" d="${ringSeg(i)}"/>`).join('')}
        </svg>
        <b class="rg-n">${KNOCKS - this.hits}</b>
      </div>
      <p class="lk-hint${isOpen ? ' gone' : ''}" aria-hidden="true"><i class="hint-tap"></i>${t(L('Knock on the door to open it', 'Bata na porta para abrir'))}</p>
      <div class="lk-flash" aria-hidden="true"></div>
      <button type="button" class="lk-band" tabindex="-1" aria-label="${t(ui.seeWorks)}"><span class="band-track" aria-hidden="true">${
        `<span>${t(ui.seeWorks)}<svg viewBox="0 0 16 16"><path d="M8 2v11M3 8l5 5 5-5"/></svg></span>`.repeat(12)}</span></button>
      <div class="lk-modal" hidden>
        <div class="lk-backdrop"></div>
        <div class="lk-panel" role="dialog" aria-modal="true" aria-labelledby="lk-panel-title"></div>
      </div>`;
    this.zoomEl = this.stage.querySelector('.lk-zoom') as HTMLElement;
    this.cab = this.stage.querySelector('.lk-cab') as HTMLElement;
    this.door = this.stage.querySelector('.lk-door') as HTMLElement;
    this.inside = this.stage.querySelector('.lk-inside') as HTMLElement;
    this.panel = this.stage.querySelector('.lk-panel') as HTMLElement;
    this.modal = this.stage.querySelector('.lk-modal') as HTMLElement;
    this.modal.querySelector<HTMLElement>('.lk-backdrop')!.onclick = () => this.unfocus();
    this.ring = this.stage.querySelector('.lk-ring') as HTMLElement;
    this.fx = this.stage.querySelector('.lk-fx') as HTMLElement;
    this.padlock = this.stage.querySelector('.padlock') as HTMLElement;
    if (isOpen) this.padlock.style.visibility = 'hidden';
    (this.stage.querySelector('.lk-band') as HTMLElement).onclick = () => this.goWorks();
    this.opened = false;
    this.stage.classList.toggle('ajar', isOpen);
    this.stage.querySelectorAll<HTMLElement>('[data-item]').forEach((b) => {
      b.tabIndex = -1;
      b.addEventListener('click', (e) => { e.stopPropagation(); this.toggle(b.dataset.item as Item, b); });
    });
    // the rendered objects: hit-test their pixels, so overlapping boxes pick the object under the finger
    this.inside.addEventListener('click', (e) => {
      if (!this.opened) return;
      const it = this.pick(e.clientX, e.clientY);
      if (it) { e.stopPropagation(); this.toggle(it, this.stage.querySelector<HTMLElement>(`.lk-obj[data-item="${it}"]`)); }
    });
    this.inside.addEventListener('pointermove', (e) => this.hover(this.opened ? this.pick(e.clientX, e.clientY) : null));
    this.inside.addEventListener('pointerleave', () => this.hover(null));
    this.stage.querySelector<HTMLElement>('[data-act="lamp"]')!.onclick = (e) => {
      e.stopPropagation();
      this.lightOn = !this.lightOn;
      this.inside.classList.toggle('lit', this.lightOn);
    };
    this.zoomEl.addEventListener('click', () => this.focused && this.unfocus());
    // knocking: tap (or Enter) on the closed door
    const front = this.stage.querySelector<HTMLElement>('.door-front')!;
    front.setAttribute('role', 'button');
    front.tabIndex = isOpen ? -1 : 0;
    front.setAttribute('aria-label', t(L(`Knock on the locker door (${KNOCKS} knocks open it)`, `Bater na porta do armário (${KNOCKS} batidas abrem)`)));
    front.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.knock(); });
    front.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.knock(); } });
    this.layout();
  }

  // ---------- inside ----------
  private posterHTML() {
    return `
    <button class="lk-hit lk-poster" data-item="profile" aria-label="${t(L('Poster: who is Leo', 'Pôster: quem é o Leo'))}">
      <span class="tape t1"></span><span class="tape t2"></span><span class="tape t3"></span><span class="tape t4"></span>
      <img src="/img/leo-poster.jpg" alt="${t(L('Pixel-art portrait of Leo', 'Retrato de Leo em pixel art'))}" width="720" height="788" draggable="false">
      <span class="poster-chalk" aria-hidden="true">Leo<svg viewBox="0 0 120 20"><path d="M3 12 q40 -8 110 -2"/></svg></span>
    </button>`;
  }
  /** "Quem é o Leo Maker?" in big chalk under the poster, with an arrow up to it. */
  private whoHTML() {
    return `
    <button class="lk-hit lk-who" data-item="profile" aria-label="${t(L('Who is Leo Maker? About me', 'Quem é o Leo Maker? Sobre mim'))}">
      <b class="who-title">${t(L('Who is<br>Leo Maker?', 'Quem é o<br>Leo Maker?'))}</b>
      <svg class="who-u" viewBox="0 0 400 24" aria-hidden="true"><path d="M6 16 q110 -14 220 -6 t170 -4"/></svg>
      <svg class="who-arrow" viewBox="0 0 60 80" aria-hidden="true"><path d="M30 76 C14 54 14 30 30 6 M30 6 l-12 12 M30 6 l10 14"/></svg>
    </button>`;
  }
  /** The rendered objects, as buttons the size of their layer (keyboard); pointer hits go through pick(). */
  private objectsHTML() {
    const label: Record<Item, string> = {
      profile: '',
      education: t(L('Books: education, certificates and licences', 'Livros: formação acadêmica, certificados e licenças')),
      career: t(L('Tablet and toolbox: career', 'Tablet e caixa de ferramentas: carreira')),
      awards: t(L('Medals and pins: awards and languages', 'Medalhas e broches: prêmios e idiomas')),
    };
    // drawn back to front: medals, toolbox and tablet, books
    return (['awards', 'career', 'education'] as Item[]).map((it) => {
      const l = LAYERS[OBJECTS.find((o) => o[0] === it)![1]];
      return `<button class="lk-hit lk-obj" data-item="${it}" aria-label="${label[it]}" style="left:${l.x}px;top:${l.y}px;width:${l.w}px;height:${l.h}px">
        ${l.shadow ? `<img class="obj-shadow" src="${l.shadow}" alt="" width="${l.w}" height="${l.h}" draggable="false">` : ''}<img class="obj-art" src="${l.src}" alt="" width="${l.w}" height="${l.h}" draggable="false"></button>`;
    }).join('');
  }
  /** Label-maker tape under each object, with a tap mark: what it opens, in big letters. */
  private labelsHTML() {
    const tape = (it: Item, cls: string, text: string) => `<button class="lk-hit dymo ${cls}" data-item="${it}" tabindex="-1" aria-hidden="true"><i class="tap"></i>${text}</button>`;
    return `
      ${tape('profile', 'd-poster', t(L('ABOUT ME', 'SOBRE MIM')))}
      ${tape('awards', 'd-awards', t(L('AWARDS & LANGUAGES', 'PRÊMIOS & IDIOMAS')))}
      ${tape('education', 'd-books', t(L('EDUCATION & CERTIFICATES', 'FORMAÇÃO & CERTIFICADOS')))}
      ${tape('career', 'd-career', t(L('CAREER', 'CARREIRA')))}
      <span class="lk-ping p-poster" aria-hidden="true"></span><span class="lk-ping p-awards" aria-hidden="true"></span>
      <span class="lk-ping p-books" aria-hidden="true"></span><span class="lk-ping p-career" aria-hidden="true"></span>`;
  }
  /** The wall: rows of plain lockers above, below and on both sides of mine. */
  private wallHTML() {
    const extras = ['★', '☺', 'A+', '♥', '⚡', '✿', '7', '?'];
    const colors = ['#f2c94c', '#7bd389', '#f6f1e6', '#ff8fab', '#31A8FF', '#c6ff1e', '#ffb15c', '#b9a7ff'];
    let html = '', n = 0;
    for (const r of [-1, 0, 1]) for (const k of [-3, -2, -1, 0, 1, 2, 3]) {
      if (r === 0 && k === 0) continue;
      n++;
      const stk = (n * 5) % 3 === 0
        ? `<span class="nb-stk${n % 2 ? ' round' : ''}" style="left:${200 + ((n * 137) % 420)}px;top:${380 + ((n * 211) % 520)}px;--r:${((n * 37) % 24) - 12}deg;background:${colors[n % colors.length]}">${extras[n % extras.length]}</span>`
        : '';
      html += `
      <div class="lk-nb" style="left:${k * 1000}px;top:${r * 1400}px;--tint:${(k * 7 + r * 5) % 11}deg;--dim:${r === 0 ? 0.92 : 0.84}" aria-hidden="true">
        <div class="nb-door">
          <span class="door-panel"></span>
          <span class="nb-plate">${String(r * 20 + 28 + k).padStart(2, '0')}</span>
          <span class="louvers top"><i></i><i></i><i></i></span>
          <span class="louvers"><i></i><i></i><i></i></span>
          <span class="latch"><i class="latch-bar"></i></span>
          ${stk}
        </div>
      </div>`;
    }
    return html;
  }

  // ---------- door ----------
  private titleHTML() {
    const lines = getLang() === 'pt' ? ['Prazer,', 'eu sou o', 'Leo Maker!'] : ['Hi there,', 'I’m', 'Leo Maker!'];
    let n = 0;
    const tile = (ch: string) => {
      if (ch === ' ') return '<span class="cut sp"></span>';
      const v = (n * 7 + (n % 3) * 5) % 8, r = ((n * 37) % 13) - 6, y = ((n * 53) % 9) - 4;
      n++;
      return `<span class="cut v${v}" style="--r:${r}deg;--y:${y}px">${ch}</span>`;
    };
    return `<h2 class="door-title" aria-label="${lines.join(' ')}">${lines.map((l, i) => `<span class="dt-line l${i}" aria-hidden="true">${[...l].map(tile).join('')}</span>`).join('')}</h2>`;
  }
  private doorFrontHTML() {
    return `
      <span class="door-panel" aria-hidden="true"></span>
      <span class="wear" aria-hidden="true"></span>
      ${this.titleHTML()}
      ${FRONT.map((p) => stickerHTML(p)).join('')}
      <span class="louvers" aria-hidden="true"><i></i><i></i><i></i></span>
      <span class="latch" aria-hidden="true"><i class="latch-bar"></i>
        <svg class="padlock" viewBox="0 0 90 130">
          <defs>
            <linearGradient id="pl-b" x1="0" x2="1"><stop offset="0" stop-color="#8a6420"/><stop offset=".35" stop-color="#f3d27a"/><stop offset=".6" stop-color="#c79a3a"/><stop offset="1" stop-color="#6e4e14"/></linearGradient>
            <linearGradient id="pl-s" x1="0" x2="1"><stop offset="0" stop-color="#6d737c"/><stop offset=".4" stop-color="#f4f6f8"/><stop offset="1" stop-color="#5c626b"/></linearGradient>
          </defs>
          <path class="shackle" d="M24 62 V34 a21 21 0 0 1 42 0 V62" fill="none" stroke="url(#pl-s)" stroke-width="10"/>
          <rect x="8" y="58" width="74" height="66" rx="10" fill="url(#pl-b)"/>
          <rect x="8" y="58" width="74" height="10" rx="5" fill="rgba(255,255,255,.25)"/>
          <circle cx="45" cy="88" r="7" fill="#3b2a0a"/><rect x="42.5" y="90" width="5" height="16" rx="2" fill="#3b2a0a"/>
        </svg>
      </span>
      <span class="dents" aria-hidden="true"></span>`;
  }
  private doorBackHTML() {
    return `
      <span class="door-panel" aria-hidden="true"></span>
      <span class="wear" aria-hidden="true"></span>
      ${BACK.map((p) => stickerHTML(p)).join('')}
      <span class="louvers" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>`;
  }

  // ---------- knocking ----------
  /** Centre of the padlock on screen, relative to the stage. */
  private lockPoint() {
    const s = this.stage.getBoundingClientRect(), r = this.padlock.getBoundingClientRect();
    return { x: r.left + r.width / 2 - s.left, y: r.top + r.height * 0.6 - s.top };
  }
  knock() {
    if (this.openedAt || this.unlocking) return;
    this.hits = Math.min(KNOCKS, this.hits + 1);
    const last = this.hits >= KNOCKS;
    clank(last);
    navigator.vibrate?.(last ? [30, 40, 60] : 25);
    this.ring.querySelectorAll('.rg-seg').forEach((s, i) => s.classList.toggle('on', i < this.hits));
    (this.ring.querySelector('.rg-n') as HTMLElement).textContent = String(KNOCKS - this.hits);
    this.ring.animate([{ transform: 'translate(-50%, -50%) scale(1.22)' }, { transform: 'translate(-50%, -50%) scale(1)' }], { duration: 420, easing: 'cubic-bezier(.2,1.6,.4,1)' });
    // a dent where it was hit
    const dents = this.stage.querySelector('.dents') as HTMLElement;
    dents.insertAdjacentHTML('beforeend', `<i style="left:${380 + Math.random() * 160}px;top:${560 + Math.random() * 160}px"></i>`);
    if (!reduced) {
      const k = 0.6 + this.hits * 0.25;
      this.door.animate([
        { transform: 'rotateY(0deg) translateZ(0)' }, { transform: `rotateY(${(3.2 * k).toFixed(2)}deg) translateZ(-10px)`, offset: 0.18 },
        { transform: `rotateY(${(-1.4 * k).toFixed(2)}deg) translateZ(3px)`, offset: 0.45 }, { transform: `rotateY(${(0.6 * k).toFixed(2)}deg)`, offset: 0.7 }, { transform: 'rotateY(0deg)' },
      ], { duration: 420, easing: 'linear' });
      const a = 7 * k;
      this.zoomEl.animate([
        { transform: 'translate(0,0)' }, { transform: `translate(${a}px, ${-a * 0.6}px)` }, { transform: `translate(${-a * 0.8}px, ${a * 0.5}px)` },
        { transform: `translate(${a * 0.4}px, ${a * 0.3}px)` }, { transform: 'translate(0,0)' },
      ], { duration: 300, easing: 'ease-out' });
      const flash = this.stage.querySelector('.lk-flash') as HTMLElement;
      flash.animate([{ opacity: last ? 0.5 : 0.22 }, { opacity: 0 }], { duration: last ? 420 : 200, easing: 'ease-out' });
      this.burst(last);
    }
    if (last) this.unlock();
  }
  /** Sparks from the lock, a shock ring, dust shaken off the top of the door. */
  private burst(big: boolean) {
    const { x, y } = this.lockPoint();
    const add = (cls: string, css: string) => { const e = document.createElement('i'); e.className = cls; e.style.cssText = css; this.fx.appendChild(e); return e; };
    const shock = add('shock', `left:${x}px;top:${y}px`);
    shock.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: `translate(-50%,-50%) scale(${big ? 4 : 2.4})`, opacity: 0 }], { duration: big ? 700 : 480, easing: 'cubic-bezier(.1,.7,.3,1)' }).onfinish = () => shock.remove();
    const n = big ? 34 : 14;
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2, d = (big ? 110 : 60) + Math.random() * (big ? 200 : 90);
      const col = ['#c6ff1e', '#ffffff', '#ffe27a'][i % 3];
      const sp = add('spark', `left:${x}px;top:${y}px;background:${col};box-shadow:0 0 8px ${col}`);
      const dx = Math.cos(ang) * d, dy = Math.sin(ang) * d;
      sp.animate([
        { transform: `translate(-50%,-50%) rotate(${ang}rad) scaleX(2.4)`, opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 40}px)) rotate(${ang}rad) scaleX(.3)`, opacity: 0 },
      ], { duration: 420 + Math.random() * 380, easing: 'cubic-bezier(.15,.7,.4,1)' }).onfinish = () => sp.remove();
    }
    const dr = this.door.getBoundingClientRect(), s = this.stage.getBoundingClientRect();
    for (let i = 0; i < (big ? 12 : 6); i++) {
      const px = dr.left - s.left + Math.random() * dr.width, py = dr.top - s.top + 4;
      const du = add('dust', `left:${px}px;top:${py}px;--sz:${4 + Math.random() * 7}px`);
      du.animate([{ transform: 'translate(0,0)', opacity: 0.9 }, { transform: `translate(${(Math.random() - 0.5) * 50}px, ${60 + Math.random() * 120}px)`, opacity: 0 }], { duration: 900 + Math.random() * 700, easing: 'ease-in' }).onfinish = () => du.remove();
    }
  }
  /** Fourth knock: the shackle pops, the padlock drops, the door swings open, then the view moves in. */
  private unlock() {
    this.unlocking = true;
    const shackle = this.padlock.querySelector('.shackle') as SVGElement;
    shackle.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-14px)' }], { duration: 160, fill: 'forwards', easing: 'ease-out' });
    this.padlock.animate([
      { transform: 'rotate(-4deg) translate(0,0)', opacity: 1 },
      { transform: 'rotate(-30deg) translate(-10px,-30px)', opacity: 1, offset: 0.2 },
      { transform: 'rotate(70deg) translate(40px, 900px)', opacity: 0 },
    ], { duration: reduced ? 1 : 1000, delay: 120, easing: 'cubic-bezier(.4,0,.8,.6)', fill: 'forwards' });
    this.ring.classList.add('gone');
    this.stage.querySelector('.lk-hint')?.classList.add('gone');
    setTimeout(() => {
      const end = 'rotateY(108deg)';
      this.door.animate([
        { transform: 'rotateY(0deg)' }, { transform: 'rotateY(124deg)', offset: 0.5 }, { transform: 'rotateY(101deg)', offset: 0.75 }, { transform: 'rotateY(110deg)', offset: 0.9 }, { transform: end },
      ], { duration: reduced ? 1 : 1300, easing: 'cubic-bezier(.3,.6,.3,1)' });
      this.door.style.transform = end;
      this.openedAt = performance.now();
      this.unlocking = false;
      this.stage.classList.add('ajar');
      (this.stage.querySelector('.door-front') as HTMLElement).tabIndex = -1;
      this.padlock.style.visibility = 'hidden';
    }, reduced ? 0 : 380);
  }

  // ---------- picking the rendered objects ----------
  private loadAlpha() {
    for (const [it, key] of OBJECTS) {
      const l = LAYERS[key];
      const im = new Image();
      im.onload = () => {
        const w = Math.round(l.w / 2), h = Math.round(l.h / 2);
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const g = c.getContext('2d', { willReadFrequently: true })!;
        g.drawImage(im, 0, 0, w, h);
        this.alpha.set(it, { data: g.getImageData(0, 0, w, h).data, w, h, l });
      };
      im.src = l.src;
    }
  }
  /** Which rendered object is under a screen point (alpha > threshold, shadows excluded). */
  private pick(cx: number, cy: number): Item | null {
    const r = this.inside.getBoundingClientRect();
    const x = ((cx - r.left) / r.width) * 880, y = ((cy - r.top) / r.height) * 1280;
    for (const [it] of OBJECTS) {
      const a = this.alpha.get(it);
      if (!a) continue;
      const u = Math.floor(((x - a.l.x) / a.l.w) * a.w), v = Math.floor(((y - a.l.y) / a.l.h) * a.h);
      if (u < 0 || v < 0 || u >= a.w || v >= a.h) continue;
      const i = (v * a.w + u) * 4;
      if (a.data[i + 3] > 60) return it;
    }
    return null;
  }
  private hover(it: Item | null) {
    if (it === this.hovered) return;
    this.hovered = it;
    this.inside.classList.toggle('pointing', !!it);
    this.stage.querySelectorAll<HTMLElement>('.lk-obj').forEach((b) => b.classList.toggle('hover', b.dataset.item === it));
  }

  // ---------- panel content ----------
  private panelHTML(item: Item) {
    const lang = getLang();
    const close = '';
    void lang;
    const h = (k: string, title: string) => `<p class="kicker">${k}</p><h3 id="lk-panel-title">${title}</h3>`;
    const timeline = (list: typeof about.experience) =>
      `<ol class="timeline">${list.map((e) => `<li><span class="when">${t(e.when)}</span><b>${e.org}</b><span class="role">${t(e.role)}</span><p>${t(e.text)}</p></li>`).join('')}</ol>`;
    switch (item) {
      case 'profile':
        return `${close}${h(t(L('Who is Leo Maker?', 'Quem é o Leo Maker?')), about.name)}
          <p class="lead">${t(about.title)}</p>
          <p class="fields">${t(about.fields)}</p>
          <p>${t(about.profile)}</p>
          <p class="here"><b>${t(L('I’m here to', 'Estou aqui para'))}</b> ${t(L('give teachers authorship over their technology, and students a reason to take things apart.', 'devolver ao professor a autoria da tecnologia, e dar ao estudante um motivo para desmontar as coisas.'))}</p>
          <p class="fields">${t(L('Research', 'Pesquisa'))}</p>
          <p>${t(about.research)}</p>
          <p class="fields">${t(L('Skills', 'Competências'))}</p>
          <ul class="chips">${[...about.skills.pedagogy, ...about.skills.technology, ...about.skills.design].map((x) => `<li>${typeof x === 'string' ? x : t(x)}</li>`).join('')}</ul>
          <dl class="kv"><div><dt>${t(L('Based in', 'Base'))}</dt><dd>${about.city}</dd></div>
          <div><dt>E-mail</dt><dd><a href="mailto:${about.email}">${about.email}</a></dd></div>
          <div><dt>LinkedIn</dt><dd><a href="${about.linkedin}" target="_blank" rel="noopener">Leonardo Melchior Correa ↗</a></dd></div></dl>
          <button type="button" class="btn-line" data-works>${t(L('See the work', 'Ver os trabalhos'))} ↓</button>`;
      case 'education':
        return `${close}${h(t(L('Education & certificates', 'Formação & certificados')), t(L('Always a student', 'Sempre estudante')))}
          <p class="fields">${t(L('Academic education', 'Formação acadêmica'))}</p>
          <ol class="timeline">${about.education.map((e) => `<li><span class="when">${t(e.when)}</span><b>${t(e.what)}</b><span class="role">${e.where}</span></li>`).join('')}</ol>
          <p class="fields" style="margin-top:18px">${t(L('Certificates & licences', 'Certificados e licenças'))}</p>
          <ul class="chips">${about.certs.map((c) => `<li>${c}</li>`).join('')}</ul>`;
      case 'career': {
        const group = (g: keyof typeof EXP_GROUPS, label: string) => `<p class="fields" style="margin-top:14px">${label}</p>${timeline(jobs(g))}`;
        return `${close}${h(t(L('Career', 'Carreira')), t(L('From furniture to classrooms', 'Da marcenaria à sala de aula')))}
          ${group('expEdu', t(L('Education', 'Educação')))}
          ${group('expAd', t(L('Advertising', 'Publicidade')))}
          ${group('expWood', t(L('Woodwork & interiors', 'Marcenaria & interiores')))}`;
      }
      case 'awards':
        return `${close}${h(t(L('Awards & languages', 'Prêmios & idiomas')), t(L('Recognition', 'Reconhecimento')))}
          <ol class="timeline">${about.awards.map((a) => `<li><span class="when">${a.y}</span><b>${t(a.what)}</b></li>`).join('')}</ol>
          <p class="fields" style="margin-top:18px">${t(L('Languages', 'Idiomas'))}</p>
          <ul class="langs">${about.languages.map((l) => `<li><b>${t(l.l)}</b><span>${t(l.v)}</span><i style="--w:${l.n * 100}%"></i></li>`).join('')}</ul>`;
    }
  }

  private toggle(item: Item, btn: HTMLElement | null) {
    if (!this.opened) return;
    this.focused === item ? this.unfocus() : this.focus(item, btn);
  }
  /** Opens the CV part as a pop-up over the locker; nothing behind it moves. */
  focus(item: Item, btn: HTMLElement | null) {
    const pt = getLang() === 'pt';
    this.focused = item;
    this.scrollAtFocus = scrollY;
    this.focusBtn = btn || this.focusBtn;
    this.panel.dataset.item = item;
    this.panel.innerHTML = `
      <button type="button" class="lk-close" aria-label="${pt ? 'Fechar' : 'Close'}">✕</button>
      <div class="lkp-body" data-lenis-prevent>${this.panelHTML(item)}</div>
      <div class="lkp-foot"><button type="button" class="lk-done">${pt ? 'Fechar' : 'Close'}</button></div>`;
    this.modal.hidden = false;
    this.panel.querySelectorAll<HTMLElement>('.lk-close, .lk-done').forEach((b) => (b.onclick = () => this.unfocus()));
    this.panel.querySelectorAll<HTMLElement>('[data-open]').forEach((b) => (b.onclick = () => this.openProject(b.dataset.open!)));
    this.panel.querySelector<HTMLElement>('[data-works]')?.addEventListener('click', () => { this.unfocus(); this.goWorks(); });
    this.stage.classList.add('focused');
    this.stage.querySelectorAll('[data-item]').forEach((b) => b.classList.toggle('on', (b as HTMLElement).dataset.item === item));
    (window as any).__lenis?.stop();
    requestAnimationFrame(() => this.panel.querySelector<HTMLElement>('.lk-close')?.focus({ preventScroll: true }));
  }
  unfocus() {
    if (!this.focused) return;
    this.focused = null;
    this.modal.hidden = true;
    this.stage.classList.remove('focused');
    this.stage.querySelectorAll('[data-item]').forEach((b) => b.classList.remove('on'));
    (window as any).__lenis?.start();
    this.focusBtn?.focus({ preventScroll: true });
    this.focusBtn = null;
  }

  /** Scales for the closed locker and for the close-up of the open one. */
  layout() {
    const w = innerWidth, h = innerHeight;
    const mobile = w < 760;
    if (mobile) {
      this.sClosed = Math.min((h * 0.7) / 1400, (w * 0.84) / 1000);
      this.sOpen = (w * 1.04) / 880; // the inside fills the width; the door swings off screen
      this.openShift = 0;
    } else {
      this.sClosed = Math.min((h * 0.8) / 1400, (w * 0.55) / 1000);
      // the inside fills the height; the open door stays in view on the right
      this.sOpen = Math.min((h * 1.02) / 1280, (w * 0.9) / 1330);
      this.openShift = -235 * this.sOpen;
    }
  }

  /** Scroll walks up to the wall of lockers; knocks open the door. Past it the page simply scrolls on (no zoom). */
  update() {
    const r = this.section.getBoundingClientRect();
    if (r.bottom < -100 || r.top > innerHeight + 100) return;
    const total = r.height - innerHeight;
    const q = clamp01(-r.top / Math.max(1, total));
    const now = performance.now();
    const approach = easeIO(smooth(0, 0.24, q));
    const zoom = this.openedAt ? easeIO(clamp01((now - this.openedAt - (reduced ? 0 : 420)) / (reduced ? 1 : 1300))) : 0;
    const mobile = innerWidth < 760;
    const k0 = mobile ? 0.78 : 0.6;
    const s = mix(this.sClosed * (k0 + (1 - k0) * approach), this.sOpen, zoom);
    const lift = -innerHeight * (mobile ? 0.05 : 0.035) * (1 - zoom);
    this.cab.style.transform = `translate(-50%, -50%) translate(${(this.openShift * zoom).toFixed(1)}px, ${lift.toFixed(1)}px) scale(${s.toFixed(4)})`;
    this.stage.style.setProperty('--zoom', zoom.toFixed(3));
    // the knock ring follows the padlock
    if (!this.openedAt) {
      const p = this.lockPoint();
      this.ring.style.left = `${p.x.toFixed(1)}px`;
      this.ring.style.top = `${p.y.toFixed(1)}px`;
      this.ring.style.opacity = String(easeOut(smooth(0.02, 0.2, q)));
      // an idle nudge every few seconds until the first knock
      if (!this.hits && !reduced && approach > 0.9 && now - this.lastWiggle > 3600) {
        this.lastWiggle = now;
        this.door.animate([{ transform: 'rotateY(0)' }, { transform: 'rotateY(1.6deg)', offset: 0.25 }, { transform: 'rotateY(-0.8deg)', offset: 0.55 }, { transform: 'rotateY(0)' }], { duration: 500, delay: 200 });
      }
    }
    // the items are tappable once the close-up is on screen
    const isOpen = zoom > 0.92;
    if (isOpen !== this.opened) {
      this.opened = isOpen;
      this.stage.classList.toggle('open', isOpen);
      (this.stage.querySelector('.lk-band') as HTMLElement).tabIndex = isOpen ? 0 : -1;
      this.stage.querySelectorAll<HTMLElement>('.lk-inside [data-item]:not(.dymo)').forEach((b) => (b.tabIndex = isOpen ? 0 : -1));
      if (!isOpen && this.focused) this.unfocus();
      if (!isOpen) this.hover(null);
    }
  }
}
