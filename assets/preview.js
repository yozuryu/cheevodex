// The preview build: the bold redesign behind the menu's "Preview build" switch (assets/mobile-nav.js).
// The switch is localStorage `cheevodex:preview` = "on"; assets/tw-config.js reads it before anything paints, puts
// `pv` on <html> and loads assets/preview.css. Pages import PREVIEW and pick their layout from it.
// ES module, plain React.createElement (not transpiled by Babel).
import { createElement as h } from 'react';
import { ChevronRight } from 'lucide-react';

export const PREVIEW = document.documentElement.classList.contains('pv');

export const pctOf = (n, total) => total > 0 ? Math.floor(n / total * 100) : 0;

// The game's own screen, sharp and edge to edge. art: the first that exists (a screenshot, else the icon blown up)
export function PvHero({ art = [], top, title, sub, children }) {
  const src = art.find(Boolean);
  return h('section', { className: 'pv-hero' },
    src ? h('img', { src, alt: '', className: 'pv-art' }) : null,
    h('div', { className: 'pv-hero-top' }, top),
    h('div', { className: 'pv-hero-id' },
      h('h1', null, title),
      sub ? h('div', { className: 'pv-hero-sub' }, sub) : null,
      children));
}

// The progress block: it fills with colour as far as the set is done (blue, gold at 100%). Its text is drawn twice, the
// dark copy clipped to the filled part, so it reads on both sides of the edge
export function PvField({ got, total, line2 }) {
  const p = pctOf(got, total), text = [
    h('b', { key: 'p' }, p, h('i', null, '%')),
    h('p', { key: 't' }, `${got.toLocaleString()} of ${total.toLocaleString()}`, line2 ? h('span', null, line2) : null),
  ];
  // Early on, the numeral starts past the filled part, so the edge never cuts through it
  return h('div', { className: `pv-field${p >= 100 ? ' full' : p < 38 ? ' low' : ''}`, style: { '--p': `${p}%` } },
    h('div', null, text), h('div', { className: 'lit', 'aria-hidden': true }, text));
}

// What you picked on a board or the dex wall: a slim row above the bottom bar, like the app's other rows; opens its page.
// p: how far a game is, as a line along its foot
export function PvDock({ href, img, dim, title, text, meta, p }) {
  return h('a', { href, className: 'pv-dock', 'aria-live': 'polite' },
    h('img', { src: img, alt: '', className: dim ? 'dim' : '' }),
    h('span', { className: 'pv-dock-t' }, h('b', null, title), text ? h('span', null, text) : null, h('small', null, meta)),
    h(ChevronRight, { size: 20, className: 'pv-dock-go' }),
    p != null ? h('u', { 'aria-hidden': true }, h('i', { className: p >= 100 ? 'mas' : '', style: { width: `${p}%` } })) : null);
}

// While a page loads: the same shapes, shimmering
export function PvSkeleton({ wall = false }) {
  return h('div', { className: 'pv-sk', 'aria-hidden': true },
    wall ? h('div', { className: 'shimmer pv-sk-head' }) : [h('div', { key: 'h', className: 'shimmer pv-sk-hero' }), h('div', { key: 'f', className: 'shimmer pv-sk-field' })],
    h('div', { className: wall ? 'pv-wall' : 'pv-board' }, Array.from({ length: wall ? 28 : 24 }, (_, i) => h('div', { key: i, className: 'shimmer pv-sk-cell' }))));
}
