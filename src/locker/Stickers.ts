import ASSETS from './assets.json';

/**
 * Door stickers: die-cut vinyl made from the official logo files by scripts/locker-assets
 * (sources from Wikimedia Commons). Each is a PNG with its white border and gloss baked in.
 */
export type StickerId = 'mit' | 'python' | 'ai' | 'ps' | 'disney' | 'harvardx' | 'csharp' | 'tinkercad' | 'apple' | 'arduino' | 'espm';
/** [sticker, x, y, width, rotation°] on the 880 × 1280 door. */
export type Placement = [StickerId, number, number, number, number];

const S = ASSETS.stickers as Record<string, { src: string; ratio: number }>;

export function stickerHTML([id, x, y, w, r]: Placement) {
  const s = S[id];
  if (!s) return '';
  return `<img class="stk" src="${s.src}" alt="" draggable="false" style="left:${x}px;top:${y}px;width:${w}px;height:${Math.round(w * s.ratio)}px;--r:${r}deg">`;
}
