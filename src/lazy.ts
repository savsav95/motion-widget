/**
 * Pemuat mesin gaya secara malas: file utama widget hanya berisi menu + mesin dasar (Kartun Flat dkk.).
 * Mesin gaya berat (3D, Planet, Horor, Kesehatan, Data, Peta) diunduh saat gaya itu dipakai.
 * Build memakai esbuild --splitting → tiap import() jadi file chunks/*.js di commit yang sama (jsDelivr).
 * Semua jalur async (generatePlan, regenScene, ekspor, pratinjau, Terapkan JSON) memanggil `ensureStyle` dulu.
 */
import type * as HorrorM from './horror';
import type * as HorrorFitM from './horror/fit';
import type * as HorrorTextM from './horror/text';
import type * as HealthM from './health';
import type * as HealthFitM from './health/fit';
import type * as HealthBodyM from './health/body';
import type * as CineM from './cine3d';
import type * as PlanetM from './planet';
import type * as PlanetFitM from './planet/fit';
import type * as DatavizM from './lemo/dataviz/index';
import type * as DvfitM from './dvfit';

import { mapBaseReady as mapReady } from './map';
export const LZ: {
  horror?: typeof HorrorM; horrorFit?: typeof HorrorFitM; horrorText?: typeof HorrorTextM;
  health?: typeof HealthM; healthFit?: typeof HealthFitM; healthBody?: typeof HealthBodyM;
  cine?: typeof CineM; planet?: typeof PlanetM; planetFit?: typeof PlanetFitM;
  dataviz?: typeof DatavizM; dvfit?: typeof DvfitM;
} = {};

const jobs: Record<string, Promise<void> | undefined> = {};
/** gaya → daftar pemuat */
function loaders(style: string): (() => Promise<void>)[] {
  switch (style) {
    case 'horror': return [async () => { LZ.horror = await import('./horror'); }, async () => { LZ.horrorFit = await import('./horror/fit'); }, async () => { LZ.horrorText = await import('./horror/text'); }];
    case 'health': return [async () => { LZ.health = await import('./health'); }, async () => { LZ.healthFit = await import('./health/fit'); }, async () => { LZ.healthBody = await import('./health/body'); }];
    case 'cine3d': return [async () => { LZ.cine = await import('./cine3d'); }];
    case 'planet': return [async () => { LZ.planet = await import('./planet'); }, async () => { LZ.planetFit = await import('./planet/fit'); }];
    case 'map': return [async () => { await (await import('./map')).loadMapBase(); }];
    case 'dataviz': return [async () => { LZ.dataviz = await import('./lemo/dataviz/index'); }, async () => { LZ.dvfit = await import('./dvfit'); }];
    default: return [];
  }
}
/** sudah siap dipakai (tanpa menunggu)? */
export function styleReady(style?: string): boolean {
  switch (style) {
    case 'horror': return !!(LZ.horror && LZ.horrorFit && LZ.horrorText);
    case 'health': return !!(LZ.health && LZ.healthFit && LZ.healthBody);
    case 'cine3d': return !!LZ.cine;
    case 'planet': return !!(LZ.planet && LZ.planetFit);
    case 'dataviz': return !!(LZ.dataviz && LZ.dvfit);
    case 'map': return mapReady();
    default: return true;
  }
}
/** unduh mesin gaya (sekali saja; panggilan berikutnya menunggu unduhan yang sama). Gagal → dicoba lagi di panggilan berikutnya. */
export function ensureStyle(style?: string): Promise<void> {
  if (!style || styleReady(style)) return Promise.resolve();
  let j = jobs[style];
  if (!j) { j = jobs[style] = Promise.all(loaders(style).map(f => f())).then(() => {}, e => { jobs[style] = undefined; throw e; }); }
  return j;
}
/** mulai unduh di latar (mis. saat kartu gaya diketuk) tanpa menunggu */
export function prefetchStyle(style?: string) { ensureStyle(style).catch(() => {}); }
