/** Alamat file aset yang dimuat terpisah (tidak ikut dibundel): data peta rinci, musik latar.
 * Widget dimuat dari jsDelivr yang dikunci ke commit → file aset diambil dari commit yang sama (import.meta.url). */
export function assetUrl(p: string): string {
  const G = globalThis as any; if (G.__MW_BASE) return G.__MW_BASE + p;
  let u = ''; try { u = (import.meta as any).url ?? ''; } catch { /* bundel iife */ }
  if (/^https?:/.test(u)) return new URL(p, u).href;
  return 'https://cdn.jsdelivr.net/gh/savsav95/motion-widget@main/' + p;
}
