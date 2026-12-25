# Achievement Page

**File:** `achievement/app.js` (~540 LOC)  
**URL:** `/achievement/?id=<achievementId>`  
**Auth required:** Yes

## Tabs

Rendered with `TabBar` from `assets/tabs.js` (sliding blue underline; unlock count on the first tab). The hero is a `.phead` with the game art blurred behind (`ArtBg`, `art-header`); an earned badge gets a 2px gold ring and glow, a locked one stays greyscale.

| Tab | Contents |
|---|---|
| Recent Unlocks (`unlocks`) | Players who unlocked it (HC + SC), 50 at a time |
| Comments (`comments`) | RA achievement comment thread, 25 at a time |
| Changelog (`changelog`) | Revision history: the same comments, by the user "Server" |

The open tab is in `?tab=`.

## Data Fetched

1. `getAchievementUnlocks(username, apiKey, { a: achievementId, c: 50 })`: the achievement, its game and console, the unlock counts and the first 50 unlocks
2. Then `getGameInfoAndUserProgress(username, apiKey, { u: username, g: gameId })`, with the game ID from step 1: the user's unlock status, the set's order and the art. If it fails the page still shows, without them
3. When Comments or Changelog first opens: `getComments(username, apiKey, { t: 2, i: achievementId, c: 25 })`

## Errors

The page shows `ErrorState`; a missing `?id` reads as not found. Comments that fail show it in their tab, and Try again clears `commentsError`, which runs the request again.

## Layout

### Header

A `.phead` on the game page's `.gh-in` frame:

1. `.gh-nav`: Back (phones only), "No.<game ID> · n/N" (its place in the set by `displayOrder`) and previous / next, which are arrows alone on phones
2. The game (`.ah-game`) and its console
3. The badge (64px, 112px from md), the title with its type tag, the description, and `.ah-meta`: points, RetroRatio, author, date added, the RA link

### Stats strip

Three index lines (`.dledger.ach-lines`) under the hero: Unlocked in hardcore, Unlocked in total, Players of the game.

### Your Status

Always shown above the tabs: when you unlocked it and in which mode, or "Not yet unlocked".

### Content

Full-width single-column list at all sizes. No layout shift between mobile and desktop.

## Preview build

`PvBadge` is the picture column: the game's screenshot with the badge (128px, blue until earned), the name and the game over it, when you got it, then the description. Beside it from lg, below it on phones: the points and the RetroPoints for each point, and where it stands in the set (`PvRank`). Latest unlocks, comments and the changelog use the kit's rows.
