import type { ImgHTMLAttributes } from 'react';
/** next/image in the demo: a plain <img>. The school's logo is swapped for the fictional school's. */
export default function Image({ src, alt, preload: _p, priority: _q, ...rest }: ImgHTMLAttributes<HTMLImageElement> & { src: string; preload?: boolean; priority?: boolean }) {
  let s = String(src);
  if (/logo-/.test(s)) s = /branco|white/.test(s) ? 'demo-logo-white.svg' : 'demo-logo.svg';
  else if (s.startsWith('/')) s = s.slice(1);
  return <img src={s} alt={alt} {...rest} />;
}
