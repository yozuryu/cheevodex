# Game Page

**File:** `game/app.js` (~1570 LOC)  
**URL:** `/game/?id=<gameId>`  
**Auth required:** Yes

## Data Fetched

On mount, in parallel (the page waits for all three):

- `getGameInfoAndUserProgress(username, apiKey, { u: username, g: gameId })`: game metadata + per-achievement user progress
- `getGameExtended(username, apiKey, { i: gameId })`: extended metadata (authors, dates)
- `getActiveClaims(username, apiKey)`: achievement claims, filtered to this game (the In dev tag)

A subset then loads its parent with `getGame(username, apiKey, { i: parentGameId })`, in the background.

The rest loads when its tab first opens, and stays for the visit:

| Tab | Requests |
|---|---|
| Info | `getGameProgression` (time to beat) |
| Leaderboards | `getGameLeaderboards`, `getUserGameLeaderboards` (a failure counts as no entries), `getGameRankAndScore` (`t: 0`, top scorers). A board's entries: `getLeaderboardEntries` when it is opened |
| Community | `getGameRankAndScore` (`t: 1`, recent masters), `getComments` (25 at a time) |
| Hashes | `getGameHashes` |
| Professor Oak | `./data/poc-pokemon.json` (a static file) |

## Tabs

| Tab | Contents |
|---|---|
| Achievements | Full achievement list with unlock status, friend comparison |
| Info | Media gallery, time-to-beat, metadata, links |
| Leaderboards | Game leaderboards + user's entries |
| Community | Recent masters, comments |
| Hashes | Supported ROM hashes |
| Professor Oak | Only shown when `findPocSubset(gameId)` matches — i.e. when browsing a POC subset's own page — see below |

The bar is `TabBar` from `assets/tabs.js` (icon + uppercase label, sliding blue underline, achievement count on the first tab). All tab sections sit in one wrapper (`tabContentRef`) so `useSwipeTabs` can switch tabs with a sideways swipe on phones, in `tabIds` order; `switchTab` keeps `?tab=` in sync.

## Reading as a dex (CHV-036)

The game page is the game's **dex entry**: "Dex No.<RA game ID>" above the title (`.dex-no.lg`), the dex record, then from md a summary (`.dsum`: Developer, Publisher, Genre, Released, Players; phones have these in the Info tab). In the default achievement view (All, all types, default order) the list is split into chapters (`.dchap`): **Progression** (progression + win-condition achievements, in set order) and **Everything else**, each with its done count and missables flagged. Any filter, type or sort shows the plain list. **See also** (`.seealso`) at the end of the Achievements tab links related entries: the base game of a subset, and the other Professor Oak subsets.

## Dex Record

Under the title, one block (`.gh-prog`): a line of numbers (`.gh-nums`: the %, achievements earned/total, points earned/total, then playtime and the Hardcore / Softcore mark on the right; a game not started shows the counts and its players instead), a bar notched every 10% (`.gh-bar`, blue, gold at 100%), then the progression as a `.dpath` of diamonds (one per progression / win-condition achievement up to 20; longer chains grouped, a partly done group half-lit) with the done count.

## Achievement Controls

One `.frow` of chips with counts (`.fchip`, Savepoint's filter styles): All · Unlocked · Locked, then Progression and Missable (type chips toggle off when tapped again; a type with no achievements is hidden). Below, a `.fbar`: the shown count, the sort select (Default order · Points · Unlock date) and the **Compare** chip that opens the friend picker. Show, type and sort live in the URL (`?show=&type=&sort=`, left out at their defaults, written with `replaceState`), so Back from an achievement returns to the same list. With no matches, a **Clear filters** button resets show and type.

## Difficulty Curve

Strip above the Achievements tab controls. Renders only when `game.numDistinctPlayersCasual > 0`
and the set has achievements — no extra request, both inputs are already on the page.

Each achievement's unlock rate is `numAwarded / numDistinctPlayersCasual`, bucketed by
`DIFFICULTY_BANDS` (descending `min`, first match wins):

| Band | Unlock rate | Color |
|---|---|---|
| Common | ≥ 50% | `ink-2` |
| Uncommon | ≥ 25% | `accent` |
| Rare | ≥ 10% | `rare` |
| Very rare | ≥ 5% | `very-rare` |
| Ultra rare | < 5% | `ultra-rare` |

Rarity has its own palette, shared with the profile Stats tab's `RARITY_BANDS` — keep the two
in sync. The warm tiers separate by lightness rather than hue; see `docs/pages/profile.md` for
the reasoning and the measurements.

Each band is one column: total bar height is the band's share of the largest band (80px plot),
and the filled portion within it is the user's `unlocked / total` for that band.

**Columns are capped at 46px and centred, not stretched.** Stretching them across the card
rendered 157×40px slabs with no readable silhouette, and empty bands drew as 157×1px hairlines
that looked like dividers. `flex-1 max-w-[46px]` with `justify-center` keeps them capped on
desktop and shrinking on narrow phones — verified no horizontal overflow down to 320px.

The column row uses **`items-start`, not `items-end`**. Every plot is a fixed 80px, so aligning
tops aligns the baselines; with `items-end` a wrapped label ("Ultra rare" at 46px) makes its
column taller and shunts that bar upward off the shared baseline.

## Errors

The page and each lazy tab (Leaderboards, Community, Hashes) show `ErrorState`. `tabErrors[tab]` holds the error and stops the tab's effect from asking again; `retryTab(tab)` clears it. A missing `?id` and a game RA does not know (an empty reply, no `title`) have their own messages without Try again.

## Achievement Rows

The whole row (`.arow`) opens the achievement: the title's link is stretched over it. A locked row dims its badge only. The author and date added are on the achievement page, not here.

`AchievementRow` props:

| Prop | Type | Meaning |
|---|---|---|
| `ach` | object | Achievement data with `dateEarned`, `dateEarnedHardcore`, `numAwarded`, etc. |
| `totalPlayersCasual` | number | Total players (casual) for % calculation |
| `totalPlayersHardcore` | number | Total players (hardcore) for % calculation |
| `extAch` | object | Extended achievement data from `getGameExtended` |
| `friendAch` | object \| null \| undefined | Friend's achievement unlock. `undefined` = no comparison, `null` = loading |
| `friendUser` | string \| null \| undefined | Friend username. `undefined` = no comparison, `null` = loading |

### Achievement unlock states

| State | Class | Look |
|---|---|---|
| Hardcore unlock | `.arow.hc` | Gold |
| Softcore unlock | `.arow.sc` | Grey |
| Locked | `.arow.locked` | Badge dimmed with a lock; the text keeps its contrast |

### Friend comparison column

| State | `friendUser` | `friendAch` | Visual |
|---|---|---|---|
| No comparison | `undefined` | — | Column hidden |
| Loading | `null` | — | Spinner + flat `line` stripe |
| HC unlocked | string | `dateEarnedHardcore` set | `gold` stripe + badge image |
| SC unlocked | string | `dateEarned` set, no HC | `ink-2` stripe + badge image |
| Locked | string | neither set | `line-2` stripe + greyscale, dimmed badge |

Stripe: `w-[3px] self-stretch rounded-full`. Badge: `w-7 h-7 rounded-[2px]`.

## Friend Comparison Flow

1. User taps the **Compare** chip → `loadFollowing()` fires if not already loaded
2. `loadFollowing()`: calls `fetchSocial(u, k)` → reads `social.following?.results` → sets `followingList`; pictures come from `getSocialProfileMap()`
3. User selects a friend → `selectFriendForCompare(friend)`:
   - Put `?compare=<friend>` in the URL (a link with it opens the page comparing), then check `sessionStorage` for `ra_fg_{friend}_{gameId}` (5-min TTL)
   - On miss: call `getGameInfoAndUserProgress(username, apiKey, { u: friend.user, g: gameId })`
   - Cache result, set `friendGameData`
4. `friendAchMap`: `useMemo` → `Map<achievementId, achievementObject>` from `friendGameData.achievements`
5. A banner above the list names the friend with their progress; its ✕ stops comparing (`setSelectedFriend(null)`, clears `friendGameData` and `?compare=`)

## Achievement Type Badges

| Type | Icon | Color | Meaning |
|---|---|---|---|
| `progression` | Trophy | `gold` | Required to complete game |
| `win_condition` | Crown | `hc` | Triggers game completion |
| `missable` | AlertTriangle | `warn` | Can be permanently missed |

## Award Badges

| Award | Label | Color |
|---|---|---|
| `mastered` | Mastered | `gold` |
| `completed` | Completed | `gold` |
| `beaten-hardcore` | Beaten | `silver` |
| `beaten-softcore` | Beaten (SC) | `ink-2` |

## Professor Oak Challenge Tab

**File:** `game/utils/poc.js` (parsing logic) + inline components in `game/app.js` (`PocCheckpointBody`, `PocTaskRow`, `pocNeed`, `pocTask`, `pocSummary`, `pocSubtitle`); styles are the `.poc-*` block in `assets/ui.css`

RetroAchievements represents the Professor Oak Challenge (POC) as a **subset game** — its own RA game ID with its own achievement set. The tab shows up when browsing the **subset's own page** directly (e.g. `game/?id=22862`), not the parent game's page — a POC subset already has a normal, independently-browsable game page (with a "Subset of X" link back to the parent, like any other RA subset), so the guide lives there rather than being bolted onto the parent.

`POC_GAMES` in `game/utils/poc.js` groups subsets by their parent game, and `findPocSubset(gameId)` looks up whether the *current* game ID is one of them:

```js
export const POC_GAMES = {
  '7212': { // Pokémon HeartGold Version | Pokémon SoulSilver Version
    subsets: [
      { id: 22862, label: 'HeartGold', version: 'heartgold' },
      { id: 22693, label: 'SoulSilver', version: 'soulsilver' },
    ],
  },
};
```

The tab only appears in the tab bar when `findPocSubset(gameId)` returns non-null. If the subset has siblings under the same parent (e.g. HeartGold's page links to SoulSilver's), the header shows every version as chips (`.fchip`, the open one `.on`), from `POC_GAMES[parentId].subsets`; the others are plain links to `?id=<siblingId>&tab=poc`, navigating to the sibling's own page, not an in-place data switch.

### Data fetch

No separate fetch — since the tab only appears while already viewing the subset's own page, the achievement data fetched on mount for the page (`getGameInfoAndUserProgress`, see Data Fetched above) *is* the POC data. `achList` (already computed for the Achievements tab) is reused directly.

### Checkpoint parsing (`game/utils/poc.js`)

POC subsets are community-authored and use inconsistent wording between sets (compare the HeartGold and SoulSilver subsets), so grouping is derived entirely from the live achievement text rather than any hardcoded species/checkpoint list:

- `classifyPocAchievement(ach)` — pattern-matches `ach.description` (and in a few cases `ach.title`, e.g. starter-choice achievements) into a **marker** (a checkpoint-clear achievement like "Defeat Falkner with 41 pokemon caught" / LeafGreen's "… with 19 Pokémon registered …", carrying a target Pokédex count), a **species** entry (a single catch requirement, possibly a multi-choice like a starter, or "X and Y" where both are required), or **extra** (part of the set but not one species — LeafGreen's habitat achievements), which isn't listed. Supported subsets: HeartGold/SoulSilver, Red/Blue, Yellow, FireRed/LeafGreen.
- `buildPocCheckpoints(achievements, { moves })` — sorts achievements by ID, then buckets every species entry into the next marker achievement that follows it in ID order. Anything after the last marker becomes a trailing "Finale" checkpoint (used when the final legendary isn't gated behind its own marker achievement, e.g. SoulSilver's Groudon). `moves` is the subset's optional `{ speciesAchId: markerAchId }` override from `POC_GAMES`, for the rare achievement whose ID sits in the wrong place — e.g. SoulSilver's Pikachu (`298763`) has an early ID but is Kanto-only, so it's pinned to Badge IX (`299119`).
- **Leader names.** Each checkpoint's `leader` comes from its marker text (`extractLeader`): "Defeat Chuck and obtain …" → Chuck, "Defeat the Champion of Johto while …" → Champion of Johto, and Red/Blue's "Obtain the Boulder Badge from Brock …" / "… by defeating Brock …" → Brock. SoulSilver and Red title their checkpoints "Badge I"…, so the title alone says nothing. When the text names no one (a "Capture X …" marker) `leader` falls back to the title. The author's own spelling is kept (SoulSilver's "Falker").
- `checkPocTargets(checkpoints)` — compares each checkpoint's running species count with its marker's target ("…while having all 43 available Pokemon") and returns the mismatches. A mismatch means something is grouped under the wrong checkpoint. The Game page logs them with `console.warn('[POC] …')` when **Debug Mode** is on. A "Capture X with N pokemon caught" marker counts N *before* X, so its own species is left out of that check.

This means adding support for a new POC subset (a different game) only requires adding an entry to `POC_GAMES` — no parsing changes, as long as the achievement text follows one of the known phrasings in `poc.js`. See [`docs/poc-data-generation.md`](../poc-data-generation.md) for the full walkthrough of adding a new game (finding the subset ID, generating reference data, wiring up the config).

### Reference data (`game/data/poc-pokemon.json`)

RA achievement text doesn't say *where* to find a Pokémon or *what level* it evolves at, so a static JSON file (generated once from [PokeAPI](https://pokeapi.co), not hand-authored) is fetched at `./data/poc-pokemon.json` and cached in the `pocReference` state. It's keyed by species display name (including known alternate spellings, e.g. both `Mr. Mime` and `Mr Mime`) and each entry may contain:

| Field | Meaning |
|---|---|
| `evolvesFrom` / `evolveMethod` | Pre-evolution species name + trigger text (e.g. `"Level 18"`, `"Trade holding Metal Coat"`) |
| `locations` | `{ heartgold: [...], soulsilver: [...] }` — human-readable wild encounter spots + method (grass/surf/rod/headbutt/etc.) |
| `breeding` | Text for baby Pokémon only obtainable by breeding (with incense item if required) |
| `legendary` / `mythical` | Flags used as a last-resort fallback when no location/evolution/breeding data applies |

`pocNeed(name, reference, version)` in `game/app.js` resolves a species to what it needs, in that priority order: an evolution (by level when `evolveMethod` says "Level N", otherwise another way such as "High friendship" or a stone), a wild catch, breeding, a legendary encounter. `pocTask` turns an entry into a to-do row (its group, sort key, the line under the name and the value on the right). If nothing resolves, the row shows the achievement's own `description`.

### Layout

One checkpoint at a time, built from the B design ("to-do by method").

**Header** (`.poc-top`):
- the version switch (`.poc-seg`, one pill; the other version is a link to its own subset page) and `caught / total` Pokémon (every species entry across checkpoints);
- a strip of leader chips (`.poc-chips`), one `<button>` per checkpoint with `caught/total` ("no new" when a checkpoint has no species) and a thin bar of the same. A cleared checkpoint (`.done`) has a gold check, gold count, gold border and a full gold bar; the one you're on (`.cur`, `currentCheckpointKey`) has an accent dot and an accent bar; the rest have a grey bar, and empty ones are dashed. The chosen chip (`.on`) is outlined in the accent and scrolled to the middle of the strip. Each chip's `aria-label` says its state ("Bugsy, in progress, 5 of 25 caught"). It swipes sideways on a phone.

**The chosen checkpoint** (`pocSel`, falling back to `currentCheckpointKey`, the first one not cleared, or the last when the run is done):
- a card (`.poc-card`): the leader's name, then `pocSubtitle(cp)` (the checkpoint title minus the name when it repeats it: "Johto Badge I - Falkner" → "Johto Badge I"), the `caught/total` count (gold only above zero), a progress bar (gold once cleared), and `pocSummary` ("8 to get before you challenge Falker, all evolutions." / "25 to get …, 12 to evolve, 13 to catch.");
- a full-width **To do / Caught / All** switch (`.poc-filt`, with each count) under the card. It starts on To do and resets when you choose another checkpoint;
- the rows, grouped by what you do (`POC_GROUPS`): **Level up** (lowest level first, the level on the right), **Other evolutions** (the method on the right), **Catch** (in set order, the first two places and "+N"; the full list in the row's tooltip), **Breed**, **Special encounters**, **Other**. Every view keeps that order; All mixes caught and locked rows in it, and its headings give both counts ("7 left, 15 caught, lowest first"). Each row (`PocTaskRow`) links to the achievement page; a caught one (`.got`) shows its badge in colour with a gold check and dimmed text; a "pick one" choice lists each option's need. Two columns from `md`. An empty view says so ("Nothing left to catch here.").

**After <leader>** lists the next three checkpoints with what they need ("25 to catch", "nothing new", or `N/N` in gold when cleared). Tapping one chooses it and scrolls back up to the chips. Then a **Challenge rules** `<details>` with the forum thread link.

## Caching

| Data | Cache | TTL |
|---|---|---|
| Following list | IDB `friend_list` via `fetchSocial` | 24 hours |
| Per-friend game data | `sessionStorage` key `ra_fg_{friend}_{gameId}` | 5 min |

## Mobile

### Header

The hero is a `.phead.ghead` (`assets/ui.css`): the game's in-game or title art blurred behind (`ArtBg` variant `art-header`, parent game's art for subsets; plain charcoal if none loads) with the gold/blue glows. From the top: `.gh-nav` (Back on phones, Dex No., the RA link), `.gh-id` (the icon in `.phead-av.game`, ringed gold when mastered/completed and silver when beaten; the title; the console link and tags), then the dex record.

A subset is titled with its own name, with "Subset of <game>" under it. The game's name comes from the parent's data, or from the subset's own title until that arrives or if it never does.

### Compact header

`.gstrip` (icon, name, dex number, % and count, a thin progress line) is pinned under the Topbar once the tab bar sticks (`stuck`, checked on scroll and resize). A tap scrolls to the top. It is `aria-hidden`: it repeats the header.

### Tab bar

`.ptabs.gtabs` is sticky under the compact header (`--topbar` + `--gstrip`). Icon + label; the row scrolls sideways and keeps the active tab in view. Swipe on the content to change tab.

### Content sections (Leaderboards, Community)

Sidebar panels switch from stacked to side-by-side at `md`:

```jsx
<div className="flex flex-col md:flex-row gap-5 md:items-start">
  <div className="w-full md:w-[200px] md:shrink-0">  {/* sidebar */}
```

### Friend comparison picker

No mobile-specific layout: a 224px dropdown under the Compare chip, aligned to its right edge.

## Preview build

The header is `PvGameHeader`, the Achievements tab opens on `PvBoard` and `?view=list` shows the rows (`PvAch`) with the curve, filters and Compare. The other tabs: `PvInfo` (artwork, times to beat, about, how many got how far, related sets), `PvBoards` (each leaderboard opens to its entries, yours marked), `PvCommunity` (latest masters, high scores, comments), `PvHashes` (each file that works, its MD5, labels and patch link). Professor Oak keeps its data and logic and uses `PvHead`, `PvField` and `PvRow` inside `.pv-poc`. Every tab says so when it is empty.
