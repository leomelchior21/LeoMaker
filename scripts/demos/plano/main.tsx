import '@/app/globals.css';
import '@/app/design.css';
import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import { StudentWizard } from '@/components/student-wizard';
import { AdminPanel } from '@/components/admin-panel';
import { BrowserPlanPage } from '@/components/browser-plan-page';
import { getSchool, installApi, resetDemo } from './api';

installApi();
const route = () => (location.hash.slice(1) || '/student').split('?')[0];

function App() {
  const [path, setPath] = useState(route());
  const [n, setN] = useState(0);
  useEffect(() => {
    const go = () => { setPath(route()); scrollTo(0, 0); };
    const refresh = () => setN((k) => k + 1);
    addEventListener('hashchange', go);
    addEventListener('demo-refresh', refresh);
    return () => { removeEventListener('hashchange', go); removeEventListener('demo-refresh', refresh); };
  }, []);
  if (path.startsWith('/plan/')) return <BrowserPlanPage key={path} id={path.slice(6)} debug={false} />;
  if (path === '/admin') return <AdminPanel key={`admin-${n}`} initial={getSchool()} storageMode="local" />;
  return <StudentWizard key={`student-${n}`} school={getSchool()} />;
}

createRoot(document.getElementById('root')!).render(<App />);
document.getElementById('demo-reset')?.addEventListener('click', () => { resetDemo(); location.hash = '/student'; location.reload(); });
