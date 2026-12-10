import seed from '../../../../PLANO-DE-ESTUDO-LC/data/seed/school-data.json';
import type { SchoolData, SavedPlan } from '@/domain/types';
import { generateStudyPlan } from '@/domain/study-plan/engine';
import { summarizePlan } from '@/domain/study-plan/summary';
import { parseSchoolData } from '@/domain/school-validation';
import { today, addDays } from '@/domain/dates';

/**
 * The API routes of the real app, answered in the browser for the demo. The school is fictional:
 * its name, logo and resources are generic, and the calendar is moved to the coming weeks.
 */
const KEY = 'plano-demo:school';
const PLANS = 'plano-demo:plans';

function fictional(): SchoolData {
  const d = JSON.parse(JSON.stringify(seed)) as SchoolData;
  d.settings.schoolName = 'Escola Horizonte';
  const generic: Record<string, [string, string]> = {
    les: ['Lista da semana', 'Lista de exercícios da semana'],
    plurall: ['Plataforma de exercícios', 'Exercícios e revisão dos conteúdos'],
    ngl: ['Prática de inglês', 'Prática de língua inglesa'],
    profedeele: ['Prática de espanhol', 'Atividades de língua espanhola'],
    evo: ['Trilhas de revisão', 'Trilhas de aprendizagem e revisão'],
  };
  for (const r of d.resources) { const g = generic[r.id]; if (g) { r.name = g[0]; r.description = g[1]; } r.url = ''; }
  // the calendar: no holidays, and the first event four days from today, keeping the gaps between events
  d.events = d.events.filter((e) => e.eventTypeId !== 'holiday');
  const first = d.events.map((e) => e.startDate).sort()[0];
  const shift = Math.round((Date.parse(addDays(today(), 4)) - Date.parse(first)) / 864e5);
  for (const e of d.events) { e.startDate = addDays(e.startDate, shift); e.endDate = addDays(e.endDate, shift); }
  d.settings.academicYear = Number(today().slice(0, 4));
  return d;
}
export function getSchool(): SchoolData {
  try { const s = localStorage.getItem(KEY); if (s) return parseSchoolData(JSON.parse(s)); } catch { /* fall back to the seed */ }
  return fictional();
}
function plans(): SavedPlan[] { try { return JSON.parse(localStorage.getItem(PLANS) || '[]'); } catch { return []; } }

export function installApi() {
  const real = window.fetch.bind(window);
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.pathname : input.url;
    const method = (init?.method || 'GET').toUpperCase();
    if (!url.startsWith('/api/')) return real(input, init);
    try {
      if (url === '/api/plans' && method === 'POST') {
        const school = getSchool();
        const plan = generateStudyPlan(school, JSON.parse(String(init?.body)));
        plan.id = crypto.randomUUID();
        plan.createdAt = new Date().toISOString();
        const saved = { plan, school } as SavedPlan;
        localStorage.setItem(PLANS, JSON.stringify([...plans(), saved].slice(-30)));
        return json({ saved });
      }
      if (url === '/api/plans') return json({ plans: plans().sort((a, b) => b.plan.createdAt.localeCompare(a.plan.createdAt)).map(summarizePlan) });
      if (url === '/api/school' && method === 'PUT') { const d = parseSchoolData(JSON.parse(String(init?.body))); localStorage.setItem(KEY, JSON.stringify(d)); return json({ ok: true }); }
      if (url === '/api/school') return json({ data: getSchool(), storageMode: 'local' });
      if (url.startsWith('/api/admin/login')) return json({ ok: true });
      return json({ error: 'Não disponível na demonstração.' }, 404);
    } catch (e) {
      return json({ error: e instanceof Error ? e.message : 'Erro na demonstração.' }, 400);
    }
  };
}
export function resetDemo() { localStorage.removeItem(KEY); localStorage.removeItem(PLANS); }
