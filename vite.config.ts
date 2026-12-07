import { defineConfig, type Plugin } from 'vite';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Local demos: in `npm run dev` each finished project inside the CODE workspace
 * is served on its own port, so the portfolio can open it live ("Open local demo").
 * These folders are NEVER copied into the production build.
 */
export const DEMOS: Record<string, { dir: string; index?: string }> = {
  pixpy: { dir: 'PIXPY/dist' },
  sharpie: { dir: 'SHARPIE/dist' },
  coldcase: { dir: 'COLDCASE/dist' },
  jamboo: { dir: 'JamBoo' },
  ardudeck: { dir: 'ARDUDECK-CONSOLE/apps/ui/dist' },
  modbox: { dir: 'MODBOX/dist' },
  'output-league': { dir: 'OUTPUT-LEAGUE/dist' },
  pyxies: { dir: 'POKEPY/dist' },
  profe: { dir: 'NOTAS-26/web' },
  makerpress: { dir: 'MAKERPASS/dist', index: 'INSTALLATION.md' },
  hexcity: { dir: 'IDEATION-CHALLENGE' },
  'urban-lens': { dir: 'OLD/MAPA-SOCIAL', index: 'index (28).html' },
  edumake: { dir: 'EduMake' },
  kairos: { dir: 'OLD/KAIROS-claude' },
  biomimi: { dir: 'BIOMIMI' },
  fishuino: { dir: 'fishuino' },
  social: { dir: 'Social' },
};

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.ttf': 'font/ttf', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary', '.md': 'text/plain; charset=utf-8', '.apk': 'application/vnd.android.package-archive',
  '.txt': 'text/plain; charset=utf-8', '.mp4': 'video/mp4', '.webm': 'video/webm',
};

function demoServers(): Plugin {
  const servers: http.Server[] = [];
  const urls: Record<string, string> = {};
  return {
    name: 'leomaker-local-demos',
    apply: 'serve',
    configureServer(vite) {
      const root = path.resolve(import.meta.dirname, '..');
      let port = 5310;
      for (const [slug, d] of Object.entries(DEMOS)) {
        const dir = path.join(root, d.dir);
        if (!fs.existsSync(dir)) continue;
        const p = port++;
        const srv = http.createServer((req, res) => {
          let rel = decodeURIComponent((req.url || '/').split('?')[0]);
          let file = path.join(dir, rel);
          if (!file.startsWith(dir)) { res.writeHead(403); return res.end(); }
          if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, d.index && rel === '/' ? d.index : 'index.html');
          if (!fs.existsSync(file)) {
            if (path.extname(rel)) { res.writeHead(404); return res.end('not found'); }
            file = path.join(dir, d.index || 'index.html'); // SPA fallback
          }
          if (slug === 'makerpress' && rel === '/') {
            const apks = fs.readdirSync(dir).filter((f) => f.endsWith('.apk')).sort();
            res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
            return res.end(`<!doctype html><meta charset=utf-8><title>MakerPress — local builds</title><body style="font:16px Helvetica,Arial,sans-serif;padding:48px;background:#0b0b0b;color:#eee"><h1 style="font-weight:400;letter-spacing:-.03em">MakerPress — Android builds</h1><ul>${apks.map((a) => `<li><a style="color:#c6ff1e" href="/${a}">${a}</a></li>`).join('')}</ul><p><a style="color:#aaa" href="/INSTALLATION.md">INSTALLATION.md</a></p>`);
          }
          res.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
          fs.createReadStream(file).pipe(res);
        });
        srv.on('error', () => {});
        srv.listen(p, '127.0.0.1');
        servers.push(srv);
        urls[slug] = `http://127.0.0.1:${p}/`;
      }
      vite.middlewares.use('/__demos', (_req, res) => {
        res.setHeader('content-type', 'application/json');
        res.end(JSON.stringify(urls));
      });
      vite.httpServer?.on('close', () => servers.forEach((s) => s.close()));
    },
  };
}

export default defineConfig({
  plugins: [demoServers()],
  server: { port: 5173 },
  build: { target: 'es2020', chunkSizeWarningLimit: 1200 },
});
