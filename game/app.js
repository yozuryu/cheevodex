import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Trophy, Crown, Medal, Lock, ExternalLink, AlertTriangle, Flame, Feather, Gamepad2, Tag, Code, Calendar, BookOpen, MessageSquare, Loader, X, ChevronDown, CheckCircle2, Compass, Info, ListOrdered, Hash, Users, LayoutGrid, List } from 'lucide-react';
import { MEDIA_URL, SITE_URL, TILDE_TAG_COLORS } from '../profile/utils/constants.js';
import { getMediaUrl, parseTitle, formatDate, formatTimeAgo } from '../profile/utils/helpers.js';

// A release date the same way everywhere on this page ("23 Aug 2007"); RA's raw text when it isn't a full date
const fmtReleased = d => { if (!d) return null; const f = formatDate(d); return f && !f.includes('Invalid') ? f : d; };
import { getCredentials, clearCredentials, getGameInfoAndUserProgress, getGameHashes, getGameProgression, getGameExtended, getActiveClaims, getGameRankAndScore, getComments, getGameLeaderboards, getUserGameLeaderboards, getLeaderboardEntries, getGame, fetchSocial, getSocialProfileMap } from '../profile/utils/ra-api.js';
import { Topbar, Footer, ErrorState, BackLink } from '../assets/ui.js';
import { TabBar, useSwipeTabs } from '../assets/tabs.js';
import { ArtBg } from '../assets/sheet.js';
import { PREVIEW, PvMarks, PvHero, PvField, PvDock, PvSkeleton, PvHead, PvRow, PvComments, PvWait, PvNone } from '../assets/preview.js';
import { POC_GAMES, findPocSubset, buildPocCheckpoints, checkPocTargets } from './utils/poc.js';

// ── Constants ─────────────────────────────────────────────────────────────────

const TYPE_CONFIG = {
  progression:   { label: 'Progression',  Icon: Trophy,        color: 'var(--gold)', tip: 'Required to complete the game' },
  win_condition: { label: 'Win Condition', Icon: Crown,         color: 'var(--hc)', tip: 'Triggers game completion'      },
  missable:      { label: 'Missable',      Icon: AlertTriangle, color: 'var(--warn)', tip: 'Can be permanently missed'     },
};

const AWARD_CONFIG = {
  'mastered':        { label: 'Mastered',    color: 'var(--gold)', Icon: Trophy },
  'completed':       { label: 'Completed',   color: 'var(--gold)', Icon: Trophy },
  'beaten-hardcore': { label: 'Beaten',      color: 'var(--silver)', Icon: Medal  },
  'beaten-softcore': { label: 'Beaten (SC)', color: 'var(--ink-2)', Icon: Medal  },
};

// Same rarity ladder as the profile Stats tab's RARITY_BANDS — loot-tier colours,
// kept in sync so one concept reads the same on both pages. See the comment there.
const DIFFICULTY_BANDS = [
  { key: 'common',    label: 'Common',     min: 0.50, color: 'var(--ink-2)' },
  { key: 'uncommon',  label: 'Uncommon',   min: 0.25, color: 'var(--accent)' },
  { key: 'rare',      label: 'Rare',       min: 0.10, color: 'var(--rare)' },
  { key: 'veryrare',  label: 'Very rare',  min: 0.05, color: 'var(--very-rare)' },
  { key: 'ultrarare', label: 'Ultra rare', min: 0,    color: 'var(--ultra-rare)' },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function handleAuthError() {
  clearCredentials();
  window.location.replace('../');
}

function fmtPlaytime(seconds) {
  if (!seconds) return null;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

// ── Achievement row ───────────────────────────────────────────────────────────

// The whole row opens the achievement (its title's link is stretched over it). A locked one dims its badge, not its words
function AchievementRow({ ach, totalPlayersCasual, totalPlayersHardcore, friendAch, friendUser }) {
  const unlocked    = !!ach.dateEarned;
  const hardcore    = !!ach.dateEarnedHardcore;
  const typeConf    = ach.type ? TYPE_CONFIG[ach.type] : null;
  const ratio       = ach.trueRatio && ach.points ? ach.trueRatio / ach.points : null;
  const casualPct   = totalPlayersCasual   > 1 ? Math.min(100, (ach.numAwarded         / totalPlayersCasual)   * 100).toFixed(1) : null;
  const hardcorePct = totalPlayersHardcore > 1 ? Math.min(100, (ach.numAwardedHardcore / totalPlayersHardcore) * 100).toFixed(1) : null;

  return (
    <div className={`arow ${unlocked ? (hardcore ? 'hc' : 'sc') : 'locked'}`}>
      <span className="arow-badge">
        <img src={`${MEDIA_URL}/Badge/${ach.badgeName || '00001'}.png`} alt="" width="44" height="44" loading="lazy" />
        {!unlocked && <Lock size={15} />}
      </span>

      <div className="arow-main">
        <div className="arow-h">
          <span className="arow-tl">
            <a href={`../achievement/?id=${ach.id}`} className="arow-t">{ach.title}</a>
            {typeConf && (
              <span className="pop-wrap arow-type">
                <typeConf.Icon size={12} style={{ color: typeConf.color }} strokeWidth={2} aria-label={typeConf.label} />
                <span className="pop-box">
                  <div className="pop-name" style={{ color: typeConf.color }}>{typeConf.label}</div>
                  <div className="pop-sub">{typeConf.tip}</div>
                </span>
              </span>
            )}
          </span>
          <span className="arow-pts num"><b>{ach.points}</b> pts
            {ratio > 1 && <i style={{ color: ratio >= 30 ? 'var(--hc)' : ratio >= 20 ? 'var(--gold)' : ratio >= 10 ? 'var(--accent)' : 'var(--ink-3)' }} title="RetroPoints ratio: how much rarer than its points">×{ratio.toFixed(1)}</i>}
          </span>
        </div>

        <p className="arow-d">{ach.description}</p>

        <div className="arow-m">
          {(hardcorePct !== null || casualPct !== null) && (
            <span className="arow-rate num" title="Players who unlocked it: hardcore, and in any mode">
              <span className="arow-bar" aria-hidden="true">
                {casualPct !== null && <u style={{ width: `${casualPct}%`, background: 'var(--ink-3)' }} />}
                {hardcorePct !== null && <u style={{ width: `${hardcorePct}%`, background: 'var(--gold)' }} />}
              </span>
              {hardcorePct !== null && <span className="text-gold"><Flame size={10} aria-label="Hardcore" />{hardcorePct}%</span>}
              {casualPct   !== null && <span className="text-ink-2"><Feather size={10} aria-label="Any mode" />{casualPct}%</span>}
            </span>
          )}
          {unlocked && <span className="arow-when">{formatDate(ach.dateEarned)}</span>}
        </div>
      </div>

      {/* Friend comparison column */}
      {friendUser !== undefined && (
        <>
          <div className="w-[3px] self-stretch rounded-full shrink-0" style={{
            background: friendUser === null ? 'var(--line)'
              : friendAch?.dateEarnedHardcore ? 'var(--gold)'
              : friendAch?.dateEarned         ? 'var(--ink-2)'
              : 'var(--line-2)'
          }} />
          <div className="w-[44px] shrink-0 flex items-center justify-center">
            {friendUser === null ? (
              <Loader size={12} className="animate-spin" style={{ color: 'var(--ink-3)' }} />
            ) : (
              <img
                src={`${MEDIA_URL}/Badge/${ach.badgeName || '00001'}.png`}
                alt={`${friendUser}: ${friendAch?.dateEarned ? 'unlocked' : 'locked'}`}
                className={`w-7 h-7 rounded-[2px] border border-well object-cover ${friendAch?.dateEarned ? '' : 'grayscale brightness-40'}`}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}

// ── Professor Oak Challenge ──────────────────────────────────────────────────────
// One checkpoint at a time, picked from a strip of leader chips (the current one by default).
// It lists what's left as a to-do grouped by what you do: level up, other evolutions, catch,
// breed, special encounters.

const POC_GROUPS = [
  { kind: 'level',   label: 'Level up', note: 'lowest first' },
  { kind: 'evolve',  label: 'Other evolutions' },
  { kind: 'catch',   label: 'Catch', note: 'in set order' },
  { kind: 'breed',   label: 'Breed' },
  { kind: 'special', label: 'Special encounters' },
  { kind: 'other',   label: 'Other' },
];

// What one species needs, from the reference data: an evolution (by level or another way),
// a wild catch, breeding or a special encounter
function pocNeed(name, reference, version) {
  const ref = reference?.[name];
  if (!ref) return { kind: 'other' };
  if (ref.evolvesFrom) {
    const lv = /Level\s*(\d+)/i.exec(ref.evolveMethod || '');
    return lv
      ? { kind: 'level', level: +lv[1], from: ref.evolvesFrom }
      : { kind: 'evolve', from: ref.evolvesFrom, method: (ref.evolveMethod || '').replace(/^Use an? /i, '') };
  }
  const locs = ref.locations?.[version];
  if (locs && locs.length) return { kind: 'catch', locs };
  if (ref.breeding) return { kind: 'breed', text: ref.breeding };
  if (ref.legendary || ref.mythical) return { kind: 'special' };
  return { kind: 'other' };
}

// One to-do row for an entry still to catch: its group, sort key, the line under the name and
// the value on the right. A "pick one" choice goes in its first option's group.
function pocTask(entry, reference, version) {
  const parts = entry.names.map(n => ({ name: n, ...pocNeed(n, reference, version) }));
  const first = parts[0];
  const name = entry.names.join(' / ');
  // A choice already names every option in its title, so the line under it gives only each one's need, in order
  const need = p => p.kind === 'level' ? `Lv ${p.level}` : p.kind === 'evolve' ? p.method : '';
  const choiceSub = () => `pick one: ${parts.map(need).filter(Boolean).join(' / ')}`;
  const base = { entry, name, choice: entry.isChoice, kind: first.kind, right: null, sort: 0, sub: '', full: null };
  if (first.kind === 'level') {
    const lvls = parts.filter(p => p.kind === 'level').map(p => p.level);
    const min = Math.min(...lvls);
    return { ...base, sort: min, right: `Lv ${min}${lvls.some(l => l !== min) ? '+' : ''}`,
      sub: entry.isChoice ? choiceSub() : `from ${first.from}` };
  }
  if (first.kind === 'evolve') {
    return { ...base, right: entry.isChoice ? null : first.method, sub: entry.isChoice ? choiceSub() : `from ${first.from}` };
  }
  if (first.kind === 'catch') {
    const l = first.locs;
    return { ...base, sort: entry.ach.id, sub: (entry.isChoice ? 'pick one: ' : '') + l.slice(0, 2).join(', ') + (l.length > 2 ? ` +${l.length - 2}` : ''), full: l.join('\n') };
  }
  if (first.kind === 'breed') return { ...base, sub: first.text };
  if (first.kind === 'special') return { ...base, sub: 'Legendary encounter, see the guide' };
  return { ...base, sub: entry.ach.description };
}

// The checkpoint's own title beside the leader's name, minus the name when the title repeats it:
// "Johto Badge I - Falkner" → "Johto Badge I"; SoulSilver's bare "Badge I" stays as it is
function pocSubtitle(cp) {
  if (!cp.title || cp.title.toLowerCase() === cp.leader.toLowerCase()) return null;
  const i = cp.title.toLowerCase().indexOf(cp.leader.toLowerCase());
  const t = i < 0 ? cp.title : (cp.title.slice(0, i) + cp.title.slice(i + cp.leader.length));
  return t.replace(/^[\s\-–:]+|[\s\-–:]+$/g, '').trim() || null;
}

const pocCleared = cp => cp.markerAch ? !!cp.markerAch.dateEarned : cp.entries.length > 0 && cp.entries.every(e => e.ach.dateEarned);

// "8 to get before you challenge Falker, all evolutions" / "3 to evolve, 5 to catch"
function pocSummary(cp, tasks) {
  const n = tasks.length;
  if (!cp.entries.length) return cp.markerAch ? `Nothing new to catch. ${cp.markerAch.description}` : 'Nothing new to catch.';
  if (!n) return pocCleared(cp) ? 'Cleared.' : `All caught. To clear it: ${cp.markerAch?.description ?? ''}`;
  const evo = tasks.filter(t => t.kind === 'level' || t.kind === 'evolve').length;
  const cat = tasks.filter(t => t.kind === 'catch').length;
  const mix = evo === n ? (n === 1 ? 'an evolution' : 'all evolutions')
    : cat === n ? (n === 1 ? 'a wild catch' : 'all wild catches')
    : [evo && `${evo} to evolve`, cat && `${cat} to catch`, n - evo - cat && `${n - evo - cat} other`].filter(Boolean).join(', ');
  return `${n} to get before ${cp.markerAch ? `you challenge ${cp.leader}` : 'the finale'}, ${mix}.`;
}

function PocTaskRow({ t }) {
  const got = !!t.entry.ach.dateEarned;
  if (PREVIEW) return <PvRow small href={`../achievement/?id=${t.entry.ach.id}`} img={`${MEDIA_URL}/Badge/${t.entry.ach.badgeName || '00001'}.png`} dim={!got} title={t.name} sub={t.sub}
    end={got ? <span className="e text-gold">Caught</span> : t.right ? <span className={`e ${t.kind === 'level' ? 'v' : ''}`}>{t.right}</span> : null} />;
  return (
    <a href={`../achievement/?id=${t.entry.ach.id}`} className={`poc-task${got ? ' got' : ''}`}>
      <span className="poc-badge"><img src={`${MEDIA_URL}/Badge/${t.entry.ach.badgeName || '00001'}.png`} alt="" loading="lazy" /></span>
      <span className="poc-task-t">
        <span className="poc-task-n">{got && <CheckCircle2 size={12} className="poc-got" aria-label="Caught" />}{t.name}</span>
        <span className="poc-task-s" title={t.full || undefined}>{t.sub}</span>
      </span>
      {t.right && <span className={`poc-task-r${t.kind === 'level' ? ' lv' : ''}`}>{t.right}</span>}
    </a>
  );
}

// The chosen checkpoint: a card with its heading, progress and one-line summary, a To do /
// Caught / All switch, then the rows grouped by what you do
function PocCheckpointBody({ cp, reference, version }) {
  const [filter, setFilter] = useState('todo');  // which rows the groups list: 'todo', 'caught' or 'all'
  const left = cp.entries.filter(e => !e.ach.dateEarned);
  const caught = cp.entries.filter(e => e.ach.dateEarned);
  const tasks = left.map(e => pocTask(e, reference, version));
  const gotTasks = caught.map(e => pocTask(e, reference, version));
  const sub = pocSubtitle(cp);
  const n = cp.entries.length;
  const order = (a, b) => typeof a.sort === 'number' ? a.sort - b.sort : String(a.sort).localeCompare(String(b.sort));
  return (
    <div className="poc-body">
      {PREVIEW ? <>
        <h2 className="pv-h">{cp.leader}{sub && <span>{sub}</span>}</h2>
        {n > 0 && <PvField got={caught.length} total={n} line2="caught" />}
        <p className="pv-note">{pocSummary(cp, tasks)}</p>
      </> : <div className="poc-card">
        <div className="poc-oh">
          <h2 className="poc-oh-n">{cp.leader}</h2>
          {sub && <span className="poc-oh-s">{sub}</span>}
          {n > 0 && <span className="poc-oh-c">{caught.length > 0 ? <b>{caught.length}</b> : 0}/{n}</span>}
        </div>
        {n > 0 && (
          <div className={`poc-meter${pocCleared(cp) ? ' done' : ''}`} role="progressbar" aria-label={`${cp.leader} progress`}
            aria-valuemin={0} aria-valuemax={n} aria-valuenow={caught.length}>
            <span style={{ width: `${(caught.length / n) * 100}%` }} />
          </div>
        )}
        <p className="poc-sumline">{pocSummary(cp, tasks)}</p>
      </div>}
      {n > 0 && (
        <div className="poc-seg poc-filt" role="group" aria-label="Show">
          {[['todo', 'To do', left.length], ['caught', 'Caught', caught.length], ['all', 'All', n]].map(([k, label, c]) => (
            <button key={k} type="button" className={filter === k ? 'on' : undefined} aria-pressed={filter === k} onClick={() => setFilter(k)}>
              {label}<span className="poc-filt-n">{c}</span>
            </button>
          ))}
        </div>
      )}
      {POC_GROUPS.map(g => {
        // Every view keeps the group's own order (lowest level first, set order…); "All" mixes caught and locked in it
        const l = filter === 'caught' ? [] : tasks.filter(t => t.kind === g.kind);
        const got = filter === 'todo' ? [] : gotTasks.filter(t => t.kind === g.kind);
        const rows = [...l, ...got].sort(order);
        if (!rows.length) return null;
        const note = g.note && rows.length > 1 ? `, ${g.note}` : '';
        const count = filter !== 'all' ? `${rows.length}${note}`
          : [l.length && `${l.length} left`, got.length && `${got.length} caught`].filter(Boolean).join(', ') + note;
        return (
          <div key={g.kind} className="poc-grp">
            <div className="poc-grp-h"><span>{g.label}</span><span className="poc-grp-n">{count}</span></div>
            <div className="poc-tasks">{rows.map(t => <PocTaskRow key={t.entry.ach.id} t={t} />)}</div>
          </div>
        );
      })}
      {n > 0 && filter === 'todo' && !tasks.length && <p className="poc-empty">Nothing left to catch here.</p>}
      {n > 0 && filter === 'caught' && !gotTasks.length && <p className="poc-empty">Nothing caught here yet.</p>}
    </div>
  );
}

// ── Preview build ─────────────────────────────────────────────────────────────

function PvGameHeader({ game, parentGame, parsed, title, award, inDev, got, total, playtime }) {
  const real = img => img && !img.includes('000002') ? getMediaUrl(img) : null;
  const year = (game.released || '').match(/\d{4}/)?.[0];
  const art = [game.imageIngame, game.imageTitle, parentGame?.imageIngame, parentGame?.imageTitle].map(real);
  return (
    <header className="pv-left">
      <PvHero title={title}
        art={art} icon={art.some(Boolean) ? null : real(game.imageIcon)}
        top={<>
          <BackLink href={game.consoleId ? `../console/?id=${game.consoleId}` : '../profile/'} />
          <a href={`${SITE_URL}/game/${game.id}`} target="_blank" rel="noreferrer" className="end" aria-label="View on RetroAchievements">RA<ExternalLink size={13} /></a>
        </>}
        sub={<>
          {parsed?.isSubset && parsed.subsetName && <a href={game.parentGameId ? `?id=${game.parentGameId}` : undefined}>Subset of <b>{parentGame?.title ? parseTitle(parentGame.title).baseTitle : parsed.baseTitle}</b></a>}
          <a href={`../console/?id=${game.consoleId}`}>{game.consoleName}{year ? `, ${year}` : ''}</a>
          {award && <span className="gh-tag" style={{ '--c': award.color }}><award.Icon size={10} />{award.label}</span>}
          {inDev && <span className="gh-tag" style={{ '--c': 'var(--gold)' }}>In dev</span>}
          <PvMarks g={{ tags: parsed?.tags }} />
        </>} />
      {total > 0 && <PvField got={got} total={total} line2={playtime ? `${playtime} played` : `${game.numDistinctPlayersCasual.toLocaleString()} players`} />}
    </header>
  );
}

// The whole set as badges: the story first, in set order, then the rest. Tapping one shows it in the dock; tapping it
// again (or the dock) opens it. No dock until one is picked
function PvBoard({ achs, players, pick, onPick }) {
  const order = [...achs].sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id);
  const isStory = a => a.type === 'progression' || a.type === 'win_condition';
  const story = order.filter(isStory), rest = order.filter(a => !isStory(a));
  const sel = order.find(a => String(a.id) === String(pick));
  const badge = a => `${MEDIA_URL}/Badge/${a.badgeName || '00001'}.png`;
  const href = a => `../achievement/?id=${a.id}`;
  const part = (title, list) => list.length > 0 && (
    <section key={title}>
      <h2 className="pv-h">{title}<span>{list.filter(a => a.dateEarned).length} of {list.length}</span></h2>
      <div className="pv-board">
        {list.map(a => (
          <button key={a.id} type="button" aria-pressed={a === sel} title={a.title}
            aria-label={`${a.title}, ${a.dateEarned ? 'unlocked' : 'locked'}${a.type === 'missable' ? ', missable' : ''}`}
            className={`${a.dateEarned ? '' : 'lk'} ${a.type === 'missable' ? 'ms' : ''} ${a === sel ? 'on' : ''}`}
            onClick={() => { if (a === sel) window.location.assign(href(a)); else onPick(String(a.id)); }}>
            <img src={badge(a)} alt="" loading="lazy" />
          </button>
        ))}
      </div>
    </section>
  );
  const share = sel && players > 0 ? `${Math.min(100, Math.round(sel.numAwarded / players * 100))}% of players have it` : null;
  return (
    <div>
      {story.length > 0 && rest.length > 0 ? [part('Story', story), part('Everything else', rest)] : part(story.length ? 'Story' : 'The set', order)}
      {sel && <PvDock href={href(sel)} img={badge(sel)} dim={!sel.dateEarned} title={sel.title} text={sel.description}
        meta={[`${sel.points} ${sel.points === 1 ? 'point' : 'points'}`, sel.dateEarned ? `unlocked ${formatDate(sel.dateEarned)}` : share].filter(Boolean).join(', ')} />}
    </div>
  );
}

const picOf = (user, pic) => pic ? getMediaUrl(pic) : `${MEDIA_URL}/UserPic/${user}.png`;
const pvNth = n => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
// "14h", "3h 20m", "45m": long times lose their minutes
const pvTime = sec => sec >= 36000 ? `${Math.round(sec / 3600).toLocaleString()}h` : fmtPlaytime(sec);

// The set as a skyline: one bar per achievement, as tall as the share of players who have it, easiest first, yours in gold
function PvSky({ achs, players }) {
  if (achs.length < 3 || players < 2) return null;
  const by = [...achs].sort((a, b) => b.numAwarded - a.numAwarded || a.id - b.id), max = by[0].numAwarded || 1;
  const pct = a => { const p = Math.min(100, a.numAwarded / players * 100); return p >= 1 ? `${Math.round(p)}%` : p > 0 ? 'under 1%' : 'none'; };
  return <>
    <div className={`pv-sky ${achs.length > 80 ? 'tight' : ''}`} aria-hidden="true">
      {by.map(a => <i key={a.id} className={a.dateEarned ? 'on e2' : ''} style={{ '--v': `${Math.max(3, a.numAwarded / max * 100)}%` }} />)}
    </div>
    <p className="pv-cap">The easiest is held by {pct(by[0])} of players, the rarest by {pct(by[by.length - 1])}. <span>Yours are in gold.</span></p>
  </>;
}

// One achievement in full. friend: undefined = not comparing, null = still loading, else { user, got }
function PvAch({ ach, casual, hardcore, friend }) {
  const got = !!ach.dateEarned, type = ach.type && TYPE_CONFIG[ach.type];
  const pct = (n, of) => of > 1 ? Math.min(100, n / of * 100).toFixed(1) : null;
  const any = pct(ach.numAwarded, casual), hc = pct(ach.numAwardedHardcore, hardcore);
  const ratio = ach.trueRatio && ach.points ? ach.trueRatio / ach.points : 0;
  const badge = `${MEDIA_URL}/Badge/${ach.badgeName || '00001'}.png`;
  return (
    <a href={`../achievement/?id=${ach.id}`} className={`pv-ac ${got ? '' : 'lk'} ${friend !== undefined ? 'vs' : ''}`}>
      <span className="pic"><img src={badge} alt="" loading="lazy" /></span>
      <span className="tx">
        <b>{ach.title}</b>
        <span className="d">{ach.description}</span>
        <span className="m">
          {got && <span className={ach.dateEarnedHardcore ? 'text-gold' : 'text-ink'}>{formatDate(ach.dateEarned)}{ach.dateEarnedHardcore ? '' : ', softcore'}</span>}
          {type && <span className={ach.type === 'missable' ? 'text-warn' : ''}>{ach.type === 'win_condition' ? 'Beats the game' : ach.type === 'missable' ? 'Missable' : 'Story'}</span>}
          {(hc ?? any) !== null && <span title="Players who have it: in hardcore, and in any mode">{[hc !== null && `${hc}% hardcore`, any !== null && `${any}% any`].filter(Boolean).join(', ')}</span>}
        </span>
      </span>
      <span className="pt"><em>{ach.points}</em>{ratio > 1 && <span title="RetroPoints ratio: how much rarer than its points">×{ratio.toFixed(1)}</span>}</span>
      {friend !== undefined && <span className={`fr ${friend?.got ? '' : 'lk'}`}>{friend ? <img src={badge} alt={`${friend.user}: ${friend.got ? 'unlocked' : 'locked'}`} loading="lazy" /> : <Loader size={14} className="animate-spin" />}</span>}
      {any > 0 && <u aria-hidden="true"><i style={{ width: `${any}%` }} />{hc > 0 && <i className="hc" style={{ width: `${hc}%` }} />}</u>}
    </a>
  );
}

// The other tabs, from the page's own data
function PvInfo({ game, parentGame, times, loadingTimes, updated }) {
  const real = (a, b) => { const src = a && !a.includes('000002') ? a : b; return src ? getMediaUrl(src) : null; };
  const media = [
    { src: real(game.imageBoxArt, parentGame?.imageBoxArt), label: 'Box art' },
    { src: real(game.imageTitle, parentGame?.imageTitle), label: 'Title screen', px: true },
    { src: real(game.imageIngame, parentGame?.imageIngame), label: 'In the game', px: true },
  ].filter(m => m.src);
  const beat = times ? [
    ['to beat it', times.medianTimeToBeat], ['to beat it in hardcore', times.medianTimeToBeatHardcore, 'text-gold'],
    ['to finish the set', times.medianTimeToComplete], ['to master it', times.medianTimeToMaster, 'text-gold'],
  ].filter(t => t[1]) : [];
  const facts = [['Console', game.consoleName], ['Developer', game.developer], ['Publisher', game.publisher], ['Genre', game.genre], ['Released', fmtReleased(game.released)],
    ['Players', game.numDistinctPlayersCasual ? game.numDistinctPlayersCasual.toLocaleString() : null], ['Set updated', updated ? formatDate(updated) : null]].filter(f => f[1]);
  return <>
    {media.length > 0 && <div className="pv-media">{media.map(m => <a key={m.label} href={m.src} target="_blank" rel="noreferrer"><img src={m.src} alt="" className={m.px ? 'px' : ''} /><span>{m.label}</span></a>)}</div>}
    {(loadingTimes || beat.length > 0) && <>
      <h2 className="pv-h">How long it takes<span>half of players are faster</span></h2>
      {beat.length > 0 ? <div className="pv-nums t">{beat.map(([l, v, c]) => <div key={l}><b className={c}>{pvTime(v)}</b><span>{l}</span></div>)}</div> : <PvWait n={2} />}
    </>}
    <h2 className="pv-h">About the game</h2>
    <dl className="pv-rar pv-facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    {(game.guideUrl || game.forumTopicId) && <div className="pv-links">
      {game.guideUrl && <a href={game.guideUrl} target="_blank" rel="noreferrer" className="pv-moreb">Game guide<ExternalLink size={16} /></a>}
      {game.forumTopicId && <a href={`${SITE_URL}/viewtopic.php?t=${game.forumTopicId}`} target="_blank" rel="noreferrer" className="pv-moreb">Forum thread<ExternalLink size={16} /></a>}
    </div>}
  </>;
}

function PvBoards({ boards, scorers, mine, me, open, onToggle, entries, loadingId }) {
  const on = Object.keys(mine).length, top = scorers ?? [];
  return <>
    <PvHead n={boards.length} a={boards.length === 1 ? 'leaderboard' : 'leaderboards'} b={on ? `you're on ${on}` : 'none with you on it yet'} />
    <div className="pv-lbs">
      <section>{boards.map(lb => {
        const you = mine[lb.id], isOpen = open === lb.id, list = entries[lb.id];
        return (
          <div key={lb.id} className={`pv-lb ${isOpen ? 'open' : ''}`}>
            <button type="button" onClick={() => onToggle(lb.id)} aria-expanded={isOpen}>
              <span className="tx"><b>{lb.title}</b>{lb.description && <span>{lb.description}</span>}
                {(you || lb.topEntry) && <span className="n">{you && <span className="text-accent">You are {pvNth(you.rank)} with {you.formattedScore}{lb.topEntry ? '. ' : ''}</span>}{lb.topEntry && <>Best: {lb.topEntry.formattedScore} by {lb.topEntry.user}</>}</span>}</span>
              <ChevronDown size={18} />
            </button>
            {isOpen && (loadingId === lb.id ? <PvWait small n={3} /> : list && (list.length === 0 ? <p className="pv-note">No entries yet.</p>
              : list.map(e => <PvRow key={e.ulid || e.user} small className={e.user === me ? 'me' : ''} href={`../profile/?u=${e.user}`} img={picOf(e.user, e.userPic)} title={e.user} sub={`${pvNth(e.rank)}, ${formatDate(e.dateSubmitted)}`} end={<span className="e v">{e.formattedScore}</span>} />)))}
          </div>
        );
      })}</section>
      {top.length > 0 && <section>
        <h2 className="pv-h">Most points<span>top {top.length}</span></h2>
        <div className="pv-pod">{top.slice(0, 3).map((p, i) => <a key={p.ulid || p.user} href={`../profile/?u=${p.user}`}><img src={picOf(p.user, p.userPic)} alt="" loading="lazy" onError={e => { e.currentTarget.style.visibility = 'hidden'; }} /><em>{i + 1}</em><span><b>{p.user}</b>{p.totalScore.toLocaleString()}</span></a>)}</div>
        {top.slice(3).map((p, i) => <PvRow key={p.ulid || p.user} small className={p.user === me ? 'me' : ''} href={`../profile/?u=${p.user}`} img={picOf(p.user, p.userPic)} title={p.user} sub={pvNth(i + 4)} n={p.totalScore} />)}
      </section>}
    </div>
  </>;
}

function PvCommunity({ masters, comments, total, loadingMore, onMore }) {
  return <>
    {masters.length > 0 && <>
      <h2 className="pv-h">Latest to master it</h2>
      <div className="fstrip">{masters.map(m => <a key={m.ulid || m.user} className="fpal" href={`../profile/?u=${m.user}`} title={`${m.user}, ${formatTimeAgo(m.lastAward)}`}><span className="fpal-av"><img src={picOf(m.user, m.userPic)} alt="" loading="lazy" onError={e => { e.currentTarget.style.visibility = 'hidden'; }} /></span><span className="fpal-name">{m.user}</span></a>)}</div>
    </>}
    <h2 className="pv-h">Comments{total > 0 && <span>{total.toLocaleString()}</span>}</h2>
    {comments.length === 0 ? <p className="pv-note !pt-0">Nobody has written anything yet.</p>
      : <PvComments list={comments.map(c => ({ user: c.user, pic: picOf(c.user, c.userPic), when: formatTimeAgo(c.submitted), text: c.commentText }))} />}
    {comments.length < total && <button type="button" onClick={onMore} disabled={loadingMore} className="pv-moreb">{loadingMore ? 'Loading more' : `Show more, ${(total - comments.length).toLocaleString()} left`}</button>}
  </>;
}

function PvHashes({ hashes }) {
  return <>
    <PvHead n={hashes.length} a={hashes.length === 1 ? 'file works' : 'files work'} b="yours must match one of these" />
    <div className="pv-fls">{hashes.map((x, i) => (
      <div key={i} className="pv-fl">
        <b>{x.name || 'No name'}</b><code>{x.md5}</code>
        {(x.labels.length > 0 || x.patchUrl) && <span>{x.labels.map(l => ({ nointro: 'No-Intro', rapatches: 'RA patch', redump: 'Redump', unverified: 'Unverified' })[l.toLowerCase()] ?? l).join(', ')}{x.patchUrl && <a href={x.patchUrl} target="_blank" rel="noreferrer">Get the patch<ExternalLink size={13} /></a>}</span>}
      </div>
    ))}</div>
  </>;
}

// ── Main app ──────────────────────────────────────────────────────────────────

function GameApp() {
  const params          = new URLSearchParams(window.location.search);
  const gameId          = params.get('id');
  const compareUsername = params.get('compare') || null;

  const [game, setGame]         = useState(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);
  const [tab, setTab]           = useState(() => {
    const t = params.get('tab');
    if (['achievements', 'details', 'leaderboards', 'community', 'hashes', 'poc'].includes(t)) return t;
    return PREVIEW && findPocSubset(gameId) ? 'poc' : 'achievements';   // the preview opens a Professor Oak set on its checkpoints
  });
  // The list's view lives in the URL (?show= &type= &sort=), so Back from an achievement returns to the same list
  const fromUrl = (key, allowed) => allowed.includes(params.get(key)) ? params.get(key) : allowed[0];
  const [filter, setFilterState]         = useState(() => fromUrl('show', ['all', 'unlocked', 'locked']));
  const [typeFilter, setTypeFilterState] = useState(() => fromUrl('type', ['all', 'progression', 'missable']));
  const [sort, setSortState]             = useState(() => fromUrl('sort', ['order', 'points', 'date']));
  const inUrl = (key, fallback, set) => value => {
    set(value);
    const url = new URL(window.location.href);
    if (value === fallback) url.searchParams.delete(key); else url.searchParams.set(key, value);
    history.replaceState(null, '', url.toString());
  };
  const setFilter     = inUrl('show', 'all', setFilterState);
  const setTypeFilter = inUrl('type', 'all', setTypeFilterState);
  const setSort       = inUrl('sort', 'order', setSortState);
  // Preview build: the set as a board of badges, or the full list. A link that filters, sorts or compares opens the list
  const [pvView, setPvViewState] = useState(() => ['show', 'type', 'sort', 'compare'].some(k => params.get(k)) ? 'list' : fromUrl('view', ['board', 'list']));
  const [pvPick, setPvPickState] = useState(() => params.get('pick'));
  const setPvView = inUrl('view', 'board', setPvViewState);
  const setPvPick = inUrl('pick', null, setPvPickState);
  const [tabErrors, setTabErrors] = useState({});           // tab id → the error its request ended with
  const failTab  = (id, err) => setTabErrors(prev => ({ ...prev, [id]: err }));
  const retryTab = id => setTabErrors(prev => ({ ...prev, [id]: undefined }));
  const [hashes, setHashes]     = useState(null);
  const [loadingHashes, setLoadingHashes] = useState(false);
  const [gameProgression, setGameProgression] = useState(null);
  const [gameExtended, setGameExtended]       = useState(null);
  const [activeClaims, setActiveClaims]         = useState([]);
  const [loadingInfoExtra, setLoadingInfoExtra] = useState(false);
  const [communityMasters, setCommunityMasters] = useState(null);
  const [communityComments, setCommunityComments] = useState(null);
  const [commentsTotal, setCommentsTotal]       = useState(0);
  const [commentsOffset, setCommentsOffset]     = useState(0);
  const [loadingCommunity, setLoadingCommunity] = useState(false);
  const [loadingMoreComments, setLoadingMoreComments] = useState(false);
  const [leaderboards, setLeaderboards]         = useState(null);
  const [topScorers, setTopScorers]             = useState(null);
  const [userLbMap, setUserLbMap]               = useState({});
  const [boardEntries, setBoardEntries]         = useState({});
  const [expandedBoardId, setExpandedBoardId]   = useState(null);
  const [loadingLeaderboards, setLoadingLeaderboards] = useState(false);
  const [loadingBoardId, setLoadingBoardId]     = useState(null);
  const [parentGame, setParentGame]             = useState(null);
  const [followingList, setFollowingList]         = useState(null);
  const [loadingFollowing, setLoadingFollowing]   = useState(false);
  const [socialProfileMap, setSocialProfileMap]   = useState(new Map());
  const [selectedFriend, setSelectedFriend]       = useState(null);
  const [friendGameData, setFriendGameData]       = useState(null);
  const [loadingFriendData, setLoadingFriendData] = useState(false);
  const [showFriendPicker, setShowFriendPicker]   = useState(false);
  const [pocReference, setPocReference]             = useState(null);
  const [pocSel, setPocSel]                         = useState(null);  // chosen checkpoint key; null = the current one

  const creds = getCredentials();
  const pocSubset = findPocSubset(gameId);

  useEffect(() => {
    if (!creds) { handleAuthError(); return; }
    if (!gameId) { setError({ title: 'No game picked', text: 'This link has no game number in it. Find the game from the consoles list or the search.', noRetry: true }); setLoading(false); return; }

    Promise.all([
      getGameInfoAndUserProgress(creds.username, creds.apiKey, { u: creds.username, g: gameId }),
      getGameExtended(creds.username, creds.apiKey, { i: gameId }),
      getActiveClaims(creds.username, creds.apiKey),
    ])
      .then(([data, ext, claims]) => {
        if (!data?.title) { setError({ title: `No game numbered ${gameId}`, text: "RetroAchievements has no game with this number, or it was removed.", noRetry: true }); return; }
        setGame(data);
        setGameExtended(ext);
        setActiveClaims(claims.filter(c => String(c.gameId) === String(gameId)));
        document.title = `Cheevodex · ${data.title}`;
        if (data.parentGameId) {
          getGame(creds.username, creds.apiKey, { i: data.parentGameId })
            .then(pg => setParentGame(pg))
            .catch(() => {});
        }
      })
      .catch(err => {
        if (err.message === 'AUTH_ERROR') handleAuthError();
        else setError({ title: "This game didn't load", error: err });
      })
      .finally(() => setLoading(false));
  }, [gameId]);

  useEffect(() => {
    if (tab !== 'hashes' || hashes !== null || loadingHashes || tabErrors.hashes || !gameId || !creds) return;
    setLoadingHashes(true);
    getGameHashes(creds.username, creds.apiKey, { i: gameId })
      .then(data => setHashes(data))
      .catch(err => { if (err.message === 'AUTH_ERROR') handleAuthError(); else failTab('hashes', err); })
      .finally(() => setLoadingHashes(false));
  }, [tab, gameId, tabErrors.hashes]);

  useEffect(() => {
    if (tab !== 'community' || communityMasters !== null || loadingCommunity || tabErrors.community || !gameId || !creds) return;
    setLoadingCommunity(true);
    Promise.all([
      getGameRankAndScore(creds.username, creds.apiKey, { g: gameId, t: 1 }),
      getComments(creds.username, creds.apiKey, { i: gameId, t: 1, c: 25 }),
    ])
      .then(([masters, comments]) => {
        setCommunityMasters(masters);
        setCommunityComments(comments.results);
        setCommentsTotal(comments.total);
        setCommentsOffset(25);
      })
      .catch(err => { if (err.message === 'AUTH_ERROR') handleAuthError(); else failTab('community', err); })
      .finally(() => setLoadingCommunity(false));
  }, [tab, gameId, tabErrors.community]);

  async function loadMoreComments() {
    if (!creds || loadingMoreComments) return;
    setLoadingMoreComments(true);
    try {
      const data = await getComments(creds.username, creds.apiKey, { i: gameId, t: 1, c: 25, o: commentsOffset });
      setCommunityComments(prev => [...prev, ...data.results]);
      setCommentsOffset(prev => prev + 25);
    } catch (err) {
      if (err.message === 'AUTH_ERROR') handleAuthError();
    } finally {
      setLoadingMoreComments(false);
    }
  }

  useEffect(() => {
    if (tab !== 'leaderboards' || leaderboards !== null || loadingLeaderboards || tabErrors.leaderboards || !gameId || !creds) return;
    setLoadingLeaderboards(true);
    Promise.all([
      getGameLeaderboards(creds.username, creds.apiKey, { i: gameId }),
      getUserGameLeaderboards(creds.username, creds.apiKey, { i: gameId, u: creds.username }).catch(() => ({ results: [] })),
      getGameRankAndScore(creds.username, creds.apiKey, { g: gameId, t: 0 }),
    ])
      .then(([lbs, userLbs, scorers]) => {
        setLeaderboards(lbs.results);
        setTopScorers(scorers);
        const map = {};
        for (const lb of userLbs.results) {
          if (lb.userEntry) map[lb.id] = lb.userEntry;
        }
        setUserLbMap(map);
      })
      .catch(err => { if (err.message === 'AUTH_ERROR') handleAuthError(); else failTab('leaderboards', err); })
      .finally(() => setLoadingLeaderboards(false));
  }, [tab, gameId, tabErrors.leaderboards]);

  async function toggleBoard(boardId) {
    if (expandedBoardId === boardId) { setExpandedBoardId(null); return; }
    setExpandedBoardId(boardId);
    if (boardEntries[boardId] !== undefined) return;
    setLoadingBoardId(boardId);
    try {
      const data = await getLeaderboardEntries(creds.username, creds.apiKey, { i: boardId, c: 25 });
      setBoardEntries(prev => ({ ...prev, [boardId]: data.results }));
    } catch (err) {
      if (err.message === 'AUTH_ERROR') handleAuthError();
      else setBoardEntries(prev => ({ ...prev, [boardId]: [] }));
    } finally {
      setLoadingBoardId(null);
    }
  }

  async function loadFollowing() {
    if (followingList !== null || loadingFollowing) return;
    setLoadingFollowing(true);
    try {
      const social = await fetchSocial(creds.username, creds.apiKey);
      const list = social.following?.results || [];
      setFollowingList(list);
      if (list.length) getSocialProfileMap(list.map(f => f.user)).then(setSocialProfileMap);
    } catch (err) {
      if (err?.message === 'AUTH_ERROR') handleAuthError();
      else setFollowingList([]);
    } finally {
      setLoadingFollowing(false);
    }
  }

  async function selectFriendForCompare(f) {
    setSelectedFriend(f);
    setShowFriendPicker(false);
    setFriendGameData(null);
    setLoadingFriendData(true);
    const u = new URL(window.location.href);
    u.searchParams.set('compare', f.user);
    history.replaceState(null, '', u.toString());
    try {
      const key = `ra_fg_${f.user}_${gameId}`;
      try {
        const raw = sessionStorage.getItem(key);
        if (raw) {
          const { ts, data } = JSON.parse(raw);
          if (Date.now() - ts < 5 * 60 * 1000) { setFriendGameData(data); return; }
        }
      } catch {}
      const data = await getGameInfoAndUserProgress(creds.username, creds.apiKey, { u: f.user, g: gameId });
      try { sessionStorage.setItem(key, JSON.stringify({ ts: Date.now(), data })); } catch {}
      setFriendGameData(data);
    } catch (err) {
      if (err?.message === 'AUTH_ERROR') handleAuthError();
    } finally {
      setLoadingFriendData(false);
    }
  }

  useEffect(() => {
    if (!compareUsername || !creds) return;
    getSocialProfileMap([compareUsername]).then(m => setSocialProfileMap(m));
    selectFriendForCompare({ user: compareUsername });
  }, []);

  useEffect(() => {
    if (tab !== 'details' || gameProgression !== null || loadingInfoExtra || !gameId || !creds) return;
    setLoadingInfoExtra(true);
    getGameProgression(creds.username, creds.apiKey, { i: gameId })
      .then(prog => setGameProgression(prog))
      .catch(err => { if (err.message === 'AUTH_ERROR') handleAuthError(); })
      .finally(() => setLoadingInfoExtra(false));
  }, [tab, gameId]);

  useEffect(() => {
    if (tab !== 'poc' || !pocSubset || pocReference !== null) return;
    fetch('./data/poc-pokemon.json')
      .then(r => r.json())
      .then(setPocReference)
      .catch(() => setPocReference({}));
  }, [tab, pocSubset, pocReference]);

  function switchTab(id) {
    setTab(id);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', id);
    history.replaceState(null, '', url.toString());
  }

  // Phone swipe between tabs, in the same order as the TabBar
  const tabContentRef = useRef(null);
  const tabIds = ['achievements', 'details', 'leaderboards', 'community', 'hashes', ...(pocSubset ? ['poc'] : [])];
  useSwipeTabs(tabContentRef, tabIds, tab, switchTab);

  // The compact header (.gstrip) shows once the tab bar is pinned under it, i.e. the real header has scrolled away
  const tabBarRef = useRef(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    if (!game || loading) return;
    const check = () => {
      const bar = tabBarRef.current;
      if (bar) setStuck(bar.getBoundingClientRect().top <= (parseFloat(getComputedStyle(bar).top) || 0) + 1);
    };
    check();
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    return () => { window.removeEventListener('scroll', check); window.removeEventListener('resize', check); };
  }, [game, loading]);

  const parsed   = useMemo(() => game ? parseTitle(game.title) : null, [game]);
  const shownTitle = parsed ? (parsed.isSubset && parsed.subsetName) || parsed.baseTitle || game.title : '';
  const achList  = useMemo(() => game ? Object.values(game.achievements) : [], [game]);

  const pocCheckpoints = useMemo(
    () => {
      if (!game || !pocSubset) return [];
      const cps = buildPocCheckpoints(achList, pocSubset);
      // Debug mode: flag checkpoints whose species count doesn't match their target
      if (localStorage.getItem('raDebugMode') === 'true') {
        const issues = checkPocTargets(cps);
        if (issues.length) console.warn('[POC] checkpoint counts off target — an achievement is likely grouped wrong:', issues);
      }
      return cps;
    },
    [game, pocSubset, achList]
  );
  const currentCheckpointKey = useMemo(() => {
    const active = pocCheckpoints.find(cp => !cp.markerAch || !cp.markerAch.dateEarned);
    return active ? active.key : (pocCheckpoints[pocCheckpoints.length - 1]?.key ?? null);
  }, [pocCheckpoints]);

  const friendAchMap = useMemo(() => {
    if (!friendGameData?.achievements) return new Map();
    return new Map(Object.values(friendGameData.achievements).map(a => [a.id, a]));
  }, [friendGameData]);

  const filteredSorted = useMemo(() => {
    let list = achList;
    if (filter === 'unlocked') list = list.filter(a => !!a.dateEarned);
    if (filter === 'locked')   list = list.filter(a => !a.dateEarned);
    if (typeFilter === 'progression') list = list.filter(a => a.type === 'progression' || a.type === 'win_condition');
    else if (typeFilter !== 'all')   list = list.filter(a => a.type === typeFilter);
    return [...list].sort((a, b) => {
      if (sort === 'points') return b.points - a.points;
      if (sort === 'date') {
        if (a.dateEarned && b.dateEarned) return new Date(b.dateEarned) - new Date(a.dateEarned);
        if (a.dateEarned) return -1;
        if (b.dateEarned) return 1;
        return a.displayOrder - b.displayOrder;
      }
      return a.displayOrder - b.displayOrder;
    });
  }, [achList, filter, sort, typeFilter]);

  // ── Difficulty curve: the set bucketed by unlock rate, with your share filled in ──
  const difficulty = useMemo(() => {
    const players = game?.numDistinctPlayersCasual || 0;
    if (!players || !achList.length) return null;
    const bands = DIFFICULTY_BANDS.map(b => ({ ...b, total: 0, unlocked: 0 }));
    achList.forEach(a => {
      const rate = (a.numAwarded || 0) / players;
      const band = bands.find(b => rate >= b.min) || bands[bands.length - 1];
      band.total++;
      if (a.dateEarned) band.unlocked++;
    });
    if (bands.every(b => b.total === 0)) return null;
    return { bands, max: Math.max(1, ...bands.map(b => b.total)) };
  }, [achList, game]);

  const unlockedCount   = useMemo(() => achList.filter(a => !!a.dateEarned).length, [achList]);
  const totalPoints     = useMemo(() => achList.reduce((s, a) => s + a.points, 0), [achList]);
  const earnedPoints    = useMemo(() => achList.filter(a => !!a.dateEarned).reduce((s, a) => s + a.points, 0), [achList]);
  const completionPct   = achList.length > 0 ? (unlockedCount / achList.length) * 100 : 0;
  const award           = game?.highestAwardKind ? AWARD_CONFIG[game.highestAwardKind] : null;
  const playtime        = game ? fmtPlaytime(game.userTotalPlaytime) : null;

  const pvBoard         = PREVIEW && pvView === 'board' && achList.length > 0;

  // Related dex entries: the parent game of a subset, the other Professor Oak subsets
  const related = !game ? [] : [
    ...(parsed?.isSubset && parentGame ? [{ id: game.parentGameId, title: parseTitle(parentGame.title).baseTitle, icon: parentGame.imageIcon, kind: 'Base game' }] : []),
    ...(pocSubset?.siblings ?? []).map(sb => ({ id: sb.id, title: `Professor Oak Challenge (${sb.label})`, icon: null, kind: 'Related subset' })),
  ].filter(r => r.id);

  const crumbs = [
    { label: 'Cheevodex', href: '../profile/' },
    ...(game?.consoleId
      ? [{ label: game.consoleName, href: `../console/?id=${game.consoleId}` }]
      : [{ label: null }]),
    { label: loading ? null : (parsed?.baseTitle || game?.title || null) },
  ];

  return (
    <div className="min-h-screen bg-page flex flex-col [overflow-x:clip]">
      <Topbar crumbs={crumbs} />

      {loading && PREVIEW && <PvSkeleton />}
      {loading && !PREVIEW && (
        <div className="flex-1 px-4 md:px-8 pt-6 max-w-4xl mx-auto w-full">
          <div className="shimmer h-40 rounded-[3px] mb-4" />
          <div className="flex gap-3 mb-4">
            {[...Array(4)].map((_, i) => <div key={i} className="shimmer h-14 flex-1 rounded-[3px]" />)}
          </div>
          {[...Array(8)].map((_, i) => (
            <div key={i} className="flex gap-3 py-3 border-b border-box">
              <div className="shimmer w-12 h-12 rounded-[3px] shrink-0" />
              <div className="flex-1 flex flex-col gap-1.5">
                <div className="shimmer h-3 w-40 rounded" />
                <div className="shimmer h-2.5 w-64 rounded" />
              </div>
            </div>
          ))}
        </div>
      )}

      {error && <ErrorState title={error.title} error={error.error} text={error.text} onRetry={error.noRetry ? null : undefined} href="../console/" hrefLabel="Browse consoles" />}

      {game && !loading && (
        <main className={`flex-1 flex flex-col min-w-0 ${PREVIEW ? 'pv-split' : ''}`}>
          {PREVIEW && <PvGameHeader game={game} parentGame={parentGame} parsed={parsed} title={shownTitle} award={award} inDev={activeClaims.length > 0}
            got={unlockedCount} total={achList.length} playtime={playtime} />}
          {/* ── Header: the entry's number, name and console, then progress as one line ── */}
          {!PREVIEW && <header className="phead ghead">
            {/* Background: the game's art blurred (doc-012); plain charcoal if none loads */}
            {(() => {
              const isFallback = img => !img || img.includes('000002');
              const heroBg = (!isFallback(game.imageIngame) ? game.imageIngame : null)
                          || (!isFallback(game.imageTitle)  ? game.imageTitle  : null)
                          || parentGame?.imageIngame || parentGame?.imageTitle;
              return heroBg ? <ArtBg urls={[getMediaUrl(heroBg)]} variant="art-header" /> : null;
            })()}
            {(() => {
              const started = unlockedCount > 0, done = completionPct >= 100;
              const prog = achList.filter(a => a.type === 'progression' || a.type === 'win_condition');
              const progDone = prog.filter(a => !!a.dateEarned).length;
              const MAX = 20;
              let marks = [];
              if (prog.length > 0) {
                const n = prog.length;
                if (n <= MAX) marks = Array.from({ length: n }, (_, i) => (i < progDone ? 'on' : ''));
                else {
                  const per = Math.ceil(n / MAX), segs = Math.ceil(n / per);
                  marks = Array.from({ length: segs }, (_, i) => {
                    const size = Math.min(per, n - i * per), part = Math.max(0, Math.min(size, progDone - i * per)) / size;
                    return part >= 1 ? 'on' : part > 0 ? 'part' : '';
                  });
                }
              }
              const lit = marks.filter(m => m === 'on').length;
              const tag = (color, children) => <span className="gh-tag" style={{ '--c': color }}>{children}</span>;
              return (
                <div className="gh-in">
                  <div className="gh-nav">
                    <BackLink href={game.consoleId ? `../console/?id=${game.consoleId}` : '../profile/'} />
                    {/* Dex number: the RA game ID, in the pixel face (doc-012) */}
                    <span className="dex-no lg art-shadow">Dex No.<b>{gameId}</b></span>
                    <a href={`${SITE_URL}/game/${gameId}`} target="_blank" rel="noreferrer" className="gh-ra art-shadow" aria-label="View on RetroAchievements">RA<ExternalLink size={12} /></a>
                  </div>

                  <div className="gh-id">
                    <div className={`phead-av game ${['mastered', 'completed'].includes(game.highestAwardKind) ? 'mastered' : game.highestAwardKind?.startsWith('beaten') ? 'beaten' : ''}`}>
                      <img src={getMediaUrl(game.imageIcon)} alt="" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h1 className="art-shadow">{shownTitle}</h1>
                      {/* A subset is named by its own name; the game it belongs to sits under it */}
                      {parsed?.isSubset && parsed.subsetName && (
                        <div className="gh-of art-shadow">
                          {parentGame && <img src={getMediaUrl(parentGame.imageIcon)} alt="" />}
                          <span>Subset of</span>
                          {/* RA's subset titles carry the game's name, so it shows even before (or without) the parent's own data */}
                          <a href={game.parentGameId ? `?id=${game.parentGameId}` : undefined}>{parentGame ? parseTitle(parentGame.title).baseTitle : parsed.baseTitle}</a>
                        </div>
                      )}
                      <div className="gh-meta">
                        <a href={`../console/?id=${game.consoleId}`} className="gh-con art-shadow"><Gamepad2 size={12} />{game.consoleName}</a>
                        {award && tag(award.color, <><award.Icon size={10} />{award.label}</>)}
                        {activeClaims.length > 0 && tag('var(--gold)', 'In dev')}
                        {parsed?.tags?.map(t => {
                          const tc = TILDE_TAG_COLORS[t] || TILDE_TAG_COLORS['Prototype'];
                          return <span key={t} className="gh-tag" style={{ borderColor: tc.border, background: tc.bg, color: tc.color }}>{t}</span>;
                        })}
                      </div>
                    </div>
                  </div>

                  {achList.length > 0 && (
                    <div className={`gh-prog ${done ? 'full' : ''}`}>
                      <div className="gh-nums">
                        {started && <b className="gh-pct num">{Math.floor(completionPct)}<small>%</small></b>}
                        <span className="gh-n"><b className="num">{unlockedCount}</b><i className="num">/{achList.length}</i></span>
                        <span className="gh-n pts"><b className="num">{earnedPoints.toLocaleString()}</b><i className="num">/{totalPoints.toLocaleString()}</i> pts</span>
                        <span className="gh-side">
                          {started
                            ? <>{playtime && <span className="num">{playtime}</span>}
                                {game.numAwardedToUserHardcore > 0
                                  ? <span className="text-gold" title="Hardcore"><Flame size={12} /><span className="gh-mode">Hardcore</span></span>
                                  : <span title="Softcore"><Feather size={12} /><span className="gh-mode">Softcore</span></span>}</>
                            : <span><Users size={12} />{game.numDistinctPlayersCasual.toLocaleString()} players</span>}
                        </span>
                      </div>
                      {started && <div className="gh-bar" role="img" aria-label={`${Math.floor(completionPct)}% complete`}><u style={{ width: `${Math.min(100, completionPct)}%` }} /></div>}
                      {marks.length > 0 && (
                        <div className="dpath">
                          <span className="dpath-l"><Trophy size={12} className="text-gold" />Progression</span>
                          <span className="dpath-t" style={{ '--done': marks.length > 1 ? `calc((100% - 8px) * ${Math.max(0, lit - 1) / (marks.length - 1)})` : '0%' }}>
                            {marks.map((m, i) => <i key={i} className={m} />)}
                          </span>
                          <span className="dpath-n">{progDone}<span>/{prog.length}</span></span>
                        </div>
                      )}
                    </div>
                  )}
                  {/* The dex's facts, labelled, from md; phones have them in the Info tab */}
                  <dl className="dsum hidden md:grid">
                    {[
                      ['Developer', game.developer],
                      ['Publisher', game.publisher],
                      ['Genre', game.genre],
                      ['Released', fmtReleased(game.released)],
                      ['Players', game.numDistinctPlayersCasual ? game.numDistinctPlayersCasual.toLocaleString() : null],
                    ].filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd title={v}>{v}</dd></div>)}
                  </dl>
                </div>
              );
            })()}
          </header>}

          {/* ── Claims banner ── */}
          {activeClaims.length > 0 && (
            <div className="border-b border-line bg-gold/[0.06]">
              <div className="max-w-4xl mx-auto px-4 md:px-8 py-2 flex items-center gap-2.5">
                <AlertTriangle size={13} className="shrink-0" style={{ color: 'var(--gold)' }} />
                <span className="text-[11px] text-ink-2 leading-snug">
                  Achievement set actively claimed by{' '}
                  {activeClaims.map((c, i, arr) => (
                    <span key={c.user}>
                      <a href={`../profile/?u=${c.user}`}
                        className="transition-colors hover:text-gold-hi" style={{ color: 'var(--gold)' }}>{c.user}</a>
                      {i < arr.length - 1 ? ', ' : ''}
                    </span>
                  ))}
                  {' '}— set may still be changing
                </span>
              </div>
            </div>
          )}

          {/* ── Compact header: the game's name and progress, pinned above the tabs once the header is gone ── */}
          <div className={`gstrip ${stuck ? 'on' : ''} ${completionPct >= 100 ? 'full' : ''}`} aria-hidden="true">
            <div className="gstrip-in" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
              <img src={getMediaUrl(game.imageIcon)} alt="" />
              <span className="gstrip-t"><b>{shownTitle}</b><span className="dex-no">Dex No.<b>{gameId}</b></span></span>
              {achList.length > 0 && <span className="gstrip-n num"><b>{Math.floor(completionPct)}%</b> {unlockedCount}/{achList.length}</span>}
            </div>
            <u style={{ width: `${Math.min(100, completionPct)}%` }} />
          </div>

          {/* ── Tab bar (assets/tabs.js) ── */}
          <TabBar barRef={tabBarRef} className={`gtabs ${PREVIEW ? 'px-1 md:px-4' : 'px-2 md:px-[max(1.375rem,calc((100%_-_56rem)/2_+_1.375rem))]'}`} active={tab} onChange={switchTab} tabs={[
            { id: 'achievements', label: 'Achievements', count: achList.length, icon: <Trophy size={15} /> },
            { id: 'details',      label: 'Info',         icon: <Info size={15} /> },
            { id: 'leaderboards', label: 'Leaderboards', icon: <ListOrdered size={15} /> },
            { id: 'community',    label: 'Community',    icon: <MessageSquare size={15} /> },
            { id: 'hashes',       label: 'Hashes',       icon: <Hash size={15} /> },
            ...(pocSubset ? [{ id: 'poc', label: 'Professor Oak', icon: <Compass size={15} /> }] : []),
          ]} />

          <div ref={tabContentRef} className="pv-fill flex-1 flex flex-col min-w-0">
          {/* ── Achievements tab ── */}
          {tab === 'achievements' && PREVIEW && achList.length > 0 && (
            <div className="pv-bar">
              <div className="pv-sw" role="group" aria-label="View">
                <button type="button" className={pvView === 'board' ? 'on' : ''} aria-pressed={pvView === 'board'} onClick={() => setPvView('board')}><LayoutGrid size={14} />Board</button>
                <button type="button" className={pvView === 'list' ? 'on' : ''} aria-pressed={pvView === 'list'} onClick={() => setPvView('list')}><List size={14} />List</button>
              </div>
            </div>
          )}
          {tab === 'achievements' && pvBoard && <PvBoard achs={achList} players={game.numDistinctPlayersCasual} pick={pvPick} onPick={setPvPick} />}
          {PREVIEW && tab === 'achievements' && (() => {
            const isStory = a => a.type === 'progression' || a.type === 'win_condition';
            const row = a => <PvAch key={a.id} ach={a} casual={game.numDistinctPlayersCasual} hardcore={game.numDistinctPlayersHardcore}
              friend={!selectedFriend ? undefined : loadingFriendData ? null : { user: selectedFriend.user, got: !!friendAchMap.get(a.id)?.dateEarned }} />;
            const story = filteredSorted.filter(isStory), rest = filteredSorted.filter(a => !isStory(a));
            const parts = filter === 'all' && typeFilter === 'all' && sort === 'order' && story.length > 0 && rest.length > 0;
            const part = (title, l) => { const miss = l.filter(a => a.type === 'missable').length; return <React.Fragment key={title}>
              <h2 className="pv-h">{title}<span>{l.filter(a => a.dateEarned).length} of {l.length}{miss > 0 && <>, <span className="text-warn">{miss} missable</span></>}</span></h2><div className="pv-acs">{l.map(row)}</div>
            </React.Fragment>; };
            const theirs = selectedFriend && !loadingFriendData ? [...friendAchMap.values()].filter(a => a.dateEarned).length : 0;
            const chip = (label, n, on, onClick) => <button key={label} type="button" onClick={onClick} aria-pressed={on} className={`fchip ${on ? 'on' : ''}`}>{label}<span className="n num">{n}</span></button>;
            return <>
              {achList.length === 0 && <PvNone title="No achievements yet">Nobody has made a set for this game.</PvNone>}
              {!pvBoard && achList.length > 0 && <>
                <PvSky achs={achList} players={game.numDistinctPlayersCasual} />
                <div className="pv-tools !pt-5"><div className="frow" role="group" aria-label="Show">
                  {chip('All', achList.length, filter === 'all', () => setFilter('all'))}
                  {chip('Unlocked', unlockedCount, filter === 'unlocked', () => setFilter('unlocked'))}
                  {chip('Locked', achList.length - unlockedCount, filter === 'locked', () => setFilter('locked'))}
                  {[['progression', 'Story', achList.filter(isStory).length], ['missable', 'Missable', achList.filter(a => a.type === 'missable').length]].filter(o => o[2] > 0)
                    .map(([v, l, n]) => chip(l, n, typeFilter === v, () => setTypeFilter(typeFilter === v ? 'all' : v)))}
                </div></div>
                <div className="pv-tools">
                  <span className="fselect-w !max-w-none flex-1"><select value={sort} onChange={e => setSort(e.target.value)} className="fselect" aria-label="Sort"><option value="order">In the set's order</option><option value="points">Most points first</option><option value="date">Last unlocked first</option></select></span>
                  <button type="button" className={`fchip ${showFriendPicker ? 'on' : ''}`} aria-expanded={showFriendPicker} onClick={() => { if (!showFriendPicker) loadFollowing(); setShowFriendPicker(!showFriendPicker); }}>
                    {loadingFollowing ? <Loader size={14} className="animate-spin" /> : <Users size={14} />}{selectedFriend ? 'Change friend' : 'Compare'}
                  </button>
                </div>
                {showFriendPicker && (followingList?.length > 0
                  ? <div className="fstrip pv-pick" role="group" aria-label="Compare with">{followingList.map(f => <button key={f.user} type="button" className={`fpal ${selectedFriend?.user === f.user ? 'on' : ''}`} onClick={() => selectFriendForCompare(f)}><span className="fpal-av"><img src={picOf(f.user, socialProfileMap.get(f.user)?.userPic || f.userPic)} alt="" onError={e => { e.currentTarget.style.visibility = 'hidden'; }} /></span><span className="fpal-name">{f.user}</span></button>)}</div>
                  : <p className="pv-note !pt-0">{loadingFollowing ? 'Loading the people you follow.' : 'You don’t follow anyone on RetroAchievements yet.'}</p>)}
                {selectedFriend && <div className="pv-vsf">
                  <PvRow small img={picOf(selectedFriend.user, socialProfileMap.get(selectedFriend.user)?.userPic || selectedFriend.userPic)} title={selectedFriend.user} sub={loadingFriendData ? 'Loading their progress' : `has ${theirs} of ${achList.length}, you have ${unlockedCount}`} p={achList.length ? theirs / achList.length * 100 : 0}
                    end={<button type="button" className="x" aria-label="Stop comparing" onClick={() => { setSelectedFriend(null); setFriendGameData(null); const u = new URL(window.location.href); u.searchParams.delete('compare'); history.replaceState(null, '', u.toString()); }}><X size={18} /></button>} />
                </div>}
                {filteredSorted.length === 0 ? <PvNone title="No achievement matches"><button type="button" className="fchip on" onClick={() => { setFilter('all'); setTypeFilter('all'); }}>Clear filters</button></PvNone>
                  : parts ? [part('Story', story), part('Everything else', rest)] : <div className="pv-acs">{filteredSorted.map(row)}</div>}
              </>}
              {related.length > 0 && <>
                <h2 className="pv-h">See also</h2>
                {related.map(r => <PvRow key={r.id} small href={`?id=${r.id}`} img={r.icon ? getMediaUrl(r.icon) : null} title={r.title} sub={`${r.kind}, No. ${r.id}`} />)}
              </>}
            </>;
          })()}
          {!PREVIEW && tab === 'achievements' && (
            <div className="flex-1 max-w-4xl mx-auto w-full px-4 md:px-8 py-4">
              {/* ── Difficulty curve ── */}
              {difficulty && (
                <div className="mb-3 bg-box border border-line rounded-[3px] p-2.5">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[11px] uppercase tracking-wider text-ink-3">Difficulty curve</span>
                    <span className="text-[11px] text-ink-3 ml-auto">share of {game.numDistinctPlayersCasual.toLocaleString()} players who unlocked each</span>
                  </div>
                  {/* Columns are capped at 46px and centred rather than stretched across the
                      card — filling the width rendered them as 157×40px slabs with no readable
                      silhouette, and the silhouette is the point of a curve. `flex-1` with a
                      max-width keeps them from overflowing on narrow phones. */}
                  {/* items-start, not items-end: every plot is a fixed 80px, so aligning tops
                      aligns the baselines. With items-end a wrapped label ("Ultra rare") makes its
                      column taller and shunts that bar upward off the baseline. */}
                  <div className="flex items-start justify-center gap-2 sm:gap-4">
                    {difficulty.bands.map(b => (
                      <div key={b.key} className="flex-1 max-w-[46px] flex flex-col items-center gap-1 min-w-0">
                        <div className="w-full flex items-end" style={{ height: '80px' }}>
                          <div className="w-full flex flex-col justify-end rounded-t-[3px] overflow-hidden"
                            style={{ height: `${Math.max((b.total / difficulty.max) * 80, b.total ? 4 : 1)}px`, background: 'var(--track)' }}>
                            <div style={{ height: `${b.total ? (b.unlocked / b.total) * 100 : 0}%`, background: b.color }} />
                          </div>
                        </div>
                        <span className="text-[11px] tabular-nums leading-none" style={{ color: b.unlocked > 0 ? b.color : 'var(--ink-3)' }}>
                          {b.unlocked}<span className="text-ink-3">/{b.total}</span>
                        </span>
                        <span className="text-[10px] text-ink-3 text-center w-full" style={{ lineHeight: 1.15 }}>{b.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Controls (Savepoint's filter chips; .frow / .fchip / .fbar in assets/ui.css): status and type chips
                   with counts in one row, then the count, sort and compare */}
              <div className="flex flex-col mb-3 gap-2.5">
                <div className="frow" role="group" aria-label="Show">
                  {[
                    { value: 'all',      label: 'All',      n: achList.length },
                    { value: 'unlocked', label: 'Unlocked', n: unlockedCount, Icon: Trophy },
                    { value: 'locked',   label: 'Locked',   n: achList.length - unlockedCount, Icon: Lock },
                  ].map(opt => (
                    <button key={opt.value} type="button" onClick={() => setFilter(opt.value)} aria-pressed={filter === opt.value}
                      className={`fchip ${filter === opt.value ? 'on' : ''}`}>
                      {opt.Icon && <opt.Icon size={12} />}{opt.label}<span className="n num">{opt.n}</span>
                    </button>
                  ))}
                  <span className="fsep" />
                  {[
                    { value: 'progression', label: 'Progression', n: achList.filter(a => a.type === 'progression' || a.type === 'win_condition').length, Icon: Trophy, color: TYPE_CONFIG.progression.color },
                    { value: 'missable',    label: 'Missable',    n: achList.filter(a => a.type === 'missable').length, Icon: AlertTriangle, color: TYPE_CONFIG.missable.color },
                  ].filter(opt => opt.n > 0).map(opt => (
                    <button key={opt.value} type="button" onClick={() => setTypeFilter(typeFilter === opt.value ? 'all' : opt.value)} aria-pressed={typeFilter === opt.value}
                      className={`fchip ${typeFilter === opt.value ? 'on' : ''}`}>
                      <opt.Icon size={12} style={{ color: opt.color }} />{opt.label}<span className="n num">{opt.n}</span>
                    </button>
                  ))}
                </div>
                <div className="fbar">
                  <span className="fmeta flex-1 min-w-0"><b className="num">{filteredSorted.length}</b> of {achList.length}</span>
                  <span className="fselect-w">
                    <select value={sort} onChange={e => setSort(e.target.value)} className="fselect" aria-label="Sort">
                      <option value="order">Default order</option>
                      <option value="points">Points</option>
                      <option value="date">Unlock date</option>
                    </select>
                  </span>
                {/* Compare with a friend */}
                <div className="relative shrink-0">
                  <button type="button"
                    onClick={() => { loadFollowing(); setShowFriendPicker(true); }}
                    className={`fchip !h-[34px] ${selectedFriend ? 'on' : ''}`}>
                    {loadingFollowing ? <Loader size={12} className="animate-spin" /> : <Users size={12} />}
                    {selectedFriend ? 'Change' : 'Compare'}
                    <ChevronDown size={12} />
                  </button>
                  {showFriendPicker && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setShowFriendPicker(false)} />
                      <div className="absolute top-full right-0 z-50 mt-1 w-56 bg-bar border border-line rounded-[3px] shadow-2xl overflow-hidden">
                        {!followingList || followingList.length === 0 ? (
                          <div className="px-3 py-4 text-[11px] text-ink-3 text-center">
                            {loadingFollowing ? 'Loading…' : 'No following found.'}
                          </div>
                        ) : (
                          <div className="max-h-56 overflow-y-auto">
                            {followingList.map(f => (
                              <button key={f.user} type="button"
                                onClick={() => selectFriendForCompare(f)}
                                className="w-full flex items-center gap-2 px-2.5 py-2 hover:bg-box transition-colors text-left">
                                <img src={(socialProfileMap.get(f.user)?.userPic || f.userPic) ? getMediaUrl(socialProfileMap.get(f.user)?.userPic || f.userPic) : `${MEDIA_URL}/UserPic/${f.user}.png`}
                                  alt={f.user}
                                  className="w-5 h-5 rounded-full border border-well shrink-0 object-cover bg-box"
                                  onError={e => { e.currentTarget.style.visibility = 'hidden'; }} />
                                <span className="text-[11px] text-ink truncate">{f.user}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
                </div>
              </div>

              {/* Selected friend banner */}
              {selectedFriend && (
                <div className="flex items-center gap-2.5 px-3 py-2 mb-2 bg-box-hi border border-line rounded-sm">
                  <img
                    src={(socialProfileMap.get(selectedFriend.user)?.userPic || selectedFriend.userPic) ? getMediaUrl(socialProfileMap.get(selectedFriend.user)?.userPic || selectedFriend.userPic) : `${MEDIA_URL}/UserPic/${selectedFriend.user}.png`}
                    alt={selectedFriend.user}
                    className="w-6 h-6 rounded-full border border-well shrink-0 object-cover bg-bar"
                    onError={e => { e.currentTarget.style.visibility = 'hidden'; }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] uppercase tracking-wider text-ink-3">Comparing with</div>
                    <div className="text-[11px] font-semibold text-gold truncate">{selectedFriend.user}</div>
                    {!loadingFriendData && friendAchMap.size > 0 && (() => {
                      const total = achList.length;
                      const hc    = [...friendAchMap.values()].filter(a => a.dateEarnedHardcore).length;
                      const sc    = [...friendAchMap.values()].filter(a => a.dateEarned && !a.dateEarnedHardcore).length;
                      const hcPct = total > 0 ? (hc / total) * 100 : 0;
                      const scPct = total > 0 ? ((hc + sc) / total) * 100 : 0;
                      return (
                        <div className="flex items-center gap-2 mt-1">
                          <div className="flex-1 relative h-[3px] bg-bar rounded-full overflow-hidden">
                            <div className="absolute top-0 left-0 h-full rounded-full bg-ink-2" style={{ width: `${scPct}%` }} />
                            <div className="absolute top-0 left-0 h-full rounded-full bg-gold" style={{ width: `${hcPct}%` }} />
                          </div>
                          <span className="text-[11px] shrink-0 tabular-nums" style={{ color: hcPct > 0 ? 'var(--gold)' : 'var(--ink-2)' }}>
                            {(hcPct > 0 ? hcPct : scPct).toFixed(1)}%
                          </span>
                        </div>
                      );
                    })()}
                  </div>
                  {loadingFriendData && <Loader size={10} className="animate-spin shrink-0" style={{ color: 'var(--ink-3)' }} />}
                  <button type="button"
                    onClick={() => { setSelectedFriend(null); setFriendGameData(null); const u = new URL(window.location.href); u.searchParams.delete('compare'); history.replaceState(null, '', u.toString()); }}
                    aria-label="Stop comparing" className="grid place-items-center w-8 h-8 -mr-1.5 text-ink-3 hover:text-ink transition-colors shrink-0">
                    <X size={15} />
                  </button>
                </div>
              )}

              {/* List */}
              <div className="flex flex-col gap-1.5">
                {filteredSorted.length === 0 ? (
                  <div className="py-10 text-center text-[11px] text-ink-3">
                    {achList.length === 0 ? 'This game has no achievements yet.' : 'No achievements match these filters.'}
                    {achList.length > 0 && <div className="mt-3"><button type="button" className="fchip" onClick={() => { setFilter('all'); setTypeFilter('all'); }}>Clear filters</button></div>}
                  </div>
                ) : (() => {
                  const row = ach => (
                    <AchievementRow
                      key={ach.id}
                      ach={ach}
                      totalPlayersCasual={game.numDistinctPlayersCasual}
                      totalPlayersHardcore={game.numDistinctPlayersHardcore}
                      friendUser={selectedFriend ? selectedFriend.user : undefined}
                      friendAch={selectedFriend ? (loadingFriendData ? null : friendAchMap.get(ach.id)) : undefined}
                    />
                  );
                  // Default view reads like a guide: the progression path in set order, then the rest.
                  // Any filter, type or sort shows the plain list
                  const isProg = a => a.type === 'progression' || a.type === 'win_condition';
                  const prog = filteredSorted.filter(isProg);
                  const chaptered = filter === 'all' && typeFilter === 'all' && sort === 'order' && prog.length > 0 && prog.length < filteredSorted.length;
                  if (!chaptered) return filteredSorted.map(row);
                  const side = filteredSorted.filter(a => !isProg(a));
                  const chapter = (title, sub, list) => {
                    const done = list.filter(a => !!a.dateEarned).length;
                    const missable = list.filter(a => a.type === 'missable').length;
                    return (
                      <React.Fragment key={title}>
                        <div className="dchap">
                          <span className="dchap-t">{title}</span>
                          <span className="dchap-s">{sub}{missable > 0 && <> · <span className="text-warn">{missable} missable</span></>}</span>
                          <span className="dchap-n"><b>{done}</b>/{list.length}</span>
                        </div>
                        {list.map(row)}
                      </React.Fragment>
                    );
                  };
                  return [
                    chapter('Progression', 'needed to beat the game', prog),
                    chapter('Everything else', 'side content and extras', side),
                  ];
                })()}
              </div>

              {/* See also: related dex entries */}
              {related.length > 0 && (
                  <div className="mt-6">
                    <div className="flex items-center gap-2 border-b border-line pb-1.5 mb-3">
                      <span className="sec-mark" />
                      <span className="sec-t">See also</span>
                    </div>
                    <div className="seealso">
                      {related.map(r => (
                        <a key={r.id} href={`?id=${r.id}`}>
                          {r.icon ? <img src={getMediaUrl(r.icon)} alt="" /> : <span className="w-8 h-8 shrink-0 rounded-[2px] bg-well" />}
                          <span className="min-w-0 flex flex-col">
                            <span className="dex-no">Dex No.<b>{r.id}</b> · {r.kind}</span>
                            <span className="t">{r.title}</span>
                          </span>
                        </a>
                      ))}
                    </div>
                  </div>
              )}
            </div>
          )}

          {/* ── The other tabs in the preview build ── */}
          {PREVIEW && tab === 'details' && <PvInfo game={game} parentGame={parentGame} times={gameProgression} loadingTimes={loadingInfoExtra} updated={gameExtended?.updated} />}
          {PREVIEW && tab === 'leaderboards' && <>
            {loadingLeaderboards && <PvWait head />}
            {tabErrors.leaderboards && <ErrorState as="h2" title="Leaderboards didn't load" error={tabErrors.leaderboards} onRetry={() => retryTab('leaderboards')} />}
            {leaderboards && (leaderboards.length === 0 ? <PvNone title="No leaderboards">This game has none.</PvNone>
              : <PvBoards boards={leaderboards} scorers={topScorers} mine={userLbMap} me={creds?.username} open={expandedBoardId} onToggle={toggleBoard} entries={boardEntries} loadingId={loadingBoardId} />)}
          </>}
          {PREVIEW && tab === 'community' && <>
            {loadingCommunity && <PvWait head small n={8} />}
            {tabErrors.community && <ErrorState as="h2" title="Community didn't load" error={tabErrors.community} onRetry={() => retryTab('community')} />}
            {!loadingCommunity && communityMasters !== null && <PvCommunity masters={communityMasters} comments={communityComments} total={commentsTotal} loadingMore={loadingMoreComments} onMore={loadMoreComments} />}
          </>}
          {PREVIEW && tab === 'hashes' && <>
            {loadingHashes && <PvWait head />}
            {tabErrors.hashes && <ErrorState as="h2" title="Hashes didn't load" error={tabErrors.hashes} onRetry={() => retryTab('hashes')} />}
            {hashes && (hashes.length === 0 ? <PvNone title="No files listed">RetroAchievements has no hashes for this game.</PvNone> : <PvHashes hashes={hashes} />)}
          </>}

          {/* ── Details tab ── */}
          {!PREVIEW && tab === 'details' && (
            <div className="flex-1 max-w-4xl mx-auto w-full px-4 md:px-8 py-4">

              {/* Media gallery */}
              {(game.imageBoxArt || game.imageTitle || game.imageIngame) && (
                <div className="mb-5">
                  <div className="flex items-center gap-2 pb-2 mb-3 border-b border-line">
                    <span className="sec-mark" />
                    <span className="sec-t">Media</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {[
                      { src: game.imageBoxArt  && !game.imageBoxArt.includes('000002')  ? game.imageBoxArt  : parentGame?.imageBoxArt,  label: 'Box Art'      },
                      { src: game.imageTitle   && !game.imageTitle.includes('000002')   ? game.imageTitle   : parentGame?.imageTitle,   label: 'Title Screen' },
                      { src: game.imageIngame  && !game.imageIngame.includes('000002')  ? game.imageIngame  : parentGame?.imageIngame,  label: 'In-Game'      },
                    ].filter(m => m.src).map(m => (
                      <div key={m.label} className="flex flex-col gap-1">
                        <a href={getMediaUrl(m.src)} target="_blank" rel="noreferrer"
                          className="block rounded-[2px] border border-line overflow-hidden hover:border-ink-3 transition-colors bg-bar">
                          <img src={getMediaUrl(m.src)} alt={m.label} className="w-full object-cover" />
                        </a>
                        <span className="text-[11px] text-ink-3 uppercase tracking-wider text-center">{m.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Time to Beat */}
              {loadingInfoExtra && (
                <div className="mb-5">
                  <div className="flex items-center gap-2 pb-2 mb-3 border-b border-line">
                    <span className="sec-mark" />
                    <span className="sec-t">Time to Beat</span>
                  </div>
                  <div className="sledger dledger info-lines">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="shimmer h-3.5 rounded-[2px]" />
                    ))}
                  </div>
                </div>
              )}
              {gameProgression && [
                { label: 'Beat',           value: gameProgression.medianTimeToBeat,          color: 'var(--accent)' },
                { label: 'Beat (Hardcore)', value: gameProgression.medianTimeToBeatHardcore,  color: 'var(--gold)' },
                { label: 'Complete',        value: gameProgression.medianTimeToComplete,       color: 'var(--accent)' },
                { label: 'Master',          value: gameProgression.medianTimeToMaster,         color: 'var(--gold)' },
              ].some(c => c.value) && (
                <div className="mb-5">
                  <div className="flex items-center gap-2 pb-2 mb-3 border-b border-line">
                    <span className="sec-mark" />
                    <span className="sec-t">Time to Beat</span>
                    <span className="text-[11px] text-ink-3 ml-1">median</span>
                  </div>
                  <div className="sledger dledger info-lines">
                    {[
                      { label: 'Beat',            value: gameProgression.medianTimeToBeat,          color: 'var(--ink)' },
                      { label: 'Beat (hardcore)', value: gameProgression.medianTimeToBeatHardcore,  color: 'var(--gold)' },
                      { label: 'Complete',        value: gameProgression.medianTimeToComplete,       color: 'var(--ink)' },
                      { label: 'Master',          value: gameProgression.medianTimeToMaster,         color: 'var(--gold)' },
                    ].filter(c => c.value).map(c => (
                      <div key={c.label} className="dl-row">
                        <span className="dl-k">{c.label}</span><span className="dl-dots" />
                        <span className="dl-v" style={{ color: c.color }}>{fmtPlaytime(c.value)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Metadata */}
              <div className="mb-5">
                <div className="flex items-center gap-2 pb-2 mb-3 border-b border-line">
                  <span className="sec-mark" />
                  <span className="sec-t">Info</span>
                </div>
                <div className="sledger dledger info-lines">
                  {[
                    { label: 'Console',    value: game.consoleName,   icon: <Gamepad2 size={12} /> },
                    { label: 'Developer',  value: game.developer,     icon: <Code     size={12} /> },
                    { label: 'Publisher',  value: game.publisher,     icon: <BookOpen size={12} /> },
                    { label: 'Genre',      value: game.genre,         icon: <Tag      size={12} /> },
                    { label: 'Released',   value: fmtReleased(game.released), icon: <Calendar size={12} /> },
                    { label: 'Players',    value: game.numDistinctPlayersCasual ? game.numDistinctPlayersCasual.toLocaleString() : null, icon: <Users size={12} /> },
                    gameExtended?.updated
                      ? { label: 'Set updated', value: formatDate(gameExtended.updated), icon: <Calendar size={12} /> }
                      : null,
                  ].filter(Boolean).filter(r => r.value).map(r => (
                    <div key={r.label} className="dl-row">
                      <span className="dl-k inline-flex items-center gap-2"><span className="text-ink-3">{r.icon}</span>{r.label}</span>
                      <span className="dl-dots" />
                      <span className="dl-v" style={{ fontFamily: 'var(--font)', fontWeight: 500 }}>{r.value}</span>
                    </div>
                  ))}
                </div>

              </div>

              {/* Links */}
              {(game.guideUrl || game.forumTopicId) && (
                <div>
                  <div className="flex items-center gap-2 pb-2 mb-3 border-b border-line">
                    <span className="sec-mark" />
                    <span className="sec-t">Links</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {game.guideUrl && (
                      <a href={game.guideUrl} target="_blank" rel="noreferrer"
                        className="flex items-center gap-1.5 text-[11px] text-ink-2 hover:text-accent border border-line hover:border-accent bg-bar px-3 py-1.5 rounded-[2px] transition-colors">
                        <BookOpen size={12} /> Game Guide
                      </a>
                    )}
                    {game.forumTopicId && (
                      <a href={`${SITE_URL}/viewtopic.php?t=${game.forumTopicId}`} target="_blank" rel="noreferrer"
                        className="flex items-center gap-1.5 text-[11px] text-ink-2 hover:text-accent border border-line hover:border-accent bg-bar px-3 py-1.5 rounded-[2px] transition-colors">
                        <MessageSquare size={12} /> Forum Thread
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── Leaderboards tab ── */}
          {!PREVIEW && tab === 'leaderboards' && (
            <div className="flex-1 max-w-4xl mx-auto w-full px-4 md:px-8 py-4">

              {loadingLeaderboards && (
                <div className="flex items-center gap-2 py-8 justify-center text-ink-3 text-[11px]">
                  <Loader size={14} className="animate-spin" /> Loading leaderboards…
                </div>
              )}

              {leaderboards && leaderboards.length === 0 && (
                <div className="py-8 text-center text-[12px] text-ink-3">No leaderboards for this game.</div>
              )}
              {tabErrors.leaderboards && <ErrorState as="h2" title="Leaderboards didn't load" error={tabErrors.leaderboards} onRetry={() => retryTab('leaderboards')} />}

              {leaderboards && leaderboards.length > 0 && (
                <div className="flex flex-col md:flex-row gap-5 md:items-start">

                  {/* Top Scorers */}
                  {topScorers && topScorers.length > 0 && (
                    <div className="w-full md:w-[200px] md:shrink-0">
                      <div className="flex items-center gap-2 pb-2 mb-2 border-b border-line">
                        <span className="sec-mark" />
                        <span className="sec-t">Top Scorers</span>
                      </div>
                      <div className="bg-box border border-line rounded-[2px] divide-y divide-line overflow-y-auto max-h-[220px]">
                        {topScorers.map((s, i) => (
                          <div key={s.ulid || s.user} className="flex items-center gap-3 px-3 py-2">
                            <span className="text-[11px] font-bold w-5 text-right shrink-0"
                              style={{ color: i === 0 ? 'var(--gold)' : i === 1 ? 'var(--ink-2)' : i === 2 ? 'var(--bronze)' : 'var(--ink-3)' }}>
                              #{i + 1}
                            </span>
                            <img src={s.userPic ? getMediaUrl(s.userPic) : `${MEDIA_URL}/UserPic/${s.user}.png`} alt={s.user}
                              className="w-6 h-6 rounded-full border border-line bg-bar object-cover shrink-0" />
                            <a href={`../profile/?u=${s.user}`}
                              className="flex-1 text-[11px] font-medium transition-colors hover:text-ink truncate"
                              style={{ color: s.user === creds?.username ? 'var(--aqua)' : 'var(--ink)' }}>
                              {s.user}
                            </a>
                            <span className="text-[11px] font-bold text-gold shrink-0">{s.totalScore.toLocaleString()}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Board list */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 pb-2 mb-2 border-b border-line">
                      <span className="sec-mark" />
                      <span className="sec-t">Boards</span>
                      <span className="text-[11px] text-ink-3">({leaderboards.length})</span>
                    </div>
                  <div className="flex flex-col gap-1.5">
                    {leaderboards.map(lb => {
                      const fmtColor = lb.format === 'SCORE' ? 'var(--gold)' : ['TIME', 'TIMESECS', 'MILLISECS'].includes(lb.format) ? 'var(--accent)' : 'var(--ink-2)';
                      const userEntry = userLbMap[lb.id];
                      const isExpanded = expandedBoardId === lb.id;
                      const entries = boardEntries[lb.id];
                      const isLoadingThis = loadingBoardId === lb.id;

                      return (
                        <div key={lb.id} className="bg-box border border-line rounded-[2px] overflow-hidden">
                          {/* Collapsed header — clickable */}
                          <button type="button" onClick={() => toggleBoard(lb.id)}
                            className="w-full text-left px-3 py-2.5 hover:bg-box-hi transition-colors">
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <span className="text-[12px] font-medium text-ink leading-snug">{lb.title}</span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="text-[11px] font-bold uppercase tracking-wider px-1.5 py-[2px] rounded-sm border"
                                  style={{ color: fmtColor, borderColor: `color-mix(in srgb, ${fmtColor} 25.1%, transparent)`, background: `color-mix(in srgb, ${fmtColor} 7.8%, transparent)` }}>
                                  {({ SCORE: 'Score', TIME: 'Time', TIMESECS: 'Time (s)', MILLISECS: 'Time (ms)', VALUE: 'Value' })[lb.format] ?? lb.format}
                                </span>
                                <span className="text-ink-3" style={{ fontSize: 10 }}>{isExpanded ? '▲' : '▼'}</span>
                              </div>
                            </div>
                            {lb.description && (
                              <p className="text-[11px] text-ink-3 leading-snug mb-1.5">{lb.description}</p>
                            )}
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              {userEntry ? (
                                <span className="text-[11px] px-1.5 py-[2px] rounded-sm border"
                                  style={{ color: 'var(--aqua)', borderColor: 'rgb(var(--c-aqua) / 0.3)', background: 'rgb(var(--c-aqua) / 0.08)' }}>
                                  Your Entry: #{userEntry.rank} · {userEntry.formattedScore}
                                </span>
                              ) : <span />}
                              {lb.topEntry && (
                                <span className="text-[11px] text-ink-3">
                                  👑 {lb.topEntry.user} · {lb.topEntry.formattedScore}
                                </span>
                              )}
                            </div>
                          </button>

                          {/* Expanded entries */}
                          {isExpanded && (
                            <div className="border-t border-line">
                              {isLoadingThis && (
                                <div className="flex items-center gap-2 py-4 justify-center text-ink-3 text-[11px]">
                                  <Loader size={12} className="animate-spin" /> Loading…
                                </div>
                              )}
                              {entries && entries.length === 0 && (
                                <div className="py-4 text-center text-[11px] text-ink-3">No entries yet.</div>
                              )}
                              {entries && entries.length > 0 && (
                                <div className="divide-y divide-line">
                                  {entries.map(e => {
                                    const isMe = e.user === creds?.username;
                                    return (
                                      <div key={e.ulid || e.user}
                                        className={`flex items-center gap-3 px-3 py-2 border-l-[3px] ${isMe ? 'bg-box-hi' : ''}`}
                                        style={{ borderLeftColor: isMe ? 'var(--aqua)' : 'transparent' }}>
                                        <span className="text-[11px] font-bold w-5 text-right shrink-0 text-ink-3">#{e.rank}</span>
                                        <img src={e.userPic ? getMediaUrl(e.userPic) : `${MEDIA_URL}/UserPic/${e.user}.png`} alt={e.user}
                                          className="w-6 h-6 rounded-full border border-line bg-bar object-cover shrink-0" />
                                        <a href={`../profile/?u=${e.user}`}
                                          className="flex-1 text-[11px] transition-colors hover:text-ink"
                                          style={{ color: isMe ? 'var(--aqua)' : 'var(--ink)' }}>
                                          {e.user}
                                        </a>
                                        <span className="text-[11px] font-bold text-gold">{e.formattedScore}</span>
                                        <span className="text-[11px] text-ink-3 shrink-0">{formatDate(e.dateSubmitted)}</span>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── Community tab ── */}
          {!PREVIEW && tab === 'community' && (
            <div className="flex-1 max-w-4xl mx-auto w-full px-4 md:px-8 py-4">

              {/* Loading skeleton */}
              {loadingCommunity && (
                <div className="flex flex-col gap-4">
                  <div className="shimmer h-5 w-32 rounded mb-1" />
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="shimmer w-7 h-7 rounded-full shrink-0" />
                      <div className="flex flex-col gap-1.5 flex-1">
                        <div className="shimmer h-2.5 w-24 rounded" />
                        <div className="shimmer h-2 w-40 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {tabErrors.community && <ErrorState as="h2" title="Community didn't load" error={tabErrors.community} onRetry={() => retryTab('community')} />}

              {!loadingCommunity && communityMasters !== null && (
                <div className="flex flex-col md:flex-row gap-5 md:items-start">

                  {/* Recent Masters — fixed width, scrollable */}
                  {communityMasters.length > 0 && (
                    <div className="w-full md:w-[200px] md:shrink-0">
                      <div className="flex items-center gap-2 pb-2 mb-2 border-b border-line">
                        <span className="sec-mark" />
                        <span className="sec-t">Recent Masters</span>
                      </div>
                      <div className="flex flex-col divide-y divide-box overflow-y-auto max-h-[220px]">
                        {communityMasters.map(m => (
                          <div key={m.ulid || m.user} className="flex items-center gap-2 py-2">
                            <a href={`../profile/?u=${m.user}`} className="shrink-0">
                              <img
                                src={m.userPic ? getMediaUrl(m.userPic) : `${MEDIA_URL}/UserPic/${m.user}.png`}
                                alt={m.user}
                                className="w-6 h-6 rounded-full border border-line bg-bar object-cover"
                              />
                            </a>
                            <div className="flex-1 min-w-0">
                              <a href={`../profile/?u=${m.user}`}
                                className="block text-[11px] font-medium text-gold hover:text-gold-hi transition-colors truncate">{m.user}</a>
                              <span className="text-[11px] text-ink-3">{formatTimeAgo(m.lastAward)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Comments */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 pb-2 mb-2 border-b border-line">
                      <span className="sec-mark" />
                      <span className="sec-t">Comments</span>
                      {commentsTotal > 0 && <span className="text-[11px] text-ink-3">({commentsTotal})</span>}
                    </div>

                    {communityComments.length === 0 && (
                      <div className="py-8 text-center text-[11px] text-ink-3">No comments yet.</div>
                    )}

                    {communityComments.length > 0 && (
                      <div className="flex flex-col">
                        {communityComments.map((c, i) => (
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

                    {/* Load more */}
                    {communityComments.length < commentsTotal && (
                      <div className="mt-4 flex justify-center">
                        <button type="button" onClick={loadMoreComments} disabled={loadingMoreComments}
                          className="flex items-center gap-2 text-[11px] text-accent border border-accent/40 bg-accent/10 hover:bg-accent/20 px-4 py-1.5 rounded-full transition-colors disabled:opacity-50">
                          {loadingMoreComments
                            ? <><Loader size={12} className="animate-spin" /> Loading…</>
                            : <>Load more ({commentsTotal - communityComments.length} remaining)</>
                          }
                        </button>
                      </div>
                    )}
                  </div>

                </div>
              )}
            </div>
          )}

          {/* ── Hashes tab ── */}
          {!PREVIEW && tab === 'hashes' && (
            <div className="flex-1 max-w-4xl mx-auto w-full px-4 md:px-8 py-4">
              <div className="flex items-center gap-2 pb-2 mb-3 border-b border-line">
                <span className="sec-mark" />
                <span className="sec-t">Supported ROMs</span>
                {hashes && <span className="text-[11px] text-ink-3">({hashes.length})</span>}
              </div>
              {loadingHashes && (
                <div className="flex items-center gap-2 py-8 justify-center text-ink-3 text-[11px]">
                  <Loader size={14} className="animate-spin" /> Loading hashes…
                </div>
              )}
              {tabErrors.hashes && <ErrorState as="h2" title="Hashes didn't load" error={tabErrors.hashes} onRetry={() => retryTab('hashes')} />}
              {hashes && hashes.length === 0 && (
                <div className="py-8 text-center text-[11px] text-ink-3">No hashes found for this game.</div>
              )}
              {hashes && hashes.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  {hashes.map((h, i) => (
                    <div key={i} className="bg-box border border-line rounded-[2px] px-3 py-2.5 flex flex-col gap-1.5">
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <span className="text-[11px] text-ink leading-snug break-all">{h.name || '—'}</span>
                        {h.patchUrl && (
                          <a href={h.patchUrl} target="_blank" rel="noreferrer"
                            className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-accent border border-accent/40 bg-accent/10 px-2 py-[2px] rounded-sm hover:bg-accent/20 transition-colors flex items-center gap-1">
                            <ExternalLink size={9} /> Patch
                          </a>
                        )}
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <code className="text-[11px] text-ink-3 font-mono tracking-wider break-all">{h.md5}</code>
                        {h.labels.map(l => {
                          const lc = l.toLowerCase();
                          const color = lc === 'nointro' ? 'var(--accent)' : lc === 'rapatches' ? 'var(--gold)' : lc === 'unverified' ? 'var(--hc)' : 'var(--ink-2)';
                          return (
                            <span key={l} className="text-[11px] font-bold uppercase tracking-wider px-1.5 py-[1px] rounded-sm border"
                              style={{ color, borderColor: `color-mix(in srgb, ${color} 25.1%, transparent)`, background: `color-mix(in srgb, ${color} 7.8%, transparent)` }}>{l}</span>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── Professor Oak Challenge tab: one checkpoint at a time, its to-do grouped by what you do ── */}
          {tab === 'poc' && pocSubset && (() => {
            const version  = pocSubset.version;
            const versions = POC_GAMES[pocSubset.parentId]?.subsets ?? [];
            const all      = pocCheckpoints.flatMap(cp => cp.entries);
            const caughtN  = all.filter(e => e.ach.dateEarned).length;
            const selKey   = pocCheckpoints.some(cp => cp.key === pocSel) ? pocSel : currentCheckpointKey;
            const selIdx   = pocCheckpoints.findIndex(cp => cp.key === selKey);
            const sel      = pocCheckpoints[selIdx];
            const after    = selIdx < 0 ? [] : pocCheckpoints.slice(selIdx + 1, selIdx + 4);
            const choose   = (key, toTop) => {
              setPocSel(key);
              if (toTop) requestAnimationFrame(() => document.getElementById('poc-top')?.scrollIntoView({
                behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start',
              }));
            };
            const countText = cp => {
              const n = cp.entries.length;
              if (!n) return 'nothing new';
              return pocCleared(cp) ? `${n}/${n}` : `${n - cp.entries.filter(e => e.ach.dateEarned).length} to catch`;
            };

            return (
              <div className={PREVIEW ? 'pv-poc' : 'flex-1 max-w-4xl mx-auto w-full px-4 md:px-8 py-4'}>
                <div id="poc-top" className="poc-top">
                  {PREVIEW && <PvHead n={caughtN} a={`of ${all.length} caught`} b="Professor Oak Challenge" tone={caughtN === all.length ? 'mas' : ''} />}
                  <div className="poc-bar">
                    {versions.length > 1 && (
                      <div className="poc-seg" role="group" aria-label="Version">
                        {versions.map(v => v.id === pocSubset.id
                          ? <span key={v.id} className="on" aria-current="page">{v.label}</span>
                          : <a key={v.id} href={`?id=${v.id}&tab=poc`}>{v.label}</a>)}
                      </div>
                    )}
                    <span className="poc-count">{caughtN > 0 ? <b>{caughtN}</b> : 0}/{all.length} caught</span>
                  </div>
                  {/* Leader chips: the whole route (cleared, in progress, not started), swipe along and tap one to show it */}
                  <div className="poc-chips" role="group" aria-label="Checkpoints">
                    {pocCheckpoints.map(cp => {
                      const done = pocCleared(cp);
                      const cur = !done && cp.key === currentCheckpointKey;
                      const n = cp.entries.length;
                      const got = cp.entries.filter(e => e.ach.dateEarned).length;
                      const on = cp.key === selKey;
                      const state = done ? 'cleared' : cur ? 'in progress' : n === 0 ? 'nothing new' : 'not started';
                      return (
                        <button key={cp.key} type="button" aria-pressed={on} onClick={() => choose(cp.key, false)}
                          aria-label={`${cp.leader}, ${state}${n ? `, ${got} of ${n} caught` : ''}`}
                          className={`poc-chip${on ? ' on' : ''}${done ? ' done' : ''}${cur ? ' cur' : ''}${n === 0 ? ' empty' : ''}`}
                          ref={on ? el => { const row = el?.parentElement; if (row) row.scrollLeft = el.offsetLeft - (row.clientWidth - el.clientWidth) / 2; } : undefined}>
                          <span className="n">
                            {done ? <CheckCircle2 size={11} className="mk" aria-hidden="true" /> : cur ? <i className="mk dot" aria-hidden="true" /> : null}
                            {cp.leader}
                          </span>
                          <span className="c">{n === 0 ? 'no new' : `${got}/${n}`}</span>
                          {n > 0 && <span className="bar" aria-hidden="true"><i style={{ width: done ? '100%' : `${(got / n) * 100}%` }} /></span>}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {sel && (
                  <PocCheckpointBody key={sel.key} cp={sel} reference={pocReference} version={version} />
                )}

                {after.length > 0 && (
                  <div className="poc-next">
                    <div className="poc-grp-h"><span>After {sel.leader}</span></div>
                    {after.map(cp => {
                      const sub = pocSubtitle(cp);
                      return (
                        <button key={cp.key} type="button" className="poc-next-row" onClick={() => choose(cp.key, true)}>
                          <span className="poc-next-n">{cp.leader}</span>
                          {sub && <span className="poc-next-s">{sub}</span>}
                          <span className={`poc-next-c${pocCleared(cp) ? ' done' : ''}`}>{countText(cp)}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <details className="poc-rules">
                  <summary>Challenge rules</summary>
                  <p>Catch, and evolve to the required stage, every Pokémon available in this version before each checkpoint. No trading in unavailable Pokémon, no exclusives from the other version, no glitches.</p>
                  {game.forumTopicId && (
                    <a href={`${SITE_URL}/viewtopic.php?t=${game.forumTopicId}`} target="_blank" rel="noreferrer">
                      <MessageSquare size={11} /> Full rules on the forum
                    </a>
                  )}
                </details>
              </div>
            );
          })()}
          </div>
        </main>
      )}

      <style>{`
        .pop-wrap { position: relative; display: inline-flex; align-items: center; cursor: help; }
        .pop-wrap .pop-box {
          display: none; position: absolute;
          bottom: calc(100% + 7px); left: 50%; transform: translateX(-50%);
          background: var(--bar); border: 1px solid var(--line); border-radius: 2px;
          padding: 6px 8px; white-space: nowrap; z-index: 200;
          box-shadow: 0 4px 16px rgba(0,0,0,0.7); pointer-events: none;
          min-width: 110px;
        }
        .pop-wrap .pop-box::after {
          content: ''; position: absolute; top: 100%; left: 50%; transform: translateX(-50%);
          border: 4px solid transparent; border-top-color: var(--line);
        }
        .pop-wrap:hover .pop-box { display: block; }
        .pop-name { font-size: 10px; color: var(--ink); font-weight: 600; margin-bottom: 2px; }
        .pop-sub  { font-size: 11px; color: var(--ink-3); margin-bottom: 2px; }
      `}</style>

      <Footer label={game ? `Cheevodex · ${parsed?.baseTitle || game.title} · ${game.consoleName}` : 'Cheevodex · Game'} raHref={`${SITE_URL}/game/${gameId}`} />
    </div>
  );
}

createRoot(document.getElementById('root')).render(<GameApp />);
