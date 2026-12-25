# Changelog Page

**File:** `changelog/app.js`  
**URL:** `/changelog/`  
**Auth required:** No

## Data Source

Fetches `/changelog.md` at runtime (network-first via service worker — always fresh).

## Parsing

`parseChangelog(md)` splits the markdown into:

```js
[{
  date: string,          // "v26.04.28"
  summary: string|null,  // one-line summary after the version header
  sections: [{
    title: string,       // e.g. "Game Page"
    entries: string[],   // bullet point text
  }]
}]
```

Inline code (backtick-wrapped) is rendered as `<code className="clog-code">` and `**bold**` as `<strong>` via `renderText()`.

## Layout

The page reads as the codex's edition log (styles: the "Changelog" block in `assets/ui.css`):

- **Header**: the title with the diamond mark, then index lines for releases, total changes, and the first release's date (versions are `vYY.MM.DD`, read as dates by `versionDate`)
- **Jump list** (`.dindex`): the six newest versions as links to `#r-<version>`, with "all N" to show every release
- **Release** = a volume (`.dvol`): a sticky heading button (`.dvol-h.clog-rh`) with the version in mono, the title (two lines max), the change count and a chevron; under it the date and summary. The newest release opens by default
- **Section** = an index line (`.clog-sh`): a diamond in the section's colour, the name, a dotted leader and the change count; it opens to its entries. Sections of the newest release start open, except the developer notes (`TECHNICAL`: RetroAchievements API, Cache, Structure)
- **Entry**: only its headline shows (`splitEntry`: the `**bold lead**`, else the first sentence under 160 characters); entries with more text are buttons that open the rest underneath

## Section Order & Colors

Sections render in this order (defined in `SECTION_ORDER`):

1. RetroAchievements API — `gold`
2. Auth — `aqua`
3. Cache — `aqua`
4. Structure — `ink-2`
5. Profile — `accent`
6. Social — `accent`
7. Game Page — `ink-2`
8. Console Page — `gold`
9. Achievement Page — `aqua`
10. Backlog — `accent`
11. Settings — `ink-2`
12. Search — `accent`
13. Navigation — `accent`
14. Polish — `ink-3`
15. User Page — `gold`

Unknown sections fall back to `ink-2`.

## Mobile

Single-column list at all sizes. No layout differences between mobile and desktop — entries are full-width and stack vertically.

On phones the changelog is reached from the bottom nav's Menu (its first row); on this page Menu is the lit tab. The nav comes from `mobile-nav.js` in `index.html`.

## Changelog Format (Source File)

See `docs/rules.md` → Changelog section for the format to write in `changelog.md`.

## Preview build

`PvChangelog`: the number of releases, the newest one in full (what users notice first, the `TECHNICAL` sections as closed `<details>`), then every older release as a row (`PvRelease`) that opens in place; `#r-<version>` opens its row. No section colours and no jump list. `PvEntries` puts the bold lead on its own line, except when it ends in a comma: then the sentence runs on.
