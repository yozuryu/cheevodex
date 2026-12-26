// The preview build: the bold redesign behind the menu's "Preview build" switch (assets/mobile-nav.js).
// The switch is localStorage `cheevodex:preview` = "on"; assets/tw-config.js reads it before anything paints, puts
// `pv` on <html> and loads assets/preview.css. Pages import PREVIEW and pick their layout from it.
// ES module, plain React.createElement (not transpiled by Babel).
import { createElement as h, useState } from 'react';
import { ChevronRight, ChevronDown, Trophy, Crown, AlertTriangle } from 'lucide-react';
import { MEDIA_URL } from '../profile/utils/constants.js';
import { parseTitle } from '../profile/utils/helpers.js';
import { fmtClock } from './time.js';

export const PREVIEW = document.documentElement.classList.contains('pv');

export const pctOf = (n, total) => total > 0 ? Math.floor(n / total * 100) : 0;

// What a game's title says beside its name: a chip for Subset and for each ~tag~ (Homebrew, Hack...). g: parseTitle()'s
// fields. Wherever a game is named, these go with it. An <i>, so the rows' own span rules leave it alone
export function PvMarks({ g }) {
  return [g?.isSubset ? 'Subset' : null, ...(g?.tags || [])].filter(Boolean).map(t => h('i', { key: t, className: `pv-tag${t === 'Subset' ? ' sub' : ''}` }, t));
}
// The line under a game's name: its chips, the subset's name, then the rest
export const pvSub = (g, ...rest) => {
  const text = [g?.isSubset && g.subsetName, ...rest].filter(Boolean).join(', ');
  return g?.isSubset || g?.tags?.length || text ? [h(PvMarks, { key: 'm', g }), text] : null;
};

// The game's own screen, sharp and edge to edge: art is the first screenshot that exists. icon: a badge, a face or a game's
// icon beside the name, near its own size (never blown up); lk: not earned, in blue. Without a screenshot it is a plain header
export function PvHero({ art = [], icon, lk, top, title, sub, children }) {
  const src = art.find(Boolean);
  const name = [h('h1', { key: 'h' }, title), sub ? h('div', { key: 's', className: 'pv-hero-sub' }, sub) : null];
  return h('section', { className: `pv-hero${src ? '' : ' flat'}` },
    src ? h('img', { src, alt: '', className: 'pv-art' }) : null,
    h('div', { className: 'pv-hero-top' }, top),
    h('div', { className: 'pv-hero-id' },
      icon ? h('div', { className: 'pv-hero-row' }, h('span', { className: `pic${lk ? ' lk' : ''}` }, h('img', { src: icon, alt: '' })), h('div', { className: 'min-w-0' }, name)) : name,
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

// ── The kit every list page is built from ──

// The top of a page or tab: one big number and what it counts (a, then b in grey). children: a control under it
export function PvHead({ n, a, b, tone }) {
  const t = typeof n === 'number' ? n.toLocaleString() : n;
  return h('div', { className: 'pv-dexh' },
    h('b', { className: `${String(t).length > 4 ? 'long' : ''} ${tone ?? ''}` }, t),
    h('p', null, a, b ? [h('br', { key: 'br' }), h('span', { key: 'b', className: 'text-ink-2' }, b)] : null));
}

// One row: a square picture, a name, what it is, how it stands; a number in large on the right, and how far
// it is as a line along its foot. Props: img, dim (not started: in blue), title, sub, line, n + unit, tone ('mas' | 'beat'),
// p (0-100, the foot line), small, end (instead of n); href makes it a link, onClick a button
export function PvRow({ img, dim, title, sub, line, n, unit, tone = '', p, small, end, className = '', ...rest }) {
  return h(rest.href ? 'a' : rest.onClick ? 'button' : 'div', { ...(rest.onClick && !rest.href ? { type: 'button' } : {}), ...rest, className: `pv-mv ${small ? 's' : ''} ${className}` },
    h('span', { className: `pic ${dim ? 'lk' : ''}` }, img ? h('img', { src: img, alt: '', loading: 'lazy', onError: e => { e.currentTarget.style.visibility = 'hidden'; } }) : null),
    h('span', { className: 'min-w-0 tx' }, h('b', null, title), sub ? h('span', null, sub) : null, line ? h('span', { className: 'n' }, line) : null),
    end ?? (n != null ? h('em', { className: n === 0 ? 'zero' : tone }, typeof n === 'number' ? n.toLocaleString() : n, unit ? h('i', null, unit) : null) : null),
    p > 0 ? h('u', { 'aria-hidden': true }, h('i', { className: tone, style: { width: `${Math.min(100, p)}%` } })) : null);
}

// ── Unlocks: Home's Latest unlocks, Activity and Social all draw them with these, so they read the same everywhere ──

const TYPES = {
  progression: [Trophy, 'text-gold', 'Progression: required to complete the game'],
  win_condition: [Crown, 'text-hc', 'Win condition: triggers game completion'],
  missable: [AlertTriangle, 'text-warn', 'Missable'],
};
const badgeOf = a => `${MEDIA_URL}/Badge/${a.badgeName}.png`;
const pts = n => `${n} ${n === 1 ? 'point' : 'points'}`;

// One unlock: badge, name (+ its type), what it asked for; its points (gold in hardcore) over when it was
function PvUnlock({ a, when }) {
  const [Icon, tone, label] = TYPES[a.type] ?? [], cut = a.title.lastIndexOf(' ') + 1;   // the mark stays with the last word
  return h(PvRow, { small: true, className: 'ua', href: `../achievement/?id=${a.achievementId}`, img: badgeOf(a), sub: a.description,
    title: Icon ? [a.title.slice(0, cut), h('i', { key: 't', className: 'nb' }, a.title.slice(cut), h(Icon, { size: 14, className: `ty ${tone}`, role: 'img', 'aria-label': label }))] : a.title,
    end: h('span', { className: 'e' }, h('b', { className: a.hardcoreMode ? 'hc' : '' }, `${a.points} ${a.points === 1 ? 'pt' : 'pts'}`), when(a), a.hardcoreMode ? null : ', soft') });
}

// One game's unlocks: its row (game, an element), the newest `show` written out, the others as small badges on one line.
// links: that line's badges are links and it stays shut (a year's worth); else it is a button that writes them all out.
// list: newest first
export function PvUnlocks({ game, list, show = 3, when, links, label }) {
  const [open, setOpen] = useState(false);
  const n = open || (!links && list.length <= show + 1) ? list.length : show;   // never a line for just one
  const rest = list.slice(n, n + 12), left = list.length - n;
  const imgs = rest.map((a, i) => {
    const img = h('img', { key: i, src: badgeOf(a), alt: '', loading: 'lazy' });
    return links ? h('a', { key: i, href: `../achievement/?id=${a.achievementId}`, title: a.title, 'aria-label': a.title }, img) : img;
  });
  return h('section', { className: 'pv-lat', 'aria-label': label },
    game,
    list.slice(0, n).map(a => h(PvUnlock, { key: `${a.achievementId}-${a.date}`, a, when })),
    links ? left > 0 && h('div', { className: 'more' }, imgs, h('span', null, `${left.toLocaleString()} earlier`))
      : (left > 0 || open) && h('button', { type: 'button', className: 'more', 'aria-expanded': open, onClick: () => setOpen(!open) },
        imgs, h('span', null, open ? 'Show fewer' : `${left} more`, h(ChevronDown, { size: 16, className: open ? 'rotate-180' : '' }))));
}

// One sitting in one game (Activity, Social): +N, from when to when and the points, then its unlocks with their times
export function PvRun({ href, gameTitle, icon, consoleName, list, show }) {
  const g = parseTitle(gameTitle), t0 = fmtClock(list[list.length - 1].date), t1 = fmtClock(list[0].date);
  return h(PvUnlocks, { list, show, label: gameTitle, when: a => fmtClock(a.date),
    game: h(PvRow, { href, img: icon, title: g.baseTitle, sub: pvSub(g, consoleName), n: `+${list.length}`,
      line: `${t0 === t1 ? t0 : `${t0} to ${t1}`}, ${pts(list.reduce((t, a) => t + (a.points || 0), 0))}` }) });
}

// What people wrote: face, name, when, words
export function PvComments({ list }) {
  return h('div', { className: 'pv-cms' }, list.map((c, i) => h('div', { key: `${c.user}-${i}` },
    h('a', { href: `../profile/?u=${c.user}`, tabIndex: -1, 'aria-hidden': true }, h('img', { src: c.pic, alt: '', loading: 'lazy', onError: e => { e.currentTarget.style.visibility = 'hidden'; } })),
    h('div', { className: 'min-w-0' },
      h('div', { className: 'h' }, h('a', { href: `../profile/?u=${c.user}` }, c.user), h('span', null, c.when)),
      h('p', null, c.text)))));
}

// Rows on their way
export function PvWait({ n = 6, small, head }) {
  return h('div', { 'aria-busy': true, 'aria-label': 'Loading' },
    head ? h('div', { className: 'shimmer pv-sk-head' }) : null,
    Array.from({ length: n }, (_, i) => h('div', { key: i, className: `shimmer pv-sk-row ${small ? 's' : ''}` })));
}

// Nothing to show, said out loud; children: a way on
export function PvNone({ title, children }) {
  return h('div', { className: 'pv-none' }, h('b', null, title), children);
}
