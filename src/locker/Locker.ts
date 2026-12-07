import { about, getLang, onLang, t } from '../content/copy';
import { smooth, clamp01 } from '../console/Experience';
import { stickerHTML, type Placement } from './Stickers';

type Item = 'profile' | 'education' | 'career' | 'awards';
const L = (en: string, pt: string) => ({ en, pt });
const easeIO = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** Which jobs each object on the shelf holds. */
const EXP_GROUPS: Record<'expEdu' | 'expAd' | 'expWood', string[]> = {
  expEdu: ['Escola Lourenço Castanho', 'HIFA Educação', 'Sejunta Tecnologia', 'Escola Móbile'],
  expAd: ['NEXT Propaganda', 'Salsanova'],
  expWood: ['Marcenaria Lecarmel'],
};
const jobs = (g: keyof typeof EXP_GROUPS) => about.experience.filter((e) => EXP_GROUPS[g].includes(e.org));

// Stickers on the outside of the door (880 × 1280) and on its inside.
const FRONT: Placement[] = [
  ['mit', 96, 92, 196, -5], ['python', 330, 66, 138, 6], ['ai', 510, 96, 126, 9], ['classroom', 664, 84, 162, -4],
  ['ps', 104, 800, 126, -8], ['disney', 258, 812, 196, 4], ['harvardx', 482, 784, 124, -6], ['csharp', 640, 796, 128, 7],
  ['tinkercad', 332, 980, 118, -5], ['apple', 108, 990, 134, 5], ['arduino', 600, 982, 168, -4],
  ['woodwork', 690, 1118, 130, 10], ['espm', 98, 1168, 168, -3],
];
const BACK: Placement[] = [
  ['ai', 70, 150, 150, -6], ['python', 270, 140, 150, 5], ['mit', 470, 170, 220, 3], ['ps', 700, 150, 140, 8],
  ['harvardx', 80, 370, 150, 4], ['disney', 270, 390, 250, -4], ['csharp', 560, 370, 150, -7], ['classroom', 700, 390, 160, 5],
  ['apple', 70, 600, 160, -5], ['tinkercad', 280, 610, 150, 6], ['arduino', 470, 600, 200, -3], ['woodwork', 700, 600, 150, 8],
  ['espm', 300, 820, 220, 2],
];

/**
 * The school locker: closed, covered in stickers, with the title on the door.
 * Scrolling opens it and moves in close; every object inside opens part of the CV.
 */
export class Locker {
  stage: HTMLElement;
  zoomEl!: HTMLElement;
  cab!: HTMLElement;
  door!: HTMLElement;
  panel!: HTMLElement;
  focused: Item | null = null;
  focusBtn: HTMLElement | null = null;
  lightOn = true;
  q = 0;
  opened = false;
  openMax = 0;
  scrollAtFocus = 0;
  sClosed = 0.5;
  sOpen = 0.7;
  openShift = 0;

  constructor(public section: HTMLElement, public openProject: (slug: string) => void, public goWorks: () => void) {
    this.stage = section.querySelector('.lk-stage') as HTMLElement;
    this.build();
    onLang(() => { const f = this.focused; this.build(); if (f) this.focus(f, null); });
    addEventListener('resize', () => this.layout());
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.focused) this.unfocus(); });
    addEventListener('scroll', () => { if (this.focused && Math.abs(scrollY - this.scrollAtFocus) > 60) this.unfocus(); }, { passive: true });
    const loop = () => { this.update(); requestAnimationFrame(loop); };
    loop();
  }

  build() {
    this.stage.innerHTML = `
      <div class="lk-wall" aria-hidden="true"></div>
      <div class="lk-zoom">
        <div class="lk-cab">
          ${this.rowHTML()}
          <div class="lk-floorshadow" aria-hidden="true"></div>
          <div class="lk-frame" aria-hidden="true"><i class="hinge h1"></i><i class="hinge h2"></i><i class="hinge h3"></i></div>
          <div class="lk-inside ${this.lightOn ? 'lit' : ''}">
            <div class="in-back" aria-hidden="true"></div>
            <div class="in-side l" aria-hidden="true"></div><div class="in-side r" aria-hidden="true"></div>
            <div class="in-top" aria-hidden="true"></div><div class="in-bottom" aria-hidden="true"></div>
            <button class="lk-hit lk-lamp" data-act="lamp" aria-label="${t(L('Toggle the locker light', 'Ligar/desligar a luz do armário'))}"><span class="lamp-bar"></span></button>
            <div class="lk-glow" aria-hidden="true"></div>
            ${this.posterHTML()}
            ${this.whoHTML()}
            ${this.medalsHTML()}
            ${this.booksHTML()}
            ${this.careerHTML()}
            <div class="lk-shade" aria-hidden="true"></div>
          </div>
          <div class="lk-door">
            <div class="door-face door-front">${this.doorFrontHTML()}</div>
            <div class="door-face door-back">${this.doorBackHTML()}</div>
          </div>
        </div>
      </div>
      <p class="lk-hint" aria-hidden="true">${t(L('Scroll, or tap the door', 'Role ou toque na porta'))}</p>
      <div class="lk-panel" role="dialog" aria-modal="false" aria-labelledby="lk-panel-title" hidden></div>`;
    this.zoomEl = this.stage.querySelector('.lk-zoom') as HTMLElement;
    this.cab = this.stage.querySelector('.lk-cab') as HTMLElement;
    this.door = this.stage.querySelector('.lk-door') as HTMLElement;
    this.panel = this.stage.querySelector('.lk-panel') as HTMLElement;
    this.stage.querySelectorAll<HTMLElement>('[data-item]').forEach((b) => {
      b.tabIndex = this.opened ? 0 : -1;
      b.addEventListener('click', (e) => { e.stopPropagation(); this.focused === b.dataset.item ? this.unfocus() : this.focus(b.dataset.item as Item, b); });
    });
    this.stage.querySelector<HTMLElement>('[data-act="lamp"]')!.onclick = (e) => {
      e.stopPropagation();
      this.lightOn = !this.lightOn;
      this.stage.querySelector('.lk-inside')!.classList.toggle('lit', this.lightOn);
    };
    this.zoomEl.addEventListener('click', () => this.focused && this.unfocus());
    // tapping the closed door opens it (scrolls to the open close-up)
    const front = this.stage.querySelector<HTMLElement>('.door-front')!;
    front.setAttribute('role', 'button');
    front.tabIndex = 0;
    front.setAttribute('aria-label', t(L('Open the locker', 'Abrir o armário')));
    const openIt = (e: Event) => { e.stopPropagation(); if (!this.opened) this.scrollToOpen(); };
    front.addEventListener('click', openIt);
    front.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openIt(e); } });
    this.layout();
  }

  // ---------- inside ----------
  private posterHTML() {
    return `
    <button class="lk-hit lk-poster" data-item="profile" aria-label="${t(L('Poster: who is Leo', 'Pôster: quem é o Leo'))}">
      <span class="tape t1"></span><span class="tape t2"></span><span class="tape t3"></span><span class="tape t4"></span>
      <img src="/img/leo-avatar.png" alt="${t(L('Pixel-art avatar of Leo', 'Avatar de Leo em pixel art'))}" width="560" height="560" draggable="false">
      <svg class="chalk-doodle" viewBox="0 0 380 470" aria-hidden="true">
        <ellipse cx="190" cy="34" rx="92" ry="17"/>
        <path d="M70 70 l7 -15 l5 15 l15 4 l-15 5 l-5 15 l-5 -15 l-15 -5z"/>
        <path d="M312 58 l5 -10 l4 10 l10 3 l-10 4 l-4 10 l-4 -10 l-10 -4z"/>
      </svg>
      <span class="poster-lvl">LV. 99 · ${t(L('MAKER EDUCATOR', 'EDUCADOR MAKER'))}</span>
    </button>`;
  }
  private whoHTML() {
    return `
    <button class="lk-hit lk-who" data-item="profile" aria-label="${t(L('Who is Leo?', 'Quem é o Leo?'))}">
      <b class="who-h">${t(L('Who is Leo?', 'Quem é o Leo?'))}</b>
      <svg class="who-u" viewBox="0 0 340 22" aria-hidden="true"><path d="M4 14 q80 -12 170 -4 t162 -2"/></svg>
      <span class="who-p">${t(L('Teacher, designer and maker in São Paulo. I build the tools my students learn with.', 'Professor, designer e maker em São Paulo. Construo as ferramentas com que meus estudantes aprendem.'))}</span>
      <span class="who-p"><em>${t(L('I’m here to', 'Estou aqui para'))}</em> ${t(L('give teachers authorship over their technology, and students a reason to take things apart.', 'devolver ao professor a autoria da tecnologia, e dar ao estudante um motivo para desmontar as coisas.'))}</span>
    </button>`;
  }
  private medalsHTML() {
    const medal = (cx: number, top: string, mid: string, bot: string, metal: 'gold' | 'silver', ribbon: [string, string], rot: number) => `
      <g transform="rotate(${rot} ${cx} 0)">
        <path d="M${cx - 24} 0 L${cx - 8} 118 L${cx + 8} 118 L${cx + 24} 0Z" fill="${ribbon[0]}"/>
        <path d="M${cx - 8} 0 L${cx - 2} 118 L${cx + 2} 118 L${cx + 8} 0Z" fill="${ribbon[1]}"/>
        <rect x="${cx - 12}" y="112" width="24" height="12" rx="3" fill="url(#m-${metal}-r)"/>
        <circle cx="${cx}" cy="170" r="46" fill="url(#m-${metal})"/>
        <circle cx="${cx}" cy="170" r="36" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="2"/>
        <circle cx="${cx}" cy="170" r="39" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="1.5"/>
        <text x="${cx}" y="157" text-anchor="middle" font-size="10" font-weight="800" letter-spacing="1.5" fill="rgba(60,40,10,.75)">${top}</text>
        <text x="${cx}" y="182" text-anchor="middle" font-size="25" font-weight="800" fill="rgba(60,40,10,.85)">${mid}</text>
        <text x="${cx}" y="198" text-anchor="middle" font-size="9" font-weight="800" letter-spacing="1.4" fill="rgba(60,40,10,.7)">${bot}</text>
      </g>`;
    const pin = (x: number, y: number, code: string, lvl: string, c1: string, c2: string) => `
      <g transform="translate(${x} ${y})">
        <ellipse cx="2" cy="5" rx="30" ry="30" fill="rgba(0,0,0,.28)"/>
        <circle r="30" fill="url(#pin-rim)"/><circle r="25" fill="${c1}"/>
        <path d="M-25 0 a25 25 0 0 0 50 0z" fill="${c2}"/>
        <text y="2" text-anchor="middle" font-size="17" font-weight="900" fill="#fff" letter-spacing=".5">${code}</text>
        <text y="16" text-anchor="middle" font-size="7.5" font-weight="800" fill="#fff" letter-spacing=".8" opacity=".95">${lvl}</text>
        <ellipse cx="-9" cy="-13" rx="10" ry="5" fill="#fff" opacity=".35" transform="rotate(-25)"/>
      </g>`;
    return `
    <svg class="lk-defs" width="0" height="0" aria-hidden="true"><defs>
      <radialGradient id="m-gold" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff3b8"/><stop offset=".35" stop-color="#e6c25a"/><stop offset=".8" stop-color="#b08a2a"/><stop offset="1" stop-color="#7d5f17"/></radialGradient>
      <linearGradient id="m-gold-r"><stop offset="0" stop-color="#8a6a1e"/><stop offset=".5" stop-color="#f1d679"/><stop offset="1" stop-color="#8a6a1e"/></linearGradient>
      <radialGradient id="m-silver" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#d4d8de"/><stop offset=".8" stop-color="#9aa1ab"/><stop offset="1" stop-color="#6e7580"/></radialGradient>
      <linearGradient id="m-silver-r"><stop offset="0" stop-color="#6e7580"/><stop offset=".5" stop-color="#eef1f4"/><stop offset="1" stop-color="#6e7580"/></linearGradient>
      <linearGradient id="pin-rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6d0"/><stop offset=".5" stop-color="#c9a547"/><stop offset="1" stop-color="#7d5f17"/></linearGradient>
      <linearGradient id="felt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3f8f"/><stop offset="1" stop-color="#3f2a68"/></linearGradient>
    </defs></svg>
    <span class="lk-hook" aria-hidden="true"></span>
    <button class="lk-hit lk-medals" data-item="awards" aria-label="${t(L('Medals and pins: awards and languages', 'Medalhas e broches: prêmios e idiomas'))}">
      <svg viewBox="0 0 240 250" aria-hidden="true">
        ${medal(70, 'CASACOR', '3º', '2013', 'gold', ['#1d4b8c', '#c6ff1e'], 4)}
        ${medal(166, 'DISNEY', 'WDI', '2015', 'silver', ['#0E2A6B', '#e9eefc'], -5)}
        <g transform="translate(0 0) scale(.62)">
          ${pin(112, 96, 'PT', t(L('NATIVE', 'NATIVO')), '#1f8a4c', '#f2c230')}
          ${pin(268, 104, 'EN', 'C2', '#22407a', '#c8283b')}
          ${pin(190, 170, 'ES', 'B1+', '#c8283b', '#f2c230')}
        </g>
      </svg>
    </button>
    <span class="chalk-label cl-awards" aria-hidden="true">${t(L('awards & languages', 'prêmios & idiomas'))}</span>`;
  }
  /** Education, certificates and licences: one stack of books under the poster. */
  private booksHTML() {
    const certs: [string, string, string][] = [
      ['CAMBRIDGE · C2', '#1d4b8c', '#f2e9d0'], ['APPLE TEACHER', '#f2f2f4', '#2a2a2e'], ['MIT · DESIGN & MFG', '#A31F34', '#fff'],
      ['IDEO · DESIGN THINKING', '#2a2a2e', '#c6ff1e'], ['HARVARDX · GAMIFICATION', '#7a1424', '#f2e9d0'], ['MIT · DATA SCIENCE', '#d9b44a', '#3a2a0a'], ['CEDAC · MECÂNICA', '#14837a', '#fff'],
    ];
    return `
    <span class="chalk-label cl-books" aria-hidden="true">${t(L('education & certificates', 'formação & certificados'))} ↓</span>
    <button class="lk-hit lk-books" data-item="education" aria-label="${t(L('Books: education, certificates and licences', 'Livros: formação acadêmica, certificados e licenças'))}">
      <span class="book bk1"><i>${t(L('PEDAGOGY', 'PEDAGOGIA'))}</i></span>
      <span class="book bk2"><i>${t(L('GRAPHIC DESIGN', 'DESIGN GRÁFICO'))}</i></span>
      <span class="book bk3"><i>MIAMI UNIVERSITY</i></span>
      <span class="bookend"></span>
      <span class="certs">${certs.map(([n, bg, fg], i) => `<span class="cert" style="--bg:${bg};--fg:${fg};--i:${i}">${n}</span>`).join('')}</span>
      <svg class="cap" viewBox="0 0 160 90" aria-hidden="true">
        <path d="M44 40 v26 q36 18 72 0 v-26z" fill="#1d1a24"/><path d="M80 10 l76 26 l-76 26 l-76 -26z" fill="#2a2633"/><path d="M80 14 l66 22 l-66 22 l-66 -22z" fill="#36313f"/>
        <path d="M130 40 v30" stroke="#c6ff1e" stroke-width="3"/><circle cx="130" cy="74" r="5" fill="#c6ff1e"/><circle cx="80" cy="36" r="4" fill="#1d1a24"/>
      </svg>
    </button>`;
  }
  /** Career: the iPad, the headphones and the toolbox open the whole work history. */
  private careerHTML() {
    return `
    <span class="chalk-label cl-career" aria-hidden="true">${t(L('career', 'carreira'))} ↓</span>
    <button class="lk-hit lk-career" data-item="career" aria-label="${t(L('iPad, headphones and toolbox: career', 'iPad, fone de ouvido e caixa de ferramentas: carreira'))}">
      <span class="lk-ipad">
        <span class="ipad-screen">
          <span class="ip-bar"><i>9:41</i><i>LM-OS</i></span>
          <span class="ip-k">${t(L('Career', 'Carreira'))}</span>
          ${about.experience.slice(0, 5).map((e) => `<span class="ip-row"><i>${t(e.when).match(/\d{4}/)?.[0] ?? ''}</i>${e.org}</span>`).join('')}
          <span class="ip-dock"><i></i><i></i><i></i><i></i></span>
        </span>
        <span class="ipad-cam"></span>
      </span>
      <svg class="lk-phones" viewBox="0 0 260 170" aria-hidden="true">
        <defs>
          <linearGradient id="hp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f2fa"/><stop offset="1" stop-color="#a59dc6"/></linearGradient>
          <radialGradient id="cushion" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#5b5470"/><stop offset="1" stop-color="#221e2c"/></radialGradient>
        </defs>
        <path d="M40 112 C40 30 220 30 220 112" fill="none" stroke="url(#hp)" stroke-width="16" stroke-linecap="round"/>
        <path d="M48 104 C52 44 208 44 212 104" fill="none" stroke="#5b5470" stroke-width="5"/>
        <path d="M58 70 C80 44 120 38 150 40" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="3" stroke-linecap="round"/>
        <rect x="16" y="92" width="54" height="68" rx="22" fill="#e9e6f2"/><rect x="24" y="98" width="40" height="56" rx="17" fill="url(#cushion)"/><rect x="16" y="120" width="54" height="5" fill="#c6ff1e" opacity=".85"/>
        <rect x="190" y="92" width="54" height="68" rx="22" fill="#e9e6f2"/><rect x="196" y="98" width="40" height="56" rx="17" fill="url(#cushion)"/><rect x="190" y="120" width="54" height="5" fill="#c6ff1e" opacity=".85"/>
      </svg>
      <svg class="lk-toolbox" viewBox="0 0 320 190" aria-hidden="true">
        <defs>
          <linearGradient id="tb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f06a46"/><stop offset=".5" stop-color="#d9482a"/><stop offset="1" stop-color="#9e2f1a"/></linearGradient>
          <linearGradient id="tbl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8a62"/><stop offset="1" stop-color="#d04324"/></linearGradient>
          <linearGradient id="steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3f5f7"/><stop offset=".5" stop-color="#9aa1ab"/><stop offset="1" stop-color="#5d636d"/></linearGradient>
        </defs>
        <ellipse cx="160" cy="184" rx="150" ry="7" fill="rgba(0,0,0,.4)"/>
        <path d="M112 44 v-24 q0 -8 8 -8 h80 q8 0 8 8 v24" fill="none" stroke="url(#steel)" stroke-width="11"/>
        <rect x="104" y="36" width="16" height="14" rx="3" fill="#2a2a2e"/><rect x="200" y="36" width="16" height="14" rx="3" fill="#2a2a2e"/>
        <rect x="8" y="46" width="304" height="134" rx="8" fill="url(#tb)"/>
        <path d="M8 54 q0 -8 8 -8 h288 q8 0 8 8 v28 h-304z" fill="url(#tbl)"/>
        <path d="M8 82 h304" stroke="#7c2312" stroke-width="3"/><path d="M8 85 h304" stroke="rgba(255,255,255,.18)" stroke-width="1.5"/>
        <rect x="40" y="74" width="34" height="22" rx="3" fill="url(#steel)"/><rect x="246" y="74" width="34" height="22" rx="3" fill="url(#steel)"/>
        <rect x="122" y="116" width="76" height="30" rx="3" fill="#f2efe6"/><text x="160" y="136" text-anchor="middle" font-size="12" font-weight="800" letter-spacing="1.5" fill="#7c2312">MAKE</text>
        <path d="M30 60 h120" stroke="rgba(255,255,255,.35)" stroke-width="3" stroke-linecap="round"/>
      </svg>
    </button>`;
  }
  /** Neighbouring lockers in the corridor: plain doors with a little wear. */
  private rowHTML() {
    const tag = (k: number) => {
      const extras = [
        '<span class="nb-stk" style="left:520px;top:420px;--r:8deg;background:#f2c94c">★</span>',
        '<span class="nb-stk round" style="left:200px;top:300px;--r:-10deg;background:#7bd389">☺</span>',
        '<span class="nb-stk" style="left:600px;top:760px;--r:-6deg;background:#f6f1e6;color:#5b3f93">A+</span>',
        '',
        '<span class="nb-stk round" style="left:420px;top:540px;--r:12deg;background:#ff8fab">♥</span>',
        '<span class="nb-stk" style="left:260px;top:880px;--r:4deg;background:#31A8FF">⚡</span>',
      ];
      return extras[(k + 3 + (k > 0 ? -1 : 0)) % extras.length];
    };
    return [-3, -2, -1, 1, 2, 3].map((k) => `
      <div class="lk-nb" style="left:${k * 1000}px;--tint:${(k * 7) % 11}deg" aria-hidden="true">
        <div class="nb-door">
          <span class="door-panel"></span>
          <span class="nb-plate">${String(8 + k).padStart(2, '0')}</span>
          <span class="louvers top"><i></i><i></i><i></i></span>
          <span class="louvers"><i></i><i></i><i></i></span>
          <span class="latch"><i class="latch-bar"></i></span>
          ${tag(k)}
        </div>
      </div>`).join('');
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
      ${FRONT.map((p) => stickerHTML(p, 'f')).join('')}
      <span class="louvers" aria-hidden="true"><i></i><i></i><i></i></span>
      <span class="latch" aria-hidden="true"><i class="latch-bar"></i>
        <svg class="padlock" viewBox="0 0 90 130">
          <defs>
            <linearGradient id="pl-b" x1="0" x2="1"><stop offset="0" stop-color="#8a6420"/><stop offset=".35" stop-color="#f3d27a"/><stop offset=".6" stop-color="#c79a3a"/><stop offset="1" stop-color="#6e4e14"/></linearGradient>
            <linearGradient id="pl-s" x1="0" x2="1"><stop offset="0" stop-color="#6d737c"/><stop offset=".4" stop-color="#f4f6f8"/><stop offset="1" stop-color="#5c626b"/></linearGradient>
          </defs>
          <path d="M24 62 V34 a21 21 0 0 1 42 0 V62" fill="none" stroke="url(#pl-s)" stroke-width="10"/>
          <rect x="8" y="58" width="74" height="66" rx="10" fill="url(#pl-b)"/>
          <rect x="8" y="58" width="74" height="10" rx="5" fill="rgba(255,255,255,.25)"/>
          <circle cx="45" cy="88" r="7" fill="#3b2a0a"/><rect x="42.5" y="90" width="5" height="16" rx="2" fill="#3b2a0a"/>
        </svg>
      </span>
      <span class="vent-shadow" aria-hidden="true"></span>`;
  }
  private doorBackHTML() {
    return `
      <span class="door-panel" aria-hidden="true"></span>
      <span class="wear" aria-hidden="true"></span>
      ${BACK.map((p) => stickerHTML(p, 'b')).join('')}
      <span class="louvers" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>`;
  }

  // ---------- panel content ----------
  private panelHTML(item: Item) {
    const lang = getLang();
    const close = `<button type="button" class="lk-close" aria-label="${lang === 'pt' ? 'Fechar' : 'Close'}">✕</button>`;
    const h = (k: string, title: string) => `<p class="kicker">${k}</p><h3 id="lk-panel-title">${title}</h3>`;
    const timeline = (list: typeof about.experience) =>
      `<ol class="timeline">${list.map((e) => `<li><span class="when">${t(e.when)}</span><b>${e.org}</b><span class="role">${t(e.role)}</span><p>${t(e.text)}</p></li>`).join('')}</ol>`;
    switch (item) {
      case 'profile':
        return `${close}${h(t(L('Who is Leo?', 'Quem é o Leo?')), about.name)}
          <p class="lead">${t(about.title)}</p>
          <p class="fields">${t(about.fields)}</p>
          <p>${t(about.profile)}</p>
          <p><b>${t(L('I’m here to', 'Estou aqui para'))}</b> ${t(L('give teachers authorship over their technology, and students a reason to take things apart.', 'devolver ao professor a autoria da tecnologia, e dar ao estudante um motivo para desmontar as coisas.'))}</p>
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

  focus(item: Item, btn: HTMLElement | null) {
    this.focused = item;
    this.scrollAtFocus = scrollY;
    this.focusBtn = btn || this.focusBtn;
    this.panel.hidden = false;
    this.panel.innerHTML = this.panelHTML(item);
    this.panel.querySelector<HTMLElement>('.lk-close')!.onclick = () => this.unfocus();
    this.panel.querySelectorAll<HTMLElement>('[data-open]').forEach((b) => (b.onclick = () => this.openProject(b.dataset.open!)));
    this.panel.querySelector<HTMLElement>('[data-works]')?.addEventListener('click', () => { this.unfocus(); this.goWorks(); });
    this.stage.classList.add('focused');
    this.stage.querySelectorAll('[data-item]').forEach((b) => b.classList.toggle('on', (b as HTMLElement).dataset.item === item));
    // zoom toward the object, leaving room for the panel
    const target = this.focusBtn;
    if (target) {
      this.zoomEl.style.transform = '';
      const zr = this.zoomEl.getBoundingClientRect();
      const r = target.getBoundingClientRect();
      const cx = r.left + r.width / 2 - zr.left, cy = r.top + r.height / 2 - zr.top;
      const mobile = innerWidth < 760;
      const Z = Math.min(1.8, Math.max(1.1, (innerHeight * (mobile ? 0.3 : 0.46)) / Math.max(60, r.height)));
      const tx = (mobile ? innerWidth * 0.5 : innerWidth * 0.32) - (zr.left + cx);
      const ty = (mobile ? innerHeight * 0.24 : innerHeight * 0.5) - (zr.top + cy);
      this.zoomEl.style.transformOrigin = `${cx}px ${cy}px`;
      this.zoomEl.style.transform = `translate(${tx}px, ${ty}px) scale(${Z})`;
    }
    requestAnimationFrame(() => this.panel.querySelector<HTMLElement>('.lk-close')?.focus({ preventScroll: true }));
  }
  unfocus() {
    this.focused = null;
    this.panel.hidden = true;
    this.stage.classList.remove('focused');
    this.zoomEl.style.transform = '';
    this.stage.querySelectorAll('[data-item]').forEach((b) => b.classList.remove('on'));
    this.focusBtn?.focus({ preventScroll: true });
    this.focusBtn = null;
  }

  scrollToOpen() {
    const r = this.section.getBoundingClientRect();
    const y = r.top + scrollY + (r.height - innerHeight) * 0.42;
    const lenis = (window as any).__lenis;
    if (lenis) lenis.scrollTo(y, { duration: 1.6 });
    else scrollTo({ top: y, behavior: 'smooth' });
  }

  /** Scales for the closed locker and for the close-up of the open one. */
  layout() {
    const w = innerWidth, h = innerHeight;
    const mobile = w < 760;
    if (mobile) {
      this.sClosed = Math.min((h * 0.78) / 1400, (w * 0.88) / 1000);
      this.sOpen = (w * 1.04) / 880; // the inside fills the width; the door swings off screen
      this.openShift = 0;
    } else {
      this.sClosed = Math.min((h * 0.86) / 1400, (w * 0.55) / 1000);
      // the inside fills the height; the open door stays in view on the right
      this.sOpen = Math.min((h * 1.02) / 1280, (w * 0.9) / 1330);
      this.openShift = -235 * this.sOpen;
    }
  }

  /** Scroll choreography: closed → opens and moves in close → explore → closes → into the dark. */
  update() {
    const r = this.section.getBoundingClientRect();
    const total = r.height - innerHeight;
    const q = clamp01(-r.top / Math.max(1, total));
    if (r.bottom < -100 || r.top > innerHeight + 100) return;
    this.q = q;
    // the corridor first (a row of lockers), then in on mine, then it opens and moves in close
    const approach = easeIO(smooth(0, 0.11, q));
    // once open, the door stays open (no closing on the way out or back up)
    this.openMax = Math.max(this.openMax, smooth(0.14, 0.3, q));
    const open = this.openMax;
    const zoom = easeIO(smooth(0.15, 0.34, q) * (1 - smooth(0.78, 0.9, q)));
    const dive = smooth(0.9, 1, q);
    this.door.style.transform = `rotateY(${(easeIO(open) * 108).toFixed(2)}deg)`;
    const k0 = innerWidth < 760 ? 0.78 : 0.6;
    const s = mix(this.sClosed * (k0 + (1 - k0) * approach), this.sOpen, zoom) * (1 + dive * 0.9);
    // closed, it stands on the floor line (8vh tall); open, it is centred
    const floorY = (innerHeight * 0.935 - (innerHeight * 0.5 + 700 * s)) * (1 - zoom) * (1 - dive);
    this.cab.style.transform = `translate(-50%, -50%) translate(${(this.openShift * zoom).toFixed(1)}px, ${floorY.toFixed(1)}px) scale(${s.toFixed(4)})`;
    (this.stage.querySelector('.lk-hint') as HTMLElement).style.opacity = String((1 - smooth(0.12, 0.16, q)) * (1 - open));    this.stage.style.setProperty('--open', open.toFixed(3));
    this.stage.style.setProperty('--zoom', zoom.toFixed(3));
    this.stage.style.setProperty('--dive', dive.toFixed(3));
    this.stage.classList.toggle('ajar', open > 0.85);
    // the items are tappable while the close-up is on screen
    const isOpen = open > 0.85 && zoom > 0.85;
    if (isOpen !== this.opened) {
      this.opened = isOpen;
      this.stage.classList.toggle('open', isOpen);
      this.stage.querySelectorAll<HTMLElement>('.lk-inside [data-item]').forEach((b) => (b.tabIndex = isOpen ? 0 : -1));
      if (!isOpen && this.focused) this.unfocus();
    }
  }
}
