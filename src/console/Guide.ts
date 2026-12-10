import type { Experience } from './Experience';
import { modeAt, STOPS } from './Experience';
import { getLang, onLang, steps, t, ui } from '../content/copy';

/** Timeline units per second while a step plays (forward), going back, and after a tap to hurry it. */
const SPEED = { play: 0.42, back: 2.2, hurry: 2.6 };

/**
 * The guided tour over the console. Until it is finished the page doesn't scroll: one big button plays
 * the animation from one stop to the next (opening → education → design → prototype → finished product),
 * then a last press goes down to the locker and hands the console back to the scroll, so scrolling up
 * afterwards takes it apart and puts it back together again.
 */
export class Guide {
  root: HTMLElement;
  skipBtn: HTMLButtonElement;
  stop = 0;
  T = 0;
  target = 0;
  v = 0;
  speed = SPEED.play;
  playing = false;
  done = false;
  private last = 0;
  private reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(public x: Experience, public onFinish: (skip: boolean) => void) {
    this.root = document.createElement('div');
    this.root.className = 'guide';
    this.skipBtn = document.createElement('button');
    this.skipBtn.type = 'button';
    this.skipBtn.className = 'g-skip';
    this.skipBtn.onclick = () => this.finish(true);
    x.stage.append(this.root, this.skipBtn);
    x.override = 0;
    this.render();
    onLang(() => this.render());
    addEventListener('resize', () => this.place());
    addEventListener('keydown', (e) => {
      if (this.done || (e.target as HTMLElement).closest('button,input,textarea')) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); this.next(); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); this.back(); }
    });
    requestAnimationFrame(this.tick);
  }

  /** The label on the big button: where it goes next. */
  private nextLabel() {
    if (this.stop === 0) return t(ui.start);
    if (this.stop >= STOPS.length - 1) return t(ui.toLocker);
    return t(steps[this.stop].label);
  }

  render() {
    const pt = getLang() === 'pt';
    const playing = this.playing;
    const label = playing ? (this.target === 0 ? (pt ? 'Início' : 'Opening') : t(steps[this.target - 1].label)) : this.nextLabel();
    const dots = steps.map((st, i) => `<i class="${i < this.stop ? 'on' : ''}${playing && i === this.target - 1 ? ' going' : ''}" title="${t(st.label)}"></i>`).join('');
    this.root.innerHTML = `
      <button type="button" class="g-back" aria-label="${t(ui.back)}" ${this.stop === 0 || playing ? 'hidden' : ''}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M12 4 6 10l6 6"/></svg><span>${t(ui.back)}</span>
      </button>
      <button type="button" class="g-next${playing ? ' playing' : ''}${this.stop >= STOPS.length - 1 && !playing ? ' last' : ''}"
        aria-label="${playing ? (pt ? 'Adiantar a animação' : 'Speed up the animation') : label}">
        <span class="g-fill" aria-hidden="true"></span>
        <span class="g-label">${label}</span>
        <svg class="g-ico" viewBox="0 0 24 24" aria-hidden="true">${playing ? '<path d="M5 6l6 6-6 6M13 6l6 6-6 6"/>' : this.stop >= STOPS.length - 1 ? '<path d="M12 4v15M6 13l6 6 6-6"/>' : '<path d="M5 12h14M13 6l6 6-6 6"/>'}</svg>
      </button>
      <div class="g-dots" aria-hidden="true">${dots}</div>`;
    (this.root.querySelector('.g-next') as HTMLButtonElement).onclick = () => (this.playing ? this.hurry() : this.next());
    (this.root.querySelector('.g-back') as HTMLButtonElement).onclick = () => this.back();
    this.skipBtn.innerHTML = `${t(ui.skip)}<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v13M5 11l5 5 5-5"/></svg>`;
    this.skipBtn.setAttribute('aria-label', pt ? 'Pular para o armário' : 'Skip to the locker');
    this.paintTheme();
    this.place();
  }

  /**
   * Desktop: the button sits right under the title of the stop it belongs to (the name at the opening and
   * at the close, the stop's sentence in between). Phones keep it at the bottom, under the thumb.
   */
  place() {
    if (innerWidth < 760) { this.root.style.removeProperty('--gy'); return; }
    const s = this.playing ? this.target : this.stop;
    const ref = (s === 0 || s === STOPS.length - 1
      ? this.x.stage.querySelector('.ml-hero .hero-title')
      : this.x.stage.querySelector(`.ch[data-step="${s}"]`)) as HTMLElement | null;
    if (!ref) return;
    this.root.style.setProperty('--gy', `${Math.round(ref.offsetTop + ref.offsetHeight + 30)}px`);
  }

  /** The chrome follows the mode on screen (dark grounds vs. paper and glass). */
  private theme = '';
  private paintTheme() {
    const m = modeAt(this.T);
    const mode = m.k < 0.5 ? m.a : m.b;
    if (mode === this.theme && this.root.dataset.mode) return;
    this.theme = mode;
    this.root.dataset.mode = mode;
    this.skipBtn.dataset.mode = mode;
  }

  next() {
    if (this.done) return;
    if (this.playing) { this.hurry(); return; }
    if (this.stop >= STOPS.length - 1) { this.finish(false); return; }
    this.go(this.stop + 1, SPEED.play);
  }
  back() {
    if (this.done || this.playing || this.stop === 0) return;
    this.go(this.stop - 1, SPEED.back);
  }
  hurry() { this.speed = Math.max(this.speed, SPEED.hurry); }

  private go(stop: number, speed: number) {
    this.target = stop;
    this.speed = speed;
    this.v = 0;
    if (this.reduced) { this.T = STOPS[stop]; this.arrive(); return; }
    this.playing = true;
    this.render();
  }
  private arrive() {
    this.playing = false;
    this.stop = this.target;
    this.T = STOPS[this.stop];
    this.x.override = this.T;
    this.render();
    (this.root.querySelector('.g-next') as HTMLElement)?.focus({ preventScroll: true });
  }

  private tick = (now: number) => {
    if (this.done) return;
    requestAnimationFrame(this.tick);
    const dt = Math.min(0.1, (now - (this.last || now)) / 1000);
    this.last = now;
    if (this.playing) {
      const goal = STOPS[this.target];
      const dir = Math.sign(goal - this.T);
      const left = Math.abs(goal - this.T);
      // eases in over ~0.4 s and settles into the stop
      this.v = Math.min(this.speed, this.v + this.speed * dt * 2.5);
      const step = this.v * Math.max(0.12, Math.min(1, left / 0.3)) * dt;
      if (step >= left || dir === 0) this.arrive();
      else this.T += dir * step;
      this.x.override = this.T;
      const from = STOPS[this.target - dir] ?? 0;
      const k = Math.abs(this.T - from) / Math.max(1e-6, Math.abs(goal - from));
      (this.root.querySelector('.g-fill') as HTMLElement | null)?.style.setProperty('transform', `scaleX(${(dir < 0 ? 1 - k : k).toFixed(4)})`);
    }
    this.paintTheme();
  };

  /** Hand the console back to the scroll and go down to the locker. */
  finish(skip: boolean) {
    if (this.done) return;
    this.done = true;
    this.playing = false;
    this.x.override = null;
    this.root.classList.add('gone');
    this.skipBtn.classList.add('gone');
    setTimeout(() => { this.root.remove(); this.skipBtn.remove(); }, 600);
    this.onFinish(skip);
  }
}
