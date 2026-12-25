import React from 'react';
import { Menu, X, Gamepad2, Bug, Users, User, Search, ChevronLeft } from 'lucide-react';

/**
 * Shared UI components — Topbar and Footer.
 * Must use React.createElement (no JSX) — this file is loaded by the native
 * ES module loader, not transpiled by Babel standalone.
 *
 * Topbar props:
 *   crumbs  — array of { label, href? }. First is root; last is current page.
 *             Pass label: null to render a shimmer placeholder (for loading states).
 *   right   — optional element rendered on the far right, before the menu button.
 *
 * Crumb styles:
 *   index 0            → root: muted, bold, uppercase (home anchor)
 *   intermediate + href → dim gray link, hover to lighter gray
 *   intermediate, no href → muted category label
 *   last               → light text, no link (active page)
 *   label === null     → shimmer block
 *
 * Footer props:
 *   label   — "Cheevodex · <page>", string or element.
 *   raHref  — the matching page on RetroAchievements; defaults to the site.
 */

// ── Error state and Back ─────────────────────────────────────────────────────

// Why a load failed, in words a player can act on. `err` is an Error or its message.
export function errorText(err) {
  const m = String(err?.message ?? err ?? '');
  if (navigator.onLine === false) return "You're offline. Reconnect, then try again.";
  if (/HTTP 429/.test(m)) return 'RetroAchievements is limiting requests right now. Wait a few seconds, then try again.';
  if (/HTTP 5\d\d/.test(m)) return 'RetroAchievements is having trouble right now. Try again in a minute.';
  if (/HTTP 4\d\d/.test(m)) return "RetroAchievements doesn't have this page, or it was removed.";
  return "RetroAchievements didn't answer. Check your connection, then try again.";
}

// A page or panel that couldn't load. Props: title, error (Error, message or null), text (instead of the
// derived cause), onRetry (default: reload; pass null for none), href / hrefLabel (a second way on), as ('h1' | 'h2')
export function ErrorState({ title, error, text, onRetry, href, hrefLabel, as = 'h1' }) {
  const e = React.createElement;
  return e('div', { className: 'errs', role: 'alert' },
    e('span', { className: 'errs-k', 'aria-hidden': true }, 'No. ???'),
    e(as, null, title),
    e('p', null, text ?? errorText(error)),
    e('div', { className: 'errs-a' },
      onRetry !== null && e('button', { type: 'button', className: 'fchip on', onClick: onRetry || (() => location.reload()) }, 'Try again'),
      href && e('a', { href, className: 'fchip' }, hrefLabel)));
}

// One line over content that did load: some of it is missing. Props: title, error, onRetry
export function ErrorNotice({ title, error, onRetry }) {
  const e = React.createElement;
  return e('div', { className: 'errn', role: 'alert' },
    e('span', null, e('b', null, title), ' ', errorText(error)),
    onRetry && e('button', { type: 'button', className: 'fchip', onClick: onRetry }, 'Try again'));
}

// Phones only: the page you came from inside the app, else `href` (the page above this one).
// Goes back when the last page was ours, else follows its link
export function BackLink({ href }) {
  const onClick = ev => {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
    const nav = window.navigation;
    if (!(nav ? nav.canGoBack : history.length > 1) || !document.referrer.startsWith(location.origin + '/')) return;
    ev.preventDefault();
    // history.length counts the pages ahead too, so without the Navigation API back() may do nothing. Follow the
    // link then, but never while a slow page is still on its way: that would drop its place and filters
    if (!nav) {
      const stuck = setTimeout(() => location.assign(href), 2000);
      const moving = () => clearTimeout(stuck);
      window.addEventListener('beforeunload', moving, { once: true });
      window.addEventListener('pagehide', moving, { once: true });
    }
    history.back();
  };
  return React.createElement('a', { href, className: 'backl', onClick }, React.createElement(ChevronLeft, { size: 18 }), 'Back');
}

// ── Debug panel ──────────────────────────────────────────────────────────────

function DebugEntryRow({ entry }) {
  const [expanded, setExpanded] = React.useState(false);
  const isErr = entry.status === 'network_error' || entry.status >= 400;
  const timeAgo = Math.round((Date.now() - entry.ts) / 1000);
  const timeStr = timeAgo < 60 ? `${timeAgo}s ago` : `${Math.round(timeAgo / 60)}m ago`;

  return React.createElement(
    'div',
    { style: { borderBottom: '1px solid var(--line)' } },
    React.createElement(
      'button',
      {
        type: 'button',
        onClick: () => setExpanded(v => !v),
        style: { display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '6px 12px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit' },
        onMouseEnter: e => { e.currentTarget.style.background = 'var(--box-hi)'; },
        onMouseLeave: e => { e.currentTarget.style.background = 'none'; },
      },
      React.createElement(
        'span',
        {
          style: {
            fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em',
            padding: '1px 5px', borderRadius: 2, flexShrink: 0,
            color: isErr ? 'var(--hc)' : 'var(--ok)',
            background: isErr ? 'rgb(var(--c-hc) / 0.15)' : 'rgb(var(--c-ok) / 0.15)',
          },
        },
        isErr ? (entry.status === 'network_error' ? 'NET' : entry.status) : entry.status,
      ),
      React.createElement('span', { style: { fontSize: 11, color: 'var(--ink)', fontFamily: 'monospace', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, entry.endpoint),
      React.createElement('span', { style: { fontSize: 9, color: 'var(--ink-3)', flexShrink: 0, marginLeft: 6 } }, `${entry.ms}ms`),
      React.createElement('span', { style: { fontSize: 9, color: 'var(--ink-3)', flexShrink: 0, marginLeft: 6 } }, timeStr),
      React.createElement('span', { style: { fontSize: 10, color: 'var(--ink-3)', flexShrink: 0, marginLeft: 4, transform: expanded ? 'rotate(90deg)' : 'none', display: 'inline-block', transition: 'transform 0.15s' } }, '▸'),
    ),
    expanded ? React.createElement(
      'div',
      { style: { padding: '0 12px 10px', display: 'flex', flexDirection: 'column', gap: 8 } },
      React.createElement(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: 4 } },
        React.createElement('span', { style: { fontSize: 9, color: 'var(--ink-3)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 } }, 'Request Params'),
        React.createElement('pre', {
          style: { fontSize: 10, color: 'var(--ink-2)', background: 'var(--well)', borderRadius: 2, padding: '6px 8px', overflowX: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-all', fontFamily: 'monospace', margin: 0 },
        }, JSON.stringify(entry.params || {}, null, 2)),
      ),
      React.createElement(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: 4 } },
        React.createElement('span', { style: { fontSize: 9, color: 'var(--ink-3)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 } }, 'Response'),
        React.createElement('pre', {
          style: { fontSize: 10, color: 'var(--ink-2)', background: 'var(--well)', borderRadius: 2, padding: '6px 8px', overflowX: 'auto', overflowY: 'auto', maxHeight: 220, whiteSpace: 'pre-wrap', wordBreak: 'break-all', fontFamily: 'monospace', margin: 0 },
        }, entry.error ? `Error: ${entry.error}` : JSON.stringify(entry.data, null, 2)),
      ),
    ) : null,
  );
}

function DebugModal({ onClose }) {
  const [entries, setEntries] = React.useState(() => [...(window.__raDebugLog || [])].reverse());

  React.useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose(); }
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  function refresh() { setEntries([...(window.__raDebugLog || [])].reverse()); }
  function clear() { window.__raDebugLog = []; setEntries([]); }

  const btnStyle = (color) => ({ fontSize: 10, color, background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: '2px 4px' });

  return React.createElement(
    'div',
    {
      className: 'dbg-modal',
      onClick: e => { if (e.target === e.currentTarget) onClose(); },
      style: { position: 'fixed', inset: 0, zIndex: 500, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', background: 'rgba(0,0,0,0.75)' },
    },
    React.createElement(
      'div',
      {
        onClick: e => e.stopPropagation(),
        style: { background: 'var(--page)', border: '1px solid var(--line)', borderRadius: '0 0 6px 6px', width: '100%', maxWidth: 680, display: 'flex', flexDirection: 'column', maxHeight: '85vh' },
      },
      // Header
      React.createElement(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', borderBottom: '1px solid var(--line)', background: 'var(--box)', borderRadius: '0', flexShrink: 0 } },
        React.createElement(Bug, { size: 13, color: 'var(--gold)' }),
        React.createElement('span', { style: { fontSize: 12, fontWeight: 600, color: 'var(--ink)', flex: 1 } }, 'API Debug Log'),
        React.createElement('span', { style: { fontSize: 10, color: 'var(--ink-3)', marginRight: 8 } }, `${entries.length} call${entries.length !== 1 ? 's' : ''}`),
        React.createElement('button', { type: 'button', style: btnStyle('var(--ink-2)'), onClick: refresh }, 'Refresh'),
        React.createElement('button', { type: 'button', style: { ...btnStyle('var(--hc)'), marginRight: 8 }, onClick: clear }, 'Clear'),
        React.createElement('button', { type: 'button', style: { ...btnStyle('var(--ink-3)'), display: 'flex', alignItems: 'center' }, onClick: onClose }, React.createElement(X, { size: 13 })),
      ),
      // Body
      entries.length === 0
        ? React.createElement('div', { style: { flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40, color: 'var(--ink-3)', fontSize: 11 } }, 'No API calls logged yet.')
        : React.createElement(
            'div',
            { style: { overflowY: 'auto', flex: 1 } },
            ...entries.map((entry, i) => React.createElement(DebugEntryRow, { key: `${i}-${entry.ts}`, entry })),
          ),
    ),
  );
}

function DebugFab() {
  const [enabled, setEnabled] = React.useState(() => localStorage.getItem('raDebugMode') === 'true');
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    function onToggle(e) { setEnabled(e.detail); if (!e.detail) setOpen(false); }
    window.addEventListener('raDebugModeChange', onToggle);
    return () => window.removeEventListener('raDebugModeChange', onToggle);
  }, []);

  if (!enabled) return null;
  return React.createElement(
    React.Fragment,
    null,
    React.createElement(
      'button',
      {
        type: 'button',
        className: 'dbg-btn',
        title: 'API Debug Log',
        onClick: () => setOpen(o => !o),
        style: { display: 'flex', alignItems: 'center', justifyContent: 'center', width: 24, height: 24, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gold)' },
      },
      React.createElement(Bug, { size: 14 }),
    ),
    open ? React.createElement(DebugModal, { onClose: () => setOpen(false) }) : null,
  );
}

// ── Menu (desktop ☰) ──────────────────────────────────────────────────────────
// The menu itself lives in assets/mobile-nav.js (one menu for every screen): this button asks it to open as a
// popover under the button. The bottom bar's Menu opens the same menu as a sheet on phones.
function TopbarMenu() {
  return React.createElement(
    'button',
    {
      type: 'button',
      'aria-label': 'Menu',
      onClick: e => window.dispatchEvent(new CustomEvent('cdx:menu', { detail: { anchor: e.currentTarget.getBoundingClientRect() } })),
      className: 'flex items-center justify-center w-7 h-7 rounded-[3px] text-ink-3 hover:text-ink hover:bg-box transition-colors',
    },
    React.createElement(Menu, { size: 15 })
  );
}

// ── Page links (desktop) ──────────────────────────────────────────────────────
// The phone's bottom-bar destinations as links in the top bar from md up (the top bar is hidden on phones,
// assets/mobile-nav.js). The current page is lit blue, like the bottom bar. ☰ holds the rest.
const PAGE_LINKS = [
  { Icon: User,     label: 'Profile',  href: '../profile/', match: p => /\/(profile|game|achievement)\//.test(p) },
  { Icon: Gamepad2, label: 'Consoles', href: '../console/', match: p => p.includes('/console/') },
  { Icon: Users,    label: 'Social',   href: '../social/',  match: p => p.includes('/social/') },
];

function PageLinks() {
  const path = window.location.pathname;
  return React.createElement('nav', { className: 'tnav hidden md:flex items-center', 'aria-label': 'Pages' },
    ...PAGE_LINKS.map(l => {
      const on = l.match(path);
      return React.createElement('a', { key: l.label, href: l.href, className: `tnav-a${on ? ' on' : ''}`, ...(on ? { 'aria-current': 'page' } : {}) },
        React.createElement(l.Icon, { size: 12, strokeWidth: 2 }), l.label);
    }));
}

// The search field (desktop), beside the page links: opens the command palette (assets/palette.js), as ⌘K / Ctrl+K and / do
const isMac = /mac|iphone|ipad/i.test(navigator.userAgentData?.platform || navigator.platform || navigator.userAgent);
function TopSearch() {
  return React.createElement('button', { type: 'button', className: 'tsearch hidden md:flex', onClick: () => window.dispatchEvent(new Event('cdx:palette')),
      'aria-label': 'Search games, players and pages' },
    React.createElement(Search, { size: 13, strokeWidth: 2 }),
    React.createElement('span', { className: 'tsearch-t' }, 'Search games and players'),
    React.createElement('kbd', null, isMac ? '⌘K' : 'Ctrl K'));
}

// ── Topbar ────────────────────────────────────────────────────────────────────

export function Topbar({ crumbs = [], right }) {
  const items = crumbs.flatMap((crumb, i) => {
    const isFirst = i === 0;
    const isLast  = i === crumbs.length - 1;

    const sep = i > 0
      ? React.createElement('span', { key: `sep-${i}`, className: 'text-line select-none' }, '›')
      : null;

    let el;

    if (crumb.label === null || crumb.label === undefined) {
      el = React.createElement('span', {
        key: `crumb-${i}`,
        className: 'shimmer inline-block w-16 h-[8px] rounded align-middle',
      });
    } else if (isFirst) {
      // The brand: codex mark + "Cheevo" in ink, "dex" in RA blue (doc-012)
      const brand = [
        React.createElement('img', { key: 'mark', src: '../assets/favicon.svg', alt: '', className: 'wm-mark' }),
        React.createElement('span', { key: 'wm', className: 'wm' }, 'Cheevo', React.createElement('em', null, 'dex')),
      ];
      el = crumb.href
        ? React.createElement('a', { key: `crumb-${i}`, href: crumb.href, className: 'brand', 'aria-label': 'Cheevodex' }, ...brand)
        : React.createElement('span', { key: `crumb-${i}`, className: 'brand' }, ...brand);
    } else if (isLast) {
      el = React.createElement('span', {
        key: `crumb-${i}`,
        className: 'text-ink',
      }, crumb.label);
    } else if (crumb.href) {
      el = React.createElement('a', {
        key: `crumb-${i}`,
        href: crumb.href,
        className: 'text-ink-3 hover:text-ink-2 transition-colors',
      }, crumb.label);
    } else {
      el = React.createElement('span', {
        key: `crumb-${i}`,
        className: 'text-ink-3',
      }, crumb.label);
    }

    return sep ? [sep, el] : [el];
  });

  items.push(React.createElement('div', { key: 'spacer', className: 'ml-auto' }));
  items.push(React.createElement(TopSearch, { key: 'search' }));   // beside the page links: one navigation cluster on the right
  if (right) {
    items.push(React.createElement('div', { key: 'right', className: 'shrink-0' }, right));
  }
  items.push(React.createElement(PageLinks, { key: 'pages' }));
  items.push(React.createElement(DebugFab, { key: 'debug' }));
  items.push(React.createElement(TopbarMenu, { key: 'menu' }));

  return React.createElement(
    'div',
    { className: 'page-topbar sticky top-0 z-50 bg-bar border-b border-well px-4 md:px-8 py-1.5 flex items-center gap-2 text-[10px]' },
    ...items
  );
}

// ── Footer ────────────────────────────────────────────────────────────────────

// Every page: "Cheevodex · <page>" (+ a note), the unofficial line, and a link to the matching page on
// RetroAchievements (`raHref`, else the site)
export function Footer({ label, raHref }) {
  return React.createElement(
    'footer',
    { className: 'ft bg-box border-t-2 border-line px-4 md:px-8 py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 mt-auto' },
    React.createElement('div', { className: 'w-[3px] h-[18px] rounded-[1px] bg-accent opacity-50 shrink-0' }),
    React.createElement('div', { className: 'text-[11px] text-ink-3 min-w-0' }, label),
    React.createElement('div', { key: 'unofficial', className: 'text-[11px] text-ink-3 ml-auto' }, 'Unofficial. Not affiliated with RetroAchievements.'),
    React.createElement('a', { key: 'ra', href: raHref || 'https://retroachievements.org', target: '_blank', rel: 'noreferrer',
      className: 'shrink-0 text-[11px] text-ink-3 hover:text-accent transition-colors' }, 'RetroAchievements ↗')
  );
}
