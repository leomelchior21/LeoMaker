import type { L } from './projects';

export type Lang = 'en' | 'pt';
// the site always opens in Portuguese; EN is one tap away
let lang: Lang = 'pt';
const listeners: Array<() => void> = [];
export const getLang = () => lang;
export const t = (l: L | string) => (typeof l === 'string' ? l : l[lang]);
export function setLang(l: Lang) {
  lang = l;
  document.documentElement.lang = l === 'pt' ? 'pt-BR' : 'en';
  listeners.forEach((f) => f());
}
export const onLang = (f: () => void) => listeners.push(f);

export type ModeId = 'hero' | 'design' | 'technology' | 'pedagogy';

export interface Chapter {
  id: string;
  mode: ModeId;
  kicker: L;
  sentence: L;
  body: L;
}

export const chapters: Chapter[] = [
  {
    id: '00', mode: 'hero',
    kicker: { en: '00 / Finished product', pt: '00 / Produto final' },
    sentence: { en: 'Form. Function. Purpose.', pt: 'Forma. Função. Propósito.' },
    body: { en: 'One object, four ways of seeing.', pt: 'Um objeto, quatro maneiras de ver.' },
  },
  {
    id: '01', mode: 'pedagogy',
    kicker: { en: '01 / Pedagogy — The invisible layer', pt: '01 / Pedagogia — A camada invisível' },
    sentence: { en: 'Education is how we multiply what is possible.', pt: 'Educação é como multiplicamos o que é possível.' },
    body: { en: 'Every object starts as a question: who is it for, and why?', pt: 'Todo objeto começa como uma pergunta: para quem é, e por quê?' },
  },
  {
    id: '02', mode: 'design',
    kicker: { en: '02 / Design — The outer shell', pt: '02 / Design — A carcaça' },
    sentence: { en: 'Design is how we imagine.', pt: 'Design é como imaginamos.' },
    body: { en: 'Before it is plastic, it is a drawing.', pt: 'Antes de ser plástico, é desenho.' },
  },
  {
    id: '03', mode: 'design',
    kicker: { en: '03 / Design — Screen & controls', pt: '03 / Design — Tela & controles' },
    sentence: { en: 'An interface is a promise made to a hand.', pt: 'Uma interface é uma promessa feita a uma mão.' },
    body: { en: 'Reach, hit area, contrast, feedback.', pt: 'Alcance, área de toque, contraste, resposta.' },
  },
  {
    id: '04', mode: 'technology',
    kicker: { en: '04 / Technology — Manufacturing', pt: '04 / Tecnologia — Fabricação' },
    sentence: { en: 'Making is thinking with your hands.', pt: 'Fazer é pensar com as mãos.' },
    body: { en: 'One part printed, one part laser cut, side by side.', pt: 'Uma peça impressa, outra cortada a laser, lado a lado.' },
  },
  {
    id: '05', mode: 'technology',
    kicker: { en: '05 / Technology — Electronics', pt: '05 / Tecnologia — Eletrônica' },
    sentence: { en: 'Technology is how we create.', pt: 'Tecnologia é como criamos.' },
    body: { en: 'A button is a switch, a switch is a signal, a signal is a decision.', pt: 'Um botão é uma chave, uma chave é um sinal, um sinal é uma decisão.' },
  },
  {
    id: '06', mode: 'technology',
    kicker: { en: '06 / Technology — Code', pt: '06 / Tecnologia — Código' },
    sentence: { en: 'Every system is a conversation between parts.', pt: 'Todo sistema é uma conversa entre partes.' },
    body: { en: 'Input, logic, state, output: always talking.', pt: 'Entrada, lógica, estado, saída: sempre conversando.' },
  },
  {
    id: '07', mode: 'technology',
    kicker: { en: '07 / Technology — Assembly', pt: '07 / Tecnologia — Montagem' },
    sentence: { en: 'Then every part has to fit.', pt: 'Depois, cada peça precisa encaixar.' },
    body: { en: 'The printed back, the board, the cut front: one object again.', pt: 'O fundo impresso, a placa, a frente cortada: um objeto de novo.' },
  },
  {
    id: '08', mode: 'hero',
    kicker: { en: '08 / Finished product', pt: '08 / Produto final' },
    sentence: { en: 'Form. Function. Purpose.', pt: 'Forma. Função. Propósito.' },
    body: { en: 'Design is how we imagine. Technology is how we create. Education is how we multiply what is possible.', pt: 'Design é como imaginamos. Tecnologia é como criamos. Educação é como multiplicamos o que é possível.' },
  },
];

/** The guided tour: one stop per button press, one sentence per stop (the opening is the hero statement). */
export interface Step { id: string; mode: ModeId; label: L; sentence: L }
export const steps: Step[] = [
  { id: '01', mode: 'pedagogy', label: { en: 'Education', pt: 'Educação' }, sentence: { en: 'Every project starts with a question: who is it for?', pt: 'Todo projeto começa com uma pergunta: para quem?' } },
  { id: '02', mode: 'design', label: { en: 'Design', pt: 'Design' }, sentence: { en: 'Design is imagining with precision.', pt: 'Design é imaginar com precisão.' } },
  { id: '03', mode: 'technology', label: { en: 'Fabrication', pt: 'Fabricação' }, sentence: { en: 'Making is thinking with your hands.', pt: 'Fazer é pensar com as mãos.' } },
  { id: '04', mode: 'technology', label: { en: 'System', pt: 'Sistema' }, sentence: { en: 'A system is a conversation between parts.', pt: 'Um sistema é uma conversa entre partes.' } },
  // the closing stop: the hero poster says "Form. Function. Purpose." (the label only names the button)
  { id: '05', mode: 'hero', label: { en: 'Finished product', pt: 'Produto final' }, sentence: { en: 'Form. Function. Purpose.', pt: 'Forma. Função. Propósito.' } },
];

export const ui = {
  brand: { en: 'Leo Maker — Portfolio', pt: 'Leo Maker — Portfólio' },
  tagline: { en: 'Form · Function · Purpose', pt: 'Forma · Função · Propósito' },
  modeNames: {
    hero: { en: 'Finished product', pt: 'Produto final' },
    design: { en: 'Design · Blueprint', pt: 'Design · Planta técnica' },
    technology: { en: 'Technology · Material', pt: 'Tecnologia · Material' },
    pedagogy: { en: 'Pedagogy · Sketch', pt: 'Pedagogia · Esboço' },
  } as Record<ModeId, L>,
  scroll: { en: 'Scroll to take it apart', pt: 'Role para desmontar' },
  close: { en: 'Close', pt: 'Fechar' },
  start: { en: 'Start', pt: 'Começar' },
  toLocker: { en: 'Open the locker', pt: 'Abrir o armário' },
  back: { en: 'Back', pt: 'Voltar' },
  skip: { en: 'Skip', pt: 'Pular' },
  seeWorks: { en: 'See the creations!', pt: 'Veja as criações!' },
  dragSpin: { en: 'Drag to turn it', pt: 'Arraste para girar' },
  swipeSpin: { en: 'Swipe to turn it', pt: 'Deslize para girar' },
  openLive: { en: 'Open live', pt: 'Abrir online' },
  openLocal: { en: 'Open local demo', pt: 'Abrir demo local' },
  code: { en: 'Source code', pt: 'Código-fonte' },
  folder: { en: 'Folder in CODE', pt: 'Pasta em CODE' },
  problem: { en: 'Problem', pt: 'Problema' },
  process: { en: 'Process', pt: 'Processo' },
  outcome: { en: 'Outcome', pt: 'Resultado' },
  role: { en: 'Role', pt: 'Papel' },
  audience: { en: 'For', pt: 'Para' },
  stage: { en: 'Stage', pt: 'Estágio' },
  stack: { en: 'Stack', pt: 'Tecnologias' },
};

/** CV content for the locker. */
export const about = {
  name: 'Leonardo Melchior Correa',
  title: { en: 'Bilingual Maker & STEAM Educator', pt: 'Educador Maker & STEAM bilíngue' },
  fields: { en: 'Pedagogy / Multidisciplinary Design / Creative Technology / EdTech & AI', pt: 'Pedagogia / Design Multidisciplinar / Tecnologia Criativa / EdTech & IA' },
  city: 'São Paulo, SP',
  email: 'leomelchior21@gmail.com',
  linkedin: 'https://www.linkedin.com/search/results/people/?keywords=Leonardo%20Melchior%20Correa', // TODO: replace with the exact profile URL
  profile: {
    en: 'Bilingual educator and multidisciplinary designer whose path joins pedagogy, design, fabrication and technology. I develop curriculum, train teachers and create learning experiences and original educational tools, with a focus on computational thinking, robotics, artificial intelligence and teacher autonomy.',
    pt: 'Educador bilíngue e designer multidisciplinar com trajetória que integra pedagogia, design, fabricação e tecnologia. Atuo no desenvolvimento curricular, na formação docente e na criação de experiências de aprendizagem e soluções educacionais autorais, com ênfase em pensamento computacional, robótica, inteligência artificial e autonomia pedagógica.',
  },
  experience: [
    { org: 'Escola Lourenço Castanho', when: { en: 'Jul 2024 – now', pt: 'jul 2024 – atual' }, role: { en: 'Bilingual Maker & STEAM teacher', pt: 'Professor bilíngue de Maker & STEAM' }, text: { en: 'Curriculum programs and interdisciplinary projects in elementary school. Original software, platforms and learning games joining programming, robotics, digital fabrication and AI.', pt: 'Programas curriculares e projetos interdisciplinares no Ensino Fundamental. Softwares, plataformas e jogos pedagógicos autorais, integrando programação, robótica, fabricação digital e IA.' } },
    { org: 'HIFA Educação', when: { en: 'Aug 2022 – Dec 2023', pt: 'ago 2022 – dez 2023' }, role: { en: 'Founder · Teacher trainer · Instructional designer', pt: 'Fundador · Formador · Designer instrucional' }, text: { en: 'Custom content, digital games, courses and pedagogical consulting. Clients included FTD Educação and Sincroniza Educação.', pt: 'Conteúdos, jogos digitais, cursos e assessorias pedagógicas sob medida. Atendimento direto à FTD Educação e à Sincroniza Educação.' } },
    { org: 'Sejunta Tecnologia', when: { en: 'Sep 2020 – Aug 2022', pt: 'set 2020 – ago 2022' }, role: { en: 'Education Specialist', pt: 'Especialista em Educação' }, text: { en: 'Teacher training and consulting in Brazilian schools with Apple technologies and Apple Distinguished Schools initiatives; curriculum and lesson-plan support.', pt: 'Formação docente e consultoria pedagógica em escolas brasileiras, com tecnologias Apple e iniciativas Apple Distinguished Schools. Apoio a currículos e planos de aula.' } },
    { org: 'Escola Móbile', when: { en: 'Jan 2019 – Aug 2020', pt: 'jan 2019 – ago 2020' }, role: { en: 'Digital Practices & Maker Culture teacher · Maker room technician', pt: 'Professor de Práticas Digitais e Cultura Maker · Técnico de sala Maker' }, text: { en: 'Creation and automation projects with programming, hand tools, 3D printing and laser cutting.', pt: 'Projetos de criação e automação com programação, ferramentas manuais, impressão 3D e corte a laser.' } },
    { org: 'NEXT Propaganda', when: { en: 'Jun 2017 – Dec 2018', pt: 'jun 2017 – dez 2018' }, role: { en: 'Art Director', pt: 'Diretor de Arte' }, text: { en: 'Branding, campaigns and visual communication for clients such as Coca-Cola, Heineken and Under Armour.', pt: 'Branding, campanhas e comunicação visual para Coca-Cola, Heineken e Under Armour, entre outros.' } },
    { org: 'Salsanova', when: { en: 'Dec 2016 – Jun 2017', pt: 'dez 2016 – jun 2017' }, role: { en: 'Art Assistant', pt: 'Assistente de Arte' }, text: { en: 'Visual concepts and campaigns for clients such as Rede D’Or and SulAmérica.', pt: 'Conceitos visuais e campanhas para clientes como Rede D’Or e SulAmérica.' } },
    { org: 'Marcenaria Lecarmel', when: { en: 'Nov 2010 – Dec 2016', pt: 'nov 2010 – dez 2016' }, role: { en: 'Interior designer · Management', pt: 'Designer de interiores · Administração' }, text: { en: 'Custom furniture design and site follow-up at a company with 300+ projects delivered in Greater São Paulo.', pt: 'Mobiliário planejado e acompanhamento de obras em empresa com mais de 300 projetos executados na Grande São Paulo.' } },
  ],
  education: [
    { what: { en: 'Licentiate in Pedagogy', pt: 'Licenciatura em Pedagogia' }, where: 'UNIMAIS – Faculdade Educamais', when: { en: '2022–2026 · expected Dec 2026', pt: '2022–2026 · prev. dez/2026' } },
    { what: { en: 'Graphic Design', pt: 'Design Gráfico' }, where: 'Panamericana Escola de Arte e Design', when: { en: '2011–2013', pt: '2011–2013' } },
    { what: { en: 'English & Management Exchange Program', pt: 'Programa de intercâmbio em Inglês e Administração' }, where: 'Miami University (USA)', when: { en: '2007–2008', pt: '2007–2008' } },
  ],
  certs: ['Cambridge C2 Proficiency (CPE)', 'Apple Teacher', 'MIT · Professional Certificate in Design & Manufacturing', 'IDEO · Foundations in Design Thinking', 'HarvardUX · Gamification Open Mind', 'MIT · Statistics and Data Science', 'CEDAC · Mecânica Automotiva'],
  skills: {
    pedagogy: ['Learning Experience Design', 'STEAM', { en: 'Curriculum development', pt: 'Desenvolvimento curricular' }, 'PBL', { en: 'Gamification', pt: 'Gamificação' }, { en: 'Teacher training', pt: 'Formação docente' }, 'UDL'],
    technology: ['Python', 'C#', 'Arduino', 'Scratch', 'App Inventor', { en: 'AI development', pt: 'Desenvolvimento com IA' }, { en: 'Electronics · Automation · Robotics', pt: 'Elétrica · Eletrônica · Automação · Robótica' }, 'GSuite · Apple iWork · Office', { en: 'Open educational software', pt: 'Software educacional livre' }],
    design: ['Design Thinking', 'UI/UX', 'Branding', { en: 'Art direction', pt: 'Direção de arte' }, { en: 'Product design', pt: 'Design de produto' }, 'Photoshop · Illustrator · InDesign', { en: '3D modelling & printing', pt: 'Modelagem e impressão 3D' }, { en: 'Laser cutting', pt: 'Corte a laser' }, { en: 'Interior design · Woodwork', pt: 'Design de interiores · Marcenaria' }, { en: 'Iterative prototyping', pt: 'Prototipagem de iteração' }],
  },
  languages: [
    { l: { en: 'Portuguese', pt: 'Português' }, v: { en: 'Native', pt: 'Nativo' }, n: 1 },
    { l: { en: 'English', pt: 'Inglês' }, v: { en: 'C2 · Cambridge', pt: 'C2 · Cambridge' }, n: 1 },
    { l: { en: 'Spanish', pt: 'Espanhol' }, v: { en: 'Intermediate', pt: 'Intermediário' }, n: 0.55 },
  ],
  awards: [
    { y: '2013', what: { en: '3rd place · CasaCor Interior Design Award', pt: '3º lugar · Prêmio CasaCor de Design de Interiores' } },
    { y: '2015', what: { en: 'Walt Disney Imagineering · Talent Prospects', pt: 'Walt Disney Imagineering · Talent Prospects' } },
  ],
  research: {
    en: 'Teacher authorship and autonomy, pedagogical sovereignty, and AI applied to teachers authoring their own educational technology in K-12.',
    pt: 'Autoria e autonomia docente, soberania pedagógica e IA aplicada ao desenvolvimento autoral de tecnologias educacionais na Educação Básica.',
  },
  selected: [
    { n: '01', name: 'PixPy', slug: 'pixpy' },
    { n: '02', name: 'HexCity', slug: 'hexcity' },
    { n: '03', name: 'Solarpunk', slug: 'sus-urb' },
    { n: '04', name: 'ArduDeck', slug: 'ardudeck' },
  ],
};
