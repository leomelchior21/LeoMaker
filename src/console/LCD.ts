import * as THREE from 'three';
import { FONT } from './ConsoleModel';

/** The live screen: a tiny typographic UI (Helvetica only) that follows the chapters. */
export class LCD {
  canvas = document.createElement('canvas');
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  private last = '';

  constructor() {
    this.canvas.width = 510;
    this.canvas.height = 460;
    this.ctx = this.canvas.getContext('2d')!;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;
  }

  draw(chapter: number, time: number, extra: { print?: number; lang?: string } = {}) {
    const animated = chapter === 4 || chapter === 5;
    const sig = `${chapter}|${animated ? Math.floor(time * 12) : 's'}|${Math.round((extra.print || 0) * 100)}|${extra.lang}`;
    if (sig === this.last) return;
    this.last = sig;
    const c = this.ctx, w = this.canvas.width, h = this.canvas.height;
    const bg = c.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#10221a');
    bg.addColorStop(1, '#07120d');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    const fg = '#d4f7e3', dim = 'rgba(212,247,227,0.42)';
    c.fillStyle = fg;
    c.strokeStyle = fg;
    c.textBaseline = 'alphabetic';
    const pt = extra.lang === 'pt';
    const head = (txt: string) => {
      c.font = `700 22px ${FONT}`;
      c.fillStyle = dim;
      c.fillText(txt.toUpperCase(), 34, 52);
      c.fillRect(34, 66, w - 68, 1);
      c.fillStyle = fg;
    };
    const big = (txt: string, y = 250, size = 96) => {
      c.font = `400 ${size}px ${FONT}`;
      (c as any).letterSpacing = `${-size * 0.04}px`;
      c.fillText(txt, 30, y);
      (c as any).letterSpacing = '0px';
    };
    const small = (txt: string, y: number) => {
      c.font = `400 22px ${FONT}`;
      c.fillStyle = dim;
      c.fillText(txt, 34, y);
      c.fillStyle = fg;
    };

    if (chapter === 0 || chapter >= 7) {
      head('LM-01');
      big(chapter >= 7 ? (pt ? 'Olá.' : 'Hello.') : 'LM-01', 255, 118);
      small(pt ? 'Forma. Função. Propósito.' : 'Form. Function. Purpose.', 410);
    } else if (chapter <= 2) {
      head(chapter === 1 ? (pt ? '02 Carcaça' : '02 Shell') : '03 Interface');
      big(chapter === 1 ? '90 × 150' : (pt ? 'Alcance.' : 'Reach.'), 250, 100);
      small(chapter === 1 ? 'mm · PETG · R 23.0' : (pt ? 'D-pad · A · B · Start · Select' : 'D-pad · A · B · Start · Select'), 410);
    } else if (chapter === 4) {
      head(pt ? '05 Sinal' : '05 Signal');
      c.lineWidth = 3;
      c.beginPath();
      for (let x = 0; x <= w - 68; x += 2) {
        const p = (x / 40 + time * 3) % 4;
        const y = 230 + (p < 2 ? -60 : 60);
        if (x === 0) c.moveTo(34 + x, y); else c.lineTo(34 + x, y);
      }
      c.stroke();
      small(pt ? 'botão → chave → sinal → decisão' : 'button → switch → signal → decision', 410);
    } else if (chapter === 5) {
      head(pt ? '06 Computação' : '06 Compute');
      const nodes = [[110, 170], [255, 140], [400, 175], [160, 310], [345, 320]];
      c.lineWidth = 2;
      c.strokeStyle = dim;
      for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
        if ((i + j) % 2) continue;
        c.beginPath(); c.moveTo(nodes[i][0], nodes[i][1]); c.lineTo(nodes[j][0], nodes[j][1]); c.stroke();
      }
      nodes.forEach(([x, y], i) => {
        const on = Math.floor(time * 4) % nodes.length === i;
        c.fillStyle = on ? fg : '#10221a';
        c.strokeStyle = fg;
        c.beginPath(); c.arc(x, y, 16, 0, Math.PI * 2); c.fill(); c.stroke();
      });
      c.fillStyle = fg;
      small('input → logic → state → render', 410);
    } else if (chapter === 3) {
      head(pt ? '04 Fabricação' : '04 Make');
      const p = extra.print || 0;
      big(`${Math.round(p * 100)}%`, 250, 120);
      c.fillStyle = dim;
      c.fillRect(34, 330, w - 68, 6);
      c.fillStyle = fg;
      c.fillRect(34, 330, (w - 68) * p, 6);
      small(pt ? 'PETG 0.2 mm · compensado 3 mm' : 'PETG 0.2 mm · plywood 3 mm', 410);
    } else {
      head(pt ? '01 Por quê?' : '01 Why?');
      big(pt ? 'Por quê?' : 'Why?', 260, 120);
      small(pt ? 'desmontar → entender → reconstruir' : 'take apart → understand → rebuild', 410);
    }
    this.texture.needsUpdate = true;
  }
}
