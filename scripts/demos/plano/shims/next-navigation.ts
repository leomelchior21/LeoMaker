/** next/navigation in the demo: hash routes. */
export function useRouter() {
  return {
    push: (p: string) => { location.hash = p; },
    replace: (p: string) => { location.replace('#' + p); },
    refresh: () => dispatchEvent(new Event('demo-refresh')),
    back: () => history.back(),
  };
}
export function useSearchParams() { return new URLSearchParams(location.hash.split('?')[1] || ''); }
export function usePathname() { return location.hash.slice(1).split('?')[0] || '/student'; }
export function redirect(p: string) { location.hash = p; }
