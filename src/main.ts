import Lenis from 'lenis';
import './styles.css';
import { ProjectSheet } from './ProjectSheet';
import { Locker } from './locker/Locker';
import { Works } from './works/Works';
import { bySlug } from './content/projects';
import { getLang, onLang, setLang, chapters, steps } from './content/copy';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
setLang(getLang());
// the guided tour always starts at the top
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

// scroll sensitivity: the user picked 2.2× in a side-by-side test (2026-12-08)
const SENS = 2.2;
const lenis = new Lenis({ duration: reduced ? 0 : 1.15, smoothWheel: !reduced, wheelMultiplier: 0.9 * SENS, touchMultiplier: 1.2 * SENS });
(window as any).__lenis = lenis;
const raf = (t: number) => { lenis.raf(t); requestAnimationFrame(raf); };
requestAnimationFrame(raf);
const scrollTo = (y: number) => lenis.scrollTo(y, { duration: reduced ? 0 : 1.4 });

/**
 * Guided mode: until the visitor has gone through the console with the button (or skipped it), the page
 * doesn't scroll. Afterwards the scroll is back and drives the console again, both ways.
 */
const deepLink = /^#\/project\/[\w-]+/.test(location.hash);
let guided = false;
function setGuided(on: boolean) {
  guided = on;
  document.documentElement.classList.toggle('guided', on);
  on ? lenis.stop() : lenis.start();
}

const sheet = new ProjectSheet();
const openProject = (slug: string, from?: HTMLElement) => sheet.open(slug, from);
sheet.onOpenChange = (open) => { document.body.classList.toggle('dim', open); open || guided ? lenis.stop() : lenis.start(); };

const consoleSection = document.getElementById('console')!;
const stage = document.getElementById('stage')!;
const workSection = document.getElementById('work')!;
const goWorks = () => { endGuide(); scrollTo(workSection.getBoundingClientRect().top + scrollY); };
const lockerSection = document.getElementById('locker')!;
/** Where the locker has walked up to the wall (see Locker.update: the approach ends at q = 0.24). */
const lockerY = () => lockerSection.getBoundingClientRect().top + scrollY + 0.24 * (lockerSection.offsetHeight - innerHeight);
let guide: import('./console/Guide').Guide | null = null;
/** Leave guided mode: the scroll takes over at the end of the console (where the tour left it). */
function endGuide() {
  if (!guided) return;
  setGuided(false);
  const r = consoleSection.getBoundingClientRect();
  lenis.scrollTo(r.top + scrollY + consoleSection.offsetHeight - innerHeight, { immediate: true, force: true });
}

function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

let experience: any = null;
async function bootConsole() {
  if (!hasWebGL()) { setGuided(false); document.body.classList.add('no-webgl'); fallbackConsole(); return; }
  const [{ Experience }, { Guide }] = await Promise.all([import('./console/Experience'), import('./console/Guide')]);
  experience = new Experience(stage, consoleSection, scrollTo, openProject);
  (window as any).__xp = experience;
  if (guided) {
    guide = new Guide(experience, () => {
      endGuide();
      requestAnimationFrame(() => lenis.scrollTo(lockerY(), { duration: reduced ? 0 : 1.6, force: true }));
    });
    (window as any).__guide = guide;
  }
  document.body.classList.add('gl-ready');
}

/** No WebGL: the chapters still read in order, as typographic posters in each mode. */
function fallbackConsole() {
  const render = () => {
    const l = getLang();
    stage.innerHTML = `<article class="fallback-ch fb-hero"><p class="kicker">Leo Maker</p><h2>${chapters[0].sentence[l]}</h2></article>`
      + steps.map((c) => `<article class="fallback-ch fb-${c.mode}"><p class="kicker">${c.id} — ${c.label[l]}</p><h2>${c.sentence[l]}</h2></article>`).join('');
  };
  render();
  onLang(render);
  consoleSection.classList.add('fallback');
}

if (!deepLink) setGuided(true);
new Locker(lockerSection, openProject, goWorks);
new Works(workSection, openProject);
bootConsole().then(() => {
  // deep link: open the sheet over the work area
  const m = location.hash.match(/^#\/project\/([\w-]+)/);
  if (m && bySlug(m[1])) {
    goWorks();
    sheet.fromHash();
  }
});

document.querySelector('.skip')?.addEventListener('click', (e) => { e.preventDefault(); goWorks(); });
document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest('a[href="#top"]');
  if (a) { e.preventDefault(); scrollTo(0); }
});
// keyboard: 1–4 debug modes jump to a chapter of that mode; arrows step chapters
addEventListener('keydown', (e) => {
  if (!experience || sheet.current || guided) return;
  if ((e.target as HTMLElement).closest('input,textarea')) return;
  const map: Record<string, number> = { '1': 0, '2': 2, '3': 4, '4': 1 };
  if (map[e.key] !== undefined && experience.scrollProgress() < 1) experience.scrollToChapter(map[e.key]);
});
void setLang;
