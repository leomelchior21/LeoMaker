// node scripts/demos/profe-demo.mjs
// Builds an OPEN demo of Profe (CODE/NOTAS-26) into public/demos/profe/: a fictional school with fictional
// students, no password. Only the panel's code is copied. The school's encrypted dataset (dados.enc.js),
// data/, source/, tools/ and the analytics beacon are never copied.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const SRC = path.resolve(ROOT, '../NOTAS-26/web');
const OUT = path.join(ROOT, 'public/demos/profe');
const SCHOOL = 'Escola Horizonte · demonstração';

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'js/vendor'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'css'), { recursive: true });
const SKIP = new Set(['dados.enc.js', 'dados.js', 'analytics-init.js', 'vercel-analytics.js', 'auth.js']);
for (const dir of ['css', 'js', 'js/vendor']) {
  for (const f of fs.readdirSync(path.join(SRC, dir))) {
    const from = path.join(SRC, dir, f);
    if (fs.statSync(from).isDirectory() || SKIP.has(f)) continue;
    fs.copyFileSync(from, path.join(OUT, dir, f));
  }
}
fs.copyFileSync(path.join(SRC, 'favicon.svg'), path.join(OUT, 'favicon.svg'));

// config: the fictional school
const cfg = fs.readFileSync(path.join(OUT, 'js/config.js'), 'utf8').replace(/escola: '[^']*'/, `escola: '${SCHOOL}'`);
fs.writeFileSync(path.join(OUT, 'js/config.js'), cfg);

// index: no encrypted data, no analytics; the demo data and an open door instead of the password
let html = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
html = html
  .replace(/<span class="brand-sub">[^<]*<\/span>/, `<span class="brand-sub">${SCHOOL}</span>`)
  .replace(/<script src="js\/dados\.enc\.js[^"]*"><\/script>\n?/, '<script src="js/demo-data.js"></script>\n')
  .replace(/<script type="module" src="js\/analytics-init\.js[^"]*"><\/script>\n?/, '')
  .replace(/<script src="js\/auth\.js[^"]*"><\/script>/, '<script src="js/demo-auth.js"></script>')
  .replace('<title>Profe · Painel de aprendizagem</title>', '<title>Profe · Demonstração</title>');
if (/dados\.enc|analytics-init|Lourenço|Castanho/i.test(html)) throw new Error('index.html still points at school data');
fs.writeFileSync(path.join(OUT, 'index.html'), html);

fs.writeFileSync(path.join(OUT, 'js/demo-auth.js'), `/* Demo: no password. The panel opens on a fictional school. */
(function () {
  'use strict';
  var form = document.getElementById('login-form');
  var field = document.querySelector('.password-field');
  var label = document.querySelector('label[for="password"]');
  if (field) field.remove();
  if (label) label.remove();
  var note = document.createElement('p');
  note.className = 'demo-note';
  note.innerHTML = 'Demonstração aberta, com uma escola e estudantes <b>fictícios</b>. Nenhum dado real é usado aqui.';
  note.style.cssText = 'margin:6px 0 14px;font-size:14px;line-height:1.45;color:#4b5563;max-width:26em';
  form.insertBefore(note, document.getElementById('login-error'));
  var submit = document.getElementById('login-submit');
  submit.textContent = 'Entrar na demonstração';
  document.getElementById('btn-logout').addEventListener('click', function () { location.reload(); });
  function enter() {
    window.SCHOOL_DATA = window.DEMO_DATA;
    document.getElementById('auth-wall').hidden = true;
    document.getElementById('app').hidden = false;
    document.dispatchEvent(new Event('profe:unlocked'));
    document.getElementById('view').focus({ preventScroll: true });
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); enter(); });
  if (/[?&]open\\b/.test(location.search)) enter();
})();
`);

// ---------- fictional data (seeded, so every build is the same) ----------
let seed = 20260514;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const gauss = () => { let s = 0; for (let i = 0; i < 6; i++) s += rnd(); return (s - 3) / Math.sqrt(0.5); };
const FIRST = ['Ana', 'Bruno', 'Carla', 'Davi', 'Elisa', 'Felipe', 'Gabriela', 'Heitor', 'Isadora', 'João', 'Kauã', 'Larissa', 'Mateus', 'Nina', 'Otávio', 'Paula', 'Rafael', 'Sofia', 'Tiago', 'Valentina', 'Yasmin', 'Lucas', 'Marina', 'Pedro', 'Beatriz', 'Caio', 'Helena', 'Gustavo', 'Lívia', 'Enzo', 'Clara', 'Miguel', 'Alice', 'Theo', 'Manuela', 'Arthur'];
const LAST = ['Andrade', 'Barros', 'Campos', 'Duarte', 'Esteves', 'Farias', 'Gomes', 'Holanda', 'Ilha', 'Jardim', 'Lacerda', 'Moraes', 'Nogueira', 'Oliveira', 'Prado', 'Queiroz', 'Ribeiro', 'Siqueira', 'Teixeira', 'Valente', 'Xavier', 'Zanetti', 'Monteiro', 'Pacheco'];
const SUBJ = {
  7: ['LÍNGUA PORTUGUESA', 'PRODUÇÃO DE TEXTO', 'MATEMÁTICA', 'CIÊNCIAS', 'HISTÓRIA', 'GEOGRAFIA', 'INGLÊS', 'ESPANHOL', 'ARTES VISUAIS', 'EDUCAÇÃO FÍSICA', 'MAKER : INOVAÇÃO E CRIAÇÃO', 'ORIENTAÇÃO EDUCACIONAL', 'PROJETO DE VIDA'],
  9: ['LÍNGUA PORTUGUESA', 'PRODUÇÃO DE TEXTO', 'MATEMÁTICA', 'FÍSICA', 'QUÍMICA', 'BIOLOGIA', 'HISTÓRIA', 'GEOGRAFIA', 'INGLÊS', 'ESPANHOL', 'MÚSICA', 'TEATRO', 'EDUCAÇÃO FÍSICA', 'MAKER : INOVAÇÃO E CRIAÇÃO', 'ORIENTAÇÃO EDUCACIONAL', 'PROJETO DE VIDA'],
};
const NO_GRADE = new Set(['ARTES VISUAIS', 'MAKER : INOVAÇÃO E CRIAÇÃO', 'MÚSICA', 'TEATRO', 'EDUCAÇÃO FÍSICA', 'ORIENTAÇÃO EDUCACIONAL', 'PROJETO DE VIDA']);
const AREA = (m) => (/MATEM|FÍSICA|QUÍMICA|BIOLOGIA|CIÊNCIAS/.test(m) ? 'x' : /HISTÓRIA|GEOGRAFIA/.test(m) ? 'h' : 'l');
const r1 = (v) => Math.round(v * 10) / 10;
const half = (v) => Math.max(0, Math.min(10, Math.round(v * 2) / 2));
const fmt = (v) => (v == null ? '' : String(v).replace('.', ','));
const used = new Set();
const registros = [];
let ra = 30100000;
for (const turma of ['7A', '7B', '9A', '9B']) {
  const ano = turma[0];
  for (let k = 0; k < 18; k++) {
    let nome;
    do nome = `${pick(FIRST)} ${pick(LAST)} ${pick(LAST)}`.toUpperCase(); while (used.has(nome));
    used.add(nome);
    ra += 1 + Math.floor(rnd() * 40);
    // each student: a level, a trend through the year, a stronger and a weaker area, and how much they swing
    const level = 6.9 + gauss() * 1.05, trend = gauss() * 0.35, swing = 0.15 + rnd() * 0.55;
    const tilt = { x: gauss() * 0.6, h: gauss() * 0.45, l: gauss() * 0.45 };
    const status = ano === '9' ? 'Cursando' : null;
    for (const materia of SUBJ[ano]) {
      const subj = gauss() * 0.35;
      for (let bim = 1; bim <= 3; bim++) {
        const base = { ra: String(ra), ano_letivo: 2026, curso: 'EF', status, aluno: nome, ano, turma, materia, bimestre: bim };
        const freq = ano === '9' ? { fa: Math.max(0, Math.round(gauss() * 1.5 + 1)), tf: bim === 1 ? Math.round(rnd() * 8) : null, fr: bim === 1 ? r1(92 + rnd() * 8) : null } : { fa: null, tf: null, fr: null };
        if (NO_GRADE.has(materia)) {
          registros.push({ ...base, nota: null, nb: null, recuperacao: null, mb: null, ...freq, total_pontos: null, fonte_pagina: 'demonstração', avaliacoes_origem: { P1: '', P2: '', P3: '', P4: '', PB: '', NP: '', NB: '*', RE: '', MB: '*' } });
          continue;
        }
        const nb = r1(Math.max(1.5, Math.min(10, level + tilt[AREA(materia)] + subj + trend * (bim - 2) + gauss() * swing)));
        let rec = null, mb = half(nb);
        if (nb < 6 && rnd() < 0.8) { rec = half(Math.min(10, nb + 1 + rnd() * 3)); mb = Math.max(mb, Math.min(rec, 6)); }
        const p1 = half(nb + gauss() * 0.6), p2 = half(nb + gauss() * 0.6);
        registros.push({ ...base, nota: mb, nb, recuperacao: rec, mb, ...freq, total_pontos: null, fonte_pagina: 'demonstração',
          avaliacoes_origem: { P1: fmt(p1), P2: fmt(p2), P3: '', P4: '', PB: fmt(r1(nb * 0.9)), NP: fmt(r1(nb * 0.5)), NB: fmt(r1(nb * 0.5)), RE: fmt(rec), MB: fmt(mb) } });
      }
    }
  }
}
const data = { meta: { escola: SCHOOL.toUpperCase(), gerado_de: ['dados fictícios de demonstração'], total_alunos: used.size, total_registros: registros.length, eventos_recuperacao: registros.filter((r) => r.recuperacao != null).length, aviso: 'Escola e estudantes fictícios, gerados para a demonstração.' }, registros };
fs.writeFileSync(path.join(OUT, 'js/demo-data.js'), `/* Fictional demo data: an invented school and invented students. */\nwindow.DEMO_DATA = ${JSON.stringify(data)};\n`);
console.log('profe demo:', used.size, 'students,', registros.length, 'records →', path.relative(ROOT, OUT));
