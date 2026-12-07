/**
 * Project content. Edit freely.
 * - Text fields are { en, pt }.
 * - `live` / `repo` are public links. `TODO` = fill in (or confirm the repo is public).
 * - `demo` = key of a local demo served by vite.config.ts (dev only).
 * - `path` = folder inside the CODE workspace.
 * Facts come from the project folders and the AUDITORIA-TCC inventory. No metrics were invented.
 */
import SHOTS from './shots.json';

export type L = { en: string; pt: string };
export type Kind = 'code' | 'physical' | 'city' | 'teacher' | 'game' | 'lab';

export interface Project {
  slug: string;
  title: string;
  year: string;
  kind: Kind;
  stage: L;
  role: L;
  audience: L;
  chapters: string[]; // console chapters where it appears as evidence
  disciplines: { design: number; technology: number; pedagogy: number };
  summary: L;
  problem: L;
  process: L;
  outcome: L;
  tech: string[];
  live?: string;
  repo?: string;
  demo?: string;
  path?: string;
  cover?: string;
  shots?: string[]; // gallery, from scripts/shots.mjs + scripts/shots_pick.py
  shotsNote?: L;
  accent: string;
  archive?: boolean;
}

const gh = (r: string) => `https://github.com/leomelchior21/${r}`;
const S = {
  done: { en: 'Complete & in use', pt: 'Concluído e operacional' },
  mvp: { en: 'Working MVP', pt: 'MVP funcional' },
  proto: { en: 'Working prototype', pt: 'Protótipo funcional' },
  legacy: { en: 'Earlier version · archive', pt: 'Versão anterior · arquivo' },
  plan: { en: 'In design', pt: 'Em concepção' },
  ongoing: { en: 'Ongoing since 2019', pt: 'Em curso desde 2019' },
};
const ROLE_ALL: L = { en: 'Concept, pedagogy, UX/UI, development', pt: 'Conceito, pedagogia, UX/UI, desenvolvimento' };

export const projects: Project[] = [
  {
    slug: 'pixpy', title: 'PixPy', year: '2026', kind: 'code', stage: S.mvp, role: ROLE_ALL,
    audience: { en: 'Middle school · 7th grade', pt: 'Fundamental II · 7º ano' },
    chapters: ['04', '06'], disciplines: { design: 0.3, technology: 0.35, pedagogy: 0.35 },
    summary: { en: 'A browser Python playground of short experiences: students change real Python, run it and watch the consequence.', pt: 'Playground de Python no navegador com experiências curtas: o estudante altera Python real, executa e observa a consequência.' },
    problem: { en: 'First contact with code usually starts with syntax and fear. Students needed to see cause and effect before rules.', pt: 'O primeiro contato com código costuma começar pela sintaxe e pelo medo. Os estudantes precisavam ver causa e efeito antes das regras.' },
    process: { en: 'Built around one loop: PLAY → CHANGE → RUN → SEE → UNDERSTAND. Worlds for variables and conditionals, a 10-level IF/ELSE progression that removes scaffolds gradually, and a teacher panel by class and team.', pt: 'Construído em torno de um ciclo: PLAY → CHANGE → RUN → SEE → UNDERSTAND. Mundos de variáveis e condicionais, uma progressão IF/ELSE em 10 níveis que retira andaimes aos poucos e painel docente por turma e equipe.' },
    outcome: { en: 'Variables (6 experiences), Conditionals (6 activities) and Extras, with roster login and saved progress.', pt: 'Variables (6 experiências), Conditionals (6 atividades) e Extras, com login por turma e progresso salvo.' },
    tech: ['TypeScript', 'React', 'Python in a Web Worker', 'CodeMirror', 'three.js', 'Supabase'],
    repo: gh('PIXPY'), demo: 'pixpy', path: 'PIXPY', accent: '#3b82f6',
  },
  {
    slug: 'sharpie', title: 'SHARPIE', year: '2026', kind: 'code', stage: S.mvp, role: ROLE_ALL,
    audience: { en: 'Middle school · 9th grade', pt: 'Fundamental II · 9º ano' },
    chapters: ['04'], disciplines: { design: 0.25, technology: 0.45, pedagogy: 0.3 },
    summary: { en: 'A C# playground in the browser, running on its own interpreter for a subset of C#, with games as final projects.', pt: 'Playground de C# no navegador, rodando num interpretador próprio de um subconjunto de C#, com jogos como projeto final.' },
    problem: { en: 'School devices cannot install a C# toolchain, and console exercises feel abstract to 14-year-olds.', pt: 'Os dispositivos da escola não instalam um ambiente C#, e exercícios de console parecem abstratos para jovens de 14 anos.' },
    process: { en: 'A custom interpreter in a Web Worker, then a hub of activities: WriteLine Playground, Memory Machine, STOP, Mathler, Final Bosses and a final project (Backrooms Run + Switchyard + Repair Shop).', pt: 'Um interpretador próprio em Web Worker e um hub de atividades: WriteLine Playground, Memory Machine, STOP, Mathler, Final Bosses e projeto final (Backrooms Run + Switchyard + Repair Shop).' },
    outcome: { en: 'Deployed with GitHub Pages; used with the 9th-grade classes.', pt: 'Publicado no GitHub Pages; usado com as turmas de 9º ano.' },
    tech: ['TypeScript', 'React', 'Custom C# interpreter', 'Web Worker', 'KaTeX', 'three.js', 'Supabase'],
    live: 'https://leomelchior21.github.io/SHARPIE/', repo: gh('SHARPIE'), demo: 'sharpie', path: 'SHARPIE', accent: '#6ea4ff',
  },
  {
    slug: 'coldcase', title: 'COLD CASE', year: '2026', kind: 'game', stage: S.done, role: ROLE_ALL,
    audience: { en: 'Groups of four sharing one iPad', pt: 'Grupos de quatro estudantes por iPad' },
    chapters: ['02', '04'], disciplines: { design: 0.35, technology: 0.3, pedagogy: 0.35 },
    summary: { en: 'A local-first investigation: eight stages solved with small Python or C# programs, evidence, suspects and a final deduction.', pt: 'Investigação local-first: oito etapas resolvidas com pequenos programas em Python ou C#, evidências, suspeitos e dedução final.' },
    problem: { en: 'One iPad, four students. Collaboration usually collapses into one person typing.', pt: 'Um iPad, quatro estudantes. A colaboração costuma virar uma pessoa digitando.' },
    process: { en: 'Fixed program templates with value and expression fields, own Python and C# interpreters (no eval), and a mystery structure that needs every voice at the table.', pt: 'Modelos de programa fixos com campos de valor e expressão, interpretadores próprios de Python e C# (sem eval) e uma estrutura de mistério que precisa de todas as vozes da mesa.' },
    outcome: { en: 'Complete and running; shared in class through one HTTPS link.', pt: 'Concluído e operacional; compartilhado em aula por um link HTTPS.' },
    tech: ['TypeScript', 'React', 'Python + C# interpreters', 'Playwright', 'Vitest'],
    repo: gh('coldcase'), demo: 'coldcase', path: 'COLDCASE', accent: '#e4572e',
  },
  {
    slug: 'jamboo', title: 'JamBoo', year: '2026', kind: 'teacher', stage: S.done, role: ROLE_ALL,
    audience: { en: 'Teachers · whole-class play', pt: 'Professores · jogo com a turma toda' },
    chapters: ['02'], disciplines: { design: 0.45, technology: 0.25, pedagogy: 0.3 },
    summary: { en: 'A team quiz board built by the teacher from a curated question bank (category → subject → topic → subtopic).', pt: 'Quiz em tabuleiro para equipes, montado pelo professor a partir de um banco curado de perguntas (categoria → matéria → tópico → subtópico).' },
    problem: { en: 'Review lessons need energy, but teachers have minutes, not hours, to prepare them.', pt: 'Aulas de revisão precisam de energia, mas o professor tem minutos, não horas, para prepará-las.' },
    process: { en: 'Two pages only: a builder and a board. A strict flat “bento” visual system so the board reads from the back of the room.', pt: 'Só duas páginas: construtor e tabuleiro. Um sistema visual “bento” plano e rígido, legível do fundo da sala.' },
    outcome: { en: 'Live at jamboo.leomaker.app.', pt: 'No ar em jamboo.leomaker.app.' },
    tech: ['HTML', 'CSS', 'JavaScript', 'Playwright', 'Vercel'],
    live: 'https://jamboo.leomaker.app', repo: gh('JamBoo'), demo: 'jamboo', path: 'JamBoo', accent: '#ffb000',
  },
  {
    slug: 'ardudeck', title: 'ArduDeck · Ardu OS', year: '2026', kind: 'physical', stage: S.proto, role: ROLE_ALL,
    audience: { en: 'Classroom physical computing', pt: 'Computação física em sala de aula' },
    chapters: ['01', '03'], disciplines: { design: 0.3, technology: 0.45, pedagogy: 0.25 },
    summary: { en: 'A classroom console: pick a sensor, a rule and an action in a touch flow editor, test live on a real Arduino Uno, then deploy.', pt: 'Console de sala de aula: escolha sensor, regra e ação num editor de fluxo por toque, teste ao vivo com um Arduino Uno real e implante.' },
    problem: { en: 'Arduino lessons stall on wiring errors and C++ syntax before students reach the idea.', pt: 'Aulas de Arduino travam em erros de ligação e de sintaxe C++ antes que o estudante chegue à ideia.' },
    process: { en: 'A flow editor that generates C++, compiles and uploads; its own bridge firmware; built for a Raspberry Pi 3 with a 7" screen or a 1366×768 school laptop.', pt: 'Editor de fluxo que gera C++, compila e envia; firmware de ponte próprio; pensado para Raspberry Pi 3 com tela de 7" ou notebook escolar 1366×768.' },
    outcome: { en: 'Working prototype with a desktop build. Real-board acceptance test pending.', pt: 'Protótipo funcional com versão desktop. Teste de aceitação com placa real pendente.' },
    tech: ['TypeScript', 'React', 'FastAPI', 'SQLite', 'arduino-cli', 'Web Serial', 'Electron'],
    live: 'https://ardudeck.vercel.app', repo: gh('Ardudeck'), demo: 'ardudeck', path: 'ARDUDECK-CONSOLE', accent: '#00a6a6',
  },
  {
    slug: 'modbox', title: 'MODBOX', year: '2026', kind: 'game', stage: S.mvp, role: ROLE_ALL,
    audience: { en: 'Students · iPad classroom', pt: 'Estudantes · sala com iPads' },
    chapters: ['02', '04'], disciplines: { design: 0.4, technology: 0.35, pedagogy: 0.25 },
    summary: { en: 'A programmable arcade: play original games and change their variables and rules (mods) in Python, Swift or C# while they run.', pt: 'Fliperama programável: jogue jogos originais e altere variáveis e regras (mods) em Python, Swift ou C# enquanto o jogo roda.' },
    problem: { en: 'Students love games but rarely see the code that makes them behave.', pt: 'Estudantes amam jogos, mas raramente veem o código que os faz funcionar.' },
    process: { en: '16 original games, a shared interpreter, Free Play plus optional 8-step campaigns, and a Unity studio for the 3D models.', pt: '16 jogos originais, interpretador próprio, modo Free Play e campanhas opcionais de 8 etapas, e um estúdio Unity para os modelos 3D.' },
    outcome: { en: 'Working MVP with coins, free games and a build mode.', pt: 'MVP funcional com moedas, jogos gratuitos e modo de construção.' },
    tech: ['TypeScript', 'React', 'three.js / WebGL', 'Custom interpreter', 'Zustand', 'Unity'],
    repo: gh('ModBox'), demo: 'modbox', path: 'MODBOX', accent: '#ff3d7f',
  },
  {
    slug: 'output-league', title: 'Output League', year: '2026', kind: 'game', stage: S.mvp, role: ROLE_ALL,
    audience: { en: '7th, 8th and 9th grade', pt: '7º, 8º e 9º anos' },
    chapters: ['04'], disciplines: { design: 0.35, technology: 0.35, pedagogy: 0.3 },
    summary: { en: 'An arena game about reading code: read the program and drive the car to the goal with the correct output.', pt: 'Jogo de arena sobre leitura de código: leia o programa e conduza o carro até o gol com a saída correta.' },
    problem: { en: 'Tracing code is a core skill, and the least fun to practise.', pt: 'Rastrear código é uma habilidade central e a menos divertida de praticar.' },
    process: { en: 'One mechanic, three languages: Python (7th), Swift (8th), C# (9th), built on Phaser.', pt: 'Uma mecânica, três linguagens: Python (7º), Swift (8º), C# (9º), feito em Phaser.' },
    outcome: { en: 'Working MVP with class login.', pt: 'MVP funcional com login por turma.' },
    tech: ['TypeScript', 'React', 'Phaser 3', 'Supabase', 'Playwright'],
    repo: gh('output-league'), demo: 'output-league', path: 'OUTPUT-LEAGUE', accent: '#22c55e',
  },
  {
    slug: 'pyxies', title: 'Pyxies', year: '2026', kind: 'game', stage: S.proto, role: ROLE_ALL,
    audience: { en: 'Middle school', pt: 'Fundamental II' },
    chapters: ['04'], disciplines: { design: 0.4, technology: 0.35, pedagogy: 0.25 },
    summary: { en: 'An original open-world RPG of creatures made of Python: battles are challenges (predict the output, trace a variable, order lines).', pt: 'RPG original de mundo aberto com criaturas feitas de Python: as batalhas são desafios (prever saída, rastrear variável, ordenar linhas).' },
    problem: { en: 'Practice needs a reason to come back tomorrow.', pt: 'A prática precisa de um motivo para voltar amanhã.' },
    process: { en: 'Exploration, six mini-games, duels with hidden tests and builds paid with Python. Procedural art and its own sound synthesis.', pt: 'Exploração, seis mini-jogos, duelos com testes ocultos e construções pagas com Python. Arte procedural e síntese de som própria.' },
    outcome: { en: 'Working prototype; uses the PixPy class roster.', pt: 'Protótipo funcional; usa o login de turmas do PixPy.' },
    tech: ['TypeScript', 'React', 'CodeMirror', 'Procedural art', 'Web Audio', 'Supabase'],
    repo: gh('PokePy'), demo: 'pyxies', path: 'POKEPY', accent: '#a855f7',
  },
  {
    slug: 'makerpress', title: 'MakerPress', year: '2026', kind: 'physical', stage: S.mvp, role: ROLE_ALL,
    audience: { en: 'Elementary & high school practice', pt: 'Prática do Fundamental e Médio' },
    chapters: ['01', '05'], disciplines: { design: 0.4, technology: 0.35, pedagogy: 0.25 },
    summary: { en: 'A native, offline Android app that prints paper activities on a 58 mm Bluetooth thermal printer.', pt: 'App Android nativo e offline que imprime atividades em papel numa impressora térmica Bluetooth de 58 mm.' },
    problem: { en: 'Screens everywhere. Some practice is better on a small strip of paper you can fold and keep.', pt: 'Telas por todo lado. Certas práticas funcionam melhor numa tira de papel que se dobra e se guarda.' },
    process: { en: 'Sudoku, word search, math challenges (geometry, functions, Bhaskara, physics), Kakooma, dot-to-dot and original paper games, PT-BR/EN, linked to BNCC skills.', pt: 'Sudoku, caça-palavras, desafios de matemática (geometria, funções, Bhaskara, física), Kakooma, ligue-os-pontos e jogos de papel originais, PT-BR/EN, ligados à BNCC.' },
    outcome: { en: 'Released as v1.2.0 through GitHub Releases.', pt: 'Lançado como v1.2.0 pelo GitHub Releases.' },
    tech: ['Kotlin', 'Jetpack Compose', 'Room', 'ESC/POS', 'Bluetooth'],
    repo: gh('makerpress'), demo: 'makerpress', path: 'MAKERPASS', accent: '#f97316',
  },
  {
    slug: 'hexcity', title: 'HexCity', year: '2026', kind: 'city', stage: S.mvp, role: ROLE_ALL,
    audience: { en: '9th grade · 4 classes · 28 groups', pt: '9º ano · 4 turmas · 28 grupos' },
    chapters: ['01', '03', '05'], disciplines: { design: 0.35, technology: 0.35, pedagogy: 0.3 },
    summary: { en: 'Smart City project: students build modular hexagonal city models with Arduino, sensors and digital fabrication.', pt: 'Projeto Smart City: estudantes constroem maquetes hexagonais modulares com Arduino, sensores e fabricação digital.' },
    problem: { en: 'A city is too big to understand. A hexagon on a table is not.', pt: 'Uma cidade é grande demais para entender. Um hexágono sobre a mesa, não.' },
    process: { en: 'A web platform to support the build: component simulator, city simulation, SWOT, guided focus questions, an ideation draw and a projects explorer, in PT-BR/EN.', pt: 'Uma plataforma web para apoiar a construção: simulador de componentes, simulação da cidade, SWOT, perguntas guiadas, sorteador de ideação e explorador de projetos, em PT-BR/EN.' },
    outcome: { en: 'Used across the 9th-grade Smart City project.', pt: 'Usado no projeto Smart City do 9º ano.' },
    tech: ['Next.js', 'React', 'TypeScript', 'Arduino', 'Laser cutting', '3D printing'],
    repo: gh('HexCity'), demo: 'hexcity', path: 'HexCity-Qwen', accent: '#14b8a6',
  },
  {
    slug: 'sus-urb', title: 'Cidade Solarpunk', year: '2026', kind: 'city', stage: S.done, role: ROLE_ALL,
    audience: { en: '7th grade · families at the culture fair', pt: '7º ano · famílias na feira cultural' },
    chapters: ['05', '06'], disciplines: { design: 0.4, technology: 0.2, pedagogy: 0.4 },
    summary: { en: 'Sustainable Urbanization: students investigate São Paulo and design solutions for future cities. A one-page exhibition site for the fair.', pt: 'Urbanização Sustentável: estudantes investigam São Paulo e criam soluções para cidades do futuro. Site expositivo de uma página para a feira.' },
    problem: { en: 'Families see the final model, not the thinking behind it.', pt: 'As famílias veem a maquete final, não o pensamento por trás dela.' },
    process: { en: 'São Paulo context, Golden Circle, 4E’s, biomimicry, the city master plan, the maker process and SDGs, with bilingual guiding questions per project.', pt: 'Contexto de São Paulo, Golden Circle, 4E’s, biomimética, Plano Diretor, processo maker e ODS, com perguntas orientadoras bilíngues por projeto.' },
    outcome: { en: 'Presented at the school culture fair.', pt: 'Apresentado na feira cultural da escola.' },
    tech: ['Next.js', 'React', 'Framer Motion', 'Maker process'],
    live: 'https://sus-urb.vercel.app', repo: gh('sus-urb'), path: 'Sus-urb', cover: '/projects/sus-urb/cover.jpg', accent: '#84cc16',
  },
  {
    slug: 'urban-lens', title: 'Urban Lens', year: '2026', kind: 'city', stage: S.legacy, role: ROLE_ALL,
    audience: { en: 'Middle & high school', pt: 'Fundamental II e Médio' },
    chapters: ['04', '06'], disciplines: { design: 0.3, technology: 0.35, pedagogy: 0.35 },
    summary: { en: 'An urban-crisis simulator for São Paulo: toggle system layers on a map and deduce the hidden root causes behind visible effects.', pt: 'Simulador de crises urbanas de São Paulo: ligue camadas de sistemas no mapa e deduza as causas ocultas por trás dos efeitos visíveis.' },
    problem: { en: 'Students describe what they see in a city. The causes are invisible.', pt: 'Estudantes descrevem o que veem numa cidade. As causas são invisíveis.' },
    process: { en: 'Six iterations: data layers and a 3D scene, an authored 2D map, investigative scenarios with distractors, and an AI adviser replaced by a deterministic engine.', pt: 'Seis iterações: camadas de dados e cena 3D, mapa 2D autoral, cenários investigativos com distratores e um assessor de IA trocado por um motor determinístico.' },
    outcome: { en: 'Its ideas live on in HexCity and Cidade Solarpunk.', pt: 'Suas ideias seguem vivas no HexCity e na Cidade Solarpunk.' },
    tech: ['MapLibre', 'Next.js', 'Vercel serverless', 'DeepSeek'],
    repo: gh('urbanlens'), demo: 'urban-lens', path: 'OLD/UrbanLens-AG', accent: '#ef4444',
  },
  {
    slug: 'kairos', title: 'Kairos', year: '2026', kind: 'teacher', stage: S.legacy, role: ROLE_ALL,
    audience: { en: 'Students from 5th grade to high school', pt: 'Estudantes do 5º ano ao Ensino Médio' },
    chapters: ['04', '06'], disciplines: { design: 0.3, technology: 0.3, pedagogy: 0.4 },
    summary: { en: 'A Socratic thinking partner. Its guide, “Kai”, never gives the answer: it asks one question deeper each time.', pt: 'Um parceiro de pensamento socrático. O guia, “Kai”, nunca dá a resposta: pergunta um nível mais fundo a cada vez.' },
    problem: { en: 'AI that answers everything takes away the thinking.', pt: 'Uma IA que responde tudo tira o pensamento do estudante.' },
    process: { en: 'Grade-aware prompts, curriculum context and hidden tags ([DEPTH], [CONN], [FINAL]) parsed by the front end to track depth of understanding.', pt: 'Prompts sensíveis à série, contexto curricular e tags ocultas ([DEPTH], [CONN], [FINAL]) lidas pelo front end para acompanhar a profundidade da compreensão.' },
    outcome: { en: 'Four implementations explored; archived as research for later work.', pt: 'Quatro implementações exploradas; arquivado como pesquisa para trabalhos futuros.' },
    tech: ['Next.js', 'HTML', 'LLM proxy (DeepSeek · LM Studio · Groq)'],
    repo: gh('Kairos'), demo: 'kairos', path: 'OLD/KAIROS-qwen', accent: '#d4a373',
  },
  {
    slug: 'edumake', title: 'EduMake', year: '2026', kind: 'teacher', stage: S.proto, role: ROLE_ALL,
    audience: { en: 'Brazilian K-12 teachers', pt: 'Professores da Educação Básica' },
    chapters: ['02', '06'], disciplines: { design: 0.35, technology: 0.3, pedagogy: 0.35 },
    summary: { en: 'Tools for teachers: an edtech catalogue searchable by BNCC skill, AI application ideas and a printable inquiry sheet.', pt: 'Ferramentas para professores: catálogo edtech pesquisável por habilidade da BNCC, ideias de aplicação com IA e ficha investigativa impressa.' },
    problem: { en: 'Teachers know the skill they need to teach, not which of hundreds of tools fits it.', pt: 'O professor sabe a habilidade que precisa ensinar, não qual de centenas de ferramentas serve.' },
    process: { en: 'Search by BNCC competency (including BNCC Computação), AI-generated ideas, and a hypothesis → investigation → conclusion sheet.', pt: 'Busca por competência da BNCC (incluindo BNCC Computação), ideias geradas por IA e ficha hipótese → investigação → conclusão.' },
    outcome: { en: 'Working prototype.', pt: 'Protótipo funcional.' },
    tech: ['HTML', 'CSS', 'JavaScript', 'Supabase', 'DeepSeek'],
    repo: gh('EduMake'), demo: 'edumake', path: 'EduMake', accent: '#0ea5e9',
  },
  {
    slug: 'biomimi', title: 'BioMimi', year: '2026', kind: 'lab', stage: S.mvp, role: ROLE_ALL,
    audience: { en: 'Classroom iPads', pt: 'iPads em sala de aula' },
    chapters: ['06'], disciplines: { design: 0.4, technology: 0.25, pedagogy: 0.35 },
    summary: { en: 'Biomimicry platform: explore organisms by kingdom, technology and problem, compare them, draw maker missions and play together.', pt: 'Plataforma de biomimética: explore organismos por reino, tecnologia e problema, compare, sorteie missões maker e jogue em grupo.' },
    problem: { en: 'Nature has solved most design problems already. Students rarely look there first.', pt: 'A natureza já resolveu boa parte dos problemas de design. Estudantes raramente olham para lá primeiro.' },
    process: { en: 'Filters, comparison, a “What is Biomimicry” page, a maker mission draw and peer-to-peer multiplayer.', pt: 'Filtros, comparação, página “O que é Biomimética”, sorteio de missões maker e multijogador P2P.' },
    outcome: { en: 'Working MVP.', pt: 'MVP funcional.' },
    tech: ['HTML', 'CSS', 'JavaScript', 'WebRTC (PeerJS)'],
    live: 'https://biomimi.vercel.app', repo: gh('biomimi'), demo: 'biomimi', path: 'BIOMIMI', accent: '#10b981',
  },
  {
    slug: 'fishuino', title: 'Fishuino', year: '2026', kind: 'physical', stage: S.proto, role: ROLE_ALL,
    audience: { en: 'Arduino beginners', pt: 'Iniciantes em Arduino' },
    chapters: ['02', '03'], disciplines: { design: 0.35, technology: 0.35, pedagogy: 0.3 },
    summary: { en: 'Catch & Circuit: fish Arduino components and assemble working circuits, with a classroom “chaos” mode.', pt: 'Catch & Circuit: pesque componentes de Arduino e monte circuitos que funcionam, com modo “caos” para a turma.' },
    problem: { en: 'Component names and roles are hard to memorise from a list.', pt: 'Nomes e funções de componentes são difíceis de decorar numa lista.' },
    process: { en: 'Canvas 2D physics, Web Audio and dual D-pad touch controls designed after testing with students; class lobby by name and room.', pt: 'Física em Canvas 2D, Web Audio e controles de toque com dois D-pads desenhados após testes com estudantes; lobby por nome e sala.' },
    outcome: { en: 'Working prototype.', pt: 'Protótipo funcional.' },
    tech: ['Canvas 2D', 'Web Audio', 'JavaScript', 'Supabase'],
    repo: gh('fishuino'), demo: 'fishuino', path: 'fishuino', accent: '#38bdf8',
  },
  {
    slug: 'profe', title: 'Profe', year: '2026', kind: 'teacher', stage: S.mvp, role: ROLE_ALL,
    audience: { en: 'Teachers, coordinators, family meetings', pt: 'Professores, coordenação, reuniões com famílias' },
    chapters: ['04', '06'], disciplines: { design: 0.4, technology: 0.3, pedagogy: 0.3 },
    summary: { en: 'A pedagogical reading of report cards: class view, each student’s path by term, “needs attention” lists and a family-meeting mode.', pt: 'Leitura pedagógica de boletins: visão de turma, trajetória de cada estudante por bimestre, listas “merecem atenção” e modo reunião com famílias.' },
    problem: { en: 'Grades live in PDFs. Patterns that matter stay hidden.', pt: 'As notas vivem em PDFs. Os padrões que importam ficam escondidos.' },
    process: { en: 'Python extraction of report cards into a static dashboard. Data is encrypted in the browser (AES-256-GCM). School data is never shown here.', pt: 'Extração dos boletins com Python para um painel estático. Os dados são criptografados no navegador (AES-256-GCM). Nenhum dado escolar aparece aqui.' },
    outcome: { en: 'Working MVP with PDF/ZIP summaries per student.', pt: 'MVP funcional com resumos em PDF/ZIP por estudante.' },
    tech: ['JavaScript', 'Python (PyMuPDF)', 'Web Crypto', 'jsPDF'],
    demo: 'profe', path: 'NOTAS-26', accent: '#64748b',
  },
  {
    slug: 'plano', title: 'Study Plan', year: '2026', kind: 'teacher', stage: S.mvp, role: ROLE_ALL,
    audience: { en: '6th–8th grade and school staff', pt: '6º a 8º ano e coordenação' },
    chapters: ['06'], disciplines: { design: 0.35, technology: 0.35, pedagogy: 0.3 },
    summary: { en: 'A study-plan generator with deterministic rules: students enter priorities and free time and get weeks, sessions and steps with reasons.', pt: 'Gerador de planos de estudo com regras determinísticas: o estudante informa prioridades e disponibilidade e recebe semanas, sessões e etapas com justificativa.' },
    problem: { en: 'Students are told to “study more”, rarely shown how to plan it.', pt: 'Dizem ao estudante para “estudar mais”, raramente mostram como planejar.' },
    process: { en: 'Rules a teacher can explain, a PDF export, and an admin panel for the exam calendar.', pt: 'Regras que o professor consegue explicar, exportação em PDF e painel administrativo com calendário de provas.' },
    outcome: { en: 'Working MVP.', pt: 'MVP funcional.' },
    tech: ['Next.js', 'TypeScript', 'Zod', 'jsPDF', 'exceljs'],
    repo: gh('planodeestudos-lc'), path: 'PLANO-DE-ESTUDO-LC', accent: '#8b5cf6',
  },
  {
    slug: 'atlas', title: 'ATLAS', year: '2026', kind: 'lab', stage: S.proto, role: ROLE_ALL,
    audience: { en: 'Middle & high school sciences', pt: 'Ciências no Fundamental e Médio' },
    chapters: ['06'], disciplines: { design: 0.35, technology: 0.35, pedagogy: 0.3 },
    summary: { en: 'An explorable atlas of mathematics, physics and chemistry: concepts, sliders, a problem engine and a mastery engine.', pt: 'Atlas explorável de Matemática, Física e Química: conceitos, sliders, motor de problemas e motor de maestria.' },
    problem: { en: '“Hard” often just means “not enough support yet”.', pt: '“Difícil” muitas vezes só quer dizer “ainda sem apoio suficiente”.' },
    process: { en: 'Difficulty is treated as a level of support, not a level of student.', pt: 'Dificuldade tratada como nível de apoio, não como nível do estudante.' },
    outcome: { en: 'Working prototype.', pt: 'Protótipo funcional.' },
    tech: ['Next.js', 'React', 'TypeScript', 'Vitest'],
    repo: gh('atlas'), path: 'ATLAS', accent: '#f43f5e',
  },
  {
    slug: 'social', title: 'SOCIAL', year: '2026', kind: 'lab', stage: S.proto, role: ROLE_ALL,
    audience: { en: 'Middle & high school', pt: 'Fundamental II e Médio' },
    chapters: ['06'], disciplines: { design: 0.45, technology: 0.2, pedagogy: 0.35 },
    summary: { en: 'A discovery experience: an infinite-zoom map of social and political concepts with a living glossary and choice dilemmas.', pt: 'Uma experiência de descoberta: mapa de zoom infinito de conceitos sociais e políticos, com glossário vivo e dilemas de escolha.' },
    problem: { en: 'Abstract civic vocabulary rarely connects to real choices.', pt: 'O vocabulário cívico abstrato raramente se conecta a escolhas reais.' },
    process: { en: 'Concepts as nodes, dilemmas as paths, characters as guides.', pt: 'Conceitos como nós, dilemas como caminhos, personagens como guias.' },
    outcome: { en: 'Working prototype.', pt: 'Protótipo funcional.' },
    tech: ['HTML', 'CSS', 'JavaScript'],
    repo: gh('Social'), demo: 'social', path: 'Social', accent: '#eab308',
  },
  {
    slug: 'citylab', title: 'CityLab', year: '2026', kind: 'lab', stage: S.proto, role: ROLE_ALL,
    audience: { en: 'Experiment', pt: 'Experimento' },
    chapters: ['03'], disciplines: { design: 0.3, technology: 0.5, pedagogy: 0.2 },
    summary: { en: 'A 3D lab controlled by hand tracking: build structures, test scenarios, and a wind lab with a wind field and tower generator.', pt: 'Laboratório 3D controlado por rastreamento de mãos: estruturas, cenários e um laboratório de vento com campo de vento e gerador de torres.' },
    problem: { en: 'Engineering ideas are easier to feel than to read.', pt: 'Ideias de engenharia são mais fáceis de sentir do que de ler.' },
    process: { en: 'MediaPipe hand tracking driving a 3D scene.', pt: 'Rastreamento de mãos com MediaPipe controlando uma cena 3D.' },
    outcome: { en: 'Experimental build.', pt: 'Versão experimental.' },
    tech: ['Next.js', 'three.js', 'MediaPipe'],
    repo: gh('CityLab'), path: 'CityLab', accent: '#06b6d4',
  },
  {
    slug: 'stem-lab', title: 'STEM Lab', year: '2019–', kind: 'physical', stage: S.ongoing, role: { en: 'Curriculum, teaching, maker space', pt: 'Currículo, docência, sala maker' },
    audience: { en: 'Early years to high school', pt: 'Educação Infantil ao Ensino Médio' },
    chapters: ['03', '05', '06'], disciplines: { design: 0.3, technology: 0.3, pedagogy: 0.4 },
    summary: { en: 'Original Maker & STEAM electives at Escola Móbile and Escola Lourenço Castanho: programming, robotics, 3D printing and laser cutting.', pt: 'Eletivas autorais de Maker & STEAM nas escolas Móbile e Lourenço Castanho: programação, robótica, impressão 3D e corte a laser.' },
    problem: { en: 'Maker spaces fill up with machines; learning needs a plan.', pt: 'Salas maker se enchem de máquinas; aprender precisa de um plano.' },
    process: { en: 'Interdisciplinary projects with hand tools, automation, 3D printing and laser cutting, designed as curriculum.', pt: 'Projetos interdisciplinares com ferramentas manuais, automação, impressão 3D e corte a laser, desenhados como currículo.' },
    outcome: { en: 'Ongoing. TODO: add photos of student builds (with consent).', pt: 'Em curso. TODO: adicionar fotos de projetos dos estudantes (com autorização).' },
    tech: ['Arduino', 'Tinkercad', '3D printing', 'Laser cutting', 'iPad + Arduino'],
    accent: '#c6ff1e',
  },
  {
    slug: 'orixas', title: 'ORIXÁS', year: '2026', kind: 'game', stage: S.plan, role: { en: 'Game design', pt: 'Game design' },
    audience: { en: 'TODO', pt: 'TODO' },
    chapters: [], disciplines: { design: 0.5, technology: 0.2, pedagogy: 0.3 },
    summary: { en: 'A game in design, documented in a game design document. TODO: one-line description.', pt: 'Jogo em concepção, documentado num GDD. TODO: descrição de uma linha.' },
    problem: { en: 'TODO', pt: 'TODO' }, process: { en: 'TODO', pt: 'TODO' }, outcome: { en: 'In design.', pt: 'Em concepção.' },
    tech: ['Game design document'], path: 'ORIXAS', accent: '#b45309',
  },
  // archive
  { slug: 'fraktals', title: 'FRAKTALS', year: '2026', kind: 'game', stage: S.legacy, role: ROLE_ALL, audience: { en: 'Middle school', pt: 'Fundamental II' }, chapters: [], disciplines: { design: 0.3, technology: 0.4, pedagogy: 0.3 },
    summary: { en: 'A browser RPG where real Python (in a Web Worker) restores a broken “Fraktal”.', pt: 'RPG no navegador em que Python real (em Web Worker) restaura um “Fraktal” quebrado.' }, problem: { en: '', pt: '' }, process: { en: '', pt: '' }, outcome: { en: 'One playable chapter: print, variable, loop, conditional.', pt: 'Um capítulo jogável: print, variável, laço, condicional.' }, tech: ['Skulpt', 'Web Worker'], path: 'OLD/FRAKTALS', accent: '#7c3aed', archive: true },
  { slug: 'aurafarmerz', title: 'AuraFarmerz', year: '2026', kind: 'game', stage: S.legacy, role: ROLE_ALL, audience: { en: 'Middle school', pt: 'Fundamental II' }, chapters: [], disciplines: { design: 0.3, technology: 0.4, pedagogy: 0.3 },
    summary: { en: 'A farm game commanded by C# “recipes”: strings, ints, concatenation and Console.WriteLine.', pt: 'Jogo de fazenda comandado por “receitas” em C#: string, int, concatenação e Console.WriteLine.' }, problem: { en: '', pt: '' }, process: { en: '', pt: '' }, outcome: { en: 'Explored; ideas moved into SHARPIE.', pt: 'Explorado; ideias migraram para o SHARPIE.' }, tech: ['C#', 'JavaScript'], path: 'OLD/AuraFarmerz', accent: '#65a30d', archive: true },
  { slug: 'aurora', title: 'Aurora', year: '2026', kind: 'city', stage: S.legacy, role: ROLE_ALL, audience: { en: 'Middle school', pt: 'Fundamental II' }, chapters: [], disciplines: { design: 0.4, technology: 0.3, pedagogy: 0.3 },
    summary: { en: 'An investigative experience about Brazilian cities (Manaus, Pelotas, Petrolina) with mission briefings.', pt: 'Experiência investigativa sobre cidades brasileiras (Manaus, Pelotas, Petrolina) com briefings de missão.' }, problem: { en: '', pt: '' }, process: { en: '', pt: '' }, outcome: { en: 'Archived.', pt: 'Arquivado.' }, tech: ['React'], repo: gh('aurora-project-control-panel'), path: 'OLD/AURORA', accent: '#0891b2', archive: true },
  { slug: 'ybira', title: 'Project Ybira', year: '2026', kind: 'city', stage: S.legacy, role: ROLE_ALL, audience: { en: 'Middle school', pt: 'Fundamental II' }, chapters: [], disciplines: { design: 0.4, technology: 0.3, pedagogy: 0.3 },
    summary: { en: 'A solarpunk guide: the problem, sustainability by design, SDGs and a roadmap, on a MapLibre map.', pt: 'Guia solarpunk: o problema, sustentabilidade pelo design, ODS e roteiro, num mapa MapLibre.' }, problem: { en: '', pt: '' }, process: { en: '', pt: '' }, outcome: { en: 'Archived; grew into Cidade Solarpunk.', pt: 'Arquivado; virou a Cidade Solarpunk.' }, tech: ['React', 'MapLibre'], path: 'OLD/Project-Ybira', accent: '#16a34a', archive: true },
];

/** Every project has a cover and a gallery in public/projects/<slug>/ (see scripts/shots.mjs). */
for (const p of projects) {
  if (!p.cover) p.cover = `/projects/${p.slug}/cover.jpg`;
  p.shots = (SHOTS as Record<string, string[]>)[p.slug] || [];
}
const orixas = projects.find((p) => p.slug === 'orixas');
if (orixas) orixas.shotsNote = { en: 'Concept art and level design (the game is in design).', pt: 'Arte conceitual e level design (o jogo está em concepção).' };
const mp = projects.find((p) => p.slug === 'makerpress');
if (mp) mp.shotsNote = { en: 'Paper activities the app prints on the thermal printer.', pt: 'Atividades em papel que o app imprime na impressora térmica.' };

export const kinds: Record<Kind, L> = {
  code: { en: 'Learning to code', pt: 'Aprender a programar' },
  game: { en: 'Learning games', pt: 'Jogos de aprendizagem' },
  physical: { en: 'Physical computing & making', pt: 'Computação física & maker' },
  city: { en: 'Cities & systems', pt: 'Cidades & sistemas' },
  teacher: { en: 'Tools for teachers', pt: 'Ferramentas docentes' },
  lab: { en: 'Explorable labs', pt: 'Laboratórios exploráveis' },
};

export const bySlug = (s: string) => projects.find((p) => p.slug === s);
