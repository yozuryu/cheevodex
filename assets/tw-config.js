// Tailwind CDN config: maps every design token in assets/tokens.css to a utility
// colour, so `text-gold`, `bg-box/60` and `border-l-accent` resolve to the token.
// Load right after the Tailwind CDN script. Token names live in tokens.css only.
tailwind.config = {
  theme: {
    extend: {
      colors: {
    'page': 'rgb(var(--c-page) / <alpha-value>)',
    'bar': 'rgb(var(--c-bar) / <alpha-value>)',
    'box': 'rgb(var(--c-box) / <alpha-value>)',
    'box-hi': 'rgb(var(--c-box-hi) / <alpha-value>)',
    'box-hover': 'rgb(var(--c-box-hover) / <alpha-value>)',
    'head': 'rgb(var(--c-head) / <alpha-value>)',
    'chip': 'rgb(var(--c-chip) / <alpha-value>)',
    'well': 'rgb(var(--c-well) / <alpha-value>)',
    'well-edge': 'rgb(var(--c-well-edge) / <alpha-value>)',
    'inset': 'rgb(var(--c-inset) / <alpha-value>)',
    'track': 'rgb(var(--c-track) / <alpha-value>)',
    'shimmer': 'rgb(var(--c-shimmer) / <alpha-value>)',
    'disabled': 'rgb(var(--c-disabled) / <alpha-value>)',
    'line': 'rgb(var(--c-line) / <alpha-value>)',
    'line-2': 'rgb(var(--c-line-2) / <alpha-value>)',
    'line-soft': 'rgb(var(--c-line-soft) / <alpha-value>)',
    'line-faint': 'rgb(var(--c-line-faint) / <alpha-value>)',
    'ink': 'rgb(var(--c-ink) / <alpha-value>)',
    'ink-2': 'rgb(var(--c-ink-2) / <alpha-value>)',
    'ink-3': 'rgb(var(--c-ink-3) / <alpha-value>)',
    'ink-4': 'rgb(var(--c-ink-4) / <alpha-value>)',
    'accent': 'rgb(var(--c-accent) / <alpha-value>)',
    'accent-hi': 'rgb(var(--c-accent-hi) / <alpha-value>)',
    'accent-edge': 'rgb(var(--c-accent-edge) / <alpha-value>)',
    'heat-1': 'rgb(var(--c-heat-1) / <alpha-value>)',
    'heat-2': 'rgb(var(--c-heat-2) / <alpha-value>)',
    'gold': 'rgb(var(--c-gold) / <alpha-value>)',
    'gold-hi': 'rgb(var(--c-gold-hi) / <alpha-value>)',
    'gold-dim': 'rgb(var(--c-gold-dim) / <alpha-value>)',
    'gold-press': 'rgb(var(--c-gold-press) / <alpha-value>)',
    'link': 'rgb(var(--c-link) / <alpha-value>)',
    'silver': 'rgb(var(--c-silver) / <alpha-value>)',
    'bronze': 'rgb(var(--c-bronze) / <alpha-value>)',
    'aqua': 'rgb(var(--c-aqua) / <alpha-value>)',
    'hc': 'rgb(var(--c-hc) / <alpha-value>)',
    'danger': 'rgb(var(--c-danger) / <alpha-value>)',
    'danger-hi': 'rgb(var(--c-danger-hi) / <alpha-value>)',
    'danger-edge': 'rgb(var(--c-danger-edge) / <alpha-value>)',
    'warn': 'rgb(var(--c-warn) / <alpha-value>)',
    'ok': 'rgb(var(--c-ok) / <alpha-value>)',
    'online': 'rgb(var(--c-online) / <alpha-value>)',
    'rare': 'rgb(var(--c-rare) / <alpha-value>)',
    'very-rare': 'rgb(var(--c-very-rare) / <alpha-value>)',
    'ultra-rare': 'rgb(var(--c-ultra-rare) / <alpha-value>)',
    'field': 'rgb(var(--c-field) / <alpha-value>)',
    'unlit': 'rgb(var(--c-unlit) / <alpha-value>)',
    'install': 'rgb(var(--c-install) / <alpha-value>)',
    'install-hi': 'rgb(var(--c-install-hi) / <alpha-value>)',
    'install-press': 'rgb(var(--c-install-press) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['Geist', 'Segoe UI', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['Geist Mono', 'ui-monospace', 'SF Mono', 'Menlo', 'Consolas', 'monospace'],
        pixel: ['Silkscreen', 'Courier New', 'monospace'],
      },
    },
  },
};

// The preview build (assets/preview.js): the menu's switch, read here because this runs in every page's head, before
// anything paints. Off, nothing more is loaded
try {
  if (localStorage.getItem('cheevodex:preview') === 'on') {
    document.documentElement.classList.add('pv');
    const base = document.currentScript.src.replace(/tw-config\.js.*$/, '');
    [base + 'preview.css', 'https://fonts.googleapis.com/css2?family=Geist:wght@800&display=swap'].forEach(href =>
      document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href })));
  }
} catch {}
