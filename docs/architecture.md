# Architecture

## Stack

| Layer | Technology | Constraints |
|---|---|---|
| UI framework | React 18.2 via CDN (esm.sh) | No build step. JSX transpiled in-browser by Babel standalone. |
| Styling | Tailwind CSS via CDN | Arbitrary values allowed: `text-[11px]`, `w-[140px]`. |
| Icons | Lucide React 0.263.1 via CDN | Fixed version — do not upgrade without checking breaking changes. |
| Hosting | GitHub Pages | Static files only. No server-side rendering, no backend. |
| JS module format | Native ES modules | `type="module"` in HTML. No bundler. |

## Directory Layout

```
cheevodex/
├── index.html          # Login page
├── login.js            # Login React app
├── manifest.json       # PWA manifest
├── sw.js               # Service worker
├── changelog.md        # Source of truth for changelog page
│
├── assets/
│   ├── tokens.css      # Design tokens: every colour (--NAME / --c-NAME) + font stacks (decision-008)
│   ├── tw-config.js    # Tailwind CDN config: token names as utility colours, Geist font families
│   ├── preview.css     # Preview build only: loaded by tw-config.js while its switch is on
│   ├── preview.js      # Preview build: PREVIEW flag + shared pieces (ES module, no JSX)
│   ├── ui.css          # Shared component CSS: headings, sheet, tabs, tiles, page header, brand
│   ├── motion.css      # Cross-page view transitions + .anim-* helpers (from Savepoint)
│   ├── sheet.js        # useSheet / useArtSrc / ArtBg — bottom sheet below md, dialog from md
│   ├── tabs.js         # TabBar (sliding underline) + useSwipeTabs (phone swipe between tabs)
│   ├── game-view.js    # useGameView — list / tiles choice, remembered per device; shortAgo
│   ├── completions.js  # CompletionsPanel — Overview game awards (from Savepoint)
│   ├── activity-ui.js  # Activity summary, sticky day headings, unlock rows (from Savepoint, reworked)
│   ├── time.js         # Timezone-aware date helpers: dayKey, addDays, fmtClock… (from Savepoint)
│   ├── mobile-nav.js   # Shared bottom nav IIFE (mobile only, < 768px)
│   ├── pwa-install.js  # Install banner
│   ├── update-notice.js # New-edition notice (new version published → Reload)
│   ├── palette.js      # Command palette: one search over the data saved on this device (⌘K / Ctrl+K / '/')
│   ├── match.js        # Typo-tolerant word matching + the Web Worker searcher (palette, Consoles page)
│   └── ui.js           # Shared Topbar (Cheevodex brand, desktop page links, ☰ menu), Footer, ErrorState / ErrorNotice, BackLink (React.createElement, no JSX)
│
├── social/             # Social: friends' unlocks, following / followers, Compare (docs/pages/social.md)
│   ├── index.html
│   └── app.js
│
├── profile/            # Main profile page (also visitor mode via ?u=<username>)
│   ├── index.html
│   ├── app.js          # ~2690 LOC React app
│   └── utils/          # Shared utilities — used by ALL pages
│       ├── ra-api.js   # RA API client (two-layer: raw wrappers + app composites)
│       ├── constants.js
│       ├── helpers.js
│       └── transform.js
│
├── game/               # Game detail page (?id=<gameId>); utils/poc.js + data/poc-pokemon.json for Professor Oak
├── achievement/        # Achievement detail page (?id=<achievementId>)
├── console/            # Console list + per-console game list (?id=<consoleId>)
├── search/             # Redirect to console/ (the search moved into Consoles)
├── changelog/          # Changelog viewer page
├── docs/               # These docs, and the README's images
└── scripts/            # Dev only: README posters, Professor Oak data (never loaded by the app)
```

There is no `user/` directory — visitor mode is the profile page with `?u=<username>`.
The `settings/` page was removed when its actions moved into the mobile menu sheet
(`assets/mobile-nav.js`); the empty directory is a leftover.

Each page directory contains `index.html` + `app.js`. No shared component files — each `app.js` is self-contained.

## Shared Utilities

All pages import from `profile/utils/` using relative paths:

```js
import { MEDIA_URL, SITE_URL } from '../profile/utils/constants.js';
import { getMediaUrl, parseTitle, formatDate, formatTimeAgo } from '../profile/utils/helpers.js';
import { getCredentials, clearCredentials, fetchProfile, ... } from '../profile/utils/ra-api.js';
```

`assets/ui.js` exports `Topbar`, `Footer`, `ErrorState`, `ErrorNotice`, `errorText` and `BackLink`. It uses `React.createElement` (not JSX) because it is not transpiled by Babel. The same holds for `assets/sheet.js`, `assets/tabs.js`, `assets/game-view.js`, `assets/completions.js`, `assets/activity-ui.js` and `assets/time.js`: native ES modules that import `react` through the page's import map. The Topbar's first crumb always renders the brand (codex mark + "Cheevo**dex**" wordmark); the Footer always carries the "Unofficial. Not affiliated with RetroAchievements." line.

Every page `<head>` loads, in order: Tailwind CDN → `tw-config.js` → `tokens.css` → `ui.css` → `motion.css` → Geist / Geist Mono / Silkscreen from Google Fonts.

### `constants.js`

| Export | Value |
|---|---|
| `MEDIA_URL` | `https://media.retroachievements.org` |
| `SITE_URL` | `https://retroachievements.org` |
| `TILDE_TAG_COLORS` | Map of tag name → `{ bg, border, color }` (Homebrew, Demo, Prototype, Hack) |

### `helpers.js`

Pure utility functions — no API calls, no state.

| Function | Signature | Purpose |
|---|---|---|
| `getMediaUrl(path)` | `(string) → string` | Prepends `MEDIA_URL` to an RA image path |
| `formatTimeAgo(date, refTime)` | `(Date, Date?) → string` | Human-readable relative time ("3 days ago") |
| `formatDate(date)` | `(Date) → string` | Short formatted date string |
| `parseTitle(title)` | `(string) → { baseTitle, subsetName, isSubset, tags }` | Strips `~Tag~` prefixes into `tags[]` and splits `[Subset - Name]` suffixes |

### `ra-api.js` — App Composites

Full endpoint reference: [`profile/utils/ra-api.md`](../profile/utils/ra-api.md)

The only functions `app.js` calls directly (Layer 2). `CACHE_TTL` is **1 minute** — the
`sessionStorage`-backed composites use it; IDB- and localStorage-backed ones carry their own TTL.

| Function | Cache key | What it does |
|---|---|---|
| `fetchProfile(u, k)` | `ra_profile_{u}` | 5 parallel requests on mount; returns `{ profileData, firstChunkAchievements }` |
| `fetchGameDetails(u, k, gameId)` | `ra_game_{u}_{gameId}` | Game metadata + per-achievement user progress incl. `userTotalPlaytime` |
| `fetchSocial(u, k)` | IDB `friend_list`, 24h | Following + followers lists |
| `fetchCompletionMap(u, k)` | `ra_completion_{u}` (localStorage, 1h) | `{ [gameId]: { numAwarded, maxPossible, award } }` for every game the user has touched |
| `fetchFriendsActivity(u, k, followingList, { onProgress, onUser, onError })` | IDB `friend_activity`, one row per friend | 30-day window via 10-day chunks. No cache → full 3-chunk fetch. Fresh (<1h) → instant serve. Stale (≥1h) → serve stale immediately then incremental delta (≤10d=1 call, ≤20d=2, ≤30d=3, >30d=full refresh). 300ms between chunks, 1000ms between users (only when API called). |
| `allFriendsCached(followingList)` | — | Returns true if every user has a `friend_activity` row (fresh or stale); stale entries are still served immediately then updated incrementally |
| `fetchAndCacheSocialProfiles(u, k, users, { onProfile })` | IDB `social_profiles`, 1h (`PROFILE_SYNC_TTL`, checked by the Social page) | Each person's picture, points, rank, rich presence and last game, one request each, 1 s apart |
| `fetchAllAchievements(u, k, { onPartial })` | IDB `progress` store, 5 min (`progress_ts_{u}` in `meta`) | Last ~12 months of unlocks as two 182-day chunks; `onPartial` fires after chunk 0 |
| `fetchBacklog(u, k, onPartial)` | IDB `backlog` store, 24h | Full want-to-play list, all pages |
| `fetchConsoles(u, k)` | `ra_consoles` (localStorage, 24h) | Active game systems, alphabetical |
| `fetchConsoleGames(u, k, consoleId)` | IDB `games`/`consoles` stores, 24h | Full game list for one console |
| `getAllGamesFromDB()` | IDB, no fetch | Whole saved catalog — powers the Consoles page and the palette |
| `getLocalSearchData(u)` | IDB + localStorage, no fetch | Everything the palette searches, whatever its age |
| `validateCredentials(u, k)` | — | Minimal profile call; throws `AUTH_ERROR` if invalid |

### `profileData` shape

Returned by `fetchProfile`, consumed by `transformData`.

```
{
  metadata:              { extractionTimestamp }
  coreProfile:           { user, userPic, memberSince, richPresenceMsg, totalPoints,
                           totalSoftcorePoints, totalTruePoints, motto }
  userSummary:           { rank, totalRanked, softcoreRank, status, lastActivity }
  gameAwardsAndProgress: { total, results: [{ gameId, title, consoleName, imageIcon,
                           numAwarded, numAwardedHardcore, maxPossible,
                           highestAwardKind, highestAwardDate, mostRecentAwardedDate }] }
  pageAwards:            { visibleUserAwards: [{ awardType, imageIcon, awardData,
                           title, consoleName, awardedAt }] }
  recentlyPlayedGames:   [{ gameId, title, consoleName, lastPlayed, imageIcon,
                           imageIngame, imageTitle, numAchieved, numPossibleAchievements }]
  mostRecentGame:        { gameId, title, consoleName, lastPlayed, imageIcon } | null
  mostRecentAchievement: { achievementId, title, description, points, trueRatio,
                           badgeName, hardcoreMode, gameId, gameTitle, gameIcon,
                           consoleName, date } | null
  points7Days:           number
  points30Days:          number
}
```

### `rawData` memo shape

Assembled in `profile/app.js`, passed to `transformData()` → `{ profile, games, backlog }`.

```
rawData = {
  ...profileData,          // from fetchProfile()
  wantToPlayList,          // backlogData — null until the Backlog tab opens
  recentAchievements: [],  // not used — unlocks live in the page's `achievements` state
  detailedGameProgress,    // lazy-populated per game via fetchGameDetails()
}
```

Do not bypass `transformData`. All derived fields (progress %, mastery status, subset parsing) live in `transform.js`.

### Preview build

The bold redesign, behind the menu's **Preview build** switch (`localStorage` `cheevodex:preview` = `on`; off by default). `tw-config.js` reads it in the head, before anything paints: on, it puts `pv` on `<html>` and loads `preview.css` and Geist 800. Off, nothing more is loaded and every page renders as before.

- `assets/preview.js` exports `PREVIEW` (is it on), `pctOf` and the shared pieces: `PvHero` (`art`: the game's own screen; `icon`: a badge, face or game icon beside the name; with no `art` it is a plain header), `PvField` (the progress block; its text is drawn twice and clipped, and under 38% the numeral starts past the filled part), `PvDock` (what you picked on a board or the wall, a slim row linking to it; nothing shows until you pick), `PvSkeleton`. Every list page is built from the kit: `PvHead` (one big number and what it counts), `PvRow` (picture edge to edge, name, what it is, a number on the right, progress as a line along its foot), `PvComments`, `PvWait` (rows loading), `PvNone` (nothing to show, said out loud).
- Page layouts stay in each page's `app.js` (decision-003), chosen with `PREVIEW`: `PvHome` + `PvDex` (profile), `PvGameHeader` + `PvBoard` (game), `PvBadge` + `PvRank` (achievement), `pvHeader` + `.pv-cons` tiles (console), `PvStats` + `PvMeter` + `PvBar` and a branch in `ActivityTab` (profile), a branch in `CompareModal` (social: two faces, and `pvRow`'s bar split down the middle, you to the left, them to the right). Every other page and tab has its own layout too: `PvGames` (Recent and Progress, as rows or `PvShot` tiles) and branches for the backlog, the Dex list and Profile (profile); `PvAch`, `PvInfo`, `PvBoards`, `PvCommunity`, `PvHashes` and a branch in the Professor Oak tab (game); `GameRow` (console); `PvSync`, the feed and the people rows (social; from md the feed and the people sit side by side in `.pv-soc`); `PvChangelog` (changelog); a branch in `login.js`, which reads the class on `<html>` because it isn't a module of the pages.
- **Pictures:** only a game's screenshot goes edge to edge, one per page (at most 372px tall, in a 360 to 460px column from lg). Badges (64px), icons (96px) and avatars (128px) stay near their own size, about twice it at most, and are never the page's big picture. In lists a game is its icon, always square and whole (a taller row leaves room around it); where its screenshot is the tile (`PvShot`: Now's row and the screenshots view), the icon and name sit under it, and a DS shot shows its top screen.
- **Game names:** a name never stands alone. `PvMarks` gives its chips (Subset in gold, each `~tag~` in blue) and `pvSub(g, ...rest)` the line under it (chips, subset name, console), from `parseTitle()`'s fields. On a wall of tiles the chips sit in the tile's corner (`.mk`). `renderTildeTags()` returns the same chips when the preview is on.
- **Unlocks:** wherever unlocks are listed by game (Now, Activity, Social) they are `PvUnlocks`: the game's row, then one row per unlock (a 44px badge set in under the game's 76px icon, 40 and 68 on Social, so all the text shares one edge; name with its type mark, description, points in gold for hardcore, when), then the others as small badges on one line. `PvRun` is one sitting in a game. Don't draw another version of these on a page.
- **Dividers:** a section heading is `.pv-h`: a 2px `--line-2` rule from edge to edge with 28px above it, left out when the heading is the first thing under the tabs. Feed days carry the same rule, a friend's bar and their colour down the side hold their games together, and list rows end in a 1px line. A new list or section should use `.pv-h` and `PvRow` rather than its own border.
- `preview.css` is parsed before `ui.css`, so a rule that overrides a shared class needs the `.pv` prefix, and root variables are set on `html.pv`. Colours come from tokens like everywhere else.
- Navigation (`mobile-nav.js`): Home, Dex, Search, Social, Menu; from md a left rail, with the top bar hidden (only its debug button shows, at the foot of the rail). There the menu is a full-height panel beside the rail; Menu, Escape, the dimmed page or picking a place closes it. Home and Dex are both `/profile/` (`?tab=home`, the default there, and `?tab=dex`). On your own profile they switch in place: the nav fires a cancelable `cdx:tab`, the page answers with `preventDefault()` and reports the lit place with `cdx:place`.
- Search (`palette.js`): from md a full-height panel beside the rail (`isPanel()`; it adds no history entry, unlike the phone's full screen), with a side for the highlighted game, player or console (`pvPane`) from 900px. Before you type: your latest games as a wall (`wallGames`: 9 in the panel, 5 on phones, plain rows when there are fewer than 5), then Found before (the recent list, joined to what's saved through `known`), People and Try. It also finds every game of yours in the profile this tab has loaded (`d.mine`). `cdx:palette-state` tells the nav when it opens and closes, so Search is lit and the menu makes way; the Search button closes it again.
- State: a game's `?view=list` (the board is the default; `?show`, `?type`, `?sort` and `?compare` open the list) and `?pick=<achievement id>`; `cheevodex:pvDex` = `wall` / `list`.

When it becomes the app: drop the old branches, merge `preview.css` into `ui.css`, and remove the switch.

## Data Flow

```
RA API (live)
    ↓  ra-api.js (raw wrappers → camelCase)
    ↓  ra-api.js (app composites → sessionStorage cache, CACHE_TTL = 1 min)
    ↓  app.js useState / useMemo (rawData)
    ↓  transform.js (transformData → { profile, games, backlog })
    ↓  React components
```

- Raw RA API responses are PascalCase (`GameID`, `NumAwarded`). `ra-api.js` maps everything to camelCase before returning.
- `raFetch` tries a failed request once more (network, 429, 5xx); pages show what still fails with `ErrorState` / `ErrorNotice`.
- Do not read raw API fields in `app.js`. Call exported composites only.
- `transform.js` is the single merge point. Do not build derived UI state from raw API data directly.

## Caching Strategy

| Store | Key | TTL | What is cached |
|---|---|---|---|
| `sessionStorage` | `ra_profile_{u}`, `ra_game_{u}_{id}` | 1 min (`CACHE_TTL`) | Profile data, one game's details |
| `sessionStorage` | `ra_fg_{friend}_{id}` | 5 min | A friend's progress in one game (game page) |
| `localStorage` | `ra_consoles` | 24 h | The console list |
| `localStorage` | `ra_completion_{u}` | 1 h | Your progress per game (Consoles, palette) |
| IDB | `progress` | 5 min | Your last 12 months of unlocks, one row per game |
| IDB | `backlog` | 24 h | Want-to-play list. The Backlog tab shows it whatever its age, until Refresh |
| IDB | `friend_list` | 24 h | Following and followers |
| IDB | `social_profiles` | 1 h | Pictures, points, last game of the people you follow and who follow you |
| IDB | `friend_activity` | 1 h, then topped up | A friend's last 30 days of unlocks: shown at once, then only the missing days are fetched |
| IDB | `consoles`, `games` | 24 h per console | The game catalog. The Consoles page keeps showing it until you refresh |
| IDB | `meta` | | Timestamps: `progress_ts_{u}`, `social_profiles_sync_{u}`, `lastFullFetch` |

The database is `cheevodex` (version 2, `openDB()` in `ra-api.js`). The menu's **Refresh my data** clears `sessionStorage`, every `ra_*` key in `localStorage`, and `progress`, `friend_activity`, `backlog`, `friend_list` and `meta`; the catalog and `social_profiles` stay. Preferences (`cheevodex:*`, `cdx:*`) are not a cache and are never cleared.

## Auth

- Credentials stored in `localStorage` as `raCredentials = { username, apiKey }`.
- Every page calls `getCredentials()` on mount. Null → `handleAuthError()` → clear localStorage → redirect to `/`.
- Any API call returning `AUTH_ERROR` also triggers `handleAuthError()`.
- `validateCredentials(u, k)` is the only function used before credentials are stored (login flow).

## README images

`scripts/posters.js` (dev only, Puppeteer in `scripts/`) composes the README posters in `docs/images/` from the screenshots in `docs/images/shots/`; `--capture` signs in to a running copy (`RA_USERNAME`, `RA_API_KEY`, `APP_URL`) and retakes them first.

## Search engines

- The sign-in page (`index.html`) carries the title, description, canonical and Open Graph tags, using the website's share image; it links to the website (yozuryu.github.io/cheevodex-site), which holds the full SEO head and sitemap.
- Pages behind sign-in (profile, social, game, achievement, console, search) carry `<meta name="robots" content="noindex">`: without an account they render nothing.
- The domain root's `robots.txt` (root site repo) lists the website's sitemap.

## Command palette

`assets/palette.js` (ES module, no JSX; loaded by `mobile-nav.js` on every page with the nav, its own React root). One search over **what this device has already saved**, never the network: `getLocalSearchData(username)` in `ra-api.js` reads the IDB catalog (`games` / `consoles`), your unlocks (`progress`), your backlog, following / followers (`friend_list`), their profiles (`social_profiles`), friends' unlocks (`friend_activity`) and the completion map, without expiry.

- **Opens** from the bottom bar's Search tile, the desktop top bar's field, ⌘K (Mac) / Ctrl+K (elsewhere; the page takes it before the browser's own search box), or `/` when not typing in a field; `window.dispatchEvent(new Event('cdx:palette'))` from code
- **Phones (< 768 px):** full screen, sized to the visual viewport so the **field sits at the bottom, right above the keyboard**, with Cancel beside it and a clear (×) inside; filters above the field; everything above starts at the top and reads top-down, best match first ("go" on the keyboard opens it); nothing highlighted until arrow keys are used (`.kb`). **md+:** centred, 640 px, field on top, best match first and highlighted, filters under the field, a footer of keys and what is saved; **≥ 900 px with results:** 880 px wide with a **preview** of the highlighted game, player or console (`Preview`: art, dex number, your ring and count, last unlock, friends who played it lately from `friend_activity`, Open / RA)
- **Before you type** (`.cpl-home`): Recent, **Jump back in** (your latest games: the profile's recently played list and latest unlocks from this session's `ra_profile_*`, plus the saved unlocks in `progress`; four, with your count and ring: rows on desktop, tiles on phones), **People** (followed players, most recently active first), **Try** (example searches from this device's data: a dex number, your most-saved console's short name, a friend). Desktop: two columns (Recent | People + Try) with Jump back in under them; phones: one column from the top, Recent first. A blue magnifier, a blue edge under the desktop field and a blue frame round the phone's echo the Search tile
- **Filters:** All · Games · Players · Consoles with counts (`results.counts`); Tab / ⇧Tab cycle the ones with results. What isn't saved shows as one slim line each (`.cpl-note`), never a card
- **Results** in groups ordered by their best match: Games (your games first with count and ring, Backlog tagged, then the catalog; a number or `No.123` opens that Dex No.), Players (you, following, followers), Go to (pages). Nothing typed: Recent (what was opened from the palette, `cdx:paletteRecent`, six) and Go to. **See all results** opens `console/?q=` (the Consoles page)
- **Speed**: the field is instant; the search runs once typing pauses (`DEBOUNCE_MS`, 140 ms; the first letter and clearing at once), in a **Web Worker** built from the matcher's own functions (`makeSearcher`: the saved names go to it once per open, then one query at a time; an answer for an outdated query is dropped; without workers it runs on the page). The last finished results stay on screen while a newer search runs; a blue line slides along the field's bottom edge while the data loads or a search is on its way, and shimmer skeletons (the shared `.shimmer`) stand in until there is something real: the before-you-type layout while the saved data is read, rows during the first search; the real content fades in over them. Closing plays the opening in reverse (`OUT_MS`, 150 ms) before the palette unmounts. Enter before the results catch up opens the top one once they do. On 30,000 titles a search takes ~3 ms clean, ~20 ms with the typo pass (Node; 228 ms before)
- **Matching** (`match()`, in `assets/match.js`, shared with the Consoles page): word based. Every typed word must match a word of the name, from its start, inside it (3+ letters), or within a typo (Damerau–Levenshtein: one from 4 letters, two from 7); numbers exactly; one typed word of 2–5 letters may be the title's initials (ff, kh, smt). Fewer extra words rank higher; your games and Backlog get a boost. Typo-only matches show only when nothing matches without one, so the typo pass runs only when the clean pass finds nothing; it skips words sharing neither of the first two letters (nor their swap) and gives up on a word once it is over the typo budget
- **Not saved yet** (gold rows that open the page that loads it): the catalog missing or partial (`N of M consoles`, from the `consoles` store's `fetchedAt`) → Consoles; friends missing → Social. Shown with nothing typed (above Go to), under an empty result, and after game results while the catalog is incomplete

## PWA / Service Worker

- Cache-first for same-origin static assets.
- Network-first for `changelog.md` (always fresh).
- Every code change bumps `CACHE_NAME`, so the browser installs the new worker; it takes over open pages at once (`skipWaiting` + `clients.claim`) and deletes the old cache. Install precaches with `cache: 'reload'`, past GitHub Pages' 10-minute HTTP cache, so a worker installed right after a deploy stores the new files.
- **New-edition notice** (`assets/update-notice.js`, loaded by `mobile-nav.js`): on that takeover (`controllerchange`, only when a worker already controlled the page) a card slides up above the bottom nav: blue diamond, "A new edition of the dex", the newest changelog version (Geist Mono), Reload (a plain reload: the cache is already fresh) and × (hidden until the page reloads). The page calls `registration.update()` when it comes back to the foreground (at most once a minute) and every 30 minutes. The menu's Refresh stays
- Cross-origin RA API requests pass through untouched.
- Icons: `icon-192/512.png` (`purpose: any`, the mark at full size) and `icon-maskable-192/512.png` (`purpose: maskable`, the mark at 56% of the width so Android's circle crop, 80% wide, never cuts it). Never mark a full-bleed icon `maskable`.

## Mobile Nav

`assets/mobile-nav.js` is an IIFE injected via `<script>`. On screens < 768px it:
- Hides `.page-topbar` and `footer`
- Adds `padding-bottom` to body
- Repositions `.scroll-top-btn` above the nav bar

Four places, Profile, Social, Consoles, Menu (`.mnav-tabs`; the open one: icon blue, name white and bold, a short blue bar under
the name), and Search as a solid blue tile in the right corner, raised over the bar's top edge (`.mnav-tile`, opens the palette). New destinations go in the Menu, not a sixth slot.

**The menu** is one menu for every screen, built here: the Menu slot opens it as a bottom sheet (drag it down
from the handle, or from anywhere once it's scrolled to the top; tap outside; or press Back, since opening it
pushes a history entry `{ cdxOverlay: 'menu' }`); the desktop top bar's ☰ (`TopbarMenu` in `assets/ui.js`)
sends `cdx:menu` with its button's rect and it opens as a popover under it. Rows: who's signed in (links to their
RA profile), Changelog, Install the app (only when the browser has offered `beforeinstallprompt`), Refresh my
data, Get the latest app (purge), Debug mode (a switch), Log out. Classes `.msheet*` / `.mm-*` in its own `<style>`.

**Overlays and Back:** the palette and the menu sheet each push a history entry when they open, so the phone's
Back closes them without leaving the page; closing them any other way calls `history.back()`. A link followed
from either uses `location.replace`, so Back from there lands on the page, not on it twice. A page with its own
`popstate` handling ignores a pop that lands on the address it already shows (Consoles: `urlRef`).

**No gradient lines, no sliding loading lines.** Lines (heading underlines, rules, edges, rails) are solid; a blue heading's underline is solid blue at 35%.
Loading is a spinner (Lucide `Loader2` or the palette's ring), never a line sweeping across; a bar only when the
fraction is real (Consoles: N of M consoles), and then a solid fill. Gradient fills and glows (header glows, the
gold avatar ring, mastered / beaten tints, the feed's run washes, art scrims) and the skeleton shimmer are fine.
