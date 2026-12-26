# Changelog

## v26.12.26 — One way to read unlocks

### Profile

- **Activity looks like Latest unlocks in the preview.** Both show the game first, then each achievement with its name, description, points and time. A long session shows the newest three, and one tap opens the rest
- **A game stands out from its achievements.** Its icon is large, and the achievements' badges are smaller and set in under it
- **Badges no longer touch the lines** between rows, and a subset's console is written in full
- **Game icons are shown whole in the preview.** A long title used to stretch the icon's box and cut off its sides, here and in every other list
- **The tabs stay in place** when you move between Now and Activity

### Social

- **Friends' unlocks are easier to follow in the preview.** Each friend is one block: their picture, name and totals on a bar that stays in view while you scroll, and their games set in under it, held together by a line in that friend's colour. Achievements are named instead of shown as a row of badges. When a friend played more than four games, the first three show and a button opens the others

## v26.12.25 — Easier to read, easier to use

### RetroAchievements API

- **A failed request tries once more by itself.** When the connection drops or RetroAchievements is busy, the app waits a moment and asks again before telling you anything

### Structure

- **One error message for the whole app.** It says what didn't load and why (you're offline, RetroAchievements is busy, or it doesn't exist) and has a Try again button. When only one part fails, the rest of the page stays
- **Docs brought up to date.** Every page's doc, the architecture and rules, the API reference and the project skills describe the app as it is now, with old colours, removed functions and the previous bottom bar gone

### Profile

- **Full game names in your lists.** Long names take two lines instead of being cut off; the dex number and when you last played moved above them
- **Your latest unlock is laid out line by line,** so nothing is squeezed on a phone
- **Stats and Activity warn you** when some of your unlocks couldn't be loaded, instead of quietly showing lower numbers. The chart labels no longer run into each other
- **The Activity calendar puts each day on the right row.** The rows are labelled Monday to Sunday, but they used to start from whatever day it was today
- **Your beaten games are counted once.** A game with both a beaten and a mastered award used to count as two

### Social

- **A real message when friends don't load.** It used to look as if you followed nobody. Compare has a Try again too

### Game Page

- **A shorter, clearer header.** Your percentage, achievements, points and playtime sit on one line over a blue bar that turns gold at 100%, with the progression diamonds below, so the achievements start higher up
- **Always know which game you're in.** Scroll down and a slim bar with the game's name and your progress stays above the tabs. Tap it to go back up
- **Tap anywhere on an achievement to open it.** Locked ones are readable now: only the badge is dimmed, not the words. The author and the date it was added are on the achievement's own page
- **Your filters stay put.** Open an achievement and come back, and the list is still filtered and sorted the way you left it. When nothing matches, one button clears the filters
- **A Back button on phones,** and subset pages lead with the subset's own name
- **A game that doesn't exist says so,** instead of showing an empty page

### Console Page

- **Long console names show in full,** on two lines when they need it

### Achievement Page

- **A new header.** Back, its place in the set and previous / next in one row, then the game, the name and a larger description. Comments have a Try again when they don't load

### Backlog

- **Try again when it doesn't load,** and it starts from a clean list

### Navigation

- **Try the next design early.** Menu has a new **Preview build** switch, off unless you turn it on. It shows a bolder Cheevodex: your game's own screen across the top, progress as a block that fills with colour, a set as a board of all its badges, your dex as a wall of games that colour in as you play, consoles as tiles, and friends' unlocks as boards of badges. Search shows the games you were playing before you type, and your progress on every result; Compare puts your two faces side by side, with one bar per game split between you; Activity is a wall of your whole year, and Stats fills its numbers in like everything else. On a computer the navigation moves to a rail on the left, and Search and the menu slide out of it. Nothing is taken away (the lists, filters and Compare are one tap from each board), and switching it off brings today's app straight back
- **The preview now covers every page.** Recent, Progress, Backlog, Profile, every tab of a game, Professor Oak, Social, consoles, this changelog and the login screen all have the new design, and so do loading, empty and error screens. Clear lines separate the sections, days and rows, and the Dex has a new icon
- **Swiping between tabs works on every preview page,** Now included
- **Calmer pictures in the preview.** Only a game's own screenshot is shown large. An achievement's badge and your profile picture sit beside the name at a normal size, a computer screen gives the picture less room and the page more, and screenshots in rows have the game's icon and name under them
- **Subsets and tags are always named in the preview.** A Subset, Homebrew, Hack or Prototype label sits by the game's name in every list, tile, header and search result
- **Latest unlocks tells you what you unlocked.** On Now it is grouped by game, with each achievement's name, description, points and date, instead of a wall of badges

### Polish

- **Easier to read everywhere.** Grey text is lighter, and the smallest text is bigger
- **Clear keyboard focus.** Every link and button shows a blue outline when you reach it with the Tab key
- **Bars that stick to the top no longer hide part of the tabs** on a computer

## v26.12.14 — Professor Oak, one checkpoint at a time

### Game Page

- **One checkpoint at a time.** A strip of leader chips at the top holds the whole route, each with how many you've caught. Swipe along and tap one to see it. It opens on the checkpoint you're working towards
- **Checkpoints named after their leader.** "Falker" and "Chuck" instead of SoulSilver's "Badge I" and "Badge VI", with the badge beside the name in grey; HeartGold's "Johto Badge I - Falkner" no longer says Falkner twice
- **A to-do grouped by what you do.** Level up (lowest level first, with the level on the right), other evolutions (with how, like "High friendship"), catch (in set order, with where), breed and special encounters. A card above it shows your progress and sums it up: "8 to get before you challenge Falker, all evolutions"
- **The chip strip shows where you are.** Cleared checkpoints have a gold check and a full gold bar, the one you're on has a blue dot and a bar of how far along it is, and the rest have an empty bar
- **To do, Caught or All.** A full-width switch under the card picks what the lists show: what's left (the default), what you've caught, or everything, in the same order (lowest level first, set order). Caught Pokémon show their badge in colour with a gold check
- **What comes next** at the bottom: the next three checkpoints and what they need, so you can move on without scrolling back up. The version switch is one pill, and the rules sit at the end
- **A shorter header on subset pages.** The SUBSET tag sits beside the subset's name instead of on a line of its own, and Hardcore / Softcore joins the console line, so the page starts higher. "Subset of" stays where it was

## v26.12.02 — Search opens and closes smoothly

### Structure

- **One loading shimmer for the whole app.** It lives in `assets/ui.css` instead of a copy on every page, so the search's skeleton now sweeps exactly like the pages', and every skeleton holds still when your device asks for reduced motion

### Search

- **Search slides away when you close it,** the same way it came in: down on a phone, up on a computer. The keyboard drops with it
- **A preview of the layout while it loads.** Before your recent searches, games and people are read from this device, their places show as soft shimmering shapes, and the real ones fade in over them
- **Your first search shows shimmering rows** while it runs, instead of an empty list

## v26.11.22 — A bottom bar of its own, and a search built for the thumb

### Search

- **The search field sits above the keyboard on a phone,** right where you tapped Search, with Cancel beside it; results read from the top, the best match first
- **Something to tap before you type.** Your recent searches, the games you were just playing with your progress, the people you follow, and a few example searches
- **Filter the results** by Games, Players or Consoles; on a computer, Tab switches between them
- **See a game before you open it.** On a computer the highlighted result shows beside the list: its art, your progress, your last unlock and which friends played it lately
- **Find a game typed without its spaces.** "megaman" finds Mega Man, "supermario" Super Mario
- **Calmer on a phone.** No result looks selected until you use arrow keys, and what isn't saved yet is one short line instead of a card

### Navigation

- **A new bottom bar.** Profile, Social, Consoles and Menu share the bar with their names; the open one has its icon in blue, its name in white and a short blue line under it. Search is a solid blue tile in the right corner, raised over the bar, where your thumb rests

## v26.11.21 — Search everything from anywhere, Social gets its own page

### Structure

- **A note when a new version is out.** When Cheevodex is updated while you have it open, "A new edition of the dex" slides up with the version number. Reload brings in the new edition; × hides the note. The Refresh in the menu stays
- **Updates arrive whole.** A new version now always stores the new files, even right after it's published, instead of sometimes keeping copies from minutes before

### Profile

- **Dex numbers readable on finished games.** On beaten and mastered cards, "No." is in the card's silver or gold instead of a grey that disappeared into the tint

### Social

- **Social is its own page.** Your friends' activity, who you follow and who follows you, and Compare, together in one place instead of split between the profile's Social tab and Activity's Friends view. On a wide screen the activity sits beside the people
- **Tabs you can swipe.** On phones Activity, Following and Followers are a tab bar that stays at the top as you scroll, and you swipe between them like the profile's tabs
- **Unlocks is now Activity.** The friends' feed is called Activity, like the profile's own
- **Compare shows who's who.** You and them side by side at the top, each with an avatar in your own colour (you in blue, them in the colour their name has in the feed), a bar of how many shared games each of you leads, and on every game each avatar inside its progress ring (full gold when mastered) with the percentage and count, the leader's side lit
- **Day headings sit flush.** The date that stays at the top while you scroll the feed no longer leaves a gap above it
- **The profile is about you.** Its Social tab is gone and Activity shows only your own runs. Old links to either open the Social page

### Console Page

- **Consoles and search in one place.** Search from the Consoles page to look through every saved game, or from inside a console to search only that console. The old Search page now opens here
- **See every console's games load.** Each console shows its game count once saved, or Not saved with a download button at its edge. While one loads, a spinner and how many games so far, since a console's total isn't known until it's done; loading several also shows "3 of 54" and a bar, and Stop
- **Counts everywhere.** Every console shows how many games it has, and the page shows how many games are saved in all and across how many consoles
- **Easier to move around.** A console opens under a Consoles › name line instead of a back button; on a phone the name switches console, on a computer a list of every console sits on the left with its count
- **A header that stays put.** All consoles and each console share one header, the name, its numbers and one ring in the same places, so moving between them no longer rearranges the top of the screen
- **Search finds games without a set too.** While searching, every game shows; browsing a console's list still starts with the games that have achievements
- **Your progress on the list.** Games you've played show your count and ring; your games come first when you search

### Search

- **Search everything from anywhere.** Games, players and pages in one search: the middle button of the bottom bar, the search field in the desktop top bar, ⌘K on a Mac, Ctrl+K elsewhere, or /. It looks through what Cheevodex has already saved, so results are instant and work offline
- **Forgiving with typos.** "breth of fyre" finds Breath of Fire, "pixl" finds pixelmoth, initials like "ff" or "smt" work, and a number opens that Dex No.
- **Your games first.** Your own games come with their count and ring, Backlog games are tagged, and See all results opens Consoles with your words
- **Consoles too.** Type a console's name or its short name (ps2, gba, snes, n64) to jump to it, with how many of its games are saved
- **Remove what you don't want in Recent.** Swipe an entry left on a phone, or use its × (Delete key on a highlighted one) on a computer; Undo puts it back for a few seconds, and Clear empties the list
- **Back closes it.** On a phone the back button closes the search and leaves you on the page you were on
- **It says what's missing.** When the catalog or your friends aren't saved yet, the search says so and takes you to the page that loads them (it now counts the consoles not loaded yet correctly)
- **Smooth while you type.** It waits for a short pause before searching and does the work in the background, so even a full catalog never freezes the screen. A small spinner takes the place of the magnifier only when a search takes a moment, and stays long enough not to flicker

### Navigation

- **Search in the middle of the bottom bar,** a round button with Profile and Social on its left, Consoles and Menu on its right
- **Social in the bottom bar,** in the place of Changelog
- **Changelog moved into Menu,** its first row. Menu stays lit while you read it
- **Page links on desktop.** The search field, Profile, Consoles and Social sit together on the right of the top bar, the current page lit
- **A new menu.** Who you're signed in as at the top, then Cheevodex (Changelog, and Install the app when your browser offers it), This device (refresh your data, get the latest app, debug mode as a switch) and Log out, each row saying what it does. On a phone it's a sheet you drag down to close, or close with Back; on a computer ☰ opens the same menu under it
- **Cleaner lines.** Lines under headings are a solid blue and the feed's line a solid grey, instead of fading out, and loading shows a spinner instead of a sliding line

## v26.11.14 — Dex cards with the completion ring

### Profile

- **Dex cards carry the completion ring.** Each entry has a small ring beside its count, blue in progress, silver beaten and full gold mastered, the same ring as the dex record and the Backlog lines. It replaces the per-card state icon and the percentage (now in the tooltip), and leaves the art uncovered
- **Beaten and mastered stand out.** A tag in the card's top corner (silver "Beaten" with a medal, solid gold "Mastered" with a star; the icon alone on cards too narrow for the word, at any screen size), a silver or gold tint over the whole card, a heavier frame round the art, and the dex number and console name in the same metal
- **Tidier card text.** The console is shortened (SNES, GBA, PS2; the full name is in the tooltip) and shares one bottom line with the count, and every title keeps two lines so the rows line up
- **Game awards lead into the Dex.** The Overview's awards panel drops its own Mastered / Beaten counts, which sat beside the Dex counter and disagreed with it (6 beaten there, 8 in the Dex, which counts mastered games as beaten too). It keeps the latest award and the shelf, and ends with "All 8 in the Dex", which opens the Dex on the Beaten filter
- **The dex number reads first.** Brighter digits on every card (the pixel face stays at its sharp 8px size)
- **Entries, not dexes.** The dex is the whole book, so the count line says "96 entries", an empty search "No entries match" and the Activity summary "N more entries"

### Backlog

- **Beaten games show as beaten.** The want-to-play list carries no beaten flag, so Up next showed beaten games as plain in-progress cards and the index lines never drew their silver ring. Both now take it from your played games
- **One Mastered tag.** A mastered index line carries the same solid gold star tag as a mastered dex card (was a faint gold chip with a trophy)

## v26.11.13 — Cheevodex: new name, Modern RA look, Savepoint components

### Auth

- **Login in the app's style.** Field labels and "How to get your API key" in normal case, and Connect is a solid blue button in normal case (was tiny uppercase)
- Sign-in page for search engines and link previews: a real title and description, a canonical URL and an Open Graph card using the website's share image; a "See what Cheevodex does" link to the new website (yozuryu.github.io/cheevodex-site) under the form

### Cache

- Service worker cache renamed to `cheevodex-…` and bumped so installed apps pick up the new name, icons and styles; the new shared files (`tokens.css`, `tw-config.js`, `ui.css`, `motion.css`, `sheet.js`, `tabs.js`, `game-view.js`) are precached
- IndexedDB renamed from `cheevo_tracker` to `cheevodex`; the old database is deleted on first open, so each browser re-downloads its cache once. Logins (`raCredentials`) and settings in localStorage are untouched
- Service worker cache bumped so installed apps pick up the new activity summary, friends feed and changelog styles
- Service worker cache bumped for the consistency pass (styles, footers, page widths)
- Service worker cache bumped for the sign-in page changes

### Structure

- **Design tokens.** Every colour now comes from one stylesheet, `assets/tokens.css`, mapped into Tailwind by `assets/tw-config.js` (`text-gold`, `bg-box/60`, `var(--accent)`), instead of ~1,900 hex literals spread across every page. No visual change: before/after screenshots of all pages at phone and desktop width match (five near-duplicate greys were merged, ≤4/255 apart). Colours held in JS variables use `color-mix()` instead of appended hex alpha. New decision-008; `docs/rules.md` and `CLAUDE.md` document the tokens and lift the "no CSS files" rule
- `404.html` points at `/cheevodex/` after the repo rename (its favicon and home link still used `/cheevo-tracker/`)
- New `assets/ui.css` for shared component styles (base type, headings); `manifest.json` background/theme colours follow the new palette
- New `assets/sheet.js` (Savepoint's `useSheet`, `useArtSrc`, plus an `ArtBg` helper) and sheet / blurred-art styles in `assets/ui.css`. The profile's per-game achievement modal uses it too, with the game's art blurred behind its header
- Moved to **yozuryu.github.io/cheevodex/** with the repo rename. Old `/cheevo-tracker/…` links (any page, with query string) redirect to the same page at the new address via the root site's `404.html`; credentials survive because the origin is the same
- **More of Savepoint's components.** Its game rows, stat tiles, filter chips, activity timeline, watchlist rows and game-sheet card are now shared styles in `assets/ui.css` (Savepoint's colours mapped onto the tokens), with `assets/completions.js` (game awards panel), `assets/activity-ui.js` (summary, day headings, run cards) and `assets/time.js` ported alongside. The sort / group select draws its icons as token-coloured masks instead of hex-coloured SVGs
- `RunCard` (`assets/activity-ui.js`) takes a `fold` size; the old `FeedSession` / `FeedAchRow` components are gone, and Mine and Friends share one unlock-row builder
- Shared `RunStrip` / `runMode` in `profile/app.js` draw both Mine and Friends runs; Savepoint's `RunCard`, `RunCount` and `StripArt` are removed from `assets/activity-ui.js`, and the profile no longer builds a per-game screenshot map for Activity
- Game art (row bands, tiles, profile header) is the game's in-game or title screenshot only: RA's "No Screenshot Found" placeholder (`/Images/000002.png`) and the stretched icon are no longer used as art (`gameArt()` in `profile/utils/transform.js`)
- One time-ago style everywhere: "5m ago", "18h ago", "3d ago", then the date (was "18 hrs ago" in some places and a bare "18h" in game rows, where it read like playtime)
- No hard-coded white left: `#fff` and Tailwind's `text-white` became the `ink` token; the old run-card styles (`.tcard`, `.tlist`) and the segmented bar (`SegBar`) are removed
- Pages behind sign-in (profile, game, achievement, console, search) carry `noindex`: without an account they show nothing, so they stay out of search results; the sign-in page and changelog stay indexable
- **New README** around what Cheevodex does today (the Dex, dex records, Activity, Friends, Backlog, Stats, search and consoles, anyone's dex, installing), with three posters (`docs/images/hero.jpg`, `record.jpg`, `friends.jpg`, `year.jpg`, `contents.jpg`: three phones in a completion ring, a dex record taken apart part by part, the Friends timeline with what each part means, the year in numbers with its heatmap, and a contents list beside the desktop app) and links to the app and the website. `scripts/posters.js` builds the posters from stored screenshots (`docs/images/shots/`, WebP) and, with `--capture`, takes fresh ones from a running copy; it replaces `scripts/screenshot.js` and the old `docs/screenshots/`; it also takes the Friends, phone Stats, desktop Backlog and desktop Overview screens, and `ONLY=` retakes just the named ones

### Profile

- **List or tiles.** Recent Games and Completion Progress have a list / tiles switch. Tiles show the game's art with its icon, last played, hardcore/softcore, achievement count and status, with a status-coloured bottom edge (gold mastered, silver beaten, blue in progress) and the count beside a small completion ring; mastered tiles glow. The choice is remembered on this device (`assets/game-view.js`, from Savepoint) and falls back to the list where storage is blocked
- **New profile header.** The most recently played game's art sits blurred behind the header with a gold glow top-left and a blue glow top-right; the avatar has a gold ring; Points, Achievements and Site rank are a numbers strip; a status row counts mastered, beaten and in-progress games. If the art doesn't load the header stays plain charcoal. Replaces the centred avatar with three text pills
- **Overview tab**, the new default: Last played, Recent unlocks, User stats and Game awards moved from above the tabs into it, as on Savepoint. On desktop it has two columns, with stats and awards on the right and the next five unlocks under the newest one. User stats are index lines with More stats; Game awards show Mastered / Beaten counts, the latest award as a card with the game's art behind it, and the icons with a tiles / list switch
- **Tabs on every screen.** The tab bar now shows on phones too, sticky under the status bar, with an icon on each tab and shorter names (Recent, Progress). The floating tab pill is gone, the header stays on every tab, and switching tabs scrolls the new tab to its top
- **Compact game rows** on Recent and Progress: icon, title, console, mode and last played on two lines, the count and a small ring on the right, the game's screenshot faded in behind (none when RA only has its "No Screenshot Found" placeholder). Recent gets a search over the whole library; Progress gets one row of view chips with counts, search, a sort (Overall % or Last played) and the view's rules as small chips
- **Activity timeline**: day headings that stick under the tab bar over one run per game, and a summary card on top (both reworked below: the dexes that moved, and the run strip). The Mine / Friends switch uses the shared chips
- **Backlog as watchlist rows**: compact rows with the status on the right and as the edge colour, subsets stacked under their base game as one card, search + grouping (including by subsets), status chips with counts. Paging is gone; the whole list shows
- Removed the Series tab: it could only show a message about an admin panel Cheevodex doesn't have
- **The Dex**, the new first tab: every game you've played is a dex, numbered by its RA game ID ("No.16244"), with its icon, title, console, count and a state in RA's words: played, beaten, mastered (games with no unlocks yet are dimmed). It reads as an index: dexes grouped by console under sticky headings, a jump list of consoles and a "96 dexes · 14 consoles" line; search (title or dex number), console, sort (Dex No., last played, progress, title) and All / Unbeaten / Beaten / Mastered chips. A Played / Beaten / Mastered counter sits in the header on phones; tapping it opens the Dex on that filter
- **Identity rail on desktop.** From 1024px the profile is two columns: a pinned card on the left with the player (avatar, rank, motto, points, achievements, rank), the dex counter, the stats as index lines and member since; tabs and content on the right, in place of the wide header
- Game rows show their dex number
- **Rings and index lines.** Game rows show the count beside a small completion ring (blue in progress, silver beaten, gold mastered) and the dex number before the title, in place of Savepoint's thin bar. User stats (Overview and the desktop rail) and the Mastered / Beaten award counts are index lines with dotted leaders instead of boxed tiles
- **Activity summary: the dexes that moved.** The top of Activity no longer counts days; it lists the games you progressed in the last 14 days, newest first, each with its icon inside a two-tone ring (what you had before the fortnight dim, what you gained in it bright, gold when mastered), its dex number and console, the unlocks gained (+9) and the count before → now. One line on top totals unlocks, points and dexes; three dexes show, the rest behind "N more dexes". "The year, streaks and heatmap" opens the past-year numbers and current / best streak as index lines, and the heatmap (tap a day to filter the timeline). Replaces Savepoint's numbers-plus-14-day-bars card
- **Your runs match Friends.** Each run on Mine opens with the same game strip as the Friends timeline: icon, title with Subset / tilde tags, subset name, mode (gold flame hardcore, grey feather softcore), console and time, +N and points in gold, with the run's edge and a faint wash in its mode colour. Your full unlock rows stay underneath (runs over five fold after four). Savepoint's screenshot art band is gone, along with its "No Screenshot Found" placeholders
- **The Dex reads in number order.** The default sort, Dex No., is now one continuous list from the lowest number; the console volumes with their jump list moved to their own sort, By console (before, Dex No. split the list into consoles, so the numbers restarted at each one)

### Social

- **Compare opens as a sheet.** On phones the compare view slides up from the bottom over the nav bar and closes by dragging its header down, tapping outside, the close button or Escape; from tablet width it stays a centred dialog. Ported from Savepoint (`assets/sheet.js`), animations off under reduced motion
- **Friends timeline, rebuilt.** The Friends view of Activity keeps its time order but drops the heavy cards: a strip of active friends on top (avatar, name, unlocks over the last 30 days, newest first; tap one to see only theirs, Everyone to go back), then sticky day headings with each friend's posts hanging on a thin rail, their avatar as the node. A post groups a friend's runs back to back. Each run has a game strip washed faintly in its mode colour, the title with its Subset or tilde tags, the subset name, the mode (gold flame for hardcore, grey feather for softcore), console and time, and +N with points in gold; under it the badges unlocked, which open to the full unlock rows. The run's left edge and the strip's wash show the mode, as RA does: gold hardcore, grey softcore, split when mixed. Each friend has their own colour on their avatar ring and name, computed from their username: hue (70°–330°, so never red, orange or gold), saturation and lightness (kept bright enough to read) all come from one hash, about 9,800 colours; the same name gets the same colour everywhere. Game strips open the game in compare mode. Sync time, refresh and reset sit in one row beside Mine / Friends. Replaces the old tiny-text tree and its By Session / By User switch

### Game Page

- **Art-lit header.** The game's in-game/title art is blurred behind the header (was a flat 15% wash) with the same gold/blue glows as the profile; the icon gets a gold ring when mastered and a silver one when beaten; header numbers are in Geist Mono and the completion bar has square ends
- Achievement filters are one row of chips with counts (All, Unlocked, Locked, Progression, Missable), then the count, a sort select and a Compare chip; tabs have icons
- **Each game reads as its dex**: "Dex No." above the title, the facts (developer, publisher, genre, release, players) as a labelled block on desktop and one line on phones, and in the default view the achievements in two chapters, Progression (needed to beat the game) and Everything else, each with its done count and missables. A See also section links a subset's base game and the other Professor Oak subsets
- **Dex record** under the title: a completion ring (gold and glowing when mastered), Achievements / Points / Played as index lines with dotted leaders, and the progression as a path of diamonds on a line (one per progression achievement, grouped past 20). The player count sits in the facts line, and Hardcore / Softcore shows as a tag
- Info tab: Time to Beat and the game's facts are index lines (two columns on desktop) instead of boxed tiles and a tiny-uppercase table; the release date reads the same as in the header ("23 Aug 2007", was "2007-08-23")

### Achievement Page

- Same art-lit header as the game page (blurred art, gold/blue glows); an unlocked badge gets a 2px gold ring with a glow, locked stays greyscale. Tabs use the new sliding-underline tab bar
- Tabs have icons, like the profile and game pages
- Shows its place in the game's dex ("Dex No.16244 · 7 of 76") with Prev / Next to page through the set
- Unlock numbers (in hardcore, in total, players) are index lines under the header instead of a strip of big centred numbers; Recent unlocks show the mode by the row's edge and a flame or feather instead of a second "Hardcore" pill

### Backlog

- In-progress watchlist rows show the count beside a small completion ring, like the Dex, Recent and Progress rows, instead of Savepoint's thin bar; Mastered keeps its gold pill and not-started games their trophy count
- **The backlog is an index now, not Savepoint's watchlist rows.** **Up next** first: the started games as dex cards, closest to done first, in a row that scrolls (12, then a "+N more started" card). Then every game as an index line (icon, title, dotted leader, progress, dex number) in console volumes, biggest first, with a jump list, two columns on desktop; subsets are indented lines under their game. Each line lights up with the game: the icon is faded until you start it, ringed blue once you have, with the count and the completion ring, ringed gold when mastered; the points on offer show for games not started yet. Games sit under index letters (# then A to Z) in each console, the console header shows how much of it is started or mastered, and subsets hang under their game on a thin connector. The grouping menu is gone (the index is always by console); search also finds a dex number

### Navigation

- **New tab bars.** Profile (desktop) and game page tabs are one row of uppercase labels with a 3px blue underline that slides to the active tab; the row scrolls sideways when it doesn't fit and keeps the active tab in view. Game page tabs were bordered buttons. Ported from Savepoint (`assets/tabs.js`)
- **Swipe between tabs on phones.** On the profile and game pages a sideways swipe on the content moves to the next or previous tab, with a skeleton of the next tab sliding in. Vertical scrolling, the heatmap and other sideways-scrolling rows are left alone; the `?tab=` URL stays in sync
- **Page transitions.** Moving between pages fades the content while the top bar and the phone nav bar stay put (cross-document View Transitions, `assets/motion.css` from Savepoint). Browsers without support navigate as before; everything is off under reduced motion
- **Cheevo Tracker is now Cheevodex.** New name in every page title, the top bar, footers, the install banner, the manifest and the README. The top bar shows the new Lens boy mark with the wordmark Cheevo**dex** ("dex" in blue); the login page shows the app icon and wordmark instead of the RetroAchievements logo
- **New icon: Lens boy** — a pixel handheld whose screen is one big gold achievement-coin lens, with a d-pad and a gold button. Replaces the pixel trophy in `favicon.svg`, `favicon.ico` (16/32/48), `icon-192.png`, `icon-512.png` and `appicon.png`/`appicon.svg`
- Every page says it is **unofficial and not affiliated with RetroAchievements**: in the footer on desktop, at the bottom of the phone menu sheet (phones hide the footer), and on the login page
- The phone bottom nav goes to pages (Profile, Search, Consoles, Changelog, Menu) instead of profile tabs, which now live in the profile's own tab bar; the menu sheet keeps the account and cache actions
- **Changelog as volumes.** Each release is a volume with a sticky heading (version in mono, title, change count) and its date; sections are index lines with their change count that open to the entries. Each entry shows only its headline (its bold lead, else its first sentence) and opens to the rest on tap; Cache, Structure and RetroAchievements API start closed; code reads as quiet mono text instead of boxed chips. The header shows releases, changes and the first release date as index lines, with a jump list of releases under it. Replaces the Steam-era dot timeline

### Polish

- **Modern RA look.** Warm charcoal surfaces instead of Steam blue-grey, RA blue (#2c97fa) for structure — headings, platforms, active filters, progress — and gold (#f2b731) for anything earned: points chips, mastered, unlocks. Points chips on the profile, game and achievement pages are now gold (were blue)
- **Geist and Geist Mono.** UI text is Geist; stat values, counts and every tabular number use Geist Mono. Loaded from Google Fonts with system fallbacks
- **New section headings** on every page: a blue diamond, blue sentence-case title and an underline that fades out, replacing the gold/blue bar with white uppercase text. Panel headers (Game Awards, Stats cards) use a smaller version
- The profile's floating tab pill on phones has 3px corners instead of fully round ends, matching the rest of the app
- Changelog page renders **bold** text (it showed the asterisks)
- Login tagline is now "Register every unlock"; the app's install description and the README now call it "A pocket companion for RetroAchievements"
- **New logo**: a closed pixel book in RA blue with a gold trophy on the cover and a ribbon bookmark, replacing the Lens boy handheld, which read as a Pokédex crossed with a Game Boy. Favicon and app icons regenerated. The pixel face is now used only for dex numbers
- **Installed icon no longer cut on Android.** The manifest marked the full-size icon as maskable, so Android's circle crop cut the book's corners. New `icon-maskable-192/512.png` keep the mark inside the safe circle (56% of the width) for Android; the full-size icons stay for desktop, iOS and tabs. Service worker cache bumped to pick them up
- Friends timeline: the avatar rings on the rail and in the friend strip were shaved on the left, where the content column clips anything past its edge; both now sit 6px or more inside it (the rail moves with them), and the rail avatar's glow is tighter
- **Hardcore is gold everywhere** (game header tag, unlock-rate bars, achievement page counts and pills, tiles, game-row flames, compare sheet), softcore grey, as on RA; red now means only errors, win conditions and the top RetroRatio band
- **Shared chips everywhere.** The Social tab (Following / Followers, Sort, Compare), Consoles (Group by), the console page and Search (Achievements filter, Console, Clear filters, paging, Refresh all, Fetch all consoles) and the compare sheet (Sort) use the filter chips instead of tiny uppercase toggles
- **Rings and index lines, everywhere.** Tiles show the count beside a small ring instead of the segmented bar; the compare sheet shows each game as your ring and theirs (the leader lit) with its totals as index lines; the Stats tab's streaks and pace are index lines; the console page's coverage is a two-tone ring (gold mastered, blue played) beside index lines
- Dex numbers also on Activity runs (Mine and Friends), watchlist rows and stacked sets, the console page's game list and Search results
- Readable sizes: no 8–9px labels or buttons remain (raised to 10px; the 7px Subset / tilde tags stay); bottom-nav labels 10px; dex numbers in the pixel face at a crisp 8px. Corners follow the 2–3px rule on the install banner, sheets and menu sheet
- Loading placeholders match the new shapes: Mine shows run strips with rows, Friends shows the friend strip and posts on the rail
- **One page width on desktop.** The game, achievement, console, search and changelog pages share one 896px column that starts at the same left edge (the achievement page and changelog were 768px, so pages shifted sideways as you moved between them); the profile keeps its wider rail layout; changelog lines stay at a comfortable reading length
- **Same footer on every page:** "Cheevodex · <page>", the unofficial note, and a RetroAchievements ↗ link to the matching RA page (the game, the achievement, your profile) or the site

## v26.09.27 — Not-found page + silver Beaten + POC fixes, FireRed & LeafGreen + new icon

### Cache

- Service worker `CACHE_NAME` bumped with each change today so installed copies pick up the new colors and Professor Oak updates — static files (including `poc-pokemon.json`) are cache-first

### Structure

- New `404.html`: missing pages under `/cheevo-tracker/` now show a menu-styled "Area not found" card with links back to Cheevo Tracker and to the home page, instead of GitHub's default 404. It is plain HTML that reuses the root site's design system (`/assets/noah-ui.css` from yozuryu.github.io, same origin) and uses absolute URLs so it works at any depth
- Updated `docs/rules.md`, `docs/pages/profile.md` and `docs/pages/game.md` for the silver Beaten color
- Updated `docs/pages/game.md` (checkpoint parsing: `moves` override, `checkPocTargets`) and `docs/poc-data-generation.md` (Step 5: check for the debug warning and fix with `moves`)
- `scripts/poc-data-gen.js`: merges per species **and per version** — a run for new games used to replace a shared species' whole entry, wiping the other games' locations (running it for FireRed/LeafGreen would have erased HeartGold/SoulSilver/Red/Blue/Yellow locations for ~130 species); evolution parents not fetched in the run keep their proper name ("Mime Jr.", not "Mime-Jr"); same new parsing rules as `poc.js`, plus Tyrogue breeding and the LeafGreen "Exeggcutor" spelling
- Updated `docs/poc-data-generation.md` and `docs/pages/game.md` for FireRed/LeafGreen, the LeafGreen parsing rules and the per-version merge

### Polish

- Beaten is now silver `#b8c4ce` everywhere (was gray `#8f98a0`), matching Gaming Hub: game card left stripe, Game Awards header count, and the Stats tab's Mastery timeline, Consoles bars and legends
- Beaten badges on game cards and in the Game Awards tooltip use badge background `#2a3440`, text `#c6d4df` and a silver border (were slate `#546270` with white text)
- Beaten icons in the Game Awards panel get a 1px solid silver border (was a faint gold border that looked like a weaker Mastered); Mastered keeps its 2px gold border
- Game page award badge for hardcore Beaten uses silver (was `#c6d4df`); softcore Beaten stays gray
- New app icon: a **pixel trophy that fills up** — gold rising inside an 8-bit cup, a trophy and a progress bar in one. Replaces the old "CT" logo in `appicon.png`, `icon-192.png`, `icon-512.png` and `favicon.ico` (16/32/48); source kept as `assets/appicon.svg`, plus a crisp `favicon.svg` linked next to the `.ico` on every page

### Game Page

- Professor Oak Challenge: **Pikachu** in the SoulSilver subset was listed under **Badge I** — its achievement has an early ID, which made every Johto checkpoint one over its target. It's Kanto-only, so it's now pinned under **Badge IX** (Misty) via a new per-subset `moves` override in `POC_GAMES`; every SoulSilver and HeartGold checkpoint now matches its "all N available Pokemon" target
- New `checkPocTargets` sanity check — with **Debug Mode** on, the Professor Oak tab logs a `[POC]` console warning if any checkpoint's species count doesn't match its target, so a misplaced achievement is caught instead of silently shown under the wrong badge
- Professor Oak Challenge now supports **FireRed** (subset 23905) and **LeafGreen** (subset 33006), linked to each other like HeartGold/SoulSilver and Red/Blue, with FireRed/LeafGreen locations for every species in `poc-pokemon.json`
- LeafGreen's author writes each catch with its own deadline ("Catch a Caterpie before obtaining the Boulder Badge", "Catch or buy a Magikarp …", "Evolve a Pidgey …") and checkpoints as "N Pokémon registered" — new patterns parse all of it; its habitat and "Catch 'Em All" achievements are recognised as extras and left out of the checklist. Vulpix (added last) is pinned under Badge III (Koga) via `moves`
- **Blue**: Ponyta was listed under the Thunder Badge (its achievement ID is out of order); pinned under the Rainbow Badge like Red — every Blue checkpoint now matches its target
- FireRed's Eeveelution achievements show Vaporeon / Jolteon / Flareon instead of "2 of the 3 available Eeveelutions", and "Hitmonlee and Hitmonchan" shows both as required rather than one made-up name

## v26.08.30 — Stats Tab + Contextual Analytics

### RetroAchievements API

- Added `fetchCompletionMap(username, apiKey)` to `ra-api.js` — wraps the existing `getUserCompletionProgress` wrapper and returns a `{ [gameId]: { numAwarded, maxPossible, award } }` map, cached in `localStorage` under `ra_completion_{username}` for 1 hour. Single endpoint, so the console page gets user progress without paying for the full 5-call `fetchProfile`.
- `transformData` now carries the raw `awardedAt` timestamp through to each `gameAwards` entry alongside the already-formatted `date` — the mastery timeline needs a real date to bucket by month, and `formatDate` output can't be re-parsed reliably.

### Structure

- Updated `docs/pages/profile.md` — added the Stats tab (props, tile/card derivations, DST-safe streak arithmetic, timeline sizing rules) and a Completion Progress view-filter table.
- Updated `docs/pages/console.md` — added the coverage strip section and the third mount fetch.
- Updated `docs/pages/game.md` — added the difficulty curve section with the band table and the ordinal-ramp rationale.
- Updated `docs/architecture.md` — added `fetchCompletionMap` to the composites and caching tables, and corrected the mobile nav section, which still described two nav tabs when the bar has had six slots plus a menu sheet for a while.
- Updated `profile/utils/ra-api.md` — documented `fetchCompletionMap` under App Composites.
- **Full docs audit.** Fixed drift that mostly predated this session:
  - `CACHE_TTL` is 1 minute, not 5 — corrected in `docs/architecture.md` (3 places) and `profile/utils/ra-api.md` (6 places).
  - `docs/architecture.md` listed a `user/` directory that has never existed (visitor mode is `profile/?u=`), listed the `settings/` page that was deleted in `e9af883`, and omitted `search/` entirely.
  - `parseTitle` was documented as returning `{ title, tag, subset }`; it returns `{ baseTitle, subsetName, isSubset, tags }`. `TILDE_TAG_COLORS` maps to `{ bg, border, color }` objects, not hex strings.
  - The profile tab is `?tab=backlog`, not `?tab=watchlist`; the Tabs and Lazy Loads tables said watchlist and omitted Social entirely.
  - `fetchProfile`'s first chunk covers 182 days, not the 91 documented.
  - LOC counts refreshed (`profile/app.js` is ~4090, not ~2150) and added to the game, console and achievement docs for parity.
  - The composites tables in both `architecture.md` and `ra-api.md` were missing most of what `app.js` actually calls — added `fetchAllAchievements`, `fetchBacklog`, `fetchConsoles`, `fetchConsoleGames`, `getAllGamesFromDB`, `markAllGamesFullFetch`, `fetchSocial`, `fetchFriendsActivity` with their real stores and TTLs.
- Added `docs/pages/search.md` — the search page was ~440 LOC and completely undocumented. Covers the IDB-only query path, the rate-limited catalog build with its cancel flag, state, and why an empty `consoleFilter` means *all* consoles.
- `docs/pages/settings.md` now records that the page was removed in `e9af883` and maps its actions to where they live in the mobile menu sheet, rather than describing a page that isn't there. `CLAUDE.md`'s doc table gained a Search row and flags the Settings row as removed.
- Chart palettes are now checked with the `dataviz` skill's `validate_palette.js` against the `#1b2838` card surface before shipping. `#66c0f4` / `#e5b143` sit outside the validator's dark lightness band but clear CVD separation, normal-vision separation and contrast by wide margins, so they stay for design-system consistency; ordered scales take the validated single-hue ramp instead of a set of accent hues. Noted in `docs/pages/profile.md`.

### Profile

- Added a **Stats** tab (`?tab=stats`). Every figure is derived from data already in memory — the mount fetch (games, awards) and the achievement chunks the Activity tab loads — so opening it costs no extra API calls beyond the chunk load it shares with Activity.
  Four tiles: current streak, longest streak, active days in the last 90, and points this month against the median month in the loaded window. Then three cards: **Mastery timeline** (lifetime masteries/beaten per month, from award dates), **Consoles** (achievements unlocked and games mastered per system, top 10 plus a rolled-up remainder), and **Rarity profile** (unlocks banded by RetroPoints ÷ points, RA's own difficulty weighting).
- Added a **Point acquisition** chart to the Stats tab — points per week as columns with a 4-week trailing mean as a line overlay, sharing one axis. Weekly rather than monthly resolves the actual play bursts; ~52 columns over the loaded window, with the x-axis ticking the first week of each month since there is no room to label every column. A cumulative line was the obvious second series but would have needed a second y-scale; dual-axis plots invent a correlation that isn't in the data, so the overlay is a rolling mean in the same unit. Hovering a column dims the others and swaps the legend for a month readout; only the peak column carries a direct label. The oldest month bucket is dropped because the 364-day fetch window clips it.
- Rarity profile and the game page's difficulty curve now use **their own palette** — grey `#8f98a0`, blue `#66c0f4` (the app's bar blue), orange `#e8813c`, pale yellow `#f5e08f`, deep red `#c94040`. The three warm tiers are hue-wheel neighbours, so they separate by **lightness** rather than hue: at comparable saturation they measure ΔE 8–11 against each other and collapse under red-green CVD, while spread across lightness they clear it (CVD ΔE 12.4 deutan, contrast all ≥ 3:1). Shades are pulled away from meanings the app already owns — the pale yellow is far from the `#e5b143` gold that means *mastered*, the deep red far from the `#ff6b6b` that means *error*. Nothing here encodes the order; the labels, counts and percentages do. The one sub-floor pair is grey↔blue at ΔE 13.9, the same pair already accepted on the Consoles card.
- The band colours replace an original set that had Uncommon `#57cbde` and Rare `#66c0f4` at ΔE 5.2 under normal vision — two adjacent bands nobody could tell apart, colourblind or not. An interim single-hue ramp fixed that; the loot palette keeps the separation while carrying semantics the ramp could not.
- Mastery timeline bars gained the 2px surface gap between stacked mastered/beaten segments and a 4px rounded cap, so the two segments read as separate fills rather than one bar.
- Mastery timeline columns now dim on hover and swap the legend row for a month readout, matching the acquisition chart. Replaces the `title` tooltip, which needed a hover-and-wait and gave no visual feedback.
- Consoles card bars are now stacked and **counted in games** — bar length is games played on that console, split into mastered (gold `#e5b143`), beaten (grey `#8f98a0`) and in-progress (`#66c0f4`) segments, so a segment's width is the same number printed beside it. Mastered and beaten counts show with Trophy/Medal icons; previously only the mastered count appeared, so 5 beaten games across PlayStation, NES/Famicom and Game Boy Color were invisible. Rows now sort by games played, and achievements unlocked is no longer encoded on this card.
- Console bar segments reordered to **in progress → beaten → mastered**, left to right, with the legend flipped to match. A stacked bar is only precisely comparable across rows for the segment anchored at the baseline; only 3 of 12 consoles have a mastered game, so the previous mastered-first order left nine bars starting on a different colour and nothing comparable at the baseline. Every row has in-progress games, so blue anchors all twelve. Left-to-right now reads as the progression with gold terminating the bar, matching the blue-to-gold progress bars elsewhere in the app.
- Segments were first weighted by achievements *earned in* mastered/beaten games. The arithmetic was right but it read as broken — a single 80-achievement mastery filled 83% of a PlayStation Portable bar labelled "1 mastered", and NES/Famicom showed 97% beaten for 2 of 3 games. Bar length and segments now share one unit.
- Mastery timeline's Beaten fill moved from `#546270` to the `#8f98a0` grey the status table defines, so both charts use one award language.
- Noted in `docs/rules.md` that grey↔`#66c0f4` measures ΔE 13.9 under normal vision, below the `dataviz` validator's 15 floor. Grey has almost no chroma so no blue at a similar lightness clears it; the status colors stay as documented and every chart segment carries its own count and icon as secondary encoding.
- Also noted that the game page's award badge is a separate surface — `AWARD_CONFIG` uses `#c6d4df` for beaten-hardcore and `#8f98a0` for beaten-softcore, while the status colors govern everywhere else.
- Streak arithmetic reads the heatmap's local day keys as UTC day numbers so runs stay exact across DST boundaries. A quiet today doesn't break the current streak — counting starts from yesterday.
- Mastery timeline fills empty months, pads short histories back to a 24-month span, and always runs the axis to the current month so a drought since the last award is visible rather than cropped off.
- Completion Progress tab gained a **View** control — `All` / `Nearly there` / `In progress` / `Abandoned`. The three progression buckets partition started-but-unfinished games: every such game lands in exactly one, first match wins.
  `Nearly there` is `rawProgress >= 75`, sorted by fewest achievements remaining — the "what can I finish tonight" list. `In progress` is anything else with activity in the last 30 days, most recent first. `Abandoned` is the rest. The `Mastered` toggle only applies to `All`, since the buckets exclude mastered games by definition.
- `Nearly there` deliberately outranks `Abandoned` rather than being filtered by recency — a game left at 80% seven months ago is the one most worth resurrecting, and burying it in the abandoned pile defeats the purpose of the list.
- Percentage gates the bucket, achievements-remaining sorts within it. A pure `remaining <= N` rule surfaces tiny 6-achievement sets with a single unlock (17% done, 5 left) as "nearly there"; a pure percentage rule tops the list with an 81%-of-93 set that still has 18 to go. Gating on 75% and sorting by remaining ascending avoids both failure modes.

### Game Page

- Added a **difficulty curve** strip above the Achievements tab controls — the set bucketed into five rarity bands by each achievement's share of the game's total players, with your unlocked portion filled in per band. Computed from `numAwarded` and `numDistinctPlayersCasual` already on the page; no extra request.
- Difficulty curve columns are capped at 46px and centred on a shared baseline over an 80px plot, rather than stretched to fill the card. Stretching rendered 157×40px slabs — wider than they were tall, 6.5× the ≤24px mark-spec cap, and with no readable silhouette, which is the whole point of a curve. Empty bands drew as 157×1px hairlines that read as dividers.
- The column row uses `items-start`, not `items-end`. Every plot is a fixed 80px so aligning tops aligns the baselines; `items-end` let the wrapped "Ultra rare" label make its column taller and shunt that bar up off the baseline. Verified at 1280 / 360 / 320px with no horizontal overflow.

### Console Page

- Added a **Coverage** strip above the search box on a console's game list — how many of that system's achievement sets you've started, with mastered games as a separate gold segment. Fed by `fetchCompletionMap`; failure leaves the strip hidden rather than breaking the page.

### Navigation

- **Stats** is reachable from the mobile menu sheet. The bottom nav is full at six slots (Profile, Progress, Activity, Backlog, Social, Menu) and a seventh would make the 8px labels unreadable at 360px, so the sheet is the mobile entry point; on desktop it's a seventh tab in the profile tab bar. Deliberately left out of the floating pill for the same width reason.

## v26.07.13 — Professor Oak Challenge Guide

### Structure

- Added `game/utils/poc.js` — `classifyPocAchievement()` and `buildPocCheckpoints()` group a POC subset's achievements into ordered checkpoints (gym leader / Elite Four / Champion / legendary finale) purely by parsing the live achievement `title`/`description` text — a checkpoint marker is identified by a target Pokédex count embedded anywhere in its description (`NUMERIC_TARGET_PATTERNS`, handling half a dozen different phrasings), and each catch requirement's species name(s) are pulled from the description (`SPECIES_PATTERNS`), the title when the description is too generic (`looksLikeSpeciesList`), or an exact-title lookup as a last resort (`KNOWN_CHOICE_GROUPS`, e.g. Red's "Choose your Eeveelution"). No hardcoded species-to-checkpoint mapping. Validated against all five independently-authored subsets (HeartGold, SoulSilver, Red, Blue, Yellow) with zero unclassified achievements. Checkpoints whose final requirement also names its own species (e.g. HeartGold's Kyogre, Yellow's Mewtwo) correctly list that species as a checklist entry, not just as the checkpoint-clear marker.
- Added `game/data/poc-pokemon.json` — a static, PokeAPI-generated reference table (422 entries) of evolution method/level, per-version wild encounter locations, breeding info, and legendary flags, keyed by species name (including known alternate spellings across all five subsets, e.g. `NidoranF`/`Nidoran Female`/`Nidoran♀`). Not hand-authored, to avoid seeding the guide with incorrect game data.
- Added `scripts/poc-data-gen.js` — reusable generator that fetches a POC subset's live achievement data from RA, parses it into species requirements, cross-references PokeAPI for evolution/location/breeding data, and merges the result into `game/data/poc-pokemon.json`. Mirrors the same achievement-text classification `game/utils/poc.js` uses at runtime.
- Updated `docs/pages/game.md` with a new "Professor Oak Challenge Tab" section documenting the subset lookup, checkpoint parsing, reference data shape, and accordion UI.
- Added `docs/poc-data-generation.md` — walkthrough for extending the POC guide to a new Pokémon game (finding the subset ID, running the generator, wiring up `POC_GAMES`), linked from `CLAUDE.md`'s documentation table.

### Game Page

- Added a **Professor Oak** tab, shown when browsing a POC subset's own game page directly (`findPocSubset(gameId)` in `game/utils/poc.js`). Covers HeartGold (`22862`) and SoulSilver (`22693`) under parent `7212`, Red (`16084`) and Blue (`29295`) under parent `724`, and Yellow (`22851`) under parent `723`. No separate fetch — reuses the achievement data already loaded for the page. If the subset has a sibling under the same parent, an "Also see" link jumps to its page.
- Fixed `?tab=poc` not restoring on page load/refresh — the tab allowlist used to seed initial state from the URL didn't include `'poc'`, so a direct link or refresh silently fell back to the Achievements tab.
- Tab renders an accordion — one collapsible section per checkpoint, with the player's current (first not-yet-cleared) checkpoint auto-expanded. Each checkpoint header shows a cleared checkmark and a `caught / total` species count.
- For each locked species, shows a pointer: evolution method/level if it's an evolution (e.g. "Evolves from Pidgey — Level 18"), wild encounter locations for the active version, breeding instructions for baby Pokémon, or a legendary-encounter flag — falling back to the achievement's own description text when no structured hint exists for that species.

## v26.06.17 — Babel JSX Runtime Fix

### Structure

- Fixed `Uncaught TypeError: Failed to resolve module specifier "react/jsx-runtime"` — unpinned `@babel/standalone` pulled a newer version that defaults to the automatic JSX runtime, which can't resolve `react/jsx-runtime` as a bare specifier without a bundler. Pinned all 7 pages to `@babel/standalone@7.21.8`, the last version before the default changed.

## v26.06.16 — Game Awards Display Order

### Profile

- Game awards now sort by `DisplayOrder` from the RA API within each type group (Mastery/Completion first, then Game Beaten), respecting the order the user configured in their RetroAchievements settings. Falls back to `awardedAt` descending when no award has a non-zero `DisplayOrder`.
- `DisplayOrder` is now passed through in the `pageAwards.visibleUserAwards` transform in `ra-api.js` (was previously stripped).

## v26.06.13 — PWA Install Prompt + Session Feed Avatar Fix

### Social

- Fixed cached avatar from IDB (`socialProfileMap`) not being used in **By Session** feed mode — `FeedSession` now accepts a `socialProfileMap` prop and resolves the user avatar from the cache first, falling back to the RA `UserPic` URL; matches the behaviour already in place for **By User** mode.
- Added achievement type icons per achievement row in `FeedAchRow` — Trophy (Progression), Crown (Win Condition), AlertTriangle (Missable) with pop-box tooltips; matches the existing "mine" tab design exactly.
- Added per-achievement **pts** badge and RetroPoints **×multiplier** in `FeedAchRow`; multiplier is color-coded by magnitude (grey ×1–9, blue ×10–19, gold ×20–29, red ×30+) — matches the mine tab's existing design.
- Added session-level achievement count, pts, and RP totals in `FeedSession` header (next to the time range) for **By Session** mode — mirrors the achievement count shown in **By User** user headers.
- Added day-level pts and RP totals in the day-group header for **By Session** mode.
- Added user-level pts and RP totals in the user-group header for **By User** mode — all totals follow the same display rule: RP badge hidden when `trueRatio === points` (no rarity multiplier).

### Polish

- Added a slide-up install banner (`assets/pwa-install.js`) that appears when the browser fires `beforeinstallprompt` — lets users add the app to their home screen without hunting through browser menus.
- Banner auto-dismisses after 10 seconds with an animated progress bar; clicking **Install** triggers the native prompt, clicking × sets a 7-day cooldown via `ra_pwa_dismissed_at` in localStorage.
- Shown at most once per session (guarded by `sessionStorage`); skipped entirely if already running in standalone/PWA mode.
- Injected into all 7 pages (`index.html`, `profile/`, `game/`, `achievement/`, `console/`, `changelog/`, `search/`) via a `<script>` tag after `mobile-nav.js`.
- On mobile the banner sits above the bottom nav bar using the same safe-area-inset offset pattern as `mobile-nav.js`.

## v26.06.12 — Feed Session Indent Fix

### Social

- Fixed "By Session" feed grouping missing the `ml-4 border-l` indent under the day header — now visually consistent with "By User" mode
- Sessions with more than 3 achievements now collapse into a badge strip in both grouping modes — previously only worked in "By User" mode (`hideUser=true`); collapse initial state and expand/collapse buttons no longer gated on `hideUser`
- **By Session / By User** grouping toggle moved to second row alongside timezone label (left: timezone, right: toggle buttons)

## v26.06.11 — Friends Feed Group Mode

### Social

- Friends activity feed now supports two grouping modes: **By Session** (default) shows sessions chronologically with user shown inline per session; **By User** (previous behaviour) groups sessions under a per-user header within each day — toggle buttons appear below the Mine/Friends selector when in Friends view
- Switching between grouping modes fades the feed in with a 0.2s opacity animation

## v26.05.31 — Social Bug Fixes + Softcore Points

### Social

- Fixed stale social refresh not updating "last synced" timestamp — was caused by a nested floating promise (`getSocialData().then()`) inside the fetch `.then()`, so `.finally(() => setSocialRefreshing(false))` ran before `setSocialTs` was called; now uses `Date.now()` directly, which is synchronous within the `.then()` callback and guaranteed to run before the spinner clears
- Softcore-only users (`totalPoints === 0`) now show their softcore points in gray (`#8f98a0`) instead of 0 pts in gold in both the social rows and the visitor-mode profile header; uses `totalSoftcorePoints` from IDB cache (social) or `transformData` (profile); `totalPoints === 0` is more reliable than `rank === null` since users can hide their rank
- Users inactive more than 1 week no longer show game info or rich presence; instead shows "Last active X ago" using `recentlyPlayed[0].lastPlayed` as the timestamp; users with no cached profile show nothing

### Profile

- Green dot on profile avatar when last game activity is under 1 hour ago, using `profileData.mostRecentGame.lastPlayed`; takes priority over the API status dots (Online/Playing/Offline); applies to both own profile and visitor mode

### Profile

- Fixed friends activity feed avatars not using IDB-cached `userPic` when Social tab was never opened — `socialProfileMap` now loaded from `social_profiles` IDB at the start of the friends activity fetch using the following list, so avatars resolve correctly regardless of tab visit order

## v26.05.30 — Social Sub-tabs

### RetroAchievements API

- Social last-played now uses `recentlyPlayed[0]` from `getUserSummary` (`g:1, a:0`) instead of achievement unlock dates; users with no synced profile show nothing

### Cache

- Background profile sync added: after social data loads, individual profiles fetched sequentially (1 s apart) via `getUserSummary` and stored in new `social_profiles` IDB store (DB v2 — bumped to add store); stores `userPic`, `totalPoints`, `totalTruePoints`, `totalSoftcorePoints`, `rank`, `totalRanked`, `richPresenceMsg`, `motto`, `lastPlayed`
- Profile sync has 1 h TTL tracked in `meta` IDB store (`social_profiles_sync_<username>`); skipped on tab open if within TTL, always forced on manual Refresh
- Social list (following/followers) has 24 h TTL with stale-while-revalidate: stale data shown immediately while fresh lists fetch in background; `socialRefreshing` indicator shown for both manual and background refreshes
- Both stale and manual refresh paths share `applySocialData` helper for consistent behaviour; errors suppressed when stale data is available

### Structure

- Removed `getFriendActivityMap` dependency from social tab

### Social

- Social tab now splits Following and Followers into separate sub-tabs; Following is the default; count shown inline on each tab button; sort controls moved to the right of the sub-tab row
- Replaced "Mutual" text badge in social rows with a compact `ArrowLeftRight` icon; hovering shows a "Mutual follow" tooltip
- Fixed last-played game title in social rows not parsing tilde tags or subset notation — now uses `parseTitle` to show `baseTitle` with inline subset badge or tilde tag pills
- Fixed tilde tags being suppressed on subset games in social rows — subset badge and tilde tags are now independent conditions so both render when present
- Social rows now show rich presence as the activity line when available: game title + timestamp on first line, rich presence status on second line; both hidden if user has no activity in the past week
- Green dot on avatar when last played within 1 hour
- Compare modal now uses cached `userPic` from `social_profiles` IDB when available

### Game Page

- Friend picker, selected friend banner, and compare-via-URL entry point now use cached `userPic` from `social_profiles` IDB when available; profile is pre-loaded from IDB on page load when `?compare=` is in the URL so the avatar resolves before the following list fetches

### Profile

- Friends activity feed user avatars now use cached `userPic` from `social_profiles` IDB when available

## v26.05.27 — Bug Fix: Stale Friend Activity Progress Counter

### RetroAchievements API

- Fixed stale friend activity refresh showing progress stuck at 26/26 from the start: Phase 2 of `fetchFriendsActivity` now only counts fresh entries as done; stale entries are counted in Phase 4 after their API update completes, so the counter accurately advances as each background fetch finishes

## v26.05.19 — Separated Cache Actions + Social Last Played + IDB Migration + Bug Fixes

### RetroAchievements API

- Fixed `fetchFriendsActivity` Phase 2: `friendUser` was referenced from the wrong (outer) scope inside the cached-batch `forEach`, causing callbacks to fire with `undefined` as the user argument — now correctly destructured from `followingList[i]` per iteration
- Added `getFriendActivityMap(usernames)` to `ra-api.js` — batch IDB reads from `friend_activity` store; scans all achievements per user to find the true most-recent entry (array order not guaranteed), applies 24h cutoff, returns `Map<username, { gameId, gameTitle, gameIcon, lastTs }>`

### Cache

- **"Refresh Data"** now selectively clears only ephemeral IDB stores (`progress`, `friend_activity`, `backlog`, `friend_list`, `meta`) + sessionStorage + `ra_*` localStorage — `consoles` and `games` stores are preserved, so the full game catalog doesn't need to be re-downloaded after each refresh
- **"Purge Cache"** now clears only the service worker asset cache (JS, HTML, icons) — IDB is completely untouched; use this after a deployment to get fresh app files without losing game data
- `fetchAchievementsChunk` replaced by `fetchAllAchievements` (exported) + internal `fetchChunk` — achievement unlock history now cached in the `progress` IDB store (keyPath `[username, gameId]`, `username` index) with a 5-min TTL stored in `meta` as `progress_ts_{username}`
- Added `clearProgress(username)` export — deletes all progress rows for a user via index cursor
- Added `idbMetaPut(key, value)` internal helper for the out-of-line-key `meta` store
- Added `CHUNK_TTL = 5 min` constant
- `ra_chunk_{username}_{n}` sessionStorage keys eliminated

### Structure

- `updateAllGamesForConsole` de-exported (internal helper, only called by `fetchConsoleGames`)
- `clearAllGamesStore` deleted — no callers; Purge Cache already calls `indexedDB.deleteDatabase('cheevo_tracker')` directly
- Verified: no `ra_fa_`, `ra_chunk_`, `ra_consolegames_`, `ra_backlog_`, or `ra_social_` keys remain in any read/write path; `ra_consoles` (console list, 24h localStorage TTL) is the only remaining `lcache` usage and is out of scope

### Social

- Social tab now shows "last played" info on each user row: game icon + title + time ago (e.g. `[icon] Sonic 3 · 2h ago`), resolved from cached `friend_activity` IDB data — zero API calls, gracefully absent if activity hasn't been fetched yet
- Tapping the last-played line navigates to the game page

### Profile

- Activity tab state collapsed from a 2-element chunk array + `loadingChunkIndices` Set to a single `achievements` array + `achievementsLoadingMore` boolean
- `loadAchievements()` replaces `loadChunk(idx)` — calls `fetchAllAchievements` with `onPartial` callback so chunk 0 still renders progressively while chunk 1 fetches in the background
- `allLoadedAchievements` is now a direct reference to `achievements` (no flat/merge step)
- Heatmap and ActivitySkeleton / `loadingMore` / `allLoaded` props updated to use the new state shape
- `fetchProfile` result handler no longer seeds `achievementChunks[0]` — activity tab manages its own load lifecycle

## v26.05.18 — IDB Migration (Backlog, Friends, Search) + Sync Timestamps

### Cache

- Migrated all persistent caches from `localStorage` / `cheevo_search` IndexedDB to a unified `cheevo_tracker` IndexedDB with dedicated object stores: `consoles`, `games`, `progress`, `friend_activity`, `friend_list`, `backlog`, `meta`
- Old `cheevo_search` database is deleted automatically on first open of the new DB
- `fetchBacklog` now reads from / writes to the `backlog` IDB store (24 h TTL); added `getBacklog`, `setBacklog`, `clearBacklog` exports
- `fetchSocial` now reads from / writes to the `friend_list` IDB store (24 h TTL); added `getSocialData`, `setSocialData` exports
- `fetchFriendsActivity` now reads/writes `friend_activity` IDB store instead of `localStorage`; `allFriendsCached` is now async
- Added `staleFriendActivity` and `clearAllFriendActivity` IDB helpers (used by soft/hard refresh)
- "Refresh Data" and "Purge Cache" in both the desktop menu and mobile sheet now clear `cheevo_tracker` instead of the old `cheevo_search` DB

### Structure

- Bumped `CACHE_NAME` in `sw.js` to force service worker to evict stale precached assets (fixes module export errors after IDB migration)

### Backlog

- Backlog tab shows IDB-cached data instantly on open; added Refresh button with spinner and "Synced Xm ago" timestamp

### Social

- Social tab shows IDB-cached data instantly on open; added Refresh button with spinner and "Synced Xm ago" timestamp

### Profile

- `refreshFriendsActivity` (soft refresh) now marks IDB entries stale instead of writing to `localStorage`
- `resetFriendsActivity` (hard reset) now clears the `friend_activity` IDB store
- Activity tab friends toolbar: Refresh and Reset buttons unified to icon+text style (matching Backlog/Social headers); Reset uses `RotateCcw` icon with muted red hover; added "Synced X ago" timestamp; timezone label moved below the toggle row

### Search

- `fetchConsoleGames` now reads from / writes to the `consoles` + `games` IDB stores (24 h TTL on `consoles.fetchedAt`); removed `ra_consolegames_*` localStorage cache
- `getAllGamesFromDB` rewritten as a single three-store transaction (`games`, `consoles`, `meta`); games are now enriched with `consoleName` from the `consoles` store, fixing the missing console name column in search results
- Added `idbGetAllByIndex` helper for index-filtered IDB reads
- Search page header now shows "Synced X ago" next to the Refresh All button, sourced from `lastFullFetch`; removed the duplicate timestamp from the stats line below

## v26.05.16 — Search: IndexedDB Index, Achievement Filter + Console Multi-Select

### Search

- Migrated search index from `localStorage` to IndexedDB (`cheevo_search`) — removes the 5 MB browser quota limit entirely; all games (with and without achievements) are now indexed without risk of storage errors
- Added achievement filter to search: All / With Achievements / Without Achievements
- Added console multi-select filter — drop-down panel with checkboxes derived from the indexed game list; shows count of selected consoles in the button label; closes on outside click
- Games with zero achievements are labelled "No achievements" in search results
- "Refresh Data" and "Purge Cache" in the mobile menu now also clear the IndexedDB search index so the next fetch starts fresh

## v26.05.15 — Activity Timezone, Friends Feed Redesign, Backlog Pagination + Global Search

### Profile

- Activity tab (Mine and Friends) now displays all times and day groupings in the local machine timezone — previously showed raw UTC strings; fixes both the session header time range and individual achievement timestamps in the friends feed
- Redesigned friends feed layout: within each day, activity is grouped by user (avatar + username + achievement count header, sessions nested below); users ordered by most recent session within the day
- Sessions with more than 3 achievements collapse to a badge strip preview (up to 8 icons on desktop, 5 on mobile); badge strip matches achievement card style; clicking expands to full list; a "↑ collapse" button at the bottom collapses back; sessions with 3 or fewer show expanded by default
- On mobile, session console name moves below the game title for more title space; desktop keeps them inline
- Updated loading shimmer to match the new day → user → session structure with badge strip placeholders
- Fixed friends feed sessions breaking when another user's unlock interleaved between two unlocks from the same user in the same game — sessions now group all same-user+game unlocks within a 1-hour gap regardless of other users' activity in between
- Added timezone label (IANA name, e.g. `Asia/Jakarta`) to the right of the Mine/Friends toggle, always visible
- Heatmap day buckets and timeline day headers now correctly reflect local dates, so achievements near midnight no longer appear under the wrong day

### Backlog

- Added pagination to the Backlog tab: page size selector (50 / 100 / 150 items), Prev / Page X of Y / Next navigation, and page reset on any filter or grouping change; grouped mode snaps to group boundaries so no group is split across pages
- Fixed backlog rows blinking on scroll — `GameRow` was defined inside the render path, causing React to unmount/remount every row on each render; fixed by calling it as a plain function instead of a JSX component
- Moved page size selector from the filter bar to the pagination footer; added bottom padding on mobile so the Next button no longer overlaps the back-to-top floating button

### Search

- Added global game search (`/search/`) — indexes all console game lists into a permanent local store (`ra_allgames`); search is live-filtered across all indexed games with 50-result pages (Prev / Page X of Y / Next); includes a progress bar fetch with 1 req/s rate limiting, cancel support, and a Refresh All button; data persists until manually refreshed or cleared via the menu
- Per-console pages automatically update the search index whenever their 24 h cache expires and a live re-fetch occurs

### Console Page

- Console page gains a Search button in the header linking to the search page

### Navigation

- Search link added to the mobile menu sheet

## v26.05.13 — Profile Subset Title Rendering Fixes

### Profile

- Fixed "Most Recently Unlocked" game title not rendering subset badge and name — now shows Subset badge + subset name for subset games, consistent with the friends feed
- Fixed Series Progress "latest achievement" game title not stripping subset brackets — now renders base title via `parseTitle`

## v26.05.10 — Mobile Menu Unification + Cache Fixes

### Cache

- Fixed "Delete Data" and "Purge PWA Cache" buttons not clearing `ra_social_*` and `ra_fa_*` localStorage entries — both now clear all `ra_` prefixed keys instead of only console-related ones

### Structure

- Replaced mobile nav Settings tab with a **Menu** tab (hamburger icon) that opens a slide-up sheet; sheet contains username display, Consoles, Changelog, Refresh Data, Purge Cache, Debug toggle, and Log Out — no page navigation required
- Replaced mobile nav Consoles tab with **Backlog** (star icon, links to `?tab=backlog`) — Consoles is now accessible via the Menu sheet
- Deleted `settings/index.html` and `settings/app.js` — all functionality is now covered by the slide-up sheet (mobile) and the topbar dropdown (desktop)
- Removed settings page from `sw.js` PRECACHE; bumped `CACHE_NAME` to force cache invalidation
- Desktop `MenuDropdown` now animates in with a short slide-down + fade (~150ms ease-out) on open

### Social

- Added sort controls to the Social tab (Following/Followers lists): A–Z (default) and Points; applies to both sections simultaneously
- Fixed social compare game list not parsing subset badges and tilde tags from game titles — now shows base title + Subset badge/name or tilde tag chips, consistent with other views

### Profile

- Fixed activity tab Mine view showing sessions oldest-first within a day — sessions now appear newest-first; ascending sort is kept internally for correct session grouping and time-range tracking, then reversed for display
- Game links in visitor mode now include `?compare=<username>` so the game page opens with that user's comparison pre-selected — applies to all game links across the profile: recent game, recent achievement, activity sessions, progress series, backlog, and social compare
- Fixed friends feed session header truncating on mobile with long game/console/username — on mobile the header splits into two rows (user row + game row with stacked title/console); desktop keeps the original single-row layout unchanged
- Fixed friends feed showing no loading spinner/counter when opening with stale cache — now correctly sets `updating` status so the spinner and X/Y progress counter appear during the incremental background fetch

## v26.05.03 — Friends Feed Polish + Cache Improvements + Tab Bar Fixes

### Cache

- Smarter cache strategy for friends activity: stale cache (>1h) is served immediately then updated with an incremental delta fetch — delta ≤10d=1 call, ≤20d=2 calls, ≤30d=3 calls, >30d=full refresh; past achievements are never re-fetched unnecessarily

### Backlog

- Backlog rows animate in with `feedIn` (0.3s) on async page load — no more blink when streaming pages arrive
- Backlog "loading…" text replaced with a spinning `Loader2` icon in the stats line

### Profile

- Fixed missing activity for very active friends: friends now fetched as 3 × 10-day chunks (30-day window); server's ~500 result cap was dropping most-recent achievements since results are ordered oldest-first
- Split friends feed toolbar into **Refresh** (soft: keeps feed visible, incremental delta update with progress counter, blue) and **Reset** (hard: clears cache, full re-fetch with shimmer, red); added `'updating'` status to drive the progress counter during soft refresh
- Shimmer skeleton (3 fake sessions) shown on initial load before any data arrives; replaced by inline "X / Y users loaded" counter once the first user streams in
- Game titles in feed now parsed for `~Tag~` prefixes and `[Subset - Name]` suffixes, rendered consistently with Mine tab
- Game links open with `?compare=username` so the game page loads with that friend's comparison pre-selected
- Failed users surfaced in UI: amber warning banner lists usernames that errored after all retries; `onError` callback added to `fetchFriendsActivity`
- "unlocked in" → "earned in" to match RA terminology
- `feedIn` animation slowed from 0.2s to 0.5s
- Mine / Friends sub-view persisted in `?view=` URL param — reload restores the active view
- Loading progress moved to toggle row right side: spinning `Loader2` icon + `X/Y` counter replaces the Refresh/Reset buttons while fetching
- Tab bar sticky offset corrected for desktop: `md:top-[37px]` (was 26px) so tabs sit flush below the Topbar instead of overlapping it
- Visitor mode tab bar inner container now matches own-profile styling: `gap-1 md:gap-6`, `px-2 md:px-8`, `overflow-x-auto` — was `gap-1` with `overflow-hidden` causing layout differences
- Floating tab pill added for visitor mode on mobile: appears after scrolling 150px, slides up from above the bottom nav with Recent/Progress/Series buttons; disappears when scrolling back to top; own-profile mobile nav already covers all tabs so no pill there
- Sticky tab bar hidden on mobile for both modes (`hidden md:block`) — visitor mode floating pill replaces it; own-profile uses the bottom nav
- "Completion Progress" section header added for mobile view (same style as "Recently Played"), appears above the filter bar; `md:hidden` so desktop is unaffected

---

## v26.05.02 — Social Timeline (Activity Tab — Friends View)

### Profile

- Activity tab gains a **Mine / Friends** toggle; Friends view shows a merged timeline of own + followed users' achievements
- `fetchFriendsActivity` composite in `ra-api.js`: sequential fetch per followed user, 1000ms gap between API calls, per-user localStorage cache (`ra_fa_{user}`), streams results via `onUser` / `onProgress` callbacks
- Feed structure mirrors Mine tab: day headers → sessions (same user + game within 1-hour window) with header `[avatar] username earned in [game icon] Game · Console [time range]`; `FeedAchRow`s beneath each session header
- Own username shown in cyan (`#57cbde`), friends in gold (`#e5b143`); HC rows: gold left-border; SC: gray
- New sessions animate in with `feedIn` keyframe as friends' data streams in
- Feed paginated at 100 sessions; "Load more · N remaining" button appends 100 more
- `allFriendsCached(followingList)` skips the loading indicator when all data is already cached; `friendsFetchingRef` prevents re-entry
- Empty states: "You're not following anyone" / "No activity in the last 30 days"; error state with Retry
- Docs updated: `docs/pages/profile.md` and `docs/architecture.md`

---

## v26.05.01 — Social Timeline Phase 1 + Backlog Streaming + Fixes

### Profile

- Activity tab now has a MINE / FRIENDS toggle at the top; "Mine" shows existing heatmap + unlock list (unchanged); "Friends" shows a "Coming soon" placeholder with no heatmap
- Added `socialView`, `friendsActivityStatus`, `friendsActivity`, `friendsFetchProgress` state for upcoming social feed phases
- Backlog now streams: first page of games renders immediately on tab open; remaining pages load in the background with a "loading…" indicator in the stats line

---

## v26.04.29 — Mobile Compare Layout Fix

### Social

- Compare modal game rows now stack title above progress bars on mobile so the game title gets full width; desktop layout unchanged
- Fixed "You / username" column headers to align with the stacked bar layout on mobile
- Compare modal sort buttons now use the same bordered pill style as the game page filters

### Game Page

- Friend comparison now shows a standalone full-width banner ("Comparing with username") below the filters instead of a cramped chip in the filter row; button changes to "Change ▾" when a friend is active
- Selecting a friend now sets `?compare=<user>` in the URL so the comparison persists on refresh
- Friend banner now shows a layered HC/SC progress bar with achievement count once data loads

---

## v26.04.28 — Compare Modal Polish + Docs

### Structure

- Created `docs/` folder with agent-oriented documentation: `architecture.md`, `rules.md`, and per-page docs in `docs/pages/`
- Rewrote `CLAUDE.md` as a lean index pointing to `docs/` with hard rules surfaced at the top
- Added `docs/` to `_config.yml` exclude list so Jekyll ignores the agent docs
- Added mobile view rules to all page docs and global rules (`docs/rules.md`)
- Migrated `profile/utils/CLAUDE.md` content into `docs/architecture.md` and deleted the file; updated `CLAUDE.md` and `_config.yml` accordingly
- Deprecated `user/` page — visitor mode consolidated into `/profile/?u=<username>`; deleted `user/index.html` and `user/app.js`, removed from `sw.js` precache, deleted `docs/pages/user.md`

### Social

- Game title and icon in the compare modal are now clickable links to the game page with `?compare=<user>` so the game page auto-enters compare mode for that user
- Leading player's column in the game compare modal now gets a subtle blue (you) or cyan (them) background highlight instead of just colored text

### Game Page

- Deselecting a friend now removes the `compare` URL param

### Profile

- Game Awards section header now shows separate mastered and beaten counts

---

## v26.04.26 — Friends Progress on Game Page

### Game Page

- Added **Compare** selector to the Achievements tab — pick a followed user to compare achievements 1-to-1 directly in the list
- Following list is fetched lazily on first click and cached via `fetchSocial` (1-hour localStorage); selected friend's game data is fetched once and cached in sessionStorage for 5 minutes
- Each achievement row gains a friend status column: the achievement badge (full color if unlocked, grayscale if not) with a colored stripe — gold for HC, gray for SC, dark for locked
- Deselect the friend with the × button to return to normal view

---

## v26.04.25 — Compare Progress

### Social

- Added **Compare** button to every user row in the Following and Followers lists
- Clicking Compare opens a modal that fetches the other user's full completion progress and finds games both users have played
- Modal shows a summary (shared game count, ahead / tied / behind) and a sortable game list with side-by-side progress bars and M/B award badges for each player
- Sort options: **Diff** (biggest gap first, default), **Mine**, **Theirs**, **A–Z**
- Progress bars color-code to gold when a game is mastered, blue for you, cyan for the other user
- Following and Followers lists cached for 1 hour in localStorage
- Compare modal now shows HC/SC mode indicators: flame icon (red) for hardcore, feather icon (gray) for softcore — shown in column headers and per-game rows based on each player's actual unlock mode for that game

### Game Page

- Renamed Time to Beat labels: **Beat (Casual)** → **Beat**, **Beat (HC)** → **Beat (Hardcore)**
- Each tier now has its own color: Beat = blue, Beat (Hardcore) = gold, Complete = blue, Master = gold

### Console Page

- Moved Bandai, Coleco, Mattel, and SNK consoles into the **Other** group when browsing by publisher

---

## v26.04.22 — Achievement Type Filter

### Game Page

- Added **Type** filter row to the Achievements tab — filter by All / Progression / Win Condition / Missable; button highlights in the type's accent color when active

---

## v26.04.19 — User Page Unified with Profile, Debug Mode

### Profile

- Removed "Last active" line from profile header — redundant with the Most Recently Played card already shown on the page

### Settings

- New **Developer** section with a **Debug Mode** toggle (default off); persisted in `localStorage.raDebugMode`

### Structure

- When debug mode is on, all `raFetch` calls append an entry to `window.__raDebugLog` with endpoint, sanitised params (API key redacted), HTTP status, response payload, timing (ms), and timestamp
- A **bug icon button** appears in every page's topbar when debug mode is enabled; clicking it opens a panel listing all API calls made on the current page; each row is expandable to show request params and full JSON response; supports Refresh and Clear actions

### User Page

- **User page unified with profile page** — `/user/?u=username` now redirects to `/profile/?u=username`; the profile page renders in visitor mode when `?u=` is set
- Fixed mobile visitor mode: horizontal scroll, stretched bottom nav, and bottom nav not sticking — caused by overflow escaping the page container; fixed with `overflow-x: clip` on the root div (clips without creating a scroll container, so sticky and fixed positioning remain unaffected)
- Visitor mode: Activity, Backlog, and Social tabs hidden; only Recent Games, Completion Progress, and Series Progress (if applicable) are shown
- Visitor mode: tab bar is always visible on mobile (no `hidden md:block`) so all tabs are reachable without scrolling; floating pill logic skipped
- Visitor mode: breadcrumb shows `Cheevo Tracker › <username>` with link back to own profile
- `fetchProfile` in `ra-api.js` now accepts optional `targetUser` parameter — passes `u: targetUser` to all 5 parallel API calls; cache key scoped to target user
- All `../user/?u=` links in `profile/app.js`, `achievement/app.js`, and `game/app.js` updated to `../profile/?u=`
- `user/app.js` retired; `user/index.html` converted to a lightweight JS redirect

### RetroAchievements API

- Added `userPic` field to `getAchievementUnlocks` unlocks, `getComments` results, `getLeaderboardEntries` results, and `getGameRankAndScore` results mappers

### Structure

- User avatars now use the API-provided `UserPic` path instead of constructing from the current username — fixes broken images for users who changed their RA username; applied to all rendering sites (social tab, achievement unlocks/comments, game leaderboard entries/top scorers/recent masters/comments)

---

## v26.04.18 — Console Browser, User Pages, Achievement Comments, Nav Reorganisation

### Console Page

- New **/console/** page — browse all game systems, select a console to see its full game list
- Console list: grid of active game systems (`isGameSystem && active`), fetched from `API_GetConsoleIDs`; grouping defaults to **Publisher** (ID-based map: Nintendo / Sony / Sega / Atari / SNK / NEC / etc.); **Gen** grouping (Pre-8-Bit through 8th Gen+, ID-based map); unknown IDs fall back to "Other"; grouping persists in URL param (`?group=`)
- Console list: counts coloured blue; group header text lightened to `#c6d4df`; cached for **24 hours** in `localStorage`
- Game list: shows all games (`f=0`), paginated in 500-game pages; obsolete sets (`~z~`) filtered out; normal games sorted before tilde-tagged games, both alphabetically
- Game list: achievement filter (All / With / Without, default With) persisted in URL param (`?ach=`)
- Game list: tilde tags and Subset badge styled consistently with profile and game pages; achievement count (blue) and points (gold) coloured per design system
- Game list: cached for **24 hours** in `localStorage`; breadcrumb simplified to `Cheevo Tracker › <Console Name>`; console name derived from cached list (removed `name` URL param)
- Console → game list navigation via `history.pushState`; page scrolls to top on all transitions

### Backlog

- Renamed **Watchlist** tab to **Backlog** across tab bar, mobile nav, stats line, and all internal identifiers (`backlogData`, `fetchBacklog`, cache key `ra_backlog_`)
- Backlog filter bar restructured for mobile — search takes full width, Status and Group filters each on their own horizontally-scrollable labeled row; desktop layout unchanged

### Social

- Social tab: "Mutual" indicator changed from inline icon to a small badge label below the username

### Achievement Page

- Replaced two-column layout with a **Recent Unlocks / Comments / Changelog** tab bar below Your Status; tab persists in URL param (`?tab=`)
- Comments tab lazy-loads on first open — fetches `getComments` with `t=2`, 25 at a time; filters out `Server`-authored entries
- Changelog tab shows `Server` system entries as a timeline — gold username, blue date, connecting vertical line with hollow circle markers
- Game info row: game title blue (`#66c0f4`) hover gray, console name gray (`#8f98a0`) hover gray; console is a clickable link to `/console/` game list
- Breadcrumb includes console name crumb linking to the console game list
- Loading skeleton updated to include the tab bar shimmer

### Game Page

- Tilde tags (Hack/Homebrew/Demo/Prototype) now rendered in hero title row using `TILDE_TAG_COLORS`
- Breadcrumb includes console name crumb linking to the console game list

### Navigation

- Mobile nav: replaced **Backlog** tab with **Consoles** tab (links to `/console/`); Backlog link moved to Settings page under General
- Topbar menu: added **Consoles** entry (Gamepad2 icon) above Changelog
- Refresh Data and Purge Cache both clear `localStorage` console/game caches (`ra_consoles`, `ra_consolegames_*`) in addition to `sessionStorage` and PWA asset caches

### User Page

- New **/user/?u=** page — view any RA user's profile: avatar, username, points (HC/true), global rank, mastery count, beaten count, member since, motto, rich presence
- Recently Played section: last 10 games with icon, title, console, achievement progress bar (gold at 100%), and relative time
- Recent Achievements section: last unlocked achievements with badge, title, game name, HC badge, and relative time; left border stripe (gold HC / gray SC)
- All username links across the app now navigate to this internal user page instead of opening RA site: social tab, achievement unlocks/comments, game leaderboard entries/top scorers/recent masters/comments, active claim banners

### Polish

- All `hover:underline` link styles replaced with color-shift hover transitions throughout profile, game, achievement, and login pages

---

## v26.04.17 — Social Tab Polish, Reliability Fixes

### RetroAchievements API

- Added `withRetry` helper — 1 initial attempt + 2 retries, 1s between attempts, 3s on HTTP 429; applied to `API_GetAchievementsEarnedBetween` (both on mount and lazy chunk loads), `getUsersIFollow`, and `getUsersFollowingMe`

### Social

- Social tab: "Mutual" badge replaced with an `ArrowLeftRight` icon inline next to the username
- Social tab: points displayed in gold (`#e5b143`) instead of muted gray
- Social tab: Following and Followers fetched sequentially (500ms gap) instead of in parallel — reduces request bursts and 429 rate-limit errors
- Social tab: on fetch error, `socialData` stays `null` so switching away and back retries; shows error message with "Try again" button instead of silently showing empty lists

### Navigation

- Settings page + topbar menu: added **Purge Cache** — clears all PWA asset caches via Cache API and reloads
- Removed Log Out button from topbar — already in the hamburger menu

---

## v26.04.16 — Achievement Page, Leaderboards Tab, Social Tab

### Social

- New **Social tab** — shows Following and Followers lists, lazy-loaded on first open; each row shows avatar, username (RA link), points, and a "Mutual" badge when the follow is reciprocal

### Navigation

- Mobile nav: added **Social** tab button (`/profile/?tab=social`)

### Achievement Page

- Hero redesigned to match game page — full-bleed `bg-[#1b2838]` section with optional game background art at `opacity-20`, stats strip as a dark bar below the hero, `max-w-4xl` throughout
- Metadata row now has icons (Star for pts, TrendingUp for ratio, User for author, Calendar for date added, ExternalLink for RA) with `|` separators between each item
- Game info row above the hero uses the same layout as the game page's metadata row — game icon + cyan link + Gamepad2 console chip
- Desktop layout uses two-column grid (stats + your status left, recent unlocks right) with hero wrapped in a card; max-width widened to `max-w-3xl`
- Hero shows game info row (icon + name link + console) above the badge; badge larger on desktop (`md:w-28 md:h-28`)
- Added link to RetroAchievements achievement page in the metadata row
- Recent unlock rows now have left border stripes — gold (`#e5b143`) for hardcore, gray (`#8f98a0`) for softcore
- "HC" label renamed to "Hardcore" with red color (`#ff6b6b`) everywhere it appears
- Your Status card simplified — removed redundant "Unlocked — Hardcore/Softcore" label; shows unlock date prominently with a mode label below
- Recent unlocks show relative timestamps (e.g. "2 hrs ago") instead of raw dates
- Badge image sourced from `getGameInfoAndUserProgress` data with fallback to `getAchievementUnlocks`; fixes broken image when `BadgeName` is absent
- Game link uses top-level `game.id` from API response instead of `achievement.gameId`; fixes game name not appearing in breadcrumb

### Game Page

- New **Leaderboards** tab (between Info and Community) — final tab order: Achievements · Info · Leaderboards · Community · Hashes
- Leaderboards tab lazy-loads on first open — fetches `getGameLeaderboards` + `getUserGameLeaderboards` + `getGameRankAndScore(t=0)` in parallel
- **Top Scorers** card at top with rank, avatar, username, and score; top 3 ranks gold/silver/bronze coloured
- Board list with accordion expand — clicking a board lazy-loads top 25 entries (cached per board ID)
- Collapsed board shows format badge (TIME/SCORE/VALUE), description, top entry preview, and "Your Entry" pill if the user has a score
- Expanded board highlights the logged-in user's row with cyan left border and username
- Hero background art opacity reduced from 25% to 20% to match achievement page
- "Subset of" breadcrumb now has a `bg-black/40 backdrop-blur-sm` pill background and brighter text so it stays legible on dark hero images
- Achievement badge and title links now navigate to the internal `/achievement/` page instead of opening RA site in a new tab

### Navigation

- Breadcrumbs: three distinct styles — root ("Cheevo Tracker") is muted bold uppercase, intermediate crumbs with links are blue (`#66c0f4`), active/current page is light (`#c6d4df`); all intermediate crumbs now carry hrefs for back navigation
- Breadcrumbs: dynamic crumbs render as shimmer blocks while data is loading instead of placeholder text
- Game page: removed orphan "Game" category label from breadcrumb — now `Cheevo Tracker › [Game Title]`
- Achievement page: removed orphan "Game" category label — now `Cheevo Tracker › [Game Name] › [Achievement Title]`

### RetroAchievements API

- `getAchievementUnlocks` now properly maps the `achievement` object to camelCase (was passed as raw PascalCase); `console` and `game` objects also mapped

### Structure

- Profile page: all achievement links (game modal, activity feed, recent achievement card) updated to internal `/achievement/` page; removed `target="_blank"`

---

## v26.04.14 — Game Page: Community Tab, Info Tab Enhancements

### Game Page

- New **Community** tab (between Info and Hashes) with Recent Masters and Comments sections
- Community tab lazy-loads on first open — fetches `getGameRankAndScore(t=1)` + first 25 comments in parallel
- Comments support "Load more" (25 at a time) showing remaining count
- Recent Masters and Comments displayed side by side on desktop, stacked on mobile; Recent Masters scrollable at fixed height (~5 rows) on all screen sizes
- Info tab now lazy-loads `getGameProgression` on first open; `getGameExtended` fetched eagerly on mount alongside main data
- New **Time to Beat** section showing median Beat (Casual) / Beat (HC) / Complete / Master times; hidden if all values are null; shimmer skeleton while loading
- Info table gains **Last Updated** row (from `getGameExtended`) and **Parent Game** link for subset games
- Active dev claim banner now sourced from `API_GetActiveClaims` (filtered to current game) — reliably shows only truly active claims, not stale historical ones
- Active claim banner moved above the tab bar so it's visible on all tabs, not buried in Info
- **In Dev** badge in hero title row tied to same active claims check as the banner
- Achievement rows now show author and creation date (`by {author} · added {date}`) once `getGameExtended` data loads
- Empty achievement list shows "This game has no achievements yet." instead of the filter-mismatch message
- Tab state persists in URL (`?tab=`) via `history.replaceState`; restored on reload

### RetroAchievements API

- `getGameExtended` now maps `claims` through `mapClaim` for consistent camelCase fields

---

## v26.04.12 — Backlog, Mobile Polish, Settings & Game Details

### Backlog

- Removed obsolete "Series" grouping option (no `series.json`, always produced empty results)
- Console column now visible on mobile in "None" grouping; "Status" grouping shows console as subtitle under the title instead
- Mastered progress cell now shows `X/Y` achievement count instead of a "Mastered" badge — status label below the title already conveys mastery
- Skeleton persists until `BACKLOG.games` is populated, preventing empty-table flash when `watchlistData` arrives but `transformData` hasn't re-run yet

### Game Page

- Stats strip moved inside the hero section — hero background now extends to cover both the game info and the stats row; stats strip uses semi-transparent `bg-[#131a22]/50`
- Tab bar redesigned as compact pill buttons instead of profile's underline style
- Tab bar sticky fixed: root div changed from `overflow-x: hidden` to `overflow-x: clip` — `hidden` was creating a scroll container that broke `position: sticky`
- "Details" tab renamed to "Info"
- Genre and released date removed from hero info row — both fields already appear in the Info tab metadata table
- Console icon changed from Monitor to Gamepad2 (controller)
- Separator lines added under each section title in Info and Hashes tabs (`border-b border-[#2a475e]`)
- Info tab metadata table: `divide-y divide-[#2a475e]` for visible row dividers
- Info tab values use `break-words min-w-0`; Hashes MD5 uses `break-all` — fixes horizontal scroll on mobile
- Locked achievement rows changed from `bg-[#171a21]` to `bg-[#1b2838] opacity-60` — visually distinct but clearly dimmer
- Achievement list filter/sort controls redesigned to match profile modal and Backlog tab: two labeled rows of pill buttons with a count readout
- Hero info row: icons added for each metadata field; each item wraps as a self-contained unit
- Stats strip: uses `grid-flow-col auto-cols-fr` so all stat cells share equal width without horizontal scroll
- Achievement rows redesigned: card-style rows with colored left-border accent (gold HC, gray SC, dark locked), linked badge with lock overlay, `pts` pill badge, trueRatio multiplier, type icons with hover tooltips, dual HC/casual global unlock % bars, unlock date in blue
- Type icon colors: Progression → Trophy gold, Win Condition → Crown red, Missable → AlertTriangle orange

### Profile

- Recently Played section header hidden on desktop (`md:hidden`), shown on mobile only — desktop layout makes the header redundant

### Navigation

- Replaced "Log" nav tab with "Settings" — navigates to a dedicated `/settings/` page with Changelog link, Refresh Data, and Log Out; signed-in username shown in Account section
- Profile breadcrumb simplified to `Cheevo Tracker › Profile`

### Structure

- Added `/settings/` page with General (Changelog, Refresh Data) and Account (username display, Log Out) sections
- Extracted shared `Topbar` and `Footer` into `assets/ui.js` — all pages now use the same components
- Unified topbar breadcrumb pattern across all pages: `Cheevo Tracker › [Page]`; "Cheevo Tracker" is a link on non-profile pages
- New `/game/?id=` page replaces RA site links for all game references across the app

---

## v26.04.11 — Initial Release

Initial release — forked from gaming-hub and rebuilt as a standalone RA-only personal profile tracker with browser-side auth and live RetroAchievements API fetching.

### Auth

- New login screen (`/index.html` + `/login.js`): username + API key form with show/hide toggle; validates credentials against the RA API before storing
- Credentials stored in `localStorage` as `raCredentials = { username, apiKey }` — sent directly to RetroAchievements, never to any intermediary
- Profile page guards on mount: missing or invalid credentials redirect immediately to the login screen
- Auth errors (RA API 401 / `AUTH_ERROR`) call `clearCredentials()` and redirect to `/` from anywhere in the app
- Logout button in the topbar calls `clearCredentials()` and redirects to `/`
- How-to instructions for obtaining an API key shown inline on the login form (Settings → Keys → Web API Key)

### Profile

- All profile data fetched live from `https://retroachievements.org/API/` — no static JSON pipeline required
- Initial page load fires 5 parallel requests: `GetUserProfile`, `GetUserSummary`, `GetUserCompletionProgress` (paginated), `GetUserAwards`, and first `GetAchievementsEarnedBetween` chunk
- Achievement history fetches 2 chunks of 6 months eagerly on Activity tab open; heatmap updates as each chunk arrives
- Watchlist lazy-loads when the Watchlist tab is first opened
- Per-game achievement details (`GetGameInfoAndUserProgress`) fetched on first modal open, cached in `detailedGameProgress`; modal opens immediately with shimmer skeleton and updates live when data arrives
- `points7Days` and `points30Days` pre-computed from chunk 0 on initial load so stats show correct values immediately
- Heatmap computed client-side from loaded chunks via `useMemo` — no pre-built file needed

### Structure

- Removed Steam profile, Activity, Completions, Hub landing, and Admin pages — RA profile is now the entire app
- RA profile moved from `/profile/ra/` to `/profile/`; root `/` serves the login page
- `profile/utils/ra-api.js` added as the RA API client: PascalCase → camelCase mapping so `transform.js` is preserved unchanged
- Mobile nav simplified to 2 tabs: Profile (`/profile/`) and Log (`/changelog/`)
- Service worker updated: cache name `cheevo-tracker-v1`, cross-origin RA API requests pass through without caching
- `manifest.json` updated: name "Cheevo Tracker", scope `"./"`
- `package.json` stripped to single `"start": "npx serve ."` script with no dependencies
