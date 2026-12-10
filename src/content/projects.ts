/**
 * Project content. Edit freely.
 * - Text fields are { en, pt }.
 * - `live` / `repo` are public links. `TODO` = fill in (or confirm the repo is public).
 * - `demo` = key of a local demo served by vite.config.ts (dev only).
 * - `path` = folder inside the CODE workspace.
 * Facts come from the project folders and the AUDITORIA-TCC inventory. No metrics were invented.
 */
import SHOTS from './shots.json';
import LOGOS from './logos.json';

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
  logo?: string; // the project's own logo, from scripts/logos.py
  shots?: string[]; // gallery, from scripts/shots.mjs + scripts/shots_pick.py
  shotsNote?: L;
  accent: string;
  archive?: boolean;
  // the works area: three groups, and a richer project page
  group?: Group;
  platform?: L; // where it runs
  learn?: L; // what the learner practises
  facts?: [string, L][]; // a few numbers taken from the project itself (none invented)
  features?: L[];
  /** the big invitation on the project page: the live experience, or an open demo with fictional data */
  access?: { href: string; label: L; note?: L };
}
export type Group = 'open' | 'custom' | 'proto';
export const groups: { id: Group; title: L; sub: L }[] = [
  { id: 'open', title: { en: 'Open experiences', pt: 'Experiências abertas' }, sub: { en: 'Open to anyone: play and explore them now.', pt: 'Abertas a todos: jogue e explore agora.' } },
  { id: 'custom', title: { en: 'Custom in-house projects', pt: 'Projetos internos customizados' }, sub: { en: 'Made to measure for the school’s classes, teachers and families.', pt: 'Feitos sob medida para as turmas, professores e famílias da escola.' } },
  { id: 'proto', title: { en: 'Prototypes in development', pt: 'Protótipos em desenvolvimento' }, sub: { en: 'Ideas being built and tested.', pt: 'Ideias em construção e teste.' } },
];

const gh = (r: string) => `https://github.com/leomelchior21/${r}`;
const S = {
  done: { en: 'Complete & in use', pt: 'Concluído e operacional' },
  mvp: { en: 'First version ready', pt: 'Primeira versão pronta' },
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
    summary: { en: 'First steps in programming with Python: students change a line, press “run” and see right away what happened.', pt: 'Primeiros passos em programação com Python: o estudante muda uma linha, aperta “executar” e vê na hora o que aconteceu.' },
    problem: { en: 'First contact with programming usually starts with rules and the fear of getting it wrong. Students needed to see cause and effect before theory.', pt: 'O primeiro contato com programação costuma começar por regras e pelo medo de errar. Os estudantes precisavam ver causa e efeito antes da teoria.' },
    process: { en: 'Every activity follows the same loop: play, change, run, observe and understand. The class works through variables and “if… else” decisions, in levels that take the help away little by little. The teacher follows progress by class and by team.', pt: 'Toda atividade segue o mesmo ciclo: jogar, mudar, executar, observar e entender. A turma passa por variáveis e por decisões do tipo “se… senão”, em níveis que retiram a ajuda aos poucos. O professor acompanha o avanço por turma e por equipe.' },
    outcome: { en: 'Ready for the classroom, with class login and saved progress.', pt: 'Pronto para a sala de aula, com login por turma e progresso salvo.' },
    tech: ['TypeScript', 'React', 'Python in a Web Worker', 'CodeMirror', 'three.js', 'Supabase'],
    repo: gh('PIXPY'), demo: 'pixpy', path: 'PIXPY', accent: '#3b82f6',
  },
  {
    slug: 'sharpie', title: 'SHARPIE', year: '2026', kind: 'code', stage: S.mvp, role: ROLE_ALL,
    audience: { en: 'Middle school · 9th grade', pt: 'Fundamental II · 9º ano' },
    chapters: ['04'], disciplines: { design: 0.25, technology: 0.45, pedagogy: 0.3 },
    summary: { en: 'A C# programming lab that runs straight in the school’s browser, with nothing to install, and ends with the class making games.', pt: 'Um laboratório de programação em C# que roda direto no navegador da escola, sem instalar nada, e termina com a turma criando jogos.' },
    problem: { en: 'School computers can’t install development software, and text-only exercises feel distant to 14-year-olds.', pt: 'Os computadores da escola não permitem instalar programas de desenvolvimento, e exercícios só de texto parecem distantes para jovens de 14 anos.' },
    process: { en: 'Short, challenge-like activities (writing on screen, a memory game, sums to guess, “final bosses” by topic) lead to a final project with three games: Backrooms Run, Switchyard and Repair Shop.', pt: 'Atividades curtas e com cara de desafio (escrever na tela, jogo da memória, contas para adivinhar, “chefões” por tema) levam a um projeto final com três jogos: Backrooms Run, Switchyard e Repair Shop.' },
    outcome: { en: 'Published and used with the 9th-grade classes.', pt: 'Publicado e usado com as turmas de 9º ano.' },
    tech: ['TypeScript', 'React', 'Custom C# interpreter', 'Web Worker', 'KaTeX', 'three.js', 'Supabase'],
    live: 'https://leomelchior21.github.io/SHARPIE/', repo: gh('SHARPIE'), demo: 'sharpie', path: 'SHARPIE', accent: '#6ea4ff',
  },
  {
    slug: 'coldcase', title: 'COLD CASE', year: '2026', kind: 'game', stage: S.done, role: ROLE_ALL,
    audience: { en: 'Groups of four sharing one iPad', pt: 'Grupos de quatro estudantes por iPad' },
    chapters: ['02', '04'], disciplines: { design: 0.35, technology: 0.3, pedagogy: 0.35 },
    summary: { en: 'A mystery case to solve as a group: at each step the class writes small programs to reveal clues, question suspects and find the culprit.', pt: 'Um caso de mistério para resolver em grupo: a cada etapa, a turma escreve pequenos programas para revelar pistas, interrogar suspeitos e chegar ao culpado.' },
    problem: { en: 'One iPad, four students. In practice, collaboration usually turns into one person typing and three watching.', pt: 'Um iPad, quatro estudantes. Na prática, a colaboração costuma virar uma pessoa digitando e três olhando.' },
    process: { en: 'The mystery is designed to need every voice at the table: someone reads the code, someone checks the clues, someone decides. Programs come half-written and the group fills in the right values. It can be played in Python or C#.', pt: 'O mistério foi desenhado para precisar de todas as vozes da mesa: alguém lê o código, alguém confere as pistas, alguém decide. Os programas vêm prontos pela metade e o grupo completa os valores certos. Dá para jogar em Python ou em C#.' },
    outcome: { en: 'Complete and used in class, opened from a link, with no sign-up.', pt: 'Concluído e usado em aula, aberto por um link, sem cadastro.' },
    tech: ['TypeScript', 'React', 'Python + C# interpreters', 'Playwright', 'Vitest'],
    repo: gh('coldcase'), demo: 'coldcase', path: 'COLDCASE', accent: '#e4572e',
  },
  {
    slug: 'jamboo', title: 'JamBoo', year: '2026', kind: 'teacher', stage: S.done, role: ROLE_ALL,
    audience: { en: 'Teachers · whole-class play', pt: 'Professores · jogo com a turma toda' },
    chapters: ['02'], disciplines: { design: 0.45, technology: 0.25, pedagogy: 0.3 },
    summary: { en: 'A board quiz for the whole class to play in teams, put together by the teacher in minutes from a question bank organised by subject and topic.', pt: 'Um quiz em tabuleiro para a turma toda jogar em equipes, montado pelo professor em minutos a partir de um banco de perguntas organizado por matéria e tema.' },
    problem: { en: 'Review lessons need energy, but teachers have minutes, not hours, to prepare them.', pt: 'Aulas de revisão precisam de energia, mas o professor tem minutos, não horas, para prepará-las.' },
    process: { en: 'Just two screens: one to build the game and one to play it. The design is big and simple, so it reads from the back of the room on the projector.', pt: 'Só duas telas: uma para montar o jogo e outra para jogar. O visual é grande e simples, para ser lido do fundo da sala no projetor.' },
    outcome: { en: 'Live and open to any teacher.', pt: 'No ar e aberto a qualquer professor.' },
    tech: ['HTML', 'CSS', 'JavaScript', 'Playwright', 'Vercel'],
    live: 'https://jamboo.leomaker.app', repo: gh('JamBoo'), demo: 'jamboo', path: 'JamBoo', accent: '#ffb000',
  },
  {
    slug: 'ardudeck', title: 'ArduDeck', year: '2026', kind: 'physical', stage: S.proto, role: ROLE_ALL,
    audience: { en: 'Classroom physical computing', pt: 'Computação física em sala de aula' },
    chapters: ['01', '03'], disciplines: { design: 0.3, technology: 0.45, pedagogy: 0.25 },
    summary: { en: 'Arduino robotics built like a mind map: students connect “sense”, “decide” and “act” cards, test them on a real board and only then see the code.', pt: 'Robótica com Arduino montada como um mapa mental: o estudante liga cartas de “sentir”, “decidir” e “agir”, testa na placa de verdade e só depois vê o código.' },
    problem: { en: 'Robotics lessons often stall on swapped wires and typing errors before students get to the idea.', pt: 'Aulas de robótica costumam travar em fios trocados e erros de digitação antes que o estudante chegue à ideia.' },
    process: { en: 'A Windows app. Students draw how the project should behave, top to bottom (sense → decide → act), and test it live on the board. When they like the result, the map becomes a real program, sent to the board in about a second. It has a step-by-step guide, help with the wiring, and works in Portuguese and English.', pt: 'Um aplicativo para Windows. O estudante desenha o comportamento do projeto de cima para baixo (sentir → decidir → agir) e testa ao vivo na placa. Quando gosta do resultado, o mapa vira um programa de verdade, enviado à placa em cerca de um segundo. Tem guia passo a passo, ajuda com as ligações e funciona em português e inglês.' },
    outcome: { en: 'Version 1.0 ready for Windows. A classroom test with real boards is the next step.', pt: 'Versão 1.0 pronta para Windows. O teste em sala com placas reais é o próximo passo.' },
    tech: ['TypeScript', 'React', 'Electron', 'Arduino Uno', 'avr-g++', 'Own bridge firmware'],
    repo: gh('Ardudeck'), path: 'ARDUDECK-CONSOLE', accent: '#00a6a6',
  },
  {
    slug: 'modbox', title: 'MODBOX', year: '2026', kind: 'game', stage: S.mvp, role: ROLE_ALL,
    audience: { en: 'Students · iPad classroom', pt: 'Estudantes · sala com iPads' },
    chapters: ['02', '04'], disciplines: { design: 0.4, technology: 0.35, pedagogy: 0.25 },
    summary: { en: 'An arcade of games that can be modified: while the game runs, students change its rules (physics, points, the world) by writing short pieces of code.', pt: 'Um fliperama de jogos que podem ser modificados: com o jogo rodando, o estudante muda as regras (física, pontos, mundo) escrevendo pequenos trechos de código.' },
    problem: { en: 'Students love games but rarely see what makes a game work.', pt: 'Estudantes amam jogos, mas raramente veem o que faz um jogo funcionar.' },
    process: { en: '16 original games where every rule is something students can change, in Python, Swift or C#. There is a free mode with everything open, and optional campaigns of 8 guided challenges.', pt: '16 jogos originais em que cada regra é algo que o estudante pode alterar, em Python, Swift ou C#. Há um modo livre, com tudo liberado, e campanhas opcionais de 8 desafios guiados.' },
    outcome: { en: 'First version ready, with coins, free games and a build mode.', pt: 'Primeira versão pronta, com moedas, jogos gratuitos e um modo de construção.' },
    tech: ['TypeScript', 'React', 'three.js / WebGL', 'Custom interpreter', 'Zustand', 'Unity'],
    repo: gh('ModBox'), demo: 'modbox', path: 'MODBOX', accent: '#ff3d7f',
  },
  {
    slug: 'output-league', title: 'Output League', year: '2026', kind: 'game', stage: S.mvp, role: ROLE_ALL,
    audience: { en: '7th, 8th and 9th grade', pt: '7º, 8º e 9º anos' },
    chapters: ['04'], disciplines: { design: 0.35, technology: 0.35, pedagogy: 0.3 },
    summary: { en: 'An arena football game about reading programs: students read the code, work out the result and drive the car into the right goal.', pt: 'Um jogo de futebol de arena sobre ler programas: o estudante lê o código, descobre o resultado e leva o carro até o gol certo.' },
    problem: { en: 'Reading a program and predicting what it does is one of the most important programming skills, and one of the least fun to practise.', pt: 'Ler um programa e prever o que ele faz é uma das habilidades mais importantes da programação, e uma das menos divertidas de treinar.' },
    process: { en: 'The same game in three languages, one per school year: Python in 7th grade, Swift in 8th and C# in 9th.', pt: 'A mesma mecânica de jogo em três linguagens, uma para cada ano: Python no 7º, Swift no 8º e C# no 9º.' },
    outcome: { en: 'Open to anyone: pick a language and play, with progress saved on the device.', pt: 'Aberto a qualquer pessoa: escolha a linguagem e jogue, com o progresso salvo no próprio aparelho.' },
    tech: ['TypeScript', 'React', 'Phaser 3', 'Playwright'],
    repo: gh('output-league'), demo: 'output-league', path: 'OUTPUT-LEAGUE', accent: '#22c55e',
  },
  {
    slug: 'pyxies', title: 'Pyxies', year: '2026', kind: 'game', stage: S.proto, role: ROLE_ALL,
    audience: { en: 'Middle school', pt: 'Fundamental II' },
    chapters: ['04'], disciplines: { design: 0.4, technology: 0.35, pedagogy: 0.25 },
    summary: { en: 'An adventure game with creatures made of code: to win the battles, students solve small Python challenges.', pt: 'Um jogo de aventura com criaturas feitas de código: para vencer as batalhas, o estudante resolve pequenos desafios de Python.' },
    problem: { en: 'Practice needs a reason to come back tomorrow.', pt: 'A prática precisa de um motivo para voltar amanhã.' },
    process: { en: 'Students explore a valley, collect and train creatures and face arena masters. Every move is a challenge: predict what the program shows, follow a value as it changes, put lines in the right order. Art and sound were made for the game.', pt: 'O estudante explora um vale, coleciona e treina criaturas e enfrenta mestres de arena. Cada golpe é um desafio: prever o que o programa mostra, acompanhar um valor que muda, colocar linhas na ordem certa. Arte e sons foram criados para o jogo.' },
    outcome: { en: 'Playable prototype, open in the browser.', pt: 'Protótipo jogável, aberto no navegador.' },
    tech: ['TypeScript', 'React', 'CodeMirror', 'Procedural art', 'Web Audio', 'Supabase'],
    repo: gh('PokePy'), demo: 'pyxies', path: 'POKEPY', accent: '#a855f7',
  },
  {
    slug: 'makerpress', title: 'MakerPress', year: '2026', kind: 'physical', stage: S.mvp, role: ROLE_ALL,
    audience: { en: 'Elementary & high school practice', pt: 'Prática do Fundamental e Médio' },
    chapters: ['01', '05'], disciplines: { design: 0.4, technology: 0.35, pedagogy: 0.25 },
    summary: { en: 'An Android app that prints activities on a small thermal printer: sudoku, word search, maths challenges and paper games to take away.', pt: 'Um app de Android que imprime atividades numa pequena impressora térmica: sudoku, caça-palavras, desafios de matemática e jogos de papel para levar.' },
    problem: { en: 'Screens everywhere. Some practice is better on a small strip of paper you can fold and keep.', pt: 'Telas por todo lado. Certas práticas funcionam melhor numa tira de papel que se dobra e se guarda.' },
    process: { en: 'Sudoku, word search, maths challenges (geometry, functions, physics), dot-to-dot and original paper games, in Portuguese and English, linked to BNCC skills. Works without internet.', pt: 'Sudoku, caça-palavras, desafios de matemática (geometria, funções, física), ligue-os-pontos e jogos de papel originais, em português e inglês, ligados às habilidades da BNCC. Funciona sem internet.' },
    outcome: { en: 'Version 1.2 published.', pt: 'Versão 1.2 publicada.' },
    tech: ['Kotlin', 'Jetpack Compose', 'Room', 'ESC/POS', 'Bluetooth'],
    repo: gh('makerpress'), demo: 'makerpress', path: 'MAKERPASS', accent: '#f97316',
  },
  {
    slug: 'hexcity', title: 'HexCity', year: '2026', kind: 'city', stage: S.mvp, role: ROLE_ALL,
    audience: { en: '9th grade · 4 classes · 28 groups', pt: '9º ano · 4 turmas · 28 grupos' },
    chapters: ['01', '03', '05'], disciplines: { design: 0.35, technology: 0.35, pedagogy: 0.3 },
    summary: { en: 'Smart Cities project: in groups, students build hexagonal models of pieces of a city, with electronics, sensors and digital fabrication.', pt: 'Projeto de Cidades Inteligentes: em grupos, estudantes constroem maquetes hexagonais de pedaços de uma cidade, com eletrônica, sensores e fabricação digital.' },
    problem: { en: 'A city is too big to understand. A hexagon on a table is not.', pt: 'Uma cidade é grande demais para entender. Um hexágono sobre a mesa, não.' },
    process: { en: 'A platform supports the build: it simulates components and the city, guides an analysis of strengths and weaknesses, asks guiding questions and draws creative challenges. In Portuguese and English.', pt: 'Uma plataforma acompanha a construção: simula componentes e a cidade, guia a análise de forças e fraquezas, faz perguntas orientadoras e sorteia desafios de criação. Em português e inglês.' },
    outcome: { en: 'Used across the 9th-grade Smart City project.', pt: 'Usado no projeto Smart City do 9º ano.' },
    tech: ['Next.js', 'React', 'TypeScript', 'Arduino', 'Laser cutting', '3D printing'],
    repo: gh('HexCity'), path: 'HexCity-Qwen', accent: '#14b8a6',
  },
  {
    slug: 'sus-urb', title: 'Cidade Solarpunk', year: '2026', kind: 'city', stage: S.done, role: ROLE_ALL,
    audience: { en: '7th grade · families at the culture fair', pt: '7º ano · famílias na feira cultural' },
    chapters: ['05', '06'], disciplines: { design: 0.4, technology: 0.2, pedagogy: 0.4 },
    summary: { en: 'Sustainable Urbanization: 7th graders investigate São Paulo and design solutions for future cities. The site presents the projects to families at the culture fair.', pt: 'Urbanização Sustentável: estudantes do 7º ano investigam São Paulo e criam soluções para cidades do futuro. O site apresenta os projetos às famílias na feira cultural.' },
    problem: { en: 'Families see the final model, not the thinking behind it.', pt: 'As famílias veem a maquete final, não o pensamento por trás dela.' },
    process: { en: 'The site tells the projects’ journey: the São Paulo context, the city master plan, biomimicry, the maker process and the Sustainable Development Goals, with guiding questions in Portuguese and English for each group.', pt: 'O site conta o caminho dos projetos: o contexto de São Paulo, o Plano Diretor, a biomimética, o processo maker e os Objetivos de Desenvolvimento Sustentável, com perguntas orientadoras em português e inglês para cada grupo.' },
    outcome: { en: 'Presented at the school culture fair.', pt: 'Apresentado na feira cultural da escola.' },
    tech: ['Next.js', 'React', 'Framer Motion', 'Maker process'],
    live: 'https://sus-urb.vercel.app', repo: gh('sus-urb'), path: 'Sus-urb', cover: '/projects/sus-urb/cover.jpg', accent: '#84cc16',
  },
  {
    slug: 'urban-lens', title: 'Urban Lens', year: '2026', kind: 'city', stage: S.legacy, role: ROLE_ALL,
    audience: { en: 'Middle & high school', pt: 'Fundamental II e Médio' },
    chapters: ['04', '06'], disciplines: { design: 0.3, technology: 0.35, pedagogy: 0.35 },
    summary: { en: 'A simulator of São Paulo’s urban problems: students switch layers of information on the map on and off and investigate the hidden causes behind what they see.', pt: 'Um simulador de problemas urbanos de São Paulo: o estudante liga e desliga camadas de informação no mapa e investiga as causas escondidas por trás do que se vê.' },
    problem: { en: 'Students describe what they see in a city. The causes are invisible.', pt: 'Estudantes descrevem o que veem numa cidade. As causas são invisíveis.' },
    process: { en: 'It took six versions to reach this format: investigation scenarios with false leads, so students test hypotheses instead of guessing.', pt: 'Foram seis versões até chegar a este formato: cenários de investigação com pistas falsas, para que o estudante teste hipóteses em vez de adivinhar.' },
    outcome: { en: 'Its ideas live on in HexCity and Cidade Solarpunk.', pt: 'Suas ideias seguem vivas no HexCity e na Cidade Solarpunk.' },
    tech: ['MapLibre', 'Next.js', 'Vercel serverless', 'DeepSeek'],
    repo: gh('urbanlens'), demo: 'urban-lens', path: 'OLD/UrbanLens-AG', accent: '#ef4444',
  },
  {
    slug: 'edumake', title: 'EduMake', year: '2026', kind: 'teacher', stage: S.proto, role: ROLE_ALL,
    audience: { en: 'Brazilian K-12 teachers', pt: 'Professores da Educação Básica' },
    chapters: ['02', '06'], disciplines: { design: 0.35, technology: 0.3, pedagogy: 0.35 },
    summary: { en: 'Tools for teachers: find digital platforms from the BNCC skill you want to teach, get ideas for using them in class and print an inquiry sheet.', pt: 'Ferramentas para professores: encontrar plataformas digitais a partir da habilidade da BNCC que se quer ensinar, receber ideias de uso em aula e imprimir uma ficha de investigação.' },
    problem: { en: 'Teachers know the skill they need to teach, not which of hundreds of tools fits it.', pt: 'O professor sabe a habilidade que precisa ensinar, não qual de centenas de ferramentas serve.' },
    process: { en: 'Search by BNCC skill (BNCC Computing included), suggestions for use generated with AI, and a sheet for the class: hypothesis, investigation and conclusion.', pt: 'Busca por habilidade da BNCC (incluindo a BNCC Computação), sugestões de uso geradas com inteligência artificial e uma ficha para a turma: hipótese, investigação e conclusão.' },
    outcome: { en: 'Working prototype.', pt: 'Protótipo funcional.' },
    tech: ['HTML', 'CSS', 'JavaScript', 'Supabase', 'DeepSeek'],
    repo: gh('EduMake'), demo: 'edumake', path: 'EduMake', accent: '#0ea5e9',
  },
  {
    slug: 'biomimi', title: 'BioMimis', year: '2026', kind: 'lab', stage: S.mvp, role: ROLE_ALL,
    audience: { en: 'Classroom iPads', pt: 'iPads em sala de aula' },
    chapters: ['06'], disciplines: { design: 0.4, technology: 0.25, pedagogy: 0.35 },
    summary: { en: 'A biomimicry platform: students discover how plants and animals solve problems and turn those ideas into maker projects.', pt: 'Uma plataforma de biomimética: estudantes descobrem como plantas e animais resolvem problemas e transformam essas ideias em projetos maker.' },
    problem: { en: 'Nature has solved most design problems already. Students rarely look there first.', pt: 'A natureza já resolveu boa parte dos problemas de design. Estudantes raramente olham para lá primeiro.' },
    process: { en: 'Organisms sorted by kingdom, technology and problem, side-by-side comparison, a page explaining what biomimicry is, a maker mission draw and group play across devices.', pt: 'Organismos organizados por reino, tecnologia e problema, comparação lado a lado, uma página que explica o que é biomimética, sorteio de missões maker e jogo em grupo entre aparelhos.' },
    outcome: { en: 'First version ready.', pt: 'Primeira versão pronta.' },
    tech: ['HTML', 'CSS', 'JavaScript', 'WebRTC (PeerJS)'],
    live: 'https://biomimi.vercel.app', repo: gh('biomimi'), demo: 'biomimi', path: 'BIOMIMI', accent: '#10b981',
  },
  {
    slug: 'fishuino', title: 'Fishuino', year: '2026', kind: 'physical', stage: S.proto, role: ROLE_ALL,
    audience: { en: 'Arduino beginners', pt: 'Iniciantes em Arduino' },
    chapters: ['02', '03'], disciplines: { design: 0.35, technology: 0.35, pedagogy: 0.3 },
    summary: { en: 'A fishing game where the fish are Arduino parts: the class catches the components and builds circuits that work.', pt: 'Um jogo de pescaria em que os peixes são peças de Arduino: a turma pesca os componentes e monta circuitos que funcionam.' },
    problem: { en: 'Component names and roles are hard to memorise from a list.', pt: 'Nomes e funções de componentes são difíceis de decorar numa lista.' },
    process: { en: 'Touch controls redesigned after testing with students, its own sounds, and a “chaos” mode where the whole class plays together in one room.', pt: 'Controles de toque redesenhados depois de testes com estudantes, sons próprios e um modo “caos” em que a turma toda joga junta numa sala.' },
    outcome: { en: 'Working prototype.', pt: 'Protótipo funcional.' },
    tech: ['Canvas 2D', 'Web Audio', 'JavaScript', 'Supabase'],
    repo: gh('fishuino'), demo: 'fishuino', path: 'fishuino', accent: '#38bdf8',
  },
  {
    slug: 'profe', title: 'Profe', year: '2026', kind: 'teacher', stage: S.mvp, role: ROLE_ALL,
    audience: { en: 'Teachers, coordinators, family meetings', pt: 'Professores, coordenação, reuniões com famílias' },
    chapters: ['04', '06'], disciplines: { design: 0.4, technology: 0.3, pedagogy: 0.3 },
    summary: { en: 'A dashboard that turns report cards into a pedagogical reading: the class view, each student’s path through the year, who needs attention, and a mode for family meetings.', pt: 'Um painel que transforma boletins em leitura pedagógica: a visão da turma, o percurso de cada estudante ao longo do ano, quem merece atenção e um modo para reuniões com famílias.' },
    problem: { en: 'Grades live in PDFs. Patterns that matter stay hidden.', pt: 'As notas vivem em PDFs. Os padrões que importam ficam escondidos.' },
    process: { en: 'PDF report cards become an easy-to-browse dashboard, with charts and sentences that explain what changed. Grades are password-protected and no school data appears here: the demo uses a fictional school.', pt: 'Os boletins em PDF viram um painel fácil de navegar, com gráficos e frases que explicam o que mudou. As notas ficam protegidas por senha e nenhum dado escolar aparece aqui: a demonstração usa uma escola fictícia.' },
    outcome: { en: 'First version ready, with a PDF summary for each student.', pt: 'Primeira versão pronta, com um resumo em PDF de cada estudante.' },
    tech: ['JavaScript', 'Python (PyMuPDF)', 'Web Crypto', 'jsPDF'],
    demo: 'profe', path: 'NOTAS-26', accent: '#64748b',
  },
  {
    slug: 'plano', title: 'Study Plan', year: '2026', kind: 'teacher', stage: S.mvp, role: ROLE_ALL,
    audience: { en: '6th–8th grade and school staff', pt: '6º a 8º ano e coordenação' },
    chapters: ['06'], disciplines: { design: 0.35, technology: 0.35, pedagogy: 0.3 },
    summary: { en: 'Students share their priorities and free time and get a week-by-week study plan, with the reason for each activity.', pt: 'O estudante conta suas prioridades e o tempo livre que tem, e recebe um plano de estudo semana a semana, com o porquê de cada atividade.' },
    problem: { en: 'Students are told to “study more”, rarely shown how to plan it.', pt: 'Dizem ao estudante para “estudar mais”, raramente mostram como planejar.' },
    process: { en: 'Clear rules a teacher can explain (no artificial intelligence), the school’s test calendar, the plan as a PDF, and a staff area to adjust the timetable, materials and rules.', pt: 'Regras claras, que o professor consegue explicar (sem inteligência artificial), o calendário de provas da escola, plano em PDF e uma área da coordenação para ajustar grade, materiais e regras.' },
    outcome: { en: 'First version ready.', pt: 'Primeira versão pronta.' },
    tech: ['Next.js', 'TypeScript', 'Zod', 'jsPDF', 'exceljs'],
    repo: gh('planodeestudos-lc'), path: 'PLANO-DE-ESTUDO-LC', accent: '#8b5cf6',
  },
  {
    slug: 'atlas', title: 'ATLAS', year: '2026', kind: 'lab', stage: S.proto, role: ROLE_ALL,
    audience: { en: 'Middle & high school sciences', pt: 'Ciências no Fundamental e Médio' },
    chapters: ['06'], disciplines: { design: 0.35, technology: 0.35, pedagogy: 0.3 },
    summary: { en: 'An atlas to explore maths, physics and chemistry: each concept becomes an interactive page, with examples, simulations and an exercise marathon.', pt: 'Um atlas para explorar Matemática, Física e Química: cada conceito vira uma página interativa, com exemplos, simulações e uma maratona de exercícios.' },
    problem: { en: '“Hard” often just means “not enough support yet”.', pt: '“Difícil” muitas vezes só quer dizer “ainda sem apoio suficiente”.' },
    process: { en: 'Difficulty is treated as a level of support, not a level of student: the same problem can be solved with more or less help.', pt: 'A dificuldade é tratada como nível de apoio, não como nível do estudante: o mesmo problema pode ser resolvido com mais ou menos ajuda.' },
    outcome: { en: 'Prototype in progress: the full map is laid out and the first concepts already work.', pt: 'Protótipo em construção: o mapa completo está desenhado e os primeiros conceitos já funcionam.' },
    tech: ['Next.js', 'React', 'TypeScript', 'Vitest'],
    repo: gh('atlas'), path: 'ATLAS', accent: '#f43f5e',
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


const play = (href: string): Project['access'] => ({ href, label: { en: 'Play now', pt: 'Jogar agora' }, note: { en: 'Opens in a new tab · free, no sign-up', pt: 'Abre numa nova aba · gratuito, sem cadastro' } });
const open = (href: string): Project['access'] => ({ href, label: { en: 'Open the platform', pt: 'Acessar a plataforma' }, note: { en: 'Opens in a new tab · free', pt: 'Abre numa nova aba · gratuito' } });
const B = (pt: string, en: string): L => ({ pt, en });
/** The works area, project by project: group, where it runs, what it teaches, numbers and features. */
const MORE: Record<string, Partial<Project>> = {
  jamboo: { group: 'open', access: open('https://jamboo.leomaker.app'), platform: B('Navegador · projetor da sala', 'Browser · classroom projector'),
    learn: B('Revisar conteúdos em equipe, argumentando e escolhendo as perguntas com estratégia.', 'Reviewing content as a team, arguing and picking questions with strategy.'),
    facts: [['2', B('telas: montar e jogar', 'screens: build and play')], ['4', B('níveis para achar a pergunta: categoria, matéria, tema e subtema', 'levels to find a question: category, subject, topic and subtopic')]],
    features: [B('Banco de perguntas pronto, organizado por matéria', 'A ready question bank, organised by subject'), B('Tabuleiro legível do fundo da sala', 'A board you can read from the back of the room'), B('Montado pelo professor em minutos', 'Set up by the teacher in minutes')] },
  coldcase: { group: 'open', access: play('https://coldcase100.vercel.app'), platform: B('Navegador · um iPad por grupo', 'Browser · one iPad per group'),
    learn: B('Lógica de programação usada como ferramenta de investigação, e colaboração de verdade em grupo.', 'Programming logic used as an investigation tool, and real collaboration in a group.'),
    facts: [['8', B('etapas de investigação', 'investigation steps')], ['4', B('estudantes por iPad', 'students per iPad')], ['2', B('linguagens: Python e C#', 'languages: Python and C#')]],
    features: [B('Programas prontos pela metade: o grupo completa', 'Half-written programs: the group completes them'), B('Pistas, suspeitos e uma dedução final', 'Clues, suspects and a final deduction'), B('Funciona no navegador, sem instalar nada', 'Runs in the browser, nothing to install'), B('Progresso salvo no aparelho, sem cadastro', 'Progress saved on the device, no sign-up')] },
  modbox: { group: 'open', access: play('https://modbox.vercel.app'), platform: B('Navegador · iPads da sala', 'Browser · classroom iPads'),
    learn: B('Entender que um jogo é feito de regras, e que mudar uma regra muda o mundo inteiro na hora.', 'Understanding that a game is made of rules, and that changing a rule changes the whole world at once.'),
    facts: [['16', B('jogos originais', 'original games')], ['3', B('linguagens: Python, Swift e C#', 'languages: Python, Swift and C#')], ['8', B('desafios guiados por campanha', 'guided challenges per campaign')]],
    features: [B('Modo livre, com tudo liberado', 'Free mode, with everything open'), B('Mundos em 3D que reagem às mudanças', '3D worlds that react to every change'), B('Moedas, jogos gratuitos e modo de construção', 'Coins, free games and a build mode')] },
  fishuino: { group: 'open', access: play('https://fishuino.vercel.app'), platform: B('Navegador · toque ou teclado', 'Browser · touch or keyboard'),
    learn: B('Reconhecer as peças de um projeto de eletrônica, para que servem e como se ligam.', 'Recognising the parts of an electronics project, what they do and how they connect.'),
    features: [B('Pesque componentes e monte circuitos', 'Catch components and build circuits'), B('Controles pensados a partir de testes com estudantes', 'Controls shaped by testing with students'), B('Entrada por nome e sala, sem cadastro', 'Join by name and room, no sign-up')] },
  ardudeck: { group: 'open', platform: B('App para Windows + placa Arduino Uno', 'Windows app + Arduino Uno board'),
    learn: B('Pensar um projeto de robótica em três partes, sentir, decidir e agir, antes de escrever código.', 'Thinking of a robotics project in three parts, sense, decide and act, before writing code.'),
    facts: [['3', B('tipos de carta: sentir, decidir e agir', 'card types: sense, decide and act')], ['~1 s', B('para o programa chegar à placa', 'for the program to reach the board')], ['2', B('idiomas: português e inglês', 'languages: Portuguese and English')]],
    features: [B('Mapas mentais que viram programas de verdade', 'Mind maps that become real programs'), B('Teste ao vivo na placa', 'Live test on the board'), B('Ajuda com as ligações e guia passo a passo', 'Wiring help and a step-by-step guide')] },
  'output-league': { group: 'open', access: play('https://outputleague.vercel.app'), platform: B('Navegador · computador ou iPad', 'Browser · computer or iPad'),
    learn: B('Ler um programa e prever o que ele vai fazer, a base para escrever os próprios.', 'Reading a program and predicting what it will do, the basis for writing your own.'),
    facts: [['3', B('linguagens: Python, Swift e C#', 'languages: Python, Swift and C#')], ['3', B('anos escolares: 7º, 8º e 9º', 'school years: 7th, 8th and 9th')]],
    features: [B('O mesmo jogo para as três linguagens', 'The same game for all three languages'), B('Aberto a todos, sem cadastro', 'Open to anyone, no sign-up'), B('Estrelas e recordes salvos no aparelho', 'Stars and best scores saved on the device')] },
  pyxies: { group: 'open', access: play('https://pyxies.vercel.app'), platform: B('Navegador · teclado ou toque', 'Browser · keyboard or touch'),
    learn: B('Praticar Python com um motivo para voltar amanhã: cada batalha é um pequeno desafio.', 'Practising Python with a reason to come back tomorrow: every battle is a small challenge.'),
    facts: [['15', B('áreas para explorar', 'areas to explore')], ['6', B('mini-jogos de Python', 'Python mini-games')], ['6', B('mestres de arena', 'arena masters')]],
    features: [B('Mundo aberto com criaturas feitas de código', 'An open world of creatures made of code'), B('Desafios de prever, acompanhar e ordenar', 'Challenges to predict, follow and order'), B('Arte e sons criados para o jogo', 'Art and sound made for the game')] },
  'urban-lens': { group: 'open', access: open('https://urbanlens100.vercel.app'), platform: B('Navegador · mapa interativo', 'Browser · interactive map'),
    learn: B('Ir do que se vê às causas escondidas de um problema da cidade, testando hipóteses.', 'Going from what you see to the hidden causes of a city problem, testing hypotheses.'),
    facts: [['6', B('versões até chegar a este formato', 'versions to reach this format')]],
    features: [B('Camadas de informação sobre o mapa de São Paulo', 'Layers of information over a map of São Paulo'), B('Cenários de investigação com pistas falsas', 'Investigation scenarios with false leads'), B('Respostas explicáveis, sem “caixa-preta”', 'Explainable answers, no “black box”')] },
  edumake: { group: 'open', access: open('https://edu-make.vercel.app'), platform: B('Navegador', 'Browser'),
    learn: B('Para o professor: partir da habilidade que quer ensinar para chegar à ferramenta certa.', 'For teachers: starting from the skill to teach to reach the right tool.'),
    facts: [['3', B('ferramentas para o professor', 'tools for teachers')]],
    features: [B('Catálogo de plataformas por habilidade da BNCC', 'A catalogue of platforms by BNCC skill'), B('Ideias de uso em aula', 'Ideas for using them in class'), B('Ficha de investigação para imprimir', 'A printable inquiry sheet')] },
  biomimi: { group: 'open', access: open('https://biomimis.vercel.app'), platform: B('Navegador · iPads da sala', 'Browser · classroom iPads'),
    learn: B('Olhar para a natureza como fonte de ideias para resolver problemas de design.', 'Looking at nature as a source of ideas for design problems.'),
    facts: [['3', B('jeitos de explorar: reino, tecnologia e problema', 'ways to explore: kingdom, technology and problem')]],
    features: [B('Comparação de organismos lado a lado', 'Side-by-side comparison of organisms'), B('Sorteio de missões maker', 'A maker mission draw'), B('Jogo em grupo entre aparelhos', 'Group play across devices')] },
  pixpy: { group: 'custom', platform: B('Navegador · login por turma', 'Browser · class login'),
    learn: B('Variáveis e decisões em Python, vendo causa e efeito antes das regras.', 'Variables and decisions in Python, seeing cause and effect before the rules.'),
    facts: [['6', B('experiências sobre variáveis', 'experiences about variables')], ['6', B('atividades sobre decisões', 'activities about decisions')], ['10', B('níveis que tiram a ajuda aos poucos', 'levels that take the help away little by little')]],
    features: [B('Jogar, mudar, executar, observar e entender', 'Play, change, run, observe and understand'), B('Python de verdade, no navegador', 'Real Python, in the browser'), B('Painel do professor por turma e equipe', 'Teacher panel by class and team')] },
  sharpie: { group: 'custom', platform: B('Navegador · turmas do 9º ano', 'Browser · 9th-grade classes'),
    learn: B('Programar em C# de verdade sem instalar nada, com jogos como projeto final.', 'Real C# programming with nothing to install, with games as the final project.'),
    facts: [['0', B('programas para instalar', 'programs to install')], ['3', B('jogos no projeto final', 'games in the final project')]],
    features: [B('Atividades curtas com cara de desafio', 'Short, challenge-like activities'), B('“Chefões” por tema para fechar cada etapa', '“Final bosses” by topic to close each stage'), B('Projeto final: Backrooms Run, Switchyard e Repair Shop', 'Final project: Backrooms Run, Switchyard and Repair Shop')] },
  hexcity: { group: 'custom', platform: B('Plataforma web + maquetes físicas', 'Web platform + physical models'),
    learn: B('Entender a cidade como um sistema, construindo um pedaço dela com as próprias mãos.', 'Understanding the city as a system by building a piece of it by hand.'),
    facts: [['4', B('turmas do 9º ano', '9th-grade classes')], ['28', B('grupos de estudantes', 'student groups')]],
    features: [B('Simulador de componentes e da cidade', 'A component and city simulator'), B('Análise de forças e fraquezas e perguntas guiadas', 'Strengths-and-weaknesses analysis and guiding questions'), B('Arduino, corte a laser e impressão 3D', 'Arduino, laser cutting and 3D printing')] },
  'sus-urb': { group: 'custom', platform: B('Site da feira cultural', 'Culture fair website'),
    learn: B('Investigar a cidade real, propor soluções sustentáveis e contar o processo às famílias.', 'Investigating the real city, proposing sustainable solutions and sharing the process with families.'),
    facts: [['2', B('idiomas: português e inglês', 'languages: Portuguese and English')]],
    features: [B('O contexto de São Paulo e o Plano Diretor', 'The São Paulo context and the city master plan'), B('Biomimética, processo maker e ODS', 'Biomimicry, the maker process and the SDGs'), B('Perguntas orientadoras para cada grupo', 'Guiding questions for each group')] },
  profe: { group: 'custom', platform: B('Navegador · protegido por senha', 'Browser · password protected'),
    access: { href: '/demos/profe/index.html', label: B('Explorar a demonstração', 'Explore the demo'), note: B('Escola e estudantes fictícios · sem senha', 'Fictional school and students · no password') },
    learn: B('Para a escola: ler as notas como percursos ao longo do ano, não como números soltos.', 'For the school: reading grades as paths through the year, not loose numbers.'),
    facts: [['6', B('seções de leitura pedagógica', 'sections of pedagogical reading')], ['4', B('listas de quem merece atenção', 'lists of who needs attention')], ['8', B('passos no modo reunião com famílias', 'steps in the family-meeting mode')]],
    features: [B('Visão da turma e percurso de cada estudante', 'Class view and each student’s path'), B('Modo reunião com famílias', 'Family-meeting mode'), B('Resumo em PDF de cada estudante', 'A PDF summary for each student')] },
  plano: { group: 'custom', title: 'Plano de Estudos', platform: B('Navegador · estudantes e coordenação', 'Browser · students and staff'),
    access: { href: '/demos/plano/index.html', label: B('Explorar a demonstração', 'Explore the demo'), note: B('Escola fictícia · os dados ficam só no seu navegador', 'Fictional school · data stays in your browser') },
    learn: B('Organizar o próprio estudo: prioridades, tempo disponível e preparação para as provas.', 'Organising one’s own study: priorities, available time and getting ready for tests.'),
    facts: [['4', B('semanas por plano', 'weeks per plan')], ['2 h', B('no máximo por matéria, por dia', 'at most per subject, per day')], ['0', B('inteligência artificial: só regras claras', 'artificial intelligence: only clear rules')]],
    features: [B('“Por que isso está aqui?” em cada atividade', '“Why is this here?” on every activity'), B('Plano em PDF para levar', 'The plan as a PDF to take home'), B('Área da coordenação com grade, calendário e regras', 'A staff area with timetable, calendar and rules')] },
  atlas: { group: 'proto', platform: B('Navegador', 'Browser'),
    learn: B('Explorar Matemática, Física e Química como um mapa, com o apoio ajustado a cada passo.', 'Exploring maths, physics and chemistry as a map, with support adjusted at every step.'),
    facts: [['3', B('áreas: Matemática, Física e Química', 'fields: maths, physics and chemistry')], ['3', B('níveis de apoio na maratona: leve, normal e avançada', 'levels of support in the marathon: light, normal and advanced')]],
    features: [B('Conceitos com simulações para mexer', 'Concepts with simulations to play with'), B('Exemplos e aplicações do dia a dia', 'Examples and everyday applications'), B('Maratona de exercícios com ajuda sob medida', 'An exercise marathon with help on demand')] },
  makerpress: { group: 'proto', platform: B('Android + impressora térmica Bluetooth', 'Android + Bluetooth thermal printer'),
    learn: B('Praticar no papel: lógica, matemática e palavras numa tira que se dobra e se guarda.', 'Practising on paper: logic, maths and words on a strip you can fold and keep.'),
    facts: [['58 mm', B('de largura de papel', 'paper width')], ['2', B('idiomas: português e inglês', 'languages: Portuguese and English')], ['0', B('internet necessária', 'internet needed')]],
    features: [B('Sudoku, caça-palavras, Kakooma e ligue-os-pontos', 'Sudoku, word search, Kakooma and dot-to-dot'), B('Desafios de matemática ligados à BNCC', 'Maths challenges linked to the BNCC'), B('Jogos de papel originais', 'Original paper games')] },
};
for (const p of projects) Object.assign(p, MORE[p.slug] || {});
/** The works, in the order of their groups (the order the visitor sees them). */
export const ORDER: Record<Group, string[]> = {
  open: ['jamboo', 'coldcase', 'modbox', 'fishuino', 'ardudeck', 'output-league', 'pyxies', 'urban-lens', 'edumake', 'biomimi'],
  custom: ['pixpy', 'sharpie', 'hexcity', 'sus-urb', 'profe', 'plano'],
  proto: ['atlas', 'makerpress'],
};

/** Every project has a cover and a gallery in public/projects/<slug>/ (see scripts/shots.mjs). */
for (const p of projects) {
  if (!p.cover) p.cover = `/projects/${p.slug}/cover.jpg`;
  p.shots = (SHOTS as Record<string, string[]>)[p.slug] || [];
  p.logo = (LOGOS as Record<string, string>)[p.slug];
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
