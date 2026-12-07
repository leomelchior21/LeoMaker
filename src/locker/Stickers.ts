/**
 * Vinyl stickers for the locker door. Drawn here as sticker-style versions
 * (text marks and simple icons), each with a white die-cut border.
 * To use official artwork instead, swap the SVG for an <img> of the file.
 */
export type StickerId =
  | 'mit' | 'python' | 'ai' | 'classroom' | 'ps' | 'disney' | 'harvardx'
  | 'csharp' | 'tinkercad' | 'apple' | 'arduino' | 'woodwork' | 'espm';

const B = 'stroke="#fff" stroke-width="9" paint-order="stroke" stroke-linejoin="round"';
const font = `font-family="'Helvetica Neue', Helvetica, Arial, sans-serif"`;
const gloss = (id: string) =>
  `<defs><linearGradient id="g-${id}" x1="0" y1="0" x2="0.6" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".38"/><stop offset=".42" stop-color="#fff" stop-opacity=".06"/><stop offset=".43" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>`;

export const STICKERS: Record<StickerId, { label: string; vb: [number, number]; svg: string }> = {
  mit: {
    label: 'MIT', vb: [200, 112],
    svg: `${gloss('mit')}<rect x="6" y="6" width="188" height="100" rx="10" fill="#A31F34" ${B}/>
      ${[0, 1, 2, 3, 4].map((i) => `<rect x="${22 + i * 16}" y="${i === 3 ? 24 : 20}" width="10" height="${i === 1 ? 26 : 52}" fill="${i === 3 ? '#8A8B8C' : '#fff'}"/>`).join('')}
      <text x="112" y="62" ${font} font-size="40" font-weight="800" fill="#fff" letter-spacing="-1">MIT</text>
      <text x="22" y="92" ${font} font-size="9.5" font-weight="700" fill="#fff" letter-spacing="1.2" opacity=".9">PROFESSIONAL EDUCATION</text>
      <rect x="6" y="6" width="188" height="100" rx="10" fill="url(#g-mit)"/>`,
  },
  python: {
    label: 'Python', vb: [160, 168],
    svg: `${gloss('py')}<circle cx="80" cy="80" r="72" fill="#fbfaf5" ${B}/>
      <path d="M79 26c-22 0-21 10-21 10v12h22v4H48s-15-2-15 22 13 23 13 23h8V85s-1-13 13-13h22s13 0 13-12V39s2-13-23-13zm-12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8z" fill="#3776AB"/>
      <path d="M81 134c22 0 21-10 21-10v-12H80v-4h32s15 2 15-22-13-23-13-23h-8v11s1 13-13 13H71s-13 0-13 12v21s-2 13 23 13zm12-8a4 4 0 1 1 0-8 4 4 0 0 1 0 8z" fill="#FFD43B"/>
      <circle cx="80" cy="80" r="72" fill="url(#g-py)"/>`,
  },
  ai: {
    label: 'Adobe Illustrator', vb: [140, 140],
    svg: `${gloss('ai')}<rect x="6" y="6" width="128" height="128" rx="26" fill="#330000" ${B}/>
      <rect x="15" y="15" width="110" height="110" rx="18" fill="none" stroke="#FF9A00" stroke-width="5"/>
      <text x="70" y="94" ${font} font-size="62" font-weight="700" fill="#FF9A00" text-anchor="middle" letter-spacing="-2">Ai</text>
      <rect x="6" y="6" width="128" height="128" rx="26" fill="url(#g-ai)"/>`,
  },
  ps: {
    label: 'Adobe Photoshop', vb: [140, 140],
    svg: `${gloss('ps')}<rect x="6" y="6" width="128" height="128" rx="26" fill="#001E36" ${B}/>
      <rect x="15" y="15" width="110" height="110" rx="18" fill="none" stroke="#31A8FF" stroke-width="5"/>
      <text x="70" y="94" ${font} font-size="62" font-weight="700" fill="#31A8FF" text-anchor="middle" letter-spacing="-2">Ps</text>
      <rect x="6" y="6" width="128" height="128" rx="26" fill="url(#g-ps)"/>`,
  },
  classroom: {
    label: 'Sala de aula', vb: [170, 140],
    svg: `${gloss('cl')}<rect x="6" y="6" width="158" height="128" rx="14" fill="#f6efe0" ${B}/>
      <rect x="18" y="18" width="134" height="86" rx="4" fill="#9a6a3c"/><rect x="24" y="24" width="122" height="74" fill="#2f5d46"/>
      <text x="38" y="60" font-family="'Chalkboard SE','Segoe Print','Comic Sans MS',cursive" font-size="26" fill="#f3f1e4">A+</text>
      <text x="82" y="58" font-family="'Chalkboard SE','Segoe Print','Comic Sans MS',cursive" font-size="15" fill="#f3f1e4" opacity=".85">1+1=2</text>
      <path d="M38 80 q20 -10 40 0 t40 0" fill="none" stroke="#f3f1e4" stroke-width="2.4" opacity=".7"/>
      <rect x="14" y="104" width="142" height="7" rx="2" fill="#7c5330"/>
      <circle cx="132" cy="96" r="11" fill="#e0453a"/><path d="M132 85 q2 -6 8 -6 q-2 6 -8 6z" fill="#4f9a3a"/><rect x="40" y="99" width="16" height="5" rx="2" fill="#fff"/>
      <text x="85" y="128" ${font} font-size="11" font-weight="800" fill="#2f5d46" text-anchor="middle" letter-spacing="2">SALA DE AULA</text>
      <rect x="6" y="6" width="158" height="128" rx="14" fill="url(#g-cl)"/>`,
  },
  disney: {
    label: 'Walt Disney Imagineering', vb: [200, 120],
    svg: `${gloss('dis')}<rect x="6" y="6" width="188" height="108" rx="54" fill="#0E2A6B" ${B}/>
      <path d="M40 76 v-22 l5 -12 l5 12 v6 h6 v-16 l6 -14 l6 14 v16 h6 v-6 l5 -12 l5 12 v22z" fill="#e9eefc" opacity=".95"/>
      <path d="M22 84 q60 -40 156 -22" fill="none" stroke="#9fc0ff" stroke-width="2.4" opacity=".8"/>
      <text x="128" y="62" font-family="'Brush Script MT','Segoe Script','Snell Roundhand',cursive" font-size="40" fill="#fff" text-anchor="middle" font-style="italic">Disney</text>
      <text x="128" y="86" ${font} font-size="9.6" font-weight="700" fill="#cfdcff" text-anchor="middle" letter-spacing="2.2">IMAGINEERING</text>
      <rect x="6" y="6" width="188" height="108" rx="54" fill="url(#g-dis)"/>`,
  },
  harvardx: {
    label: 'HarvardX', vb: [140, 160],
    svg: `${gloss('hx')}<path d="M14 10 h112 v62 c0 42 -30 66 -56 80 c-26 -14 -56 -38 -56 -80z" fill="#A51C30" ${B}/>
      ${[[34, 30], [76, 30], [55, 66]].map(([x, y]) => `<path d="M${x} ${y} h30 v22 h-30z" fill="#f7f3ea"/><path d="M${x + 15} ${y} v22" stroke="#A51C30" stroke-width="2"/>`).join('')}
      <text x="70" y="122" ${font} font-size="17" font-weight="800" fill="#fff" text-anchor="middle" letter-spacing="-.4">HarvardX</text>
      <path d="M14 10 h112 v62 c0 42 -30 66 -56 80 c-26 -14 -56 -38 -56 -80z" fill="url(#g-hx)"/>`,
  },
  csharp: {
    label: 'C#', vb: [140, 152],
    svg: `${gloss('cs')}<path d="M70 6 l58 33 v74 l-58 33 l-58 -33 v-74z" fill="#68217A" ${B}/>
      <path d="M70 6 l58 33 v74 l-58 33z" fill="#9B4F96" opacity=".55"/>
      <text x="64" y="96" ${font} font-size="50" font-weight="800" fill="#fff" text-anchor="middle">C</text>
      <text x="98" y="82" ${font} font-size="24" font-weight="800" fill="#fff" text-anchor="middle">#</text>
      <path d="M70 6 l58 33 v74 l-58 33 l-58 -33 v-74z" fill="url(#g-cs)"/>`,
  },
  tinkercad: {
    label: 'Tinkercad', vb: [150, 150],
    svg: `${gloss('tc')}<rect x="6" y="6" width="138" height="138" rx="12" fill="#fff" ${B}/>
      ${'TINKERCAD'.split('').map((ch, i) => { const x = 14 + (i % 3) * 42, y = 14 + Math.floor(i / 3) * 42; const c = ['#1477D1', '#0F5FA8', '#2A90E8'][(i + Math.floor(i / 3)) % 3]; return `<rect x="${x}" y="${y}" width="38" height="38" rx="3" fill="${c}"/><text x="${x + 19}" y="${y + 29}" ${font} font-size="27" font-weight="800" fill="#fff" text-anchor="middle">${ch}</text>`; }).join('')}
      <rect x="6" y="6" width="138" height="138" rx="12" fill="url(#g-tc)"/>`,
  },
  apple: {
    label: 'Apple Teacher', vb: [150, 150],
    svg: `${gloss('ap')}<circle cx="75" cy="75" r="67" fill="#fbfbfd" ${B}/>
      <path d="M75 50 c-10 -8 -32 -8 -36 14 c-4 22 12 46 24 46 c6 0 8 -3 12 -3 s6 3 12 3 c12 0 28 -24 24 -46 c-4 -22 -26 -22 -36 -14z" fill="#E5484D"/>
      <path d="M75 50 c0 -8 2 -14 8 -18" fill="none" stroke="#6b4a2e" stroke-width="3" stroke-linecap="round"/>
      <path d="M80 38 c6 -10 16 -10 20 -8 c-4 8 -12 12 -20 8z" fill="#3fa34d"/>
      <path d="M52 64 c2 -6 6 -9 10 -10" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".6"/>
      <text x="75" y="130" ${font} font-size="13" font-weight="700" fill="#1d1d1f" text-anchor="middle" letter-spacing=".2">Apple Teacher</text>
      <circle cx="75" cy="75" r="67" fill="url(#g-ap)"/>`,
  },
  arduino: {
    label: 'Arduino', vb: [170, 120],
    svg: `${gloss('ar')}<rect x="6" y="6" width="158" height="108" rx="16" fill="#00979D" ${B}/>
      <path d="M58 30 c-16 0 -26 12 -26 24 s10 24 26 24 c18 0 34 -48 54 -48 c16 0 26 12 26 24 s-10 24 -26 24 c-20 0 -36 -48 -54 -48z" fill="none" stroke="#fff" stroke-width="9"/>
      <path d="M48 54 h20" stroke="#fff" stroke-width="5"/><path d="M102 54 h20 M112 44 v20" stroke="#fff" stroke-width="5"/>
      <text x="85" y="102" ${font} font-size="15" font-weight="800" fill="#fff" text-anchor="middle" letter-spacing="3">ARDUINO</text>
      <rect x="6" y="6" width="158" height="108" rx="16" fill="url(#g-ar)"/>`,
  },
  woodwork: {
    label: 'Marcenaria', vb: [150, 150],
    svg: `${gloss('ww')}<circle cx="75" cy="75" r="67" fill="#E9C48E" ${B}/>
      <circle cx="75" cy="75" r="58" fill="none" stroke="#b07d45" stroke-width="2" opacity=".55"/><circle cx="75" cy="75" r="44" fill="none" stroke="#b07d45" stroke-width="1.6" opacity=".45"/><circle cx="75" cy="75" r="30" fill="none" stroke="#b07d45" stroke-width="1.4" opacity=".4"/>
      <g transform="rotate(-38 75 75)"><path d="M40 66 h62 l10 18 h-72z" fill="#c9ced6"/><path d="M40 84 h72" stroke="#7a828e" stroke-width="2" stroke-dasharray="3 3"/><rect x="18" y="62" width="26" height="26" rx="8" fill="#8a4b25"/><rect x="25" y="69" width="12" height="12" rx="4" fill="#E9C48E"/></g>
      <g transform="rotate(42 75 75)"><rect x="30" y="70" width="80" height="11" fill="#f2b632"/><path d="M110 70 l14 5.5 l-14 5.5z" fill="#e9c48e"/><path d="M120 73.6 l4 1.9 l-4 1.9z" fill="#333"/><rect x="24" y="70" width="8" height="11" fill="#e88"/></g>
      <text x="75" y="134" ${font} font-size="11" font-weight="800" fill="#6b4220" text-anchor="middle" letter-spacing="2">MARCENARIA</text>
      <circle cx="75" cy="75" r="67" fill="url(#g-ww)"/>`,
  },
  espm: {
    label: 'ESPM', vb: [180, 80],
    svg: `${gloss('es')}<rect x="6" y="6" width="168" height="68" rx="8" fill="#fff" ${B}/>
      <rect x="6" y="6" width="16" height="68" rx="4" fill="#E30613"/>
      <text x="100" y="56" ${font} font-size="40" font-weight="900" fill="#1a1a1a" text-anchor="middle" letter-spacing="1">ESPM</text>
      <rect x="6" y="6" width="168" height="68" rx="8" fill="url(#g-es)"/>`,
  },
};

/** A sticker placed on a door: [id, x, y, width, rotation°] in door pixels. */
export type Placement = [StickerId, number, number, number, number];

export function stickerHTML([id, x, y, w, r]: Placement, idSuffix: string) {
  const s = STICKERS[id];
  const h = (w * s.vb[1]) / s.vb[0];
  // gradient ids must stay unique per copy of the sticker
  const svg = s.svg.replace(/g-([a-z]+)/g, `g-$1-${idSuffix}`);
  return `<span class="stk" role="img" aria-label="${s.label}" style="left:${x}px;top:${y}px;width:${w}px;height:${h.toFixed(1)}px;--r:${r}deg"><svg viewBox="0 0 ${s.vb[0]} ${s.vb[1]}" aria-hidden="true">${svg}</svg></span>`;
}
