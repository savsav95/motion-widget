import React from 'react';
import { createRoot, Root } from 'react-dom/client';
import MotionFeature from '../src/MotionFeature';
import type { TtsFn } from '../src/writer';
import type { MissingItem } from '../src/missing';
const roots = new WeakMap<Element, Root>();
/** Pasang fitur Motion ke dalam elemen. */
export function mount(el: Element, opts: { apiKey?: string; defaultModel?: string; generate?: (a: { system: string; user: string; model: string }) => Promise<string>; tts?: TtsFn; onMissing?: (items: MissingItem[], info: { style: string }) => void } = {}) {
  let r = roots.get(el); if (!r) { r = createRoot(el); roots.set(el, r); }
  r.render(<MotionFeature {...opts} />);
  return () => unmount(el);
}
export function unmount(el: Element) { const r = roots.get(el); if (r) { r.unmount(); roots.delete(el); } }
export const version = '1.3.0';
