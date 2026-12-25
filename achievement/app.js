import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { Trophy, Crown, AlertTriangle, Lock, Flame, Feather, Gamepad2, Star, TrendingUp, User, Calendar, ExternalLink, Loader, Users, MessageSquare, History, ChevronLeft, ChevronRight } from 'lucide-react';
import { MEDIA_URL, SITE_URL } from '../profile/utils/constants.js';
import { parseTitle, formatDate, formatTimeAgo, getMediaUrl } from '../profile/utils/helpers.js';
import { getCredentials, clearCredentials, getAchievementUnlocks, getGameInfoAndUserProgress, getComments } from '../profile/utils/ra-api.js';
import { Topbar, Footer, ErrorState, BackLink } from '../assets/ui.js';
import { TabBar } from '../assets/tabs.js';
import { ArtBg } from '../assets/sheet.js';
import { PREVIEW, PvMarks, PvHero, PvSkeleton, PvRow, PvComments, PvWait, PvNone } from '../assets/preview.js';

// ── Constants ─────────────────────────────────────────────────────────────────

const TYPE_CONFIG = {
  progression:   { label: 'Progression',  Icon: Trophy,        color: 'var(--gold)' },
  win_condition: { label: 'Win Condition', Icon: Crown,         color: 'var(--hc)' },
  missable:      { label: 'Missable',      Icon: AlertTriangle, color: 'var(--warn)' },
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function handleAuthError() {
  clearCredentials();
  window.location.replace('../');
}

// ── Preview build: the badge over the game's screen, how it ranks in its set, its neighbours ────

const pvOrdinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');

function PvBadge({ src, art, title, userAch, known, back, gameHref, game, children }) {
  const hc = !!userAch?.dateEarnedHardcore, got = !!userAch?.dateEarned;
  return (
    <div className="pv-left">
      <PvHero art={[art]} icon={src} lk={known && !got} title={title} top={<BackLink href={back} />} sub={game && <a href={gameHref}><PvMarks g={game} />{[game.baseTitle, game.isSubset && game.subsetName].filter(Boolean).join(', ')}</a>} />
      {known && <div className={`pv-stat ${hc ? 'hc' : got ? 'sc' : ''}`}>
        {got ? <>Unlocked{hc ? '' : ' in softcore'}<span>{formatDate(userAch.dateEarned)}</span></> : 'Not unlocked yet'}
      </div>}
      {children}
    </div>
  );
}

function PvRank({ set, achId, data }) {
  const players = data.totalPlayers;
  const byRate = [...set].sort((a, b) => b.numAwarded - a.numAwarded || a.id - b.id);
  const i = byRate.findIndex(a => String(a.id) === String(achId));
  const max = byRate[0]?.numAwarded || 0;
  const hc = data.unlocksHardcoreCount;
  return <>
    {i >= 0 && max > 0 && set.length > 2 && set.length <= 120 && (
      <div className="pv-sky" aria-hidden="true">
        {byRate.map((a, n) => <i key={a.id} className={`${a.dateEarned ? 'e' : ''} ${n === i ? 'on' : ''}`} style={{ '--v': `${Math.max(3, a.numAwarded / max * 100)}%` }} />)}
      </div>
    )}
    <p className="pv-cap">
      {players > 0 ? <>{Math.min(100, Math.round(data.unlocksCount / players * 100))}% of players have it. </> : null}
      {i >= 0 && set.length > 2 && <span>{byRate.length - i === 1 ? 'The rarest' : `${pvOrdinal(byRate.length - i)} rarest`} of {byRate.length}. </span>}
      <span>{data.unlocksCount.toLocaleString()} of {players.toLocaleString()} players, {hc.toLocaleString()} in hardcore.</span>
    </p>
  </>;
}

const picOf = p => p.userPic ? getMediaUrl(p.userPic) : `${MEDIA_URL}/UserPic/${p.user}.png`;

// ── Main app ──────────────────────────────────────────────────────────────────

function AchievementApp() {
  const params = new URLSearchParams(window.location.search);
  const achId  = params.get('id');

  const VALID_TABS = ['unlocks', 'comments', 'changelog'];
  const initialTab = VALID_TABS.includes(params.get('tab')) ? params.get('tab') : 'unlocks';

  const [achData, setAchData]         = useState(null);
  const [userGame, setUserGame]       = useState(null);
  const [unlocks, setUnlocks]         = useState([]);
  const [loading, setLoading]         = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError]             = useState(null);

  const [activeTab, setActiveTab]           = useState(initialTab);

  function switchTab(id) {
    setActiveTab(id);
    const sp = new URLSearchParams(window.location.search);
    sp.set('tab', id);
    history.replaceState(null, '', '?' + sp.toString());
  }
  const [comments, setComments]             = useState(null);
  const [commentsError, setCommentsError]   = useState(null);
  const [commentsTotal, setCommentsTotal]   = useState(0);
  const [commentsOffset, setCommentsOffset] = useState(0);
  const [loadingMoreComments, setLoadingMoreComments] = useState(false);

  const creds = getCredentials();

  useEffect(() => {
    if (!creds) { handleAuthError(); return; }
    if (!achId) { setError(new Error('HTTP 404')); setLoading(false); return; }

    (async () => {
      try {
        const data = await getAchievementUnlocks(creds.username, creds.apiKey, { a: achId, c: 50 });
        setAchData(data);
        setUnlocks(data.unlocks);
        document.title = `Cheevodex · ${data.achievement?.title || 'Achievement'}`;

        if (data.game?.id) {
          const gameData = await getGameInfoAndUserProgress(
            creds.username, creds.apiKey,
            { u: creds.username, g: data.game.id }
          ).catch(() => null);
          setUserGame(gameData || false);
        } else {
          setUserGame(false);
        }
      } catch (e) {
        if (e.message === 'AUTH_ERROR') handleAuthError();
        else setError(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [achId]);

  // ── Lazy-load comments when tab opens ────────────────────────────────────────
  useEffect(() => {
    if ((activeTab !== 'comments' && activeTab !== 'changelog') || comments !== null || commentsError || !achId) return;
    if (!creds) { handleAuthError(); return; }
    getComments(creds.username, creds.apiKey, { i: achId, t: 2, c: 25 })
      .then(data => {
        setComments(data.results);
        setCommentsTotal(data.total);
        setCommentsOffset(25);
      })
      .catch(err => {
        if (err.message === 'AUTH_ERROR') handleAuthError();
        else setCommentsError(err);
      });
  }, [activeTab, achId, commentsError]);

  async function loadMoreUnlocks() {
    if (!creds || !achId || loadingMore) return;
    setLoadingMore(true);
    try {
      const more = await getAchievementUnlocks(creds.username, creds.apiKey,
        { a: achId, c: 50, o: unlocks.length });
      setUnlocks(prev => [...prev, ...more.unlocks]);
    } catch {}
    setLoadingMore(false);
  }

  async function loadMoreComments() {
    if (!creds || loadingMoreComments) return;
    setLoadingMoreComments(true);
    try {
      const data = await getComments(creds.username, creds.apiKey,
        { i: achId, t: 2, c: 25, o: commentsOffset });
      setComments(prev => [...prev, ...data.results]);
      setCommentsOffset(o => o + 25);
    } catch {}
    setLoadingMoreComments(false);
  }

  // Derived values
  const userAch = userGame
    ? (userGame.achievements[String(achId)] ||
       Object.values(userGame.achievements).find(a => String(a.id) === String(achId)) ||
       null)
    : null;

  const ach      = achData?.achievement;
  const typeConf = ach?.type ? TYPE_CONFIG[ach.type] : null;
  const ratio    = ach?.trueRatio && ach?.points ? ach.trueRatio / ach.points : null;
  const hcPct    = achData?.totalPlayers > 0
    ? Math.min(100, (achData.unlocksHardcoreCount / achData.totalPlayers) * 100).toFixed(1)
    : null;
  const anyPct   = achData?.totalPlayers > 0
    ? Math.min(100, (achData.unlocksCount / achData.totalPlayers) * 100).toFixed(1)
    : null;
  const hasMoreUnlocks  = achData && unlocks.length < achData.unlocksCount;
  const userComments    = comments ? comments.filter(c => c.user !== 'Server') : [];
  const changelogEntries = comments ? comments.filter(c => c.user === 'Server') : [];
  const gameId      = achData?.game?.id;
  const gameParts   = achData?.game?.title ? parseTitle(achData.game.title) : null;
  const gameName    = gameParts?.baseTitle ?? null;
  const consoleId   = achData?.console?.id   || achData?.achievement?.consoleId || null;
  const consoleName = achData?.console?.title || userGame?.consoleName || null;

  // Where this achievement sits in its set (display order), for "n of N" and previous / next
  const setOrder = userGame?.achievements
    ? Object.values(userGame.achievements).sort((a, b) => (a.displayOrder - b.displayOrder) || (a.id - b.id))
    : [];
  const setPos  = setOrder.findIndex(a => String(a.id) === String(achId));
  const prevAch = setPos > 0 ? setOrder[setPos - 1] : null;
  const nextAch = setPos >= 0 && setPos < setOrder.length - 1 ? setOrder[setPos + 1] : null;

  const badgeSrc = userAch?.badgeName
    ? `${MEDIA_URL}/Badge/${userAch.badgeName}.png`
    : ach?.badgeName
      ? `${MEDIA_URL}/Badge/${ach.badgeName}.png`
      : `${MEDIA_URL}/Badge/00001.png`;

  const heroBg = (() => {
    if (!userGame) return null;
    const isFallback = img => !img || img.includes('000002');
    return (!isFallback(userGame.imageIngame) ? userGame.imageIngame : null)
        || (!isFallback(userGame.imageTitle)  ? userGame.imageTitle  : null)
        || null;
  })();

  // Points, rarity ratio, author, date added, RA link
  const meta = <>
    <span className="text-gold num"><Star size={11} />{ach?.points} pts</span>
    {ratio > 1 && (
      <span className="num" title="RetroPoints ratio: how much rarer than its points" style={{ color: ratio >= 30 ? 'var(--hc)' : ratio >= 20 ? 'var(--gold)' : ratio >= 10 ? 'var(--accent)' : 'var(--ink-2)' }}>
        <TrendingUp size={11} />×{ratio.toFixed(1)}
      </span>
    )}
    {ach?.author && <span><User size={11} />{ach.author}</span>}
    {ach?.dateCreated && <span><Calendar size={11} />{formatDate(ach.dateCreated)}</span>}
    {achId && <a href={`${SITE_URL}/achievement/${achId}`} target="_blank" rel="noreferrer" className="hover:text-accent-hi transition-colors" aria-label="View on RetroAchievements">RA<ExternalLink size={11} /></a>}
  </>;

  // ── Loading ─────────────────────────────────────────────────────────────────

  if (loading && PREVIEW) return (
    <div className="min-h-screen bg-page flex flex-col">
      <Topbar crumbs={[{ label: 'Cheevodex', href: '../profile/' }, { label: null }]} /><PvSkeleton />
    </div>
  );
  if (loading) {
    return (
      <div className="min-h-screen bg-page flex flex-col">
        <Topbar crumbs={[{ label: 'Cheevodex', href: '../profile/' }, { label: null }, { label: null }, { label: null }]} />
        <div className="relative overflow-hidden bg-box border-b border-line">
          <div className="relative max-w-4xl mx-auto px-4 md:px-8 pt-8 pb-4 md:pt-5">
            <div className="shimmer h-4 w-40 rounded mb-4" />
            <div className="flex gap-4 items-start">
              <div className="shimmer w-16 h-16 md:w-28 md:h-28 rounded-[3px] shrink-0" />
              <div className="flex-1 flex flex-col gap-2 pt-1">
                <div className="shimmer h-5 w-3/4 rounded" />
                <div className="shimmer h-3 w-full rounded" />
                <div className="shimmer h-3 w-2/3 rounded" />
                <div className="shimmer h-3 w-1/2 rounded mt-1" />
              </div>
            </div>
          </div>
          <div className="border-t border-well bg-bar/50">
            <div className="max-w-4xl mx-auto px-4 md:px-8 py-3 dledger ach-lines">
              {[0, 1, 2].map(i => <div key={i} className="shimmer h-3.5 rounded-[2px]" />)}
            </div>
          </div>
        </div>
        <div className="flex-1 max-w-4xl mx-auto w-full px-4 md:px-8 py-6">
          <div className="shimmer h-[52px] rounded mb-5" />
          <div className="flex items-center gap-2 mb-4">
            <div className="shimmer h-7 w-32 rounded-sm" />
            <div className="shimmer h-7 w-24 rounded-sm" />
          </div>
          {[0, 1, 2, 3, 4].map(i => (
            <div key={i} className="shimmer h-9 rounded mb-1" />
          ))}
        </div>
        <Footer label="Cheevodex · Achievement" raHref={achId ? `${SITE_URL}/achievement/${achId}` : undefined} />
      </div>
    );
  }

  // ── Error ───────────────────────────────────────────────────────────────────

  if (error) {
    return (
      <div className="min-h-screen bg-page flex flex-col">
        <Topbar crumbs={[{ label: 'Cheevodex', href: '../profile/' }, { label: null }, { label: null }, { label: null }]} />
        <ErrorState title="This achievement didn't load" error={error} href="../profile/" hrefLabel="Your profile" />
        <Footer label="Cheevodex · Achievement" raHref={achId ? `${SITE_URL}/achievement/${achId}` : undefined} />
      </div>
    );
  }

  // ── Page ────────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-page flex flex-col">
      <Topbar crumbs={[
        { label: 'Cheevodex', href: '../profile/' },
        ...(consoleId && consoleName
          ? [{ label: consoleName, href: `../console/?id=${consoleId}` }]
          : consoleName ? [{ label: consoleName }] : [{ label: null }]),
        ...(gameName && gameId
          ? [{ label: gameName, href: `../game/?id=${gameId}` }]
          : [{ label: null }]),
        { label: ach?.title || 'Achievement' },
      ]} />

      <main className={`flex-1 flex flex-col min-w-0 ${PREVIEW ? 'pv-split ach' : ''}`}>
      {PREVIEW && (
        <PvBadge src={badgeSrc} art={heroBg && getMediaUrl(heroBg)} title={ach?.title} userAch={userAch} known={!!userGame} back={gameId ? `../game/?id=${gameId}` : '../profile/'} gameHref={`../game/?id=${gameId}`} game={gameParts}>
          <div className="pv-at">
            <p>{ach?.description}</p>
            <p className="by">
              {typeConf && <span className={ach.type === 'missable' ? 'text-warn' : 'text-ink'}>{ach.type === 'missable' ? 'Missable' : ach.type === 'win_condition' ? 'Beats the game' : 'Part of the story'}. </span>}
              {[ach?.author && `By ${ach.author}`, ach?.dateCreated && `added ${formatDate(ach.dateCreated)}`].filter(Boolean).join(', ')}
              {achId && <a href={`${SITE_URL}/achievement/${achId}`} target="_blank" rel="noreferrer" aria-label="View on RetroAchievements">RA<ExternalLink size={13} /></a>}
            </p>
          </div>
        </PvBadge>
      )}
      {PREVIEW && (
        <div className="min-w-0">
          <div className="pv-nums t two">
            <div><b className="text-gold">{ach?.points}</b><span>{ach?.points === 1 ? 'point' : 'points'}</span></div>
            {ratio > 1 && <div title="RetroPoints ratio: how much rarer than its points"><b>×{ratio.toFixed(1)}</b><span>RetroPoints for each point</span></div>}
          </div>
          {achData && <PvRank set={setOrder} achId={achId} data={achData} />}
          {(prevAch || nextAch) && (
            <nav className="pv-pn" aria-label="In this set">
              {prevAch ? <a href={`?id=${prevAch.id}`} aria-label={`Previous: ${prevAch.title}`}><img src={`${MEDIA_URL}/Badge/${prevAch.badgeName}.png`} alt="" /><span>{prevAch.title}</span></a> : <span />}
              {nextAch && <a href={`?id=${nextAch.id}`} aria-label={`Next: ${nextAch.title}`}><img src={`${MEDIA_URL}/Badge/${nextAch.badgeName}.png`} alt="" /><span>{nextAch.title}</span></a>}
            </nav>
          )}
        </div>
      )}
      {/* ── Hero ── */}
      {!PREVIEW && <div className="phead">
        {heroBg && <ArtBg urls={[getMediaUrl(heroBg)]} variant="art-header" />}
        <div className="gh-in">

          {/* Back (phones), its place in its game's dex, previous / next */}
          <div className="gh-nav">
            <BackLink href={gameId ? `../game/?id=${gameId}` : '../profile/'} />
            {gameId && <span className="dex-no lg art-shadow">No.<b>{gameId}</b>{setPos >= 0 && <> · <b>{setPos + 1}</b>/{setOrder.length}</>}</span>}
            {setPos >= 0 && (
              <span className="ml-auto flex items-center gap-1.5">
                <a href={prevAch ? `?id=${prevAch.id}` : undefined} aria-disabled={!prevAch} aria-label="Previous achievement" title={prevAch ? `Previous: ${prevAch.title}` : 'First in the set'}
                  className={`fchip !h-[32px] !px-2.5 ${prevAch ? '' : 'opacity-40 pointer-events-none'}`}><ChevronLeft size={15} /><span className="hidden md:inline">Prev</span></a>
                <a href={nextAch ? `?id=${nextAch.id}` : undefined} aria-disabled={!nextAch} aria-label="Next achievement" title={nextAch ? `Next: ${nextAch.title}` : 'Last in the set'}
                  className={`fchip !h-[32px] !px-2.5 ${nextAch ? '' : 'opacity-40 pointer-events-none'}`}><span className="hidden md:inline">Next</span><ChevronRight size={15} /></a>
              </span>
            )}
          </div>

          {/* The game it belongs to */}
          {(gameName || consoleName) && (
            <div className="flex items-center gap-x-2.5 min-w-0 art-shadow">
              {gameName && gameId && (
                <a href={`../game/?id=${gameId}`} className="ah-game">
                  {userGame && userGame.imageIcon && <img src={getMediaUrl(userGame.imageIcon)} alt="" />}
                  <span>{gameName}</span>
                </a>
              )}
              {consoleName && (consoleId
                ? <a href={`../console/?id=${consoleId}`} className="gh-con shrink-0 !text-ink-2 hover:!text-ink"><Gamepad2 size={12} />{consoleName}</a>
                : <span className="gh-con shrink-0 !text-ink-2"><Gamepad2 size={12} />{consoleName}</span>)}
            </div>
          )}

          {/* Badge + info */}
          <div className="flex gap-4 items-start">
            <div className={`relative shrink-0 w-16 h-16 md:w-28 md:h-28 rounded-[3px] overflow-hidden bg-black ${userAch?.dateEarned ? 'border-2 border-gold shadow-[0_0_14px_rgb(var(--c-gold)/0.4)]' : 'border border-well'}`}>
              <img
                src={badgeSrc}
                alt={ach?.title}
                className={`w-full h-full object-cover ${!userAch?.dateEarned ? 'grayscale brightness-40' : ''}`}
              />
              {!userAch?.dateEarned && (
                <Lock size={20} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-ink/40" />
              )}
            </div>

            <div className="flex-1 min-w-0 flex flex-col justify-center">
              <div className="flex items-start gap-2 flex-wrap mb-1">
                <h1 className={`text-[18px] md:text-[22px] font-semibold leading-tight ${userAch?.dateEarned ? 'text-gold' : 'text-ink'}`}>
                  {ach?.title}
                </h1>
                {typeConf && <span className="gh-tag mt-[3px]" style={{ '--c': typeConf.color }}><typeConf.Icon size={10} />{typeConf.label}</span>}
              </div>
              <p className="text-[13px] text-ink leading-snug mb-2">{ach?.description}</p>

              <div className="ah-meta">{meta}</div>
            </div>
          </div>
        </div>

        {/* Stats strip */}
        {achData && (
          <div className="relative border-t border-well bg-bar/50">
            <div className="max-w-4xl mx-auto px-4 md:px-8 py-3">
              <div className="dledger ach-lines">
                {[
                  { label: 'Unlocked in hardcore', value: achData.unlocksHardcoreCount, pct: hcPct,  color: 'var(--gold)', Icon: Flame   },
                  { label: 'Unlocked in total',    value: achData.unlocksCount,         pct: anyPct, color: 'var(--ink)', Icon: Feather },
                  { label: 'Players of the game',  value: achData.totalPlayers,         pct: null,   color: 'var(--ink-2)', Icon: Users },
                ].map(st => (
                  <div key={st.label} className="dl-row">
                    <span className="dl-k inline-flex items-center gap-1.5"><st.Icon size={12} style={{ color: st.color }} />{st.label}</span>
                    <span className="dl-dots" />
                    <span className="dl-v" style={{ color: st.color }}>{st.value.toLocaleString()}{st.pct !== null && <small>{st.pct}%</small>}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>}

      {/* ── Content ── */}
      <div className={PREVIEW ? 'pv-fill flex-1 w-full min-w-0' : 'flex-1 max-w-4xl mx-auto w-full px-4 md:px-8 py-6'}>

        {/* Your Status — always visible (the preview says it under the badge) */}
        {!PREVIEW && <div className="mb-5">
          <div className="flex items-center gap-2 mb-2">
            <span className="sec-mark" />
            <span className="sec-t">Your Status</span>
          </div>

          {userGame === null ? (
            <div className="shimmer h-[52px] rounded-[3px]" />
          ) : !userAch || !userAch.dateEarned ? (
            <div className="flex items-center gap-3 p-3 bg-box border border-line rounded-[3px]">
              <Lock size={16} className="text-ink-3 shrink-0" />
              <span className="text-[12px] text-ink-3">Not yet unlocked</span>
            </div>
          ) : (
            <div className={`flex items-center gap-3 p-3 bg-box border rounded-[3px] border-l-[3px] ${
              userAch.dateEarnedHardcore
                ? 'border-line border-l-gold'
                : 'border-line border-l-ink-2'
            }`}>
              <img src={badgeSrc} alt={ach?.title}
                className="w-8 h-8 rounded-[2px] border border-well object-cover shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-[11px] text-ink-3 uppercase tracking-[0.07em] mb-0.5">Unlocked at</div>
                <div className="text-[11px] text-accent font-medium">{formatDate(userAch.dateEarned)}</div>
              </div>
              {userAch.dateEarnedHardcore && (
                <span className="flex items-center gap-1 text-[11px] font-bold px-1.5 py-[2px] rounded-sm shrink-0"
                  style={{ color: 'var(--gold)', background: 'rgb(var(--c-gold) / 0.12)', border: '1px solid rgb(var(--c-gold) / 0.3)' }}>
                  <Flame size={8} /> Hardcore
                </span>
              )}
            </div>
          )}
        </div>}

        {/* ── Tab bar (assets/tabs.js) ── */}
        <TabBar className={PREVIEW ? 'px-1 md:px-4' : '-mx-4 md:-mx-8 px-2 md:px-6 mb-1'} active={activeTab} onChange={switchTab} tabs={[
          { id: 'unlocks',   label: 'Recent Unlocks', icon: <Users size={15} />, count: achData?.unlocksCount != null ? achData.unlocksCount.toLocaleString() : null },
          { id: 'comments',  label: 'Comments',  icon: <MessageSquare size={15} /> },
          { id: 'changelog', label: 'Changelog', icon: <History size={15} /> },
        ]} />

        {/* ── The tabs in the preview build ── */}
        {PREVIEW && activeTab === 'unlocks' && <>
          {unlocks.length === 0 ? <PvNone title="Nobody has it yet">Be the first.</PvNone>
            : unlocks.map((u, i) => <PvRow key={`${u.user}-${i}`} small href={`../profile/?u=${u.user}`} img={picOf(u)} title={u.user} sub={formatTimeAgo(u.dateAwarded, new Date().toISOString())}
              end={<span className={`e ${u.hardcoreMode ? 'text-gold' : ''}`}>{u.hardcoreMode ? 'Hardcore' : 'Softcore'}</span>} />)}
          {hasMoreUnlocks && <button type="button" onClick={loadMoreUnlocks} disabled={loadingMore} className="pv-moreb">{loadingMore ? 'Loading more' : `Show more, ${(achData.unlocksCount - unlocks.length).toLocaleString()} left`}</button>}
        </>}
        {PREVIEW && activeTab !== 'unlocks' && <>
          {commentsError ? <ErrorState as="h2" title="Comments didn't load" error={commentsError} onRetry={() => setCommentsError(null)} />
            : comments === null ? <PvWait small n={6} />
            : activeTab === 'comments' ? (userComments.length === 0 ? <PvNone title="No comments yet">Nobody has written about this one.</PvNone>
              : <PvComments list={userComments.map(c => ({ user: c.user, pic: picOf(c), when: formatTimeAgo(c.submitted), text: c.commentText }))} />)
            : changelogEntries.length === 0 ? <PvNone title="No changes yet">It is as it was first made.</PvNone>
              : changelogEntries.map((c, i) => <div key={i} className="pv-fl log"><p>{c.commentText}</p><span>{formatTimeAgo(c.submitted)}</span></div>)}
          {comments !== null && comments.length < commentsTotal && <button type="button" onClick={loadMoreComments} disabled={loadingMoreComments} className="pv-moreb">{loadingMoreComments ? 'Loading more' : `Show more, ${(commentsTotal - comments.length).toLocaleString()} left`}</button>}
        </>}

        {/* ── Recent Unlocks tab ── */}
        {!PREVIEW && activeTab === 'unlocks' && (
          <div>
            <div className="flex flex-col gap-[2px]">
              {unlocks.length === 0 ? (
                <div className="text-[11px] text-ink-3 py-8 text-center">No unlocks recorded.</div>
              ) : unlocks.map((u, i) => (
                <div key={`${u.user}-${i}`}
                  className={`flex items-center gap-2.5 px-2.5 py-2 bg-box hover:bg-box-hi border-l-[3px] transition-colors ${
                    u.hardcoreMode ? 'border-l-gold' : 'border-l-ink-3'
                  }`}>
                  <img
                    src={u.userPic ? getMediaUrl(u.userPic) : `${MEDIA_URL}/UserPic/${u.user}.png`}
                    alt={u.user}
                    className="w-7 h-7 rounded-full border border-well shrink-0 object-cover bg-bar"
                    onError={e => { e.currentTarget.style.visibility = 'hidden'; }}
                  />
                  <a href={`../profile/?u=${u.user}`}
                    className="text-[13px] font-medium text-ink hover:text-accent-hi transition-colors truncate flex-1 min-w-0 py-1">
                    {u.user}
                  </a>
                  {u.hardcoreMode
                    ? <Flame size={12} className="text-gold shrink-0" aria-label="Hardcore" />
                    : <Feather size={12} className="text-ink-2 shrink-0" aria-label="Softcore" />}
                  <span className="text-[11px] text-ink-3 shrink-0">{formatTimeAgo(u.dateAwarded, new Date().toISOString())}</span>
                </div>
              ))}
            </div>

            {hasMoreUnlocks && (
              <button onClick={loadMoreUnlocks} disabled={loadingMore}
                className="mt-3 w-full py-2 text-[11px] text-accent bg-box hover:bg-box-hi border border-line rounded-[3px] transition-colors disabled:opacity-50">
                {loadingMore ? 'Loading…' : `Load more (${(achData.unlocksCount - unlocks.length).toLocaleString()} remaining)`}
              </button>
            )}
          </div>
        )}

        {/* ── Comments tab ── */}
        {!PREVIEW && activeTab === 'comments' && (
          <div>
            {commentsError ? <ErrorState as="h2" title="Comments didn't load" error={commentsError} onRetry={() => setCommentsError(null)} />
            : comments === null ? (
              <div className="flex flex-col gap-[2px]">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex gap-3 py-2.5 border-b border-box">
                    <div className="shimmer w-7 h-7 rounded-full shrink-0 mt-0.5" />
                    <div className="flex-1 flex flex-col gap-1.5 pt-0.5">
                      <div className="flex gap-2">
                        <div className="shimmer h-2.5 w-20 rounded" />
                        <div className="shimmer h-2.5 w-14 rounded" />
                      </div>
                      <div className="shimmer h-2 w-full rounded" />
                      <div className="shimmer h-2 w-3/4 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : userComments.length === 0 ? (
              <div className="text-[11px] text-ink-3 py-8 text-center">No comments yet.</div>
            ) : (
              <div className="flex flex-col">
                {userComments.map((c, i) => (
                  <div key={`${c.ulid || c.user}-${i}`} className="flex gap-3 py-2.5 border-b border-box">
                    <a href={`../profile/?u=${c.user}`} className="shrink-0 mt-0.5">
                      <img
                        src={c.userPic ? getMediaUrl(c.userPic) : `${MEDIA_URL}/UserPic/${c.user}.png`}
                        alt={c.user}
                        className="w-7 h-7 rounded-full border border-line bg-bar object-cover"
                      />
                    </a>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-2 mb-1">
                        <a href={`../profile/?u=${c.user}`}
                          className="text-[11px] font-medium text-gold hover:text-gold-hi transition-colors shrink-0">{c.user}</a>
                        <span className="text-[11px] text-ink-3">{formatTimeAgo(c.submitted)}</span>
                      </div>
                      <p className="text-[11px] text-ink leading-snug break-words">{c.commentText}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {comments !== null && comments.length < commentsTotal && (
              <div className="mt-4 flex justify-center">
                <button type="button" onClick={loadMoreComments} disabled={loadingMoreComments}
                  className="flex items-center gap-2 text-[11px] text-accent border border-accent/40 bg-accent/10 hover:bg-accent/20 px-4 py-1.5 rounded-full transition-colors disabled:opacity-50">
                  {loadingMoreComments
                    ? <><Loader size={12} className="animate-spin" /> Loading…</>
                    : <>Load more ({commentsTotal - comments.length} remaining)</>}
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── Changelog tab ── */}
        {!PREVIEW && activeTab === 'changelog' && (
          <div>
            {commentsError ? <ErrorState as="h2" title="Comments didn't load" error={commentsError} onRetry={() => setCommentsError(null)} />
            : comments === null ? (
              <div className="relative pl-6">
                <div className="absolute left-[7px] top-2 bottom-2 w-[2px] bg-line rounded-full opacity-40" />
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="relative flex flex-col gap-1.5 py-2.5">
                    <div className="absolute left-[-21px] top-[13px] w-2.5 h-2.5 rounded-full border-2 border-line bg-page opacity-40" />
                    <div className="shimmer h-2.5 w-3/4 rounded" />
                    <div className="shimmer h-2 w-20 rounded" />
                  </div>
                ))}
              </div>
            ) : changelogEntries.length === 0 ? (
              <div className="text-[11px] text-ink-3 py-8 text-center">No changelog entries.</div>
            ) : (
              <div className="relative pl-6">
                {/* vertical line */}
                <div className="absolute left-[7px] top-2 bottom-2 w-[2px] bg-line rounded-full" />
                {changelogEntries.map((c, i) => (
                  <div key={`cl-${i}`} className="relative flex flex-col gap-0.5 py-2.5">
                    {/* dot marker */}
                    <div className="absolute left-[-21px] top-[13px] w-2.5 h-2.5 rounded-full border-2 border-accent bg-page shrink-0" />
                    <p className="text-[11px] text-ink leading-snug break-words">
                      {(() => {
                        const spaceIdx = c.commentText.indexOf(' ');
                        if (spaceIdx === -1) return <span className="text-gold">{c.commentText}</span>;
                        return <><span className="text-gold">{c.commentText.slice(0, spaceIdx)}</span>{c.commentText.slice(spaceIdx)}</>;
                      })()}
                    </p>
                    <span className="text-[11px] text-accent">{formatTimeAgo(c.submitted)}</span>
                  </div>
                ))}
              </div>
            )}

            {comments !== null && comments.length < commentsTotal && (
              <div className="mt-4 flex justify-center">
                <button type="button" onClick={loadMoreComments} disabled={loadingMoreComments}
                  className="flex items-center gap-2 text-[11px] text-accent border border-accent/40 bg-accent/10 hover:bg-accent/20 px-4 py-1.5 rounded-full transition-colors disabled:opacity-50">
                  {loadingMoreComments
                    ? <><Loader size={12} className="animate-spin" /> Loading…</>
                    : <>Load more ({commentsTotal - comments.length} remaining)</>}
                </button>
              </div>
            )}
          </div>
        )}

      </div>

      </main>
      <Footer label="Cheevodex · Achievement" raHref={achId ? `${SITE_URL}/achievement/${achId}` : undefined} />
    </div>
  );
}

createRoot(document.getElementById('root')).render(<AchievementApp />);
