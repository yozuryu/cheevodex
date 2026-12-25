# Settings Page — removed

The standalone settings page (`settings/app.js`, `/settings/`) **no longer exists.** It was
removed in `e9af883` when its actions moved into the menu. The `settings/`
directory is an empty leftover.

Those actions now live in `assets/mobile-nav.js`, in the one menu every screen uses: a sheet from the bottom bar's Menu on phones, a popover under the top bar's ☰ on desktop:

| Action | What it does |
|---|---|
| Refresh my data | Clears `sessionStorage`, all `ra_*` localStorage keys, and the ephemeral IDB stores (`progress`, `friend_activity`, `backlog`, `friend_list`, `meta`) — keeps the `consoles`/`games` catalog |
| Get the latest app | Deletes every service-worker cache and reloads; leaves all IDB data intact |
| Preview build | Sets / removes `cheevodex:preview` (`on`) in localStorage and reloads into, or out of, the bold redesign (`docs/architecture.md`, Preview build). Off by default; Refresh my data keeps it |
| Debug mode | Toggles `raDebugMode` in localStorage and fires a `raDebugModeChange` event |
| Log out | Removes `raCredentials` and redirects to `/` |

The menu also has the Changelog and, when the browser offers it, Install the app. This file is kept as a pointer so links
to it don't dead-end.
