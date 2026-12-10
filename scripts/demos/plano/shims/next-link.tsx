import type { AnchorHTMLAttributes, ReactNode } from 'react';
/** next/link in the demo: app paths become hash routes. */
export default function Link({ href, children, prefetch: _p, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; children?: ReactNode; prefetch?: boolean }) {
  const to = href.startsWith('/') ? '#' + href : href;
  return <a href={to} {...rest}>{children}</a>;
}
