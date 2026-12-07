import * as THREE from 'three';

/**
 * "BIT RUN": the little game the LM-01 plays in the closing shot. An original auto-runner: Bit, a tiny maker
 * robot, crosses an endless generated level, jumping gaps and crates, stomping bugs and picking up bolts.
 * It plays itself (look-ahead AI) and never dies (falls respawn, hits only blink). It draws
 * in a four-shade lime LCD palette (96 × 86 pixels), scaled ×4 with a pixel grid onto the screen texture.
 */
const W = 96, H = 86, S = 4, TILE = 8, GROUND = 72;
/** The bezel hides the outer few pixels of the screen: keep the HUD inside this margin. */
const SAFE = 6;
const PAL = ['#0d1f0c', '#29511a', '#6aa81f', '#d4ff66'];
const RUN = 1.1, GRAV = 0.24, JUMP = -4.2, STEP = 1 / 60;
const BOOT = 1.9; // seconds of boot screen after power-on

type Sprite = string[];
const BIT_A: Sprite = ['....3...', '....2...', '.333333.', '.311113.', '.313313.', '.333333.', '..2332..', '.233332.', '..3..3..', '.33..33.'];
const BIT_B: Sprite = ['....3...', '....2...', '.333333.', '.311113.', '.313313.', '.333333.', '..2332..', '.233332.', '...33...', '..3..3..'];
const BIT_J: Sprite = ['....3...', '....2...', '.333333.', '.311113.', '.313313.', '.333333.', '3.2332.3', '.233332.', '.3....3.', '3......3'];
const BUG_A: Sprite = ['.2....2.', '..2222..', '.233332.', '23133132', '.222222.', '2.2..2.2'];
const BUG_B: Sprite = ['.2....2.', '..2222..', '.233332.', '23133132', '.222222.', '.2.22.2.'];
const BUG_X: Sprite = ['........', '........', '........', '.2.22.2.', '23333332', '.222222.'];
const CRATE: Sprite = ['22222222', '23333332', '232..232', '23.22.32', '23.22.32', '232..232', '23333332', '22222222'];
// a bolt (hex nut seen from the side) that spins: wide, narrow, edge
const BOLT: Sprite[] = [['.33.', '3223', '3113', '3113', '3223', '.33.'], ['.3.', '323', '313', '313', '323', '.3.'], ['3', '3', '3', '3', '3', '3']];

// 3 × 5 pixel font, just the glyphs the HUD and boot screen use
const FONT5: Record<string, string> = {
  '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001',
  '5': '111100111001111', '6': '111100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001111',
  L: '100100100100111', M: '101111111101101', '-': '000000111000000', S: '111100111001111', C: '111100100100111',
  O: '111101101101111', R: '110101110101101', E: '111100111100111', B: '110101110101110', I: '111010010010111',
  T: '111010010010010', U: '101101101101111', N: '110101101101101', A: '010101111101101', D: '110101101101110',
  Y: '101101010010010', P: '110101110100100', X: '101101010101101', '+': '000010111010000', ' ': '000000000000000',
};

// 5 × 5 for the boot logo
const FONT55: Record<string, string> = {
  L: '1000010000100001000011111', M: '1000111011101011000110001', '-': '0000000000011100000000000',
  '0': '0111010011101011100101110', '1': '0010001100001000010001110',
};

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let r = Math.imul(a ^ (a >>> 15), 1 | a);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

interface Bug { x: number; vx: number; alive: boolean; dead: number }
interface Bolt { x: number; y: number; got: number }
interface Pop { x: number; y: number; t: number; txt: string }

export class Game {
  canvas = document.createElement('canvas');
  texture: THREE.CanvasTexture;
  private low = document.createElement('canvas');
  private lc: CanvasRenderingContext2D;
  private c: CanvasRenderingContext2D;
  private grid: HTMLCanvasElement;
  private acc = 0;
  private drawAcc = 0;
  private t = 0; // seconds since power-on
  // world
  private ground: boolean[] = [];
  private crates = new Map<number, number>();
  private bugs: Bug[] = [];
  private bolts: Bolt[] = [];
  private pops: Pop[] = [];
  private genX = 0; // next tile to generate
  private r = rng(1);
  // player
  private px = 30; private py = GROUND - 10; private vy = 0; private onGround = true; private blink = 0;
  private cam = 0; private score = 0; private got = 0; private frame = 0;
  running = false;

  constructor() {
    this.canvas.width = W * S;
    this.canvas.height = H * S;
    this.c = this.canvas.getContext('2d')!;
    this.c.imageSmoothingEnabled = false;
    this.low.width = W;
    this.low.height = H;
    this.lc = this.low.getContext('2d')!;
    // LCD pixel grid: a faint dark line between pixels
    this.grid = document.createElement('canvas');
    this.grid.width = W * S;
    this.grid.height = H * S;
    const g = this.grid.getContext('2d')!;
    g.fillStyle = 'rgba(0, 0, 0, 0.28)';
    for (let x = 0; x < W; x++) g.fillRect(x * S + S - 1, 0, 1, H * S);
    for (let y = 0; y < H; y++) g.fillRect(0, y * S + S - 1, W * S, 1);
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;
    this.reset();
  }

  /** Back to the boot screen (called while the console is off). */
  reset() {
    if (!this.running && this.t === 0 && this.genX > 0) return;
    this.running = false;
    this.t = 0; this.acc = 0; this.drawAcc = 1;
    this.ground = []; this.crates.clear(); this.bugs = []; this.bolts = []; this.pops = [];
    this.genX = 0; this.r = rng(7);
    this.px = 30; this.py = GROUND - 10; this.vy = 0; this.onGround = true; this.blink = 0;
    this.cam = 0; this.score = 0; this.got = 0; this.frame = 0;
    this.flat(24, false);
    this.draw();
  }

  /** Advance real time; draws at 30 fps. `still` (reduced motion) keeps the title screen. */
  update(dt: number, still = false) {
    this.running = true;
    dt = Math.min(dt, 0.1);
    this.t += dt;
    if (!still && this.t > BOOT) {
      this.acc += dt;
      while (this.acc >= STEP) { this.step(); this.acc -= STEP; }
    }
    this.drawAcc += dt;
    if (this.drawAcc >= 1 / 30) { this.drawAcc = 0; this.draw(still); }
  }

  // ---------- level ----------
  private flat(n: number, decorate = true) {
    const x0 = this.genX;
    for (let i = 0; i < n; i++) this.ground[this.genX++] = true;
    if (decorate && n >= 5 && this.r() < 0.5) for (let i = 1; i <= 3; i++) this.bolts.push({ x: (x0 + i + 0.5) * TILE, y: GROUND - 14, got: 0 });
  }
  private generate() {
    while (this.genX * TILE < this.cam + W + 48) {
      const k = this.r();
      if (k < 0.32) { // gap, bolts along the jump
        const w = 2 + Math.floor(this.r() * 2);
        const x0 = this.genX;
        for (let i = 0; i < w; i++) this.ground[this.genX++] = false;
        for (let i = 0; i < 3; i++) this.bolts.push({ x: (x0 + (w * (i + 0.5)) / 3) * TILE + 2, y: GROUND - 30 - (i === 1 ? 7 : 0), got: 0 });
      } else if (k < 0.6) { // crates
        const h = 1 + Math.floor(this.r() * 2);
        this.crates.set(this.genX, h);
        this.bolts.push({ x: this.genX * TILE + 2, y: GROUND - h * TILE - 16, got: 0 });
        this.ground[this.genX++] = true;
      } else if (k < 0.82) { // a bug on a long flat
        const x0 = this.genX;
        this.flat(7, false);
        this.bugs.push({ x: (x0 + 5) * TILE, vx: -0.35, alive: true, dead: 0 });
      }
      this.flat(3 + Math.floor(this.r() * 4));
    }
    // forget what scrolled away
    const gone = this.cam - 32;
    this.bugs = this.bugs.filter((b) => b.x > gone);
    this.bolts = this.bolts.filter((b) => b.x > gone);
  }
  private surface(tx: number): number | null {
    if (!this.ground[tx]) return null;
    const h = this.crates.get(tx);
    return h ? GROUND - h * TILE : GROUND;
  }
  private solid(x: number, y: number) {
    const s = this.surface(Math.floor(x / TILE));
    return s !== null && y >= s;
  }

  // ---------- simulation ----------
  private step() {
    this.frame++;
    this.generate();
    const front = this.px + 7;
    // look ahead: jump for gaps, crates and bugs
    if (this.onGround) {
      const gap = !this.ground[Math.floor((front + 6) / TILE)];
      const tx = Math.floor((front + 5) / TILE);
      const crate = this.crates.has(tx) && (this.surface(tx) ?? GROUND) < this.py + 10;
      const bug = this.bugs.some((b) => b.alive && b.x - front > 3 && b.x - front < 15);
      if (gap || crate || bug) { this.vy = JUMP; this.onGround = false; }
    }
    // horizontal, stopped by a crate face
    let nx = this.px + RUN;
    if (this.solid(nx + 7, this.py + 9) || this.solid(nx + 7, this.py + 2)) nx = Math.floor((nx + 7) / TILE) * TILE - 8;
    this.px = nx;
    // vertical
    this.vy += GRAV;
    const ny = this.py + this.vy;
    const feetL = this.px + 2, feetR = this.px + 5;
    const sL = this.surface(Math.floor(feetL / TILE)), sR = this.surface(Math.floor(feetR / TILE));
    const top = Math.min(sL ?? 999, sR ?? 999);
    // standing re-lands every step (gravity pulls, the surface catches); walking off an edge just falls
    if (this.vy >= 0 && top < 999 && this.py + 10 <= top + 1 && ny + 10 >= top) { this.py = top - 10; this.vy = 0; this.onGround = true; }
    else { this.py = ny; this.onGround = false; }
    // fell in: back on the next ground, blinking
    if (this.py > H + 12) {
      let tx = Math.floor(this.px / TILE) + 1;
      while (this.surface(tx) === null || this.surface(tx + 1) === null) tx++;
      this.px = tx * TILE; this.py = (this.surface(tx) ?? GROUND) - 10; this.vy = 0; this.onGround = true; this.blink = 70;
    }
    if (this.blink > 0) this.blink--;
    // bugs
    for (const b of this.bugs) {
      if (!b.alive) { b.dead++; continue; }
      const ahead = Math.floor((b.x + (b.vx < 0 ? -1 : 8)) / TILE);
      if (this.surface(ahead) !== GROUND) b.vx = -b.vx;
      b.x += b.vx;
      const hit = this.px + 7 > b.x && this.px + 1 < b.x + 8 && this.py + 10 > GROUND - 6 && this.py < GROUND;
      if (hit) {
        if (this.vy > 0 && this.py + 10 < GROUND - 1) { b.alive = false; this.vy = JUMP * 0.62; this.onGround = false; this.score += 100; this.pops.push({ x: b.x, y: GROUND - 14, t: 0, txt: '+100' }); }
        else if (this.blink === 0) this.blink = 40;
      }
    }
    // bolts
    for (const o of this.bolts) {
      if (o.got) { o.got++; continue; }
      if (this.px + 7 > o.x && this.px + 1 < o.x + 4 && this.py < o.y + 6 && this.py + 10 > o.y) { o.got = 1; this.got++; this.score += 10; }
    }
    for (const p of this.pops) p.t++;
    this.pops = this.pops.filter((p) => p.t < 40);
    this.score += this.frame % 30 === 0 ? 1 : 0;
    this.cam += (this.px - 30 - this.cam) * 0.12;
  }

  // ---------- drawing ----------
  private spr(s: Sprite, x: number, y: number, flip = false) {
    const c = this.lc;
    for (let j = 0; j < s.length; j++) for (let i = 0; i < s[j].length; i++) {
      const v = s[j][flip ? s[j].length - 1 - i : i];
      if (v === '.') continue;
      c.fillStyle = PAL[+v];
      c.fillRect(Math.round(x) + i, Math.round(y) + j, 1, 1);
    }
  }
  private text(str: string, x: number, y: number, col = 3, scale = 1) {
    const c = this.lc;
    c.fillStyle = PAL[col];
    let cx = x;
    for (const ch of str) {
      const g = FONT5[ch] || FONT5[' '];
      for (let k = 0; k < 15; k++) if (g[k] === '1') c.fillRect(cx + (k % 3) * scale, y + Math.floor(k / 3) * scale, scale, scale);
      cx += 4 * scale;
    }
  }

  private draw(still = false) {
    const c = this.lc, t = this.t;
    c.fillStyle = PAL[0];
    c.fillRect(0, 0, W, H);
    if (t < BOOT || still) this.drawBoot(still ? 1.3 : t);
    else this.drawWorld();
    // upscale to the texture with a pixel grid, like a real LCD
    this.c.drawImage(this.low, 0, 0, W * S, H * S);
    this.c.drawImage(this.grid, 0, 0);
    this.texture.needsUpdate = true;
  }

  private drawBoot(t: number) {
    // the logo drops in, the screen flashes, READY blinks
    const e = Math.min(1, t / 0.8);
    const y = -12 + (1 - Math.pow(1 - e, 3)) * 36;
    if (t > 0.85 && t < 0.95) { this.lc.fillStyle = PAL[1]; this.lc.fillRect(0, 0, W, H); }
    const c = this.lc;
    c.fillStyle = PAL[3];
    let lx = W / 2 - 29;
    for (const ch of 'LM-01') {
      const g = FONT55[ch];
      for (let k = 0; k < 25; k++) if (g[k] === '1') c.fillRect(lx + (k % 5) * 2, Math.round(y) + Math.floor(k / 5) * 2, 2, 2);
      lx += 12;
    }
    if (t > 1.0 && Math.floor(t * 4) % 2 === 0) this.text('READY', W / 2 - 10, 50, 2);
  }

  private drawWorld() {
    const c = this.lc, cam = Math.round(this.cam);
    // far hills and a little factory skyline, slow parallax
    c.fillStyle = PAL[1];
    for (let x = 0; x < W; x++) {
      const wx = x + cam * 0.3;
      const hgt = 11 + Math.sin(wx * 0.05) * 5 + Math.sin(wx * 0.12 + 1.3) * 2.5;
      c.fillRect(x, GROUND - hgt, 1, hgt);
    }
    for (let i = -1; i < 4; i++) {
      const bx = Math.floor((cam * 0.5) / 48) * 48 + i * 48 + 18 - cam * 0.5;
      c.fillRect(Math.round(bx), GROUND - 22, 9, 22);
      c.fillRect(Math.round(bx) + 2, GROUND - 28, 3, 6); // chimney
    }
    // clouds
    for (let i = -1; i < 3; i++) {
      const cx = Math.floor((cam * 0.15) / 70) * 70 + i * 70 + 10 - cam * 0.15;
      c.fillRect(Math.round(cx), 19, 12, 3);
      c.fillRect(Math.round(cx) + 3, 16, 6, 3);
    }
    // ground with a dither
    const t0 = Math.floor(cam / TILE) - 1;
    for (let tx = t0; tx < t0 + W / TILE + 3; tx++) {
      if (!this.ground[tx]) continue;
      const x = tx * TILE - cam;
      c.fillStyle = PAL[2]; c.fillRect(x, GROUND, TILE, H - GROUND);
      c.fillStyle = PAL[3]; c.fillRect(x, GROUND, TILE, 1);
      c.fillStyle = PAL[1];
      for (let yy = GROUND + 3; yy < H; yy += 3) c.fillRect(x + ((yy / 3) % 2 ? 1 : 5), yy, 1, 1);
      const h = this.crates.get(tx);
      if (h) for (let k = 1; k <= h; k++) this.spr(CRATE, x, GROUND - k * TILE);
    }
    // bolts
    for (const o of this.bolts) {
      if (o.got > 12) continue;
      const x = o.x - cam;
      if (o.got) { c.fillStyle = PAL[3]; c.fillRect(x + 1, o.y - o.got, 2, 1); continue; } // a spark flying up
      const f = Math.floor(this.frame / 6 + o.x) % 4;
      const s = BOLT[f === 3 ? 1 : f];
      this.spr(s, x + (4 - s[0].length) / 2, o.y + Math.round(Math.sin((this.frame + o.x) * 0.08)));
    }
    // bugs
    for (const b of this.bugs) {
      if (!b.alive && b.dead > 30) continue;
      this.spr(!b.alive ? BUG_X : Math.floor(this.frame / 8) % 2 ? BUG_A : BUG_B, b.x - cam, GROUND - 6, b.vx > 0);
    }
    // Bit
    if (!(this.blink > 0 && Math.floor(this.blink / 4) % 2)) {
      const s = !this.onGround ? BIT_J : Math.floor(this.frame / 6) % 2 ? BIT_A : BIT_B;
      this.spr(s, this.px - cam, this.py);
    }
    for (const p of this.pops) this.text(p.txt, Math.round(p.x - cam - 4), Math.round(p.y - p.t * 0.4), p.t % 6 < 3 ? 3 : 2);
    // HUD
    c.fillStyle = PAL[0]; c.fillRect(0, 0, W, SAFE + 7);
    this.text(String(this.score).padStart(5, '0'), SAFE, SAFE);
    this.spr(BOLT[0], W - SAFE - 17, SAFE - 1);
    this.text('X' + String(this.got).padStart(2, '0'), W - SAFE - 11, SAFE);
  }
}
