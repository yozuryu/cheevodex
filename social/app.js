import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Users, Loader2, RefreshCw, RotateCcw, AlertCircle, ArrowLeftRight, ChevronDown, ChevronRight, Flame, Feather, Trophy, Crown, AlertTriangle, X, Activity, UserCheck, UserPlus } from 'lucide-react';
import { MEDIA_URL, TILDE_TAG_COLORS } from '../profile/utils/constants.js';
import { getMediaUrl, parseTitle } from '../profile/utils/helpers.js';
import {
  getCredentials, clearCredentials,
  fetchSocial, getSocialData, fetchFriendsActivity, allFriendsCached, getUserCompletionProgress,
  staleFriendActivity, clearAllFriendActivity,
  getSocialProfileMap, fetchAndCacheSocialProfiles,
  getSocialProfilesSyncTs, setSocialProfilesSyncTs, PROFILE_SYNC_TTL,
} from '../profile/utils/ra-api.js';
import { Topbar, Footer, ErrorState } from '../assets/ui.js';
import { TabBar, useSwipeTabs, scrollToTabs } from '../assets/tabs.js';
import { useSheet } from '../assets/sheet.js';
import { DayHead, UnlockRow, FriendsSkeleton } from '../assets/activity-ui.js';
import { fmtClock } from '../assets/time.js';
import { PREVIEW, PvMarks, pvSub, PvHead, PvRow, PvRun, PvWait, PvNone } from '../assets/preview.js';

// ── Social: your friends' unlocks and the people you follow / who follow you ──────────────────────
// Its own page (was the profile's Social tab and the Activity tab's Friends view). One header (title, counts,
// the sync state of what's showing). Phone: a sticky tab bar, Activity · Following · Followers (?view=), swiped
// between like the profile's tabs. Desktop: the activity beside a rail with the people. Compare opens over the
// page and loads both players' progress (two calls).

function handleAuthError() {
  clearCredentials();
  window.location.replace('../');
}

const toLocalDay = (str) => {
  if (!str) return '';
  const s = str.includes('T') || str.endsWith('Z') ? str : str.replace(' ', 'T') + 'Z';
  const d = new Date(s);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};

// --- JSX Helpers ---
const timeAgo = (ts) => {
  if (!ts) return '';
  const diffMs = Date.now() - ts;
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1)  return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHrs = Math.floor(diffMins / 60);
  if (diffHrs < 24)  return `${diffHrs}h ago`;
  const diffDays = Math.floor(diffHrs / 24);
  return `${diffDays}d ago`;
};

const renderTildeTags = (tags) => {
  if (!tags || tags.length === 0) return null;
  if (PREVIEW) return <PvMarks g={{ tags }} />;
  return tags.map(tag => {
    const style = TILDE_TAG_COLORS[tag] || TILDE_TAG_COLORS['Prototype'];
    return (
      <span key={tag} style={{
        fontSize: '9.5px', fontWeight: 600, letterSpacing: '0.02em', lineHeight: 1.2,
        padding: '1px 4px', borderRadius: '2px',
        border: `1px solid ${style.border}`, background: style.bg, color: style.color,
        flexShrink: 0,
      }}>{tag}</span>
    );
  });
};


// A friend's colour, computed from their username: one hash (FNV-1a, scrambled) gives the hue (70°–330°, skipping
// red, orange and gold, which mean errors, hardcore and earned), the saturation (55–90%) and the lightness (60–76%,
// so it always reads on the dark page). About 9,800 colours; same name, same colour, everywhere
const friendColor = (u) => {
  let h = 0x811c9dc5;
  for (const ch of String(u).toLowerCase()) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;  // spread short names
  h >>>= 0;
  const hue = 70 + (h % 261), sat = 55 + ((h >>> 9) % 36), light = 60 + ((h >>> 17) % 17);
  return `hsl(${hue} ${sat}% ${light}%)`;
};

// ── FriendRun / FriendPost — the Friends timeline: one post per friend per stretch of the day (their runs back
// to back), avatar on the day's rail; each run is a game line with +N, then its badges, opening to the full rows ──
// A run's mode from its unlocks: all hardcore, all softcore, or both
const runMode = achs => {
  const hc = achs.filter(a => a.hardcoreMode).length;
  return hc === achs.length ? 'hc' : hc === 0 ? 'sc' : 'mix';
};

// The game strip at the head of a run (Mine and Friends): icon, title with Subset / tilde tags, subset name, mode
// icon, console and time range; +N and points in gold. `achs` newest first; `icon` already a media URL
const RunStrip = ({ href, gameId, gameTitle, icon, consoleName, achs, mode, runTitle }) => {
  const { p } = runTitle(gameTitle);
  const t0 = fmtClock(achs[achs.length - 1].date), t1 = fmtClock(achs[0].date);
  const pts = achs.reduce((t, a) => t + (a.points || 0), 0);
  return (
    <a href={href} className="frun-h">
      {icon ? <img src={icon} alt="" loading="lazy" className="frun-icon" /> : <span className="trow-ph frun-icon" />}
      <span className="frun-main">
        <span className="frun-t">
          <span className="truncate">{p.baseTitle}</span>
          {p.isSubset && <span className="subset-tag">Subset</span>}
          {!p.isSubset && renderTildeTags(p.tags)}
        </span>
        {p.isSubset && <span className="frun-sub">{p.subsetName}</span>}
        <span className="frun-m">
          {mode === 'sc'
            ? <Feather size={11} className="text-ink-2 shrink-0" aria-label="Softcore" />
            : <Flame size={11} className={`shrink-0 ${mode === 'hc' ? 'text-gold' : 'text-ink-2'}`} aria-label={mode === 'hc' ? 'Hardcore' : 'Hardcore and softcore'} />}
          {gameId && <span className="dex-no shrink-0">No.{gameId}</span>}
          {consoleName && <span className="truncate">{consoleName}</span>}
          <span className="num shrink-0">{t0 === t1 ? t0 : `${t0}–${t1}`}</span>
        </span>
      </span>
      <span className="frun-e">
        <b>+{achs.length}</b>
        <span>{pts} pts</span>
      </span>
    </a>
  );
};

// Your own run (Mine): the strip, then the full unlock rows; runs over five fold after four
const MyRun = ({ session, unlockRow, runTitle }) => {
  const [open, setOpen] = useState(false);
  const achs = useMemo(() => [...session.achievements].sort((a, b) => b.date.localeCompare(a.date)), [session]);
  const mode = runMode(achs);
  const folded = achs.length > 5 && !open;
  const shown = folded ? achs.slice(0, 4) : achs;
  return (
    <div className={`frun mine ${mode}`}>
      <RunStrip href={`../game/?id=${session.gameId}`} gameId={session.gameId} gameTitle={session.gameTitle} icon={session.gameIcon}
        consoleName={session.consoleName} achs={achs} mode={mode} runTitle={runTitle} />
      <div className="frun-rows">{shown.map(unlockRow)}</div>
      {achs.length > 5 && (
        <button type="button" className="tmore" onClick={() => setOpen(o => !o)}>
          {open ? 'Show less' : `Show ${achs.length - 4} more`}
          <ChevronDown size={12} className={open ? 'rotate-180' : ''} />
        </button>
      )}
    </div>
  );
};

const FriendRun = ({ run, user, unlockRow, runTitle }) => {
  const [open, setOpen] = useState(false);
  const achs = run.achievements;
  const mode = runMode(achs);
  return (
    <div className={`frun ${mode} ${open ? 'open' : ''}`}>
      <RunStrip href={`../game/?id=${run.gameId}&compare=${user}`} gameId={run.gameId} gameTitle={run.gameTitle} icon={getMediaUrl(run.gameIcon)}
        consoleName={run.consoleName} achs={achs} mode={mode} runTitle={runTitle} />
      <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} className="frun-b"
        aria-label={open ? 'Hide the unlocks' : `Show the ${achs.length} unlocks`}>
        {achs.slice(0, 10).map((a, i) => (
          <img key={`${a.achievementId}-${i}`} src={`${MEDIA_URL}/Badge/${a.badgeName}.png`} alt="" title={a.title} loading="lazy" className={a.hardcoreMode ? 'hc' : ''} />
        ))}
        {achs.length > 7 && <span className="frun-more sm:hidden">+{achs.length - 7}</span>}
        {achs.length > 10 && <span className="frun-more hidden sm:inline">+{achs.length - 10}</span>}
        <ChevronDown size={13} className="frun-c" />
      </button>
      {open && <div className="frun-rows anim-fade">{achs.map(unlockRow)}</div>}
    </div>
  );
};

// Preview build: a friend's heading, then their games like everywhere else; past four games, the first three and a button
const PvPost = ({ post, pic }) => {
  const [all, setAll] = useState(false);
  const { username: u, runs } = post, achs = runs.flatMap(r => r.achievements), games = new Set(runs.map(r => r.gameId)).size;
  const pts = achs.reduce((t, a) => t + (a.points || 0), 0), shown = all || runs.length <= 4 ? runs : runs.slice(0, 3);
  return (
    <article className="pv-post" aria-label={u} style={{ '--fc': friendColor(u) }}>
      <a href={`../profile/?u=${u}`} className="h">
        <img src={pic} alt="" loading="lazy" onError={e => { e.currentTarget.style.visibility = 'hidden'; }} />
        <span className="min-w-0"><b>{u}</b><span>{achs.length} unlock{achs.length !== 1 ? 's' : ''}{games > 1 && ` in ${games} games`}, {pts} point{pts !== 1 ? 's' : ''}</span></span>
        <ChevronRight size={20} />
      </a>
      <div className="g">
      {shown.map(r => <PvRun key={`${r.gameId}-${r.latestDate}`} href={`../game/?id=${r.gameId}&compare=${u}`} gameTitle={r.gameTitle} icon={getMediaUrl(r.gameIcon)} consoleName={r.consoleName} list={r.achievements} show={2} />)}
      {runs.length > 4 && <button type="button" className="pv-moreb" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show fewer games' : `Show ${runs.length - 3} more from ${u}`}</button>}
      </div>
    </article>
  );
};

const FriendPost = ({ post, pic, unlockRow, runTitle }) => {
  const n = post.runs.reduce((t, r) => t + r.achievements.length, 0);
  return (
    <div className="fpost anim-fade" style={{ '--fc': friendColor(post.username) }}>
      <a href={`../profile/?u=${post.username}`} className="fpost-av" tabIndex={-1} aria-hidden="true"><img src={pic} alt="" loading="lazy" /></a>
      <div className="fpost-main">
        <div className="fpost-h">
          <a href={`../profile/?u=${post.username}`} className="fpost-name">{post.username}</a>
          <span className="fpost-time num">{fmtClock(post.runs[0].latestDate)}</span>
          {post.runs.length > 1 && <span className="fpost-sum">+{n} in {post.runs.length} games</span>}
        </div>
        {post.runs.map(run => <FriendRun key={`${run.gameId}-${run.latestDate}`} run={run} user={post.username} unlockRow={unlockRow} runTitle={runTitle} />)}
      </div>
    </div>
  );
};

const CompareModal = ({ otherUser, myGames, compareData, loading, error, onRetry, onClose, profileMap = new Map() }) => {
  const [sortBy, setSortBy] = useState('diff');
  const rootRef = useRef(null), panelRef = useRef(null), headRef = useRef(null);
  const close = useSheet({ panelRef, dragRef: headRef, rootRef, onClose });

  const sharedGames = useMemo(() => {
    if (!compareData || !myGames) return [];
    const otherMap = new Map(compareData.map(g => [g.gameId, g]));
    return myGames
      .filter(g => otherMap.has(g.gameId) && g.maxPossible > 0)
      .map(g => {
        const them = otherMap.get(g.gameId);
        const myPct   = g.maxPossible   ? (g.numAwarded        / g.maxPossible)        * 100 : 0;
        const theirPct = them.maxPossible ? (them.numAwarded     / them.maxPossible)     * 100 : 0;
        return { ...g, them, myPct, theirPct, diff: myPct - theirPct,
          myHC: (g.numAwardedHardcore || 0) > 0,
          theirHC: (them.numAwardedHardcore || 0) > 0 };
      });
  }, [compareData, myGames]);

  const sorted = useMemo(() => {
    const s = [...sharedGames];
    if (sortBy === 'diff')   s.sort((a, b) => Math.abs(b.diff) - Math.abs(a.diff));
    else if (sortBy === 'mine')   s.sort((a, b) => b.myPct - a.myPct);
    else if (sortBy === 'theirs') s.sort((a, b) => b.theirPct - a.theirPct);
    else s.sort((a, b) => parseTitle(a.title).baseTitle.localeCompare(parseTitle(b.title).baseTitle));  // by the shown title, not RA's ~tags~
    return s;
  }, [sharedGames, sortBy]);

  // Who's who: you in RA blue, them in their own colour (the one their name has in the feed), each with an avatar
  const me = getCredentials()?.username || 'You';
  const theirC = friendColor(otherUser);
  const myPic = profileMap.get(me)?.userPic ? getMediaUrl(profileMap.get(me).userPic) : `${MEDIA_URL}/UserPic/${me}.png`;
  const theirPic = profileMap.get(otherUser)?.userPic ? getMediaUrl(profileMap.get(otherUser).userPic) : `${MEDIA_URL}/UserPic/${otherUser}.png`;
  const meAhead = sharedGames.filter(g => g.myPct > g.theirPct).length;
  const tied    = sharedGames.filter(g => g.myPct === g.theirPct).length;
  const behind  = sharedGames.filter(g => g.myPct < g.theirPct).length;

  const ModeIcon = ({ hc, size = 8 }) => hc
    ? <Flame size={size} className="shrink-0" style={{ color: 'var(--gold)' }} />
    : <Feather size={size} className="shrink-0" style={{ color: 'var(--ink-2)' }} />;

  // Preview build: one game, its tile and a bar split down the middle, yours growing left from the centre and theirs right
  const pvRow = g => {
    const p = parseTitle(g.title);
    const done = k => k === 'mastered' || k === 'completed';
    const pct = v => `${Math.round(v)}%`;
    const half = (v, kind, lead) => <i className={lead ? 'lead' : ''}><u className={done(kind) ? 'mas' : ''} style={{ width: `${v}%` }} /></i>;
    const soft = [g.numAwarded > 0 && !g.myHC && 'You', g.them.numAwarded > 0 && !g.theirHC && otherUser].filter(Boolean);
    return (
      <a key={g.gameId} href={`../game/?id=${g.gameId}&compare=${encodeURIComponent(otherUser)}`} className="pv-cr"
        aria-label={`${g.title}: you ${g.numAwarded} of ${g.maxPossible}, ${otherUser} ${g.them.numAwarded} of ${g.them.maxPossible}`}>
        <img src={getMediaUrl(g.imageIcon)} alt="" loading="lazy" onError={e => { e.currentTarget.style.opacity = '0.3'; }} />
        <span className="min-w-0">
          <b className="t">{p.baseTitle}</b>
          <span className="s">{pvSub(p, g.consoleName, soft.length && `${soft.join(' and ')} in softcore`)}</span>
          <span className="b">
            <b className={g.myPct >= g.theirPct ? 'lead' : ''}>{pct(g.myPct)}</b>
            <span>{half(g.myPct, g.highestAwardKind, g.myPct > g.theirPct)}{half(g.theirPct, g.them.highestAwardKind, g.theirPct > g.myPct)}</span>
            <b className={g.theirPct >= g.myPct ? 'lead' : ''}>{pct(g.theirPct)}</b>
          </span>
        </span>
      </a>
    );
  };
  const ready = !loading && !error && !!compareData;

  return (
    <div ref={rootRef} className="sheet-root" role="dialog" aria-modal="true" aria-label={`Comparing with ${otherUser}`}>
      <div className="sheet-backdrop" onClick={close} />
      <div ref={panelRef} className="sheet-panel wide">
        {PREVIEW ? (
        <div ref={headRef} className="sheet-head pv-vs">
          <span className="sheet-grab" aria-hidden="true" />
          <button onClick={close} className="sheet-close" aria-label="Close"><X size={20} /></button>
          <div className="f">
            <span><img src={myPic} alt="" onError={e => { e.currentTarget.style.visibility = 'hidden'; }} /><span><b>You lead</b><em>{ready ? meAhead : '–'}</em></span></span>
            <a href={`../profile/?u=${otherUser}`} className="them" aria-label={`${otherUser}, profile`}><img src={theirPic} alt="" onError={e => { e.currentTarget.style.visibility = 'hidden'; }} /><span><b>{otherUser} leads</b><em>{ready ? behind : '–'}</em></span></a>
          </div>
          <div className="r" aria-hidden="true">
            {ready && meAhead > 0 && <i className="me" style={{ flex: meAhead }} />}
            {ready && tied > 0 && <i style={{ flex: tied }} />}
            {ready && behind > 0 && <i className="them" style={{ flex: behind }} />}
          </div>
          <p>{!ready ? (error ? 'No comparison yet' : `Loading ${otherUser}'s games`) : sharedGames.length === 0 ? 'No games you both play'
            : <>{meAhead === behind ? 'Level' : meAhead > behind ? 'You are ahead' : `${otherUser} is ahead`}<span>{sharedGames.length} game{sharedGames.length !== 1 ? 's' : ''} you both play{tied > 0 && `, ${tied} tied`}</span></>}</p>
        </div>
        ) : (
        <div ref={headRef} className="sheet-head">
        <span className="sheet-grab" aria-hidden="true" />
        <button onClick={close} className="sheet-close" aria-label="Close">
          <X size={15} />
        </button>
        {/* The top bar: the sheet's title on the close button's row, so the band under the handle isn't empty */}
        <div className="cmp-top"><span>Compare</span></div>
        <div className="cmp-vs">
          <span className="cmp-p" style={{ '--pc': 'var(--accent)' }}>
            <img src={myPic} alt="" onError={e => { e.currentTarget.style.visibility = 'hidden'; }} />
            <span className="min-w-0"><b>You</b><small className="truncate">{me}</small></span>
          </span>
          <span className="cmp-vs-x">vs</span>
          <a href={`../profile/?u=${otherUser}`} className="cmp-p them" style={{ '--pc': theirC }}>
            <span className="min-w-0"><b className="truncate">{otherUser}</b><small>Profile ›</small></span>
            <img src={theirPic} alt="" onError={e => { e.currentTarget.style.visibility = 'hidden'; }} />
          </a>
        </div>
        </div>
        )}

        <div className="sheet-scroll p-4">
          {loading && (
            <div className="flex flex-col gap-[2px]">
              {[...Array(7)].map((_, i) => (
                <div key={i} className="flex items-center gap-2 px-2 py-2 bg-box-hi rounded-[2px]">
                  <div className="shimmer w-7 h-7 rounded-[2px] shrink-0" />
                  <div className="flex-1">
                    <div className="shimmer h-2.5 w-36 rounded mb-1" />
                    <div className="shimmer h-2 w-20 rounded" />
                  </div>
                  <div className="shimmer h-4 w-14 rounded" />
                  <div className="w-px h-6 bg-line" />
                  <div className="shimmer h-4 w-14 rounded" />
                </div>
              ))}
            </div>
          )}

          {error && (
            <ErrorState as="h2" title={`${otherUser}'s games didn't load`} error={error} onRetry={onRetry} />
          )}

          {!loading && !error && compareData && (
            <>
              {/* Who leads in how many of the shared games: one bar split in the two colours, tied in grey between */}
              {!PREVIEW && <div className="cmp-score mb-3" style={{ '--mc': 'var(--accent)', '--tc': theirC }}>
                <div className="cmp-score-h"><b className="num">{sharedGames.length}</b> games you both play</div>
                {sharedGames.length > 0 && (
                  <div className="cmp-bar" aria-hidden="true">
                    {meAhead > 0 && <i className="me" style={{ flex: meAhead }} />}
                    {tied > 0 && <i className="tie" style={{ flex: tied }} />}
                    {behind > 0 && <i className="them" style={{ flex: behind }} />}
                  </div>
                )}
                <div className="cmp-score-k">
                  <span className="me"><b className="num">{meAhead}</b> you lead</span>
                  <span className="tie"><b className="num">{tied}</b> tied</span>
                  <span className="them"><b className="num">{behind}</b> {otherUser} leads</span>
                </div>
              </div>}

              {sharedGames.length > 0 && (
                <div className="frow mb-3">
                  <span className="text-[11px] text-ink-3 shrink-0">Sort</span>
                  {[['diff', 'Biggest gap'], ['mine', 'You first'], ['theirs', `${otherUser} first`], ['az', 'A–Z']].map(([v, label]) => (
                    <button type="button" key={v} onClick={() => setSortBy(v)} aria-pressed={sortBy === v} className={`fchip ${sortBy === v ? 'on' : ''}`}>{label}</button>
                  ))}
                </div>
              )}

              {sharedGames.length === 0 ? (
                <div className="text-center text-[12px] text-ink-2 py-10">No shared games found.</div>
              ) : PREVIEW ? <div className="pv-crs">{sorted.map(pvRow)}</div> : (
                <div className="flex flex-col gap-[2px]">
                  {sorted.map(g => {
                    const { baseTitle, subsetName, isSubset, tags } = parseTitle(g.title);
                    // One person's side: their avatar inside their progress ring (whose and how far in one mark), %, count and
                    // mode; the leader's side tinted in their colour
                    const side = (pct, hc, kind, base, lead, label, pic, got, max) => {
                      const mastered = kind === 'mastered' || kind === 'completed';
                      const c = mastered ? 'var(--gold)' : base;
                      return (
                        <span className={`cmpx ${lead ? 'lead' : ''}`} style={{ '--lc': base }} title={`${label}: ${got} of ${max}${mastered ? ' · mastered' : ''}`}>
                          <span className={`dring cmpx-ring ${mastered ? 'full' : ''}`} style={{ '--p': pct, '--c': c, '--s': '32px', '--w': '3px' }}>
                            <img src={pic} alt={label} loading="lazy" />
                          </span>
                          <span className="cmpx-v">
                            <b style={{ color: lead || mastered ? c : 'var(--ink-2)' }}>{Math.round(pct)}%</b>
                            <small className="num">{got}/{max}</small>
                          </span>
                          <ModeIcon hc={hc} size={11} />
                        </span>
                      );
                    };
                    return (
                      <div key={g.gameId} className="cmpr">
                        <a href={`../game/?id=${g.gameId}&compare=${encodeURIComponent(otherUser)}`} className="cmpr-g">
                          <img src={getMediaUrl(g.imageIcon)} alt="" loading="lazy" onError={e => { e.currentTarget.style.opacity = '0.3'; }} />
                          <span className="min-w-0 flex flex-col gap-[2px]">
                            <span className="cmpr-t"><span className="truncate">{baseTitle}</span>{isSubset && <span className="subset-tag">Subset</span>}{!isSubset && renderTildeTags(tags)}</span>
                            {isSubset && <span className="text-[11px] text-gold-dim truncate">{subsetName}</span>}
                            <span className="cmpr-s"><span className="dex-no">No.{g.gameId}</span><span className="truncate">{g.consoleName}</span></span>
                          </span>
                        </a>
                        <div className="cmpr-p">
                          {side(g.myPct, g.myHC, g.highestAwardKind, 'var(--accent)', g.myPct > g.theirPct, 'You', myPic, g.numAwarded, g.maxPossible)}
                          {side(g.theirPct, g.theirHC, g.them.highestAwardKind, theirC, g.theirPct > g.myPct, otherUser, theirPic, g.them.numAwarded, g.them.maxPossible)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const SocialUserRow = ({ user, isMutual, mutualText, onCompare, cachedProfile }) => {
  const userPic = cachedProfile?.userPic || user.userPic;
  const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
  const rawLastPlayed = cachedProfile?.lastPlayed ?? null;
  const lastPlayed = rawLastPlayed?.lastPlayedTs && (Date.now() - rawLastPlayed.lastPlayedTs) < WEEK_MS ? rawLastPlayed : null;
  const isRecentlyActive = lastPlayed?.lastPlayedTs && (Date.now() - lastPlayed.lastPlayedTs) < 60 * 60 * 1000;
  const isSoftcore = cachedProfile ? cachedProfile.totalPoints === 0 : false;
  const displayPoints = isSoftcore ? (cachedProfile.totalSoftcorePoints ?? user.pointsSoftcore ?? 0) : user.points;
  if (PREVIEW) {
    const p = lastPlayed && parseTitle(lastPlayed.gameTitle);
    return (
      <PvRow className="pv-pr" img={userPic ? getMediaUrl(userPic) : `${MEDIA_URL}/UserPic/${user.user}.png`}
        title={<a href={`../profile/?u=${user.user}`}>{user.user}</a>}
        sub={p ? <><a href={`../game/?id=${lastPlayed.gameId}`} className={isRecentlyActive ? 'text-online' : 'text-accent'}><PvMarks g={p} />{p.baseTitle}</a>, {timeAgo(lastPlayed.lastPlayedTs)}</>
          : rawLastPlayed?.lastPlayedTs ? `Last played ${timeAgo(rawLastPlayed.lastPlayedTs)}` : null}
        line={[displayPoints != null && `${displayPoints.toLocaleString()} points${isSoftcore ? ' in softcore' : ''}`, isMutual && mutualText].filter(Boolean).join(', ')}
        end={<button type="button" onClick={() => onCompare(user.user)} aria-label={`Compare with ${user.user}`}><ArrowLeftRight size={18} />Compare</button>} />
    );
  }
  return (
  <div className="srow flex items-center gap-2.5 px-2.5 py-2 bg-box hover:bg-box-hi rounded-[2px] transition-colors">
    <div className="relative shrink-0">
      <img
        src={userPic ? getMediaUrl(userPic) : `${MEDIA_URL}/UserPic/${user.user}.png`}
        alt={user.user}
        className="srow-av w-7 h-7 rounded-full border border-well object-cover bg-bar"
        onError={e => { e.currentTarget.style.visibility = 'hidden'; }}
      />
      {isRecentlyActive && (
        <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-online border border-box" />
      )}
    </div>
    <div className="flex flex-col min-w-0 flex-1">
      <div className="flex items-center gap-1 min-w-0">
        <a href={`../profile/?u=${user.user}`}
          className="srow-n text-[11px] font-medium text-gold hover:text-gold-hi transition-colors truncate">
          {user.user}
        </a>
        {isMutual && (
          <div className="relative group shrink-0">
            <ArrowLeftRight size={9} className="text-accent" />
            <div className="absolute left-0 bottom-full mb-1.5 z-10 hidden group-hover:block pointer-events-none">
              <div className="text-[11px] font-medium text-ink bg-inset border border-line rounded-[2px] px-1.5 py-[3px] whitespace-nowrap shadow-lg">
                Mutual follow
              </div>
            </div>
          </div>
        )}
      </div>
      {(() => {
        const richPresence = cachedProfile?.richPresenceMsg;
        const hasRichPresence = richPresence && richPresence !== 'Idle' && richPresence !== 'Unknown';
        if (lastPlayed) {
          const { baseTitle, subsetName, isSubset, tags } = parseTitle(lastPlayed.gameTitle);
          return (
            <div className="flex flex-col mt-[2px]">
              <a href={`../game/?id=${lastPlayed.gameId}`}
                className="block w-fit max-w-full hover:opacity-75 transition-opacity"
                onClick={e => e.stopPropagation()}>
                <div className="flex items-center gap-1 min-w-0">
                  {lastPlayed.gameIcon && (
                    <img src={getMediaUrl(lastPlayed.gameIcon)} alt=""
                      className="w-3 h-3 rounded-[1px] shrink-0 object-cover bg-bar" />
                  )}
                  <span className="text-[11px] text-accent truncate min-w-0">{baseTitle}</span>
                  <span className="text-ink-4 mx-0.5 shrink-0">·</span>
                  <span className="text-[11px] text-ink-3 shrink-0">{timeAgo(lastPlayed.lastPlayedTs)}</span>
                </div>
                {(isSubset || tags.length > 0) && (
                  <div className="flex items-center gap-1 mt-[1px]">
                    {isSubset && <><span className="subset-tag">Subset</span>{subsetName && <span className="text-[11px] text-gold-dim shrink-0">{subsetName}</span>}</>}
                    {tags.length > 0 && renderTildeTags(tags)}
                  </div>
                )}
              </a>
              {hasRichPresence && (
                <span className="text-[11px] text-ink-3 truncate">{richPresence}</span>
              )}
            </div>
          );
        }
        if (rawLastPlayed?.lastPlayedTs) {
          return (
            <span className="text-[11px] text-ink-3 mt-[2px]">Last active {timeAgo(rawLastPlayed.lastPlayedTs)}</span>
          );
        }
        return null;
      })()}
    </div>
    {displayPoints != null && (
      <span className={`text-[11px] shrink-0 ${isSoftcore ? 'text-ink-2' : 'text-gold'}`}>
        {displayPoints.toLocaleString()} pts
      </span>
    )}
    <button type="button" onClick={() => onCompare(user.user)} className="fchip shrink-0" style={{ height: 26, padding: '0 9px' }}>
      <ArrowLeftRight size={12} /> Compare
    </button>
  </div>
  );
};

// subTab / hideTabs: on phones the page's tab bar (Activity · Following · Followers) picks the list
const SocialTab = ({ socialData, socialError, onRetry, onCompare, profileMap = new Map(), subTab: subTabProp, hideTabs = false, sync }) => {
  const [sortBy, setSortBy] = useState('az');
  const [ownTab, setSubTab] = useState('following');
  const subTab = subTabProp ?? ownTab;

  const sortUsers = (users) => {
    const s = [...users];
    if (sortBy === 'points') s.sort((a, b) => (b.points ?? 0) - (a.points ?? 0));
    else s.sort((a, b) => a.user.localeCompare(b.user));
    return s;
  };

  if (socialError) {
    return (
      <ErrorState as="h2" title="Your people didn't load" error={socialError} onRetry={onRetry} />
    );
  }

  const followingTotal = socialData?.following?.total ?? 0;
  const followerTotal  = socialData?.followers?.total ?? 0;

  const subTabs = [
    { id: 'following', label: 'Following', count: followingTotal },
    { id: 'followers', label: 'Followers', count: followerTotal },
  ];

  if (!socialData && PREVIEW) return <PvWait head n={7} />;
  if (!socialData) {
    return (
      <div className="flex flex-col gap-4">
        <div className="frow">
          {!hideTabs && subTabs.map(({ id, label }) => (
            <button type="button" key={id} onClick={() => setSubTab(id)} aria-pressed={subTab === id} className={`fchip ${subTab === id ? 'on' : ''}`}>{label}</button>
          ))}
        </div>
        <div className="flex flex-col gap-[2px]">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="flex items-center gap-2.5 px-2.5 py-2 mb-[2px] bg-box rounded-[2px]">
              <div className="shimmer w-7 h-7 rounded-full shrink-0" />
              <div className="shimmer h-2.5 w-32 rounded flex-1" />
              <div className="shimmer h-2 w-12 rounded shrink-0" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const followingUsers = socialData.following?.results || [];
  const followerUsers  = socialData.followers?.results || [];

  const active = subTab === 'following'
    ? { users: followingUsers, total: followingTotal, isMutual: u => u.isFollowingMe }
    : { users: followerUsers,  total: followerTotal,  isMutual: u => u.amIFollowing };
  if (PREVIEW) {
    const both = active.users.filter(active.isMutual).length;
    return <>
      <PvHead n={active.total} a={subTab === 'following' ? 'people you follow' : active.total === 1 ? 'follower' : 'followers'} b={subTab === 'following' ? `${both} follow you back` : `you follow ${both} of them`} />
      {sync}
      <div className="pv-tools">
        {!hideTabs && <div className="pv-sw" role="group" aria-label="Who">{subTabs.map(t => <button key={t.id} type="button" className={subTab === t.id ? 'on' : ''} aria-pressed={subTab === t.id} onClick={() => setSubTab(t.id)}>{t.label}</button>)}</div>}
        <span className="fselect-w !max-w-none flex-1"><select value={sortBy} onChange={e => setSortBy(e.target.value)} className="fselect" aria-label="Sort"><option value="az">By name</option><option value="points">Most points first</option></select></span>
      </div>
      {active.users.length === 0 ? <PvNone title={subTab === 'following' ? 'You don’t follow anyone yet' : 'No followers yet'}>People are followed on RetroAchievements.</PvNone>
        : sortUsers(active.users).map(u => <SocialUserRow key={u.user} user={u} isMutual={active.isMutual(u)} mutualText={subTab === 'following' ? 'follows you' : 'you follow them'} onCompare={onCompare} cachedProfile={profileMap.get(u.user)} />)}
    </>;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-x-1.5 gap-y-2 flex-wrap">
        {!hideTabs && subTabs.map(({ id, label, count }) => (
          <button type="button" key={id} onClick={() => setSubTab(id)} aria-pressed={subTab === id} className={`fchip ${subTab === id ? 'on' : ''}`}>
            {label}<span className="n num">{count}</span>
          </button>
        ))}
        {/* Sort is one unit: on the right, or on its own line when the row is too narrow for it */}
        <span className={`flex items-center gap-1.5 ${hideTabs ? '' : 'ml-auto'}`}>
          <span className="text-[11px] text-ink-3">Sort</span>
          {[['az', 'A–Z'], ['points', 'Points']].map(([v, label]) => (
            <button type="button" key={v} onClick={() => setSortBy(v)} aria-pressed={sortBy === v} className={`fchip ${sortBy === v ? 'on' : ''}`}>{label}</button>
          ))}
        </span>
      </div>
      {active.users.length === 0 ? (
        <div className="text-[11px] text-ink-3 py-3">None yet.</div>
      ) : (
        <div className="flex flex-col gap-[2px]">
          {sortUsers(active.users).map(u => <SocialUserRow key={u.user} user={u} isMutual={active.isMutual(u)} onCompare={onCompare} cachedProfile={profileMap.get(u.user)} />)}
        </div>
      )}
    </div>
  );
};

// ── The friends' unlocks: who's been active (tap one to narrow), then days → posts ──────────────────
const FriendsFeed = ({ friendsActivity, status, onRetry, failedFriends, profileMap, sync }) => {
  const [visibleSessionCount, setVisibleSessionCount] = useState(100);
  // Each friend's unlocks in one game, split where more than an hour passes between two: a run
  const runs = useMemo(() => {
    const out = [];
    Object.entries(friendsActivity).forEach(([username, achs]) => {
      const byGame = {};
      achs.forEach(a => { (byGame[a.gameId] ??= { gameId: a.gameId, gameTitle: a.gameTitle, gameIcon: a.gameIcon, consoleName: a.consoleName, achs: [] }).achs.push(a); });
      Object.values(byGame).forEach(g => {
        const sorted = [...g.achs].sort((a, b) => a.date.localeCompare(b.date));
        let start = 0;
        for (let i = 1; i <= sorted.length; i++) {
          if (i === sorted.length || new Date(sorted[i].date) - new Date(sorted[i - 1].date) > 3600000) {
            const slice = sorted.slice(start, i);
            out.push({ username, gameId: g.gameId, gameTitle: g.gameTitle, gameIcon: g.gameIcon, consoleName: g.consoleName,
              achievements: [...slice].reverse(), latestDate: slice[slice.length - 1].date });
            start = i;
          }
        }
      });
    });
    return out.sort((a, b) => b.latestDate.localeCompare(a.latestDate));
  }, [friendsActivity]);

  const [friendSel, setFriendSel] = useState(null);
  const party = useMemo(() => {
    const m = new Map();
    runs.forEach(run => {
      const f = m.get(run.username) ?? { username: run.username, n: 0, last: run.latestDate };
      f.n += run.achievements.length;
      if (run.latestDate > f.last) f.last = run.latestDate;
      m.set(run.username, f);
    });
    return [...m.values()].sort((a, b) => b.last.localeCompare(a.last));
  }, [runs]);
  const shownRuns = useMemo(() => runs.filter(r => !friendSel || r.username === friendSel), [runs, friendSel]);
  const days = useMemo(() => {
    const byDay = new Map();
    shownRuns.slice(0, visibleSessionCount).forEach(run => {
      const day = toLocalDay(run.latestDate);
      if (!byDay.has(day)) byDay.set(day, []);
      const posts = byDay.get(day);
      const last = posts[posts.length - 1];
      if (last && last.username === run.username) last.runs.push(run);
      else posts.push({ username: run.username, runs: [run] });
    });
    return [...byDay.entries()].sort(([a], [b]) => b.localeCompare(a));
  }, [shownRuns, visibleSessionCount]);
  const userPic = u => profileMap.get(u)?.userPic ? getMediaUrl(profileMap.get(u).userPic) : `${MEDIA_URL}/UserPic/${u}.png`;

  // One unlock row: badge, name in gold when hardcore, type mark, time, points and RetroRatio
  const unlockRow = ach => {
    const ratio = ach.trueRatio && ach.points ? ach.trueRatio / ach.points : null;
    const typeIcon = ach.type === 'progression' ? <Trophy size={11} className="text-gold shrink-0"><title>Progression: required to complete the game</title></Trophy>
      : ach.type === 'win_condition' ? <Crown size={11} className="text-hc shrink-0"><title>Win condition: triggers game completion</title></Crown>
      : ach.type === 'missable' ? <AlertTriangle size={11} className="text-warn shrink-0"><title>Missable</title></AlertTriangle> : null;
    return (
      <UnlockRow key={`${ach.achievementId}-${ach.date}`}
        href={`../achievement/?id=${ach.achievementId}`}
        icon={`${MEDIA_URL}/Badge/${ach.badgeName}.png`}
        title={ach.title} titleStyle={{ color: ach.hardcoreMode ? 'var(--gold)' : 'var(--ink)' }}
        marks={typeIcon}
        desc={ach.description}
        time={<span className="num">{fmtClock(ach.date)}</span>}
        value={<em className="num">
          <span className="text-gold">{ach.points} pts</span>
          {ratio > 0 && <span style={{ color: ratio >= 30 ? 'var(--hc)' : ratio >= 20 ? 'var(--gold)' : ratio >= 10 ? 'var(--accent)' : 'var(--ink-2)' }}> ×{ratio.toFixed(1)}</span>}
        </em>} />
    );
  };
  const runTitle = gameTitle => ({ p: parseTitle(gameTitle) });
  const any = Object.keys(friendsActivity).length > 0;
  const today = runs.filter(r => toLocalDay(r.latestDate) === toLocalDay(new Date().toISOString()));
  const todayN = today.reduce((t, r) => t + r.achievements.length, 0), todayWho = new Set(today.map(r => r.username)).size;

  return (
    <div className={PREVIEW ? 'tl-tabs' : 'flex flex-col gap-4 tl-tabs'}>
      {PREVIEW && (any || status === 'done') && <PvHead n={todayN} a={todayN === 1 ? 'unlock today' : 'unlocks today'} b={todayWho ? `by ${todayWho} ${todayWho === 1 ? 'friend' : 'friends'}` : party.length ? `${party.length} friends in 30 days` : null} />}
      {PREVIEW && sync}
      {status === 'error' && (
        <div className="flex items-center justify-between gap-3 bg-box border border-line rounded-[3px] px-3 py-2.5">
          <span className="flex items-center gap-2 text-[12px] text-ink-2"><AlertCircle size={14} className="text-hc" /> Friends activity didn't load.</span>
          <button type="button" onClick={onRetry} className="fchip">Try again</button>
        </div>
      )}
      {status === 'done' && !any && (PREVIEW ? <PvNone title="You don’t follow anyone yet">Follow people on RetroAchievements and what they unlock shows up here.</PvNone> :
        <div className="flex flex-col items-center justify-center py-12 gap-2 border border-line rounded-[3px] bg-box">
          <Users size={22} className="text-ink-3" />
          <div className="text-[12px] text-ink-3">You're not following anyone yet</div>
        </div>
      )}
      {(status === 'idle' || status === 'loading') && !any && (PREVIEW ? <PvWait head n={6} /> : <FriendsSkeleton />)}
      {any && (<>
        {party.length > 0 && (
          <div className="fstrip" role="group" aria-label="Show one friend">
            <button type="button" onClick={() => setFriendSel(null)} aria-pressed={!friendSel} className={`fpal all ${!friendSel ? 'on' : ''}`}>
              <span className="fpal-av"><Users size={16} /></span>
              <span className="fpal-name">Everyone</span>
              <b>{party.length}</b>
            </button>
            {party.map(f => (
              <button type="button" key={f.username} onClick={() => setFriendSel(u => u === f.username ? null : f.username)}
                aria-pressed={friendSel === f.username} className={`fpal ${friendSel === f.username ? 'on' : ''}`} title={`${f.username} · ${f.n} unlocks`}
                style={{ '--fc': friendColor(f.username) }}>
                <span className="fpal-av"><img src={userPic(f.username)} alt="" loading="lazy" /></span>
                <span className="fpal-name">{f.username}</span>
                <b>+{f.n}</b>
              </button>
            ))}
          </div>
        )}
        {failedFriends.length > 0 && (
          <p className={PREVIEW ? 'pv-note flex gap-2' : 'flex items-start gap-2 text-[11.5px] text-ink-3 -mt-2'}>
            <AlertCircle size={13} className="text-gold shrink-0 mt-[2px]" />
            <span>No activity came back for <span className="text-ink-2">{failedFriends.join(', ')}</span>.</span>
          </p>
        )}
        {friendSel && (PREVIEW ? <a href={`../profile/?u=${friendSel}`} className="pv-moreb pv-who">{friendSel}’s profile<ChevronRight size={18} /></a> :
          <div className="flex items-center gap-2 -mt-1 anim-fade">
            <span className="text-[12px] text-ink-2 truncate">{friendSel}'s unlocks</span>
            <a href={`../profile/?u=${friendSel}`} className="ml-auto text-[11.5px] text-accent hover:text-ink shrink-0">Profile ›</a>
          </div>
        )}
        {days.length === 0 ? PREVIEW ? <PvNone title="Nothing in the last 30 days" /> : (
          <div className="text-ink-2 text-[11px] py-4 italic text-center">No unlocks from friends in the last 30 days.</div>
        ) : (
          <div key={friendSel ?? 'all'} className={PREVIEW ? '' : 'flex flex-col gap-3'}>
            {days.map(([day, posts]) => {
              const n = posts.reduce((t, p) => t + p.runs.reduce((u, r) => u + r.achievements.length, 0), 0);
              const people = new Set(posts.map(p => p.username)).size;
              return (
                <section key={day}>
                  <DayHead day={day}>
                    <b className="num">{n}</b> unlock{n !== 1 ? 's' : ''}{!friendSel && <>{PREVIEW ? ', ' : ' · '}<b className="num">{people}</b> friend{people !== 1 ? 's' : ''}</>}
                  </DayHead>
                  <div className={PREVIEW ? '' : 'fposts'}>
                    {posts.map(post => PREVIEW ? <PvPost key={`${post.username}-${post.runs[0].latestDate}`} post={post} pic={userPic(post.username)} /> : (
                      <FriendPost key={`${post.username}-${post.runs[0].latestDate}`} post={post} pic={userPic(post.username)} unlockRow={unlockRow} runTitle={runTitle} />
                    ))}
                  </div>
                </section>
              );
            })}
            {shownRuns.length > visibleSessionCount && (
              <button type="button" onClick={() => setVisibleSessionCount(c => c + 100)} className={PREVIEW ? 'pv-moreb' : 'smore'}>Show more days</button>
            )}
          </div>
        )}
      </>)}
    </div>
  );
};

// Sync state beside a heading: progress while loading, else the sync time and the controls
const SyncBar = ({ busy, progress, ts, children }) => (
  <div className="ml-auto flex items-center gap-1.5 text-[11px] text-ink-3 min-w-0">
    {busy ? (
      <span className="flex items-center gap-1.5 text-accent">
        <Loader2 size={12} className="animate-spin" />
        {progress ? <span className="num">{progress.done}/{progress.total}</span> : 'Loading'}
      </span>
    ) : (<>
      {ts && <span className="truncate mr-1">Synced {timeAgo(ts)}</span>}
      {children}
    </>)}
  </div>
);

// Preview build: the same as one row. While loading, a line along its foot shows how far it is; what says what is being loaded
const PvSync = ({ busy, progress, ts, what, children }) => (
  <div className="pv-syn">
    <span>{busy ? <><Loader2 size={14} className="animate-spin" />{progress ? `Loading ${progress.done} of ${progress.total} ${what}` : `Loading ${what}`}</> : ts ? `Synced ${timeAgo(ts)}` : ''}</span>
    {!busy && children}
    {busy && <u aria-hidden="true"><i style={{ width: `${progress?.total ? progress.done / progress.total * 100 : 0}%` }} /></u>}
  </div>
);

const Heading = ({ title, icon, children }) => (
  <div className="flex items-center gap-2 border-b border-line pb-1.5 mb-3 min-h-[30px]">
    <span className="sec-mark" />
    <span className="sec-t flex items-center gap-2 min-w-0">{icon}<span className="truncate">{title}</span></span>
    {children}
  </div>
);

const MD = '(min-width: 768px)';
const useWide = () => {
  const [wide, setWide] = useState(() => window.matchMedia(MD).matches);
  useEffect(() => {
    const m = window.matchMedia(MD), on = e => setWide(e.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return wide;
};

const VIEWS = ['activity', 'following', 'followers'];

function SocialApp() {
  const creds = getCredentials();
  const wide = useWide();
  const [view, setViewState] = useState(() => {
    const v = new URLSearchParams(window.location.search).get('view');
    return VIEWS.includes(v) ? v : 'activity';   // old links said ?view=unlocks: that's Activity
  });
  const tabBarRef = useRef(null), swipeRef = useRef(null);
  const setView = v => {
    setViewState(v);
    scrollToTabs(tabBarRef);
    const url = new URL(window.location);
    if (v === 'activity') url.searchParams.delete('view'); else url.searchParams.set('view', v);
    window.history.replaceState({}, '', url);
  };
  // A swiped-in tab has just slid into place: it skips the fade a tapped tab gets
  const [swiped, setSwiped] = useSwipeTabs(swipeRef, VIEWS, view, setView);
  const pickTab = v => { setSwiped(null); setView(v); };

  // People: following / followers (cached a day), their profiles (cached an hour) for pictures and last played
  const [socialData, setSocialData] = useState(null);
  const [socialError, setSocialError] = useState(null);
  const [socialTs, setSocialTs] = useState(null);
  const [socialRefreshing, setSocialRefreshing] = useState(false);
  const [profileMap, setProfileMap] = useState(new Map());
  const [profilesProgress, setProfilesProgress] = useState(null);
  const profilesFetchingRef = useRef(false);

  const startProfilesFetch = async (data, { force = false } = {}) => {
    if (profilesFetchingRef.current) return;
    const allUsers = [...new Set([...(data.following?.results || []), ...(data.followers?.results || [])].map(u => u.user))];
    if (!allUsers.length) return;
    if (!force) {
      const lastSynced = await getSocialProfilesSyncTs(creds.username);
      if (lastSynced && Date.now() - lastSynced < PROFILE_SYNC_TTL) return;
    }
    profilesFetchingRef.current = true;
    setProfilesProgress({ done: 0, total: allUsers.length });
    fetchAndCacheSocialProfiles(creds.username, creds.apiKey, allUsers, {
      onProfile: (user, record) => {
        setProfileMap(prev => new Map(prev).set(user, record));
        setProfilesProgress(prev => prev ? { ...prev, done: prev.done + 1 } : null);
      },
    }).then(() => setSocialProfilesSyncTs(creds.username))
      .finally(() => { profilesFetchingRef.current = false; setProfilesProgress(null); });
  };
  const applySocial = (data, ts, opts) => {
    setSocialData(data);
    setSocialTs(ts);
    const allUsers = [...new Set([...(data.following?.results || []), ...(data.followers?.results || [])].map(u => u.user))];
    if (allUsers.length) getSocialProfileMap(allUsers).then(m => setProfileMap(prev => prev.size ? prev : m));
    startProfilesFetch(data, opts);
  };
  const refreshSocial = async () => {
    setSocialRefreshing(true);
    try {
      const data = await fetchSocial(creds.username, creds.apiKey, true);
      const rec = await getSocialData(creds.username);
      applySocial(data, rec?.ts ?? Date.now(), { force: true });
    } catch (err) {
      if (err.message === 'AUTH_ERROR') handleAuthError();
    } finally {
      setSocialRefreshing(false);
    }
  };

  useEffect(() => {
    if (!creds) { handleAuthError(); return; }
    if (socialData !== null || socialError) return;
    (async () => {
      const SOCIAL_TTL = 24 * 60 * 60 * 1000;
      const cached = await getSocialData(creds.username);
      if (cached) {
        applySocial({ following: cached.following, followers: cached.followers }, cached.ts);
        if (Date.now() - cached.ts < SOCIAL_TTL) return;
      }
      setSocialRefreshing(true);
      fetchSocial(creds.username, creds.apiKey, true)
        .then(data => { applySocial(data, Date.now()); setSocialError(null); })
        .catch(err => {
          if (err.message === 'AUTH_ERROR') handleAuthError();
          else if (!cached) setSocialError(err);
        })
        .finally(() => setSocialRefreshing(false));
    })();
  }, [socialError]);

  // Friends' unlocks (last 30 days, one friend at a time, cached per friend), once the following list is in
  const [status, setStatus] = useState('idle');   // 'idle' | 'loading' | 'updating' | 'done' | 'error'
  const [friendsActivity, setFriendsActivity] = useState({});
  const [fetchProgress, setFetchProgress] = useState(null);
  const [failedFriends, setFailedFriends] = useState([]);
  const [activityTs, setActivityTs] = useState(null);
  const fetchingRef = useRef(false);
  useEffect(() => {
    if (!creds || !socialData || (status !== 'idle' && status !== 'updating') || fetchingRef.current) return;
    const { username: u, apiKey: k } = creds;
    fetchingRef.current = true;
    (async () => {
      try {
        const followingList = socialData.following?.results ?? [];
        if (followingList.length === 0) { setStatus('done'); return; }
        const cached = await allFriendsCached(followingList);
        setStatus(cached ? 'updating' : 'loading');
        await fetchFriendsActivity(u, k, followingList, {
          onProgress: (done, total) => setFetchProgress({ done, total }),
          onUser: (friendUser, achievements) => setFriendsActivity(prev => ({ ...prev, [friendUser]: achievements })),
          onError: friendUser => setFailedFriends(prev => [...prev, friendUser]),
        });
        setStatus('done');
        setActivityTs(Date.now());
      } catch (e) {
        if (e.message === 'AUTH_ERROR') { handleAuthError(); return; }
        setStatus('error');
      } finally {
        fetchingRef.current = false;
      }
    })();
  }, [socialData, status]);
  const refreshFriends = async () => {
    const list = socialData?.following?.results ?? [];
    await Promise.all(list.map(({ user }) => staleFriendActivity(user)));
    setFailedFriends([]); setFetchProgress(null); setStatus('updating');
  };
  const resetFriends = async () => {
    await clearAllFriendActivity();
    setFriendsActivity({}); setFetchProgress(null); setFailedFriends([]); setActivityTs(null); setStatus('idle');
  };

  // Compare: both players' progress, fetched when it opens
  const [compare, setCompare] = useState(null);   // { user, mine, theirs, loading, error }
  const openCompare = async (other) => {
    setCompare({ user: other, mine: null, theirs: null, loading: true, error: null });
    try {
      const [mine, theirs] = await Promise.all([
        getUserCompletionProgress(creds.username, creds.apiKey),
        getUserCompletionProgress(creds.username, creds.apiKey, { u: other }),
      ]);
      setCompare(c => c && c.user === other ? { ...c, mine, theirs, loading: false } : c);
    } catch (err) {
      if (err.message === 'AUTH_ERROR') { handleAuthError(); return; }
      setCompare(c => c && c.user === other ? { ...c, loading: false, error: err } : c);
    }
  };

  if (!creds) return null;
  const feedBusy = status === 'loading' || status === 'updating';
  const pvBtn = (label, Icon, onClick) => <button type="button" onClick={onClick} title={label} aria-label={label}><Icon size={16} /></button>;
  const feedSync = PREVIEW ? (
    <PvSync busy={feedBusy} progress={fetchProgress} ts={activityTs} what="friends">
      {status === 'done' && <>{pvBtn('Refresh friends activity', RefreshCw, refreshFriends)}{pvBtn('Reset friends activity', RotateCcw, resetFriends)}</>}
    </PvSync>
  ) : (
    <SyncBar busy={feedBusy} progress={fetchProgress} ts={activityTs}>
      {status === 'done' && <>
        <button type="button" onClick={refreshFriends} className="fchip" title="Fetch new unlocks" aria-label="Refresh friends activity"><RefreshCw size={12} /></button>
        <button type="button" onClick={resetFriends} className="fchip" title="Clear the saved friends activity and fetch it all again" aria-label="Reset friends activity"><RotateCcw size={12} /></button>
      </>}
    </SyncBar>
  );
  const peopleSync = PREVIEW ? <PvSync busy={socialRefreshing || !!profilesProgress} progress={profilesProgress} ts={socialTs} what="profiles">{pvBtn('Refresh people', RefreshCw, refreshSocial)}</PvSync> : (
    <SyncBar busy={socialRefreshing || !!profilesProgress} progress={profilesProgress} ts={socialTs}>
      <button type="button" onClick={refreshSocial} className="fchip" title="Fetch who you follow and who follows you" aria-label="Refresh people"><RefreshCw size={12} /></button>
    </SyncBar>
  );
  const noPeople = socialError && !socialData;   // without the following list there is no feed to fetch either
  const feed = noPeople ? <ErrorState as="h2" title="The people you follow didn't load" error={socialError} onRetry={() => setSocialError(null)} />
    : <FriendsFeed friendsActivity={friendsActivity} status={status} onRetry={() => setStatus('idle')} failedFriends={failedFriends} profileMap={profileMap} sync={feedSync} />;
  const people = (props = {}) => <SocialTab socialData={socialData} socialError={socialError} onRetry={() => setSocialError(null)} onCompare={openCompare} profileMap={profileMap} sync={peopleSync} {...props} />;
  const counts = { following: socialData?.following?.total, followers: socialData?.followers?.total };
  const tabs = [
    { id: 'activity', label: 'Activity', icon: <Activity size={15} /> },
    { id: 'following', label: 'Following', icon: <UserCheck size={15} />, count: counts.following },
    { id: 'followers', label: 'Followers', icon: <UserPlus size={15} />, count: counts.followers },
  ];
  // The page header, the same on both sizes: what this page is, its counts, and the sync state of what's showing
  // (phone: the open tab's; desktop: the activity's, the people rail has its own)
  const header = PREVIEW ? <h1 className="sr-only">Social</h1> : (
    <header className="cn-title soc-head">
      <span className="cn-icon" style={{ width: 44, height: 44 }}><Users size={20} color="var(--accent)" /></span>
      <div className="min-w-0 flex-1">
        <h1 className="truncate">Social</h1>
        <span className="cn-st">
          {socialData ? <><b className="num">{counts.following ?? 0}</b> following<span className="text-ink-4">·</span><b className="num">{counts.followers ?? 0}</b> followers</> : <span className="shimmer inline-block w-32 h-[9px] rounded" />}
        </span>
      </div>
    </header>
  );

  return (
    <div className="min-h-screen bg-page flex flex-col">
      <Topbar crumbs={[{ label: 'Cheevodex', href: '../profile/' }, { label: 'Social' }]} />
      <main className="soc flex-1 max-w-6xl mx-auto w-full px-4 md:px-8 pt-8 pb-16 md:pt-5 md:pb-8">
        {wide && PREVIEW ? <>
          {header}
          <div className="pv-full pv-soc">
            <section>{feed}</section>
            <aside>{!noPeople && people()}</aside>
          </div>
        </> : wide ? (<>
          <div className={PREVIEW ? 'mb-4' : 'mb-5'}>{header}</div>
          <div className="grid grid-cols-[minmax(0,1fr)_400px] gap-8 items-start">
            <section className="min-w-0">
              <Heading title="Activity" icon={<Activity size={15} className="text-accent shrink-0" />}>{feedSync}</Heading>
              {feed}
            </section>
            <aside className="min-w-0 sticky top-[42px]">
              <Heading title="People" icon={<Users size={15} className="text-accent shrink-0" />}>{peopleSync}</Heading>
              {!noPeople && people()}
            </aside>
          </div>
        </>) : (
          <>
            {header}
            <div className="ptabs-anchor" />
            <TabBar barRef={tabBarRef} className={`-mx-4 ${PREVIEW ? '' : 'mt-3 mb-3'} px-2`} tabs={tabs} active={view} onChange={pickTab} />
            {!PREVIEW && <div className="soc-sync">{view === 'activity' ? feedSync : peopleSync}</div>}
            <div ref={swipeRef}>
              <div key={view} className={`${swiped ? '' : 'anim-fade'} ${PREVIEW ? 'pv-full' : ''}`}>
                {view === 'activity' ? feed : people({ subTab: view, hideTabs: true })}
              </div>
            </div>
          </>
        )}
      </main>
      <Footer label="Cheevodex · Social" raHref={`https://retroachievements.org/user/${creds.username}`} />
      {compare && (
        <CompareModal onRetry={() => openCompare(compare.user)} otherUser={compare.user} myGames={compare.mine} compareData={compare.theirs}
          loading={compare.loading} error={compare.error} onClose={() => setCompare(null)} profileMap={profileMap} />
      )}
    </div>
  );
}

createRoot(document.getElementById('root')).render(<SocialApp />);
