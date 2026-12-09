import Lenis from 'lenis';
import './styles.css';
import { ProjectSheet } from './ProjectSheet';
import { Locker } from './locker/Locker';
import { Works } from './works/Works';
import { bySlug } from './content/projects';
import { getLang, onLang, setLang, chapters } from './content/copy';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
setLang(getLang());

// scroll sensitivity: the user picked 2.2× in a side-by-side test (2026-12-08)
const SENS = 2.2;
const lenis = new Lenis({ duration: reduced ? 0 : 1.15, smoothWheel: !reduced, wheelMultiplier: 0.9 * SENS, touchMultiplier: 1.2 * SENS });
(window as any).__lenis = lenis;
const raf = (t: number) => { lenis.raf(t); requestAnimationFrame(raf); };
requestAnimationFrame(raf);
const scrollTo = (y: number) => lenis.scrollTo(y, { duration: reduced ? 0 : 1.4 });

const sheet = new ProjectSheet();
const openProject = (slug: string, from?: HTMLElement) => sheet.open(slug, from);
sheet.onOpenChange = (open) => { document.body.classList.toggle('dim', open); open ? lenis.stop() : lenis.start(); };

const consoleSection = document.getElementById('console')!;
const stage = document.getElementById('stage')!;
const workSection = document.getElementById('work')!;
const goWorks = () => scrollTo(workSection.getBoundingClientRect().top + scrollY);

function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

let experience: any = null;
async function bootConsole() {
  if (!hasWebGL()) { document.body.classList.add('no-webgl'); fallbackConsole(); return; }
  const { Experience } = await import('./console/Experience');
  experience = new Experience(stage, consoleSection, scrollTo, openProject);
  (window as any).__xp = experience;
  document.body.classList.add('gl-ready');
}

/** No WebGL: the chapters still read in order, as typographic posters in each mode. */
function fallbackConsole() {
  const render = () => {
    stage.innerHTML = chapters.map((c) => `<article class="fallback-ch fb-${c.mode}"><p class="kicker">${c.kicker[getLang()]}</p><h2>${c.sentence[getLang()]}</h2><p>${c.body[getLang()]}</p></article>`).join('');
  };
  render();
  onLang(render);
  consoleSection.classList.add('fallback');
}

new Locker(document.getElementById('locker')!, openProject, goWorks);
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
  if (!experience || sheet.current) return;
  if ((e.target as HTMLElement).closest('input,textarea')) return;
  const map: Record<string, number> = { '1': 0, '2': 2, '3': 4, '4': 1 };
  if (map[e.key] !== undefined && experience.scrollProgress() < 1) experience.scrollToChapter(map[e.key]);
});
void setLang;
