// Open demo of Plano de Estudos (CODE/PLANO-DE-ESTUDO-LC), built as a static, browser-only app:
// the app's own components and rule engine, a fictional school, and the API routes answered in the browser.
// Build: npx vite build --config scripts/demos/plano/vite.config.mjs  →  public/demos/plano/
import path from 'node:path';
import { createRequire } from 'node:module';
import { defineConfig } from 'vite';

const HERE = import.meta.dirname;
const APP = path.resolve(HERE, '../../../../PLANO-DE-ESTUDO-LC');
const NM = path.join(APP, 'node_modules');
const req = createRequire(path.join(APP, 'package.json'));
const tailwind = req('@tailwindcss/postcss');

/** The real school's name and logo never reach the demo bundle. */
const anonymize = {
  name: 'plano-demo-anonymize',
  enforce: 'pre',
  transform(code, id) {
    if (!/PLANO-DE-ESTUDO-LC/.test(id)) return null;
    const out = code.replace(/(Escola )?(Nova )?Louren[cç]o Castanho/gi, 'Escola Horizonte').replace(/logo-lourenco-castanho/g, 'demo-logo').replace(/EVO-Trilhas/g, 'Trilhas de revisão');
    return out === code ? null : { code: out, map: null };
  },
};

export default defineConfig({
  plugins: [anonymize],
  root: HERE,
  base: './',
  publicDir: path.join(HERE, 'public'),
  resolve: {
    alias: [
      { find: 'next/link', replacement: path.join(HERE, 'shims/next-link.tsx') },
      { find: 'next/image', replacement: path.join(HERE, 'shims/next-image.tsx') },
      { find: 'next/navigation', replacement: path.join(HERE, 'shims/next-navigation.ts') },
      { find: /^@\//, replacement: path.join(APP, 'src') + '/' },
      ...['react-dom', 'react', 'lucide-react', 'jspdf-autotable', 'jspdf', 'zod', 'papaparse'].map((m) => ({ find: new RegExp(`^${m}(/.*)?$`), replacement: path.join(NM, m) + '$1' })),
    ],
  },
  esbuild: { jsx: 'automatic' },
  css: { postcss: { plugins: [tailwind({ base: APP })] } },
  build: { outDir: path.resolve(HERE, '../../../public/demos/plano'), emptyOutDir: true, chunkSizeWarningLimit: 2000 },
  logLevel: 'warn',
});
