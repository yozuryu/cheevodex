/**
 * RetroAchievements API client — browser-side, no build step.
 *
 * Two layers:
 *   1. Raw endpoint wrappers (one per RA API endpoint) — pure fetch + camelCase map, no cache.
 *   2. App-level composites (fetchProfile, fetchAllAchievements, fetchBacklog,
 *      fetchGameDetails, validateCredentials) — compose raw calls, add IDB / sessionStorage cache.
 *
 * Auth:  credentials are stored in localStorage as { username, apiKey }.
 * Cache: IDB (achievements, backlog, social, console games) + sessionStorage 5-min TTL (profile, game details).
 * Rate:  same-endpoint paginated loops sleep 1 s between pages.
 *
 * Docs: https://api-docs.retroachievements.org/
 */

const RA_BASE = 'https://retroachievements.org/API';

// ── Credentials ───────────────────────────────────────────────────────────────

export function getCredentials() {
  try {
    const s = localStorage.getItem('raCredentials');
    return s ? JSON.parse(s) : null;
  } catch { return null; }
}

export function clearCredentials() {
  localStorage.removeItem('raCredentials');
}

// ── Session cache (1 min TTL) ─────────────────────────────────────────────────

export const CACHE_TTL = 1 * 60 * 1000;

function cacheGet(key) {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const { ts, data } = JSON.parse(raw);
    if (Date.now() - ts > CACHE_TTL) { sessionStorage.removeItem(key); return null; }
    return data;
  } catch { return null; }
}

function cacheSet(key, data) {
  try { sessionStorage.setItem(key, JSON.stringify({ ts: Date.now(), data })); } catch {}
}

// ── IndexedDB (cheevodex) ────────────────────────────────────────────────────

const DB_NAME    = 'cheevodex';
const DB_VERSION = 2;
let   _db        = null;

function openDB() {
  if (_db) return Promise.resolve(_db);
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = e => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('consoles'))
        db.createObjectStore('consoles', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('games')) {
        const gs = db.createObjectStore('games', { keyPath: 'id' });
        gs.createIndex('consoleId', 'consoleId', { unique: false });
      }
      if (!db.objectStoreNames.contains('progress')) {
        const ps = db.createObjectStore('progress', { keyPath: ['username', 'gameId'] });
        ps.createIndex('username', 'username', { unique: false });
      }
      if (!db.objectStoreNames.contains('friend_activity'))
        db.createObjectStore('friend_activity', { keyPath: 'username' });
      if (!db.objectStoreNames.contains('friend_list'))
        db.createObjectStore('friend_list', { keyPath: 'username' });
      if (!db.objectStoreNames.contains('backlog'))
        db.createObjectStore('backlog', { keyPath: 'username' });
      if (!db.objectStoreNames.contains('meta'))
        db.createObjectStore('meta');
      if (!db.objectStoreNames.contains('social_profiles'))
        db.createObjectStore('social_profiles', { keyPath: 'user' });
    };
    req.onsuccess = e => {
      _db = e.target.result;
      indexedDB.deleteDatabase('cheevo_search');  // clean up old DBs
      indexedDB.deleteDatabase('cheevo_tracker'); // pre-rename name (v26.11.13)
      resolve(_db);
    };
    req.onerror = e => reject(e.target.error);
  });
}

function idbGet(storeName, key) {
  return openDB().then(db => new Promise((resolve, reject) => {
    const req = db.transaction(storeName, 'readonly').objectStore(storeName).get(key);
    req.onsuccess = () => resolve(req.result ?? null);
    req.onerror   = e => reject(e.target.error);
  }));
}

function idbPut(storeName, value) {
  return openDB().then(db => new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve();
    tx.onerror    = e => reject(e.target.error);
  }));
}

function idbDelete(storeName, key) {
  return openDB().then(db => new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror    = e => reject(e.target.error);
  }));
}

function idbGetAll(storeName) {
  return openDB().then(db => new Promise((resolve, reject) => {
    const req = db.transaction(storeName, 'readonly').objectStore(storeName).getAll();
    req.onsuccess = () => resolve(req.result ?? []);
    req.onerror   = e => reject(e.target.error);
  }));
}

function idbClear(storeName) {
  return openDB().then(db => new Promise((resolve, reject) => {
    const tx  = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).clear();
    tx.oncomplete = () => resolve();
    tx.onerror    = e => reject(e.target.error);
  }));
}

function idbGetAllByIndex(storeName, indexName, value) {
  return openDB().then(db => new Promise((resolve, reject) => {
    const req = db.transaction(storeName, 'readonly')
      .objectStore(storeName).index(indexName).getAll(IDBKeyRange.only(value));
    req.onsuccess = () => resolve(req.result ?? []);
    req.onerror   = e => reject(e.target.error);
  }));
}

function idbMetaPut(key, value) {
  return openDB().then(db => new Promise((resolve, reject) => {
    const tx = db.transaction('meta', 'readwrite');
    tx.objectStore('meta').put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror    = e => reject(e.target.error);
  }));
}

export async function getAllGamesFromDB() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx          = db.transaction(['games', 'consoles', 'meta'], 'readonly');
    const gamesReq    = tx.objectStore('games').getAll();
    const consolesReq = tx.objectStore('consoles').getAll();
    const ffReq       = tx.objectStore('meta').get('lastFullFetch');
    tx.oncomplete = () => {
      const consoleMap     = {};
      const consolesFetched = {};
      (consolesReq.result || []).forEach(c => {
        consoleMap[c.id]              = c.name;
        consolesFetched[String(c.id)] = c.fetchedAt || 0;
      });
      const games = (gamesReq.result || []).map(g => ({
        ...g,
        consoleName: consoleMap[g.consoleId] || '',
      }));
      resolve({ games, consolesFetched, lastFullFetch: ffReq.result || null });
    };
    tx.onerror = e => reject(e.target.error);
  });
}

async function updateAllGamesForConsole(consoleId, consoleName, games) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx        = db.transaction(['games', 'consoles'], 'readwrite');
    const gameStore = tx.objectStore('games');

    gameStore.index('consoleId').openKeyCursor(IDBKeyRange.only(consoleId)).onsuccess = e => {
      const cursor = e.target.result;
      if (cursor) { gameStore.delete(cursor.primaryKey); cursor.continue(); }
      else {
        games.forEach(g => gameStore.put({
          id:              g.id,
          title:           g.title,
          imageIcon:       g.imageIcon,
          numAchievements: g.numAchievements,
          points:          g.points,
          consoleId:       g.consoleId  || consoleId,
        }));
        tx.objectStore('consoles').put({
          id:        consoleId,
          name:      consoleName || (games[0]?.consoleName ?? ''),
          fetchedAt: Date.now(),
        });
      }
    };

    tx.oncomplete = () => resolve();
    tx.onerror    = e => reject(e.target.error);
  });
}

export async function markAllGamesFullFetch() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('meta', 'readwrite');
    tx.objectStore('meta').put(Date.now(), 'lastFullFetch');
    tx.oncomplete = () => resolve();
    tx.onerror    = e => reject(e.target.error);
  });
}

// ── Local cache (custom TTL, persists across sessions) ────────────────────────

const LOCAL_CACHE_TTL_24H = 24 * 60 * 60 * 1000;

function lcacheGet(key, ttl = LOCAL_CACHE_TTL_24H) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const { ts, data } = JSON.parse(raw);
    if (Date.now() - ts > ttl) { localStorage.removeItem(key); return null; }
    return data;
  } catch { return null; }
}

function lcacheSet(key, data) {
  try { localStorage.setItem(key, JSON.stringify({ ts: Date.now(), data })); } catch {}
}

// ── Retry helper ─────────────────────────────────────────────────────────────

async function withRetry(fn, retries = 2, delayMs = 1000) {
  let lastErr;
  for (let i = 0; i <= retries; i++) {
    try { return await fn(); } catch (e) {
      if (e.message === 'AUTH_ERROR') throw e;
      lastErr = e;
      if (i < retries) {
        const wait = e.message === 'HTTP 429' ? delayMs * 3 : delayMs;
        await new Promise(r => setTimeout(r, wait));
      }
    }
  }
  throw lastErr;
}

// ── Debug logging ─────────────────────────────────────────────────────────────

function debugLog(entry) {
  if (localStorage.getItem('raDebugMode') !== 'true') return;
  if (!window.__raDebugLog) window.__raDebugLog = [];
  window.__raDebugLog.push(entry);
}

// ── Core ──────────────────────────────────────────────────────────────────────

const sleep = ms => new Promise(r => setTimeout(r, ms));

// One request, no retry: for callers inside withRetry, which would otherwise multiply the attempts
async function raFetchOnce(endpoint, username, apiKey, params = {}) {
  const url = new URL(`${RA_BASE}/${endpoint}`);
  url.searchParams.set('z', username);
  url.searchParams.set('y', apiKey);
  for (const [k, v] of Object.entries(params))
    url.searchParams.set(k, String(v));

  const t0 = Date.now();
  const safeParams = { ...params, y: '***' };

  let res;
  try {
    res = await fetch(url);
  } catch (e) {
    debugLog({ endpoint, params: safeParams, status: 'network_error', error: e.message, ms: Date.now() - t0, ts: Date.now() });
    throw e;
  }

  if (res.status === 401) {
    debugLog({ endpoint, params: safeParams, status: 401, error: 'AUTH_ERROR', ms: Date.now() - t0, ts: Date.now() });
    throw new Error('AUTH_ERROR');
  }
  if (!res.ok) {
    debugLog({ endpoint, params: safeParams, status: res.status, error: `HTTP ${res.status}`, ms: Date.now() - t0, ts: Date.now() });
    throw new Error(`HTTP ${res.status}`);
  }

  const data = await res.json();
  if (data?.message === 'Credentials are required.' || data?.status === 401) {
    debugLog({ endpoint, params: safeParams, status: 401, error: 'AUTH_ERROR', ms: Date.now() - t0, ts: Date.now() });
    throw new Error('AUTH_ERROR');
  }

  debugLog({ endpoint, params: safeParams, status: res.status, data, ms: Date.now() - t0, ts: Date.now() });
  return data;
}

// The default: one quiet second try for what usually passes by itself (a dropped connection, a rate limit,
// a server error). A sign-in problem or any other 4xx fails at once; so does everything while offline.
async function raFetch(...args) {
  try {
    return await raFetchOnce(...args);
  } catch (e) {
    const status = Number(/^HTTP (\d+)$/.exec(e.message)?.[1]);
    if (e.message === 'AUTH_ERROR' || navigator.onLine === false || (status && status !== 429 && status < 500)) throw e;
    await sleep(status === 429 ? 3000 : 1000);
    return raFetchOnce(...args);
  }
}

// Paginate a Results-based endpoint, sleeping 1 s between pages.
async function paginate(endpoint, username, apiKey, extraParams = {}, pageSize = 500) {
  const all = [];
  let offset = 0;
  while (true) {
    const data = await raFetch(endpoint, username, apiKey,
      { u: username, c: pageSize, o: offset, ...extraParams });
    const results = data.Results || [];
    all.push(...results);
    if (all.length >= (data.Total || 0) || results.length < pageSize) break;
    offset += pageSize;
    await sleep(1000);
  }
  return all;
}

// ── Shared mappers ────────────────────────────────────────────────────────────

function mapAchievementUnlock(r) {
  return {
    date:          r.Date,
    hardcoreMode:  r.HardcoreMode === 1 || r.HardcoreMode === '1',
    achievementId: r.AchievementID,
    title:         r.Title,
    description:   r.Description  || '',
    badgeName:     r.BadgeName,
    points:        r.Points        || 0,
    trueRatio:     r.TrueRatio     || 0,
    type:          r.Type          || null,
    gameId:        r.GameID,
    gameTitle:     r.GameTitle,
    gameIcon:      r.GameIcon,
    consoleName:   r.ConsoleName,
  };
}

function mapClaim(c) {
  return {
    id:          c.ID,
    user:        c.User,
    ulid:        c.ULID,
    gameId:      c.GameID,
    gameTitle:   c.GameTitle,
    gameIcon:    c.GameIcon,
    consoleId:   c.ConsoleID,
    consoleName: c.ConsoleName,
    claimType:   c.ClaimType,
    setType:     c.SetType,
    status:      c.Status,
    extension:   c.Extension,
    special:     c.Special,
    created:     c.Created,
    doneTime:    c.DoneTime,
    updated:     c.Updated,
    userIsJrDev: c.UserIsJrDev,
    minutesLeft: c.MinutesLeft,
  };
}

// ── ─────────────────────────────────────────────────────────────────────────
// ── USER ENDPOINTS
// ── ─────────────────────────────────────────────────────────────────────────

/**
 * API_GetUserProfile — basic profile info.
 * Params: { u }
 */
export async function getUserProfile(username, apiKey, { u } = {}) {
  const raw = await raFetch('API_GetUserProfile.php', username, apiKey, { u: u || username });
  return {
    user:               raw.User,
    ulid:               raw.ULID,
    userPic:            raw.UserPic,
    memberSince:        raw.MemberSince,
    richPresenceMsg:    raw.RichPresenceMsg    || '',
    lastGameId:         raw.LastGameID,
    contribCount:       raw.ContribCount       || 0,
    contribYield:       raw.ContribYield       || 0,
    totalPoints:        raw.TotalPoints        || 0,
    totalSoftcorePoints: raw.TotalSoftcorePoints || 0,
    totalTruePoints:    raw.TotalTruePoints    || 0,
    permissions:        raw.Permissions,
    untracked:          raw.Untracked,
    id:                 raw.ID,
    userWallActive:     raw.UserWallActive,
    motto:              raw.Motto              || '',
  };
}

/**
 * API_GetUserSummary — profile + recently played + recent achievements.
 * Params: { u, g (recently played count, default 10), a (recent achievements count, default 5) }
 */
export async function getUserSummary(username, apiKey, { u, g = 10, a = 5 } = {}) {
  const raw = await raFetch('API_GetUserSummary.php', username, apiKey,
    { u: u || username, g, a });
  return {
    user:               raw.User,
    ulid:               raw.ULID,
    memberSince:        raw.MemberSince,
    lastActivity:       raw.LastActivity       || null,
    richPresenceMsg:    raw.RichPresenceMsg    || '',
    richPresenceMsgDate: raw.RichPresenceMsgDate || null,
    lastGameId:         raw.LastGameID,
    contribCount:       raw.ContribCount       || 0,
    contribYield:       raw.ContribYield       || 0,
    totalPoints:        raw.TotalPoints        || 0,
    totalSoftcorePoints: raw.TotalSoftcorePoints || 0,
    totalTruePoints:    raw.TotalTruePoints    || 0,
    permissions:        raw.Permissions,
    untracked:          raw.Untracked,
    id:                 raw.ID,
    userWallActive:     raw.UserWallActive,
    motto:              raw.Motto              || '',
    rank:               raw.Rank,
    softcoreRank:       raw.SoftcoreRank       || null,
    totalRanked:        raw.TotalRanked,
    status:             raw.Status,
    userPic:            raw.UserPic,
    recentlyPlayedCount: raw.RecentlyPlayedCount || 0,
    recentlyPlayed:     (raw.RecentlyPlayed || []).map(g => ({
      gameId:           g.GameID,
      title:            g.Title,
      consoleName:      g.ConsoleName,
      lastPlayed:       g.LastPlayed,
      imageIcon:        g.ImageIcon,
      imageIngame:      g.ImageIngame   || null,
      imageTitle:       g.ImageTitle    || null,
      numAchieved:      g.NumAchieved   || 0,
      numPossibleAchievements: g.AchievementsTotal || 0,
    })),
    awarded:            raw.Awarded            || {},
    recentAchievements: raw.RecentAchievements || {},
    lastGame:           raw.LastGame           || null,
  };
}

/**
 * API_GetUserPoints — current hardcore + softcore point totals.
 * Params: { u }
 */
export async function getUserPoints(username, apiKey, { u } = {}) {
  const raw = await raFetch('API_GetUserPoints.php', username, apiKey, { u: u || username });
  return {
    points:          raw.Points          || 0,
    softcorePoints:  raw.SoftcorePoints  || 0,
  };
}

/**
 * API_GetUserCompletionProgress — paginated list of all games the user has touched.
 * Returns all pages merged. Params: { u }
 */
export async function getUserCompletionProgress(username, apiKey, { u } = {}) {
  const results = await paginate('API_GetUserCompletionProgress.php', username, apiKey,
    { u: u || username });
  return results.map(r => ({
    gameId:                r.GameID,
    title:                 r.Title,
    consoleName:           r.ConsoleName,
    imageIcon:             r.ImageIcon,
    numAwarded:            r.NumAwarded            || 0,
    numAwardedHardcore:    r.NumAwardedHardcore     || 0,
    maxPossible:           r.MaxPossible            || 0,
    highestAwardKind:      r.HighestAwardKind       || null,
    highestAwardDate:      r.HighestAwardDate       || null,
    mostRecentAwardedDate: r.MostRecentAwardedDate  || null,
  }));
}

/**
 * API_GetUserCompletedGames — legacy endpoint, prefer getUserCompletionProgress.
 * Params: { u }
 */
export async function getUserCompletedGames(username, apiKey, { u } = {}) {
  const raw = await raFetch('API_GetUserCompletedGames.php', username, apiKey,
    { u: u || username });
  return (Array.isArray(raw) ? raw : []).map(r => ({
    gameId:      r.GameID,
    title:       r.Title,
    imageIcon:   r.ImageIcon,
    consoleId:   r.ConsoleID,
    consoleName: r.ConsoleName,
    maxPossible: r.MaxPossible || 0,
    numAwarded:  r.NumAwarded  || 0,
    pctWon:      parseFloat(r.PctWon) || 0,
    hardcoreMode: r.HardcoreMode === '1' || r.HardcoreMode === 1,
  }));
}

/**
 * API_GetUserProgress — quick progress snapshot for a list of game IDs.
 * Params: { u, i (comma-separated game IDs or array) }
 * Returns map of gameId → progress object.
 */
export async function getUserProgress(username, apiKey, { u, i } = {}) {
  const ids = Array.isArray(i) ? i.join(',') : String(i);
  const raw = await raFetch('API_GetUserProgress.php', username, apiKey,
    { u: u || username, i: ids });
  const result = {};
  for (const [gameId, p] of Object.entries(raw || {})) {
    result[gameId] = {
      numPossibleAchievements: p.NumPossibleAchievements || 0,
      possibleScore:           p.PossibleScore           || 0,
      numAchieved:             p.NumAchieved             || 0,
      scoreAchieved:           p.ScoreAchieved           || 0,
      numAchievedHardcore:     p.NumAchievedHardcore     || 0,
      scoreAchievedHardcore:   p.ScoreAchievedHardcore   || 0,
    };
  }
  return result;
}

/**
 * API_GetUserAwards — all visible awards (game beaten, mastery, site awards).
 * Params: { u }
 */
export async function getUserAwards(username, apiKey, { u } = {}) {
  const raw = await raFetch('API_GetUserAwards.php', username, apiKey, { u: u || username });
  return {
    totalAwardsCount:         raw.TotalAwardsCount         || 0,
    hiddenAwardsCount:        raw.HiddenAwardsCount        || 0,
    masteryAwardsCount:       raw.MasteryAwardsCount       || 0,
    completionAwardsCount:    raw.CompletionAwardsCount    || 0,
    beatenHardcoreAwardsCount: raw.BeatenHardcoreAwardsCount || 0,
    beatenSoftcoreAwardsCount: raw.BeatenSoftcoreAwardsCount || 0,
    eventAwardsCount:         raw.EventAwardsCount         || 0,
    siteAwardsCount:          raw.SiteAwardsCount          || 0,
    visibleUserAwards: (raw.VisibleUserAwards || []).map(a => ({
      awardedAt:    a.AwardedAt,
      awardType:    a.AwardType,
      awardData:    a.AwardData,
      awardDataExtra: a.AwardDataExtra,
      displayOrder: a.DisplayOrder,
      title:        a.Title,
      consoleId:    a.ConsoleID,
      consoleName:  a.ConsoleName,
      flags:        a.Flags,
      imageIcon:    a.ImageIcon,
    })),
  };
}

/**
 * API_GetUserRecentAchievements — achievements unlocked in the last N minutes.
 * Params: { u, m (minutes, default 60) }
 */
export async function getUserRecentAchievements(username, apiKey, { u, m = 60 } = {}) {
  const raw = await raFetch('API_GetUserRecentAchievements.php', username, apiKey,
    { u: u || username, m });
  return (Array.isArray(raw) ? raw : []).map(mapAchievementUnlock);
}

/**
 * API_GetAchievementsEarnedBetween — achievements unlocked in a Unix timestamp range.
 * Params: { u, f (from epoch), t (to epoch) }
 */
export async function getAchievementsEarnedBetween(username, apiKey, { u, f, t } = {}) {
  const raw = await raFetchOnce('API_GetAchievementsEarnedBetween.php', username, apiKey,
    { u: u || username, f, t });
  return (Array.isArray(raw) ? raw : []).map(mapAchievementUnlock);
}

/**
 * API_GetAchievementsEarnedOnDay — achievements unlocked on a specific date.
 * Params: { u, d (YYYY-MM-DD) }
 */
export async function getAchievementsEarnedOnDay(username, apiKey, { u, d } = {}) {
  const raw = await raFetch('API_GetAchievementsEarnedOnDay.php', username, apiKey,
    { u: u || username, d });
  return (Array.isArray(raw) ? raw : []).map(mapAchievementUnlock);
}

/**
 * API_GetUserWantToPlayList — paginated want-to-play list.
 * Returns all pages merged. Params: { u }
 */
export async function getUserWantToPlayList(username, apiKey, { u } = {}) {
  const results = await paginate('API_GetUserWantToPlayList.php', username, apiKey,
    { u: u || username }, 500);
  return results.map(g => ({
    id:                    g.ID,
    title:                 g.Title,
    imageIcon:             g.ImageIcon,
    consoleId:             g.ConsoleID,
    consoleName:           g.ConsoleName,
    pointsTotal:           g.PointsTotal           || 0,
    achievementsPublished: g.AchievementsPublished  || 0,
  }));
}

/**
 * API_GetUserRecentlyPlayedGames — up to 50 recently played games.
 * Params: { u, c (count, max 50, default 10), o (offset) }
 */
export async function getUserRecentlyPlayedGames(username, apiKey, { u, c = 10, o = 0 } = {}) {
  const raw = await raFetch('API_GetUserRecentlyPlayedGames.php', username, apiKey,
    { u: u || username, c, o });
  return (Array.isArray(raw) ? raw : []).map(g => ({
    gameId:                  g.GameID,
    consoleId:               g.ConsoleID,
    consoleName:             g.ConsoleName,
    title:                   g.Title,
    imageIcon:               g.ImageIcon,
    imageTitle:              g.ImageTitle    || null,
    imageIngame:             g.ImageIngame   || null,
    imageBoxArt:             g.ImageBoxArt   || null,
    lastPlayed:              g.LastPlayed,
    achievementsTotal:       g.AchievementsTotal       || 0,
    numPossibleAchievements: g.NumPossibleAchievements || 0,
    possibleScore:           g.PossibleScore            || 0,
    numAchieved:             g.NumAchieved              || 0,
    scoreAchieved:           g.ScoreAchieved            || 0,
    numAchievedHardcore:     g.NumAchievedHardcore      || 0,
    scoreAchievedHardcore:   g.ScoreAchievedHardcore    || 0,
  }));
}

/**
 * API_GetUserClaims — achievement set claims made by a user.
 * Params: { u }
 */
export async function getUserClaims(username, apiKey, { u } = {}) {
  const raw = await raFetch('API_GetUserClaims.php', username, apiKey, { u: u || username });
  return (Array.isArray(raw) ? raw : []).map(mapClaim);
}

/**
 * API_GetUserGameRankAndScore — user's rank and score for a specific game.
 * Params: { u, g (game ID) }
 * Returns null if the user has no progress on that game.
 */
export async function getUserGameRankAndScore(username, apiKey, { u, g } = {}) {
  const raw = await raFetch('API_GetUserGameRankAndScore.php', username, apiKey,
    { u: u || username, g });
  const arr = Array.isArray(raw) ? raw : [];
  if (!arr.length) return null;
  const r = arr[0];
  return {
    user:       r.User,
    ulid:       r.ULID,
    userRank:   r.UserRank,
    totalScore: r.TotalScore,
    lastAward:  r.LastAward,
  };
}

/**
 * API_GetUserSetRequests — games the user has requested an achievement set for.
 * Params: { u, t (0 = active only, 1 = all) }
 */
export async function getUserSetRequests(username, apiKey, { u, t = 0 } = {}) {
  const raw = await raFetch('API_GetUserSetRequests.php', username, apiKey,
    { u: u || username, t });
  return {
    totalRequests: raw.TotalRequests  || 0,
    pointsForNext: raw.PointsForNext  || 0,
    requestedSets: (raw.RequestedSets || []).map(g => ({
      gameId:      g.GameID,
      title:       g.Title,
      consoleId:   g.ConsoleID,
      consoleName: g.ConsoleName,
      imageIcon:   g.ImageIcon,
    })),
  };
}

/**
 * API_GetUsersIFollow — paginated list of users the authenticated user follows.
 * Params: { c (count, max 500, default 100), o (offset) }
 */
export async function getUsersIFollow(username, apiKey, { c = 100, o = 0 } = {}) {
  const data = await withRetry(() => raFetchOnce('API_GetUsersIFollow.php', username, apiKey, { c, o }));
  return {
    count:   data.Count  || 0,
    total:   data.Total  || 0,
    results: (data.Results || []).map(u => ({
      user:           u.User,
      ulid:           u.ULID,
      userPic:        u.UserPic        || null,
      points:         u.Points         || 0,
      pointsSoftcore: u.PointsSoftcore || 0,
      isFollowingMe:  u.IsFollowingMe  || false,
    })),
  };
}

/**
 * API_GetUsersFollowingMe — paginated list of users following the authenticated user.
 * Params: { c (count, max 500, default 100), o (offset) }
 */
export async function getUsersFollowingMe(username, apiKey, { c = 100, o = 0 } = {}) {
  const data = await withRetry(() => raFetchOnce('API_GetUsersFollowingMe.php', username, apiKey, { c, o }));
  return {
    count:   data.Count  || 0,
    total:   data.Total  || 0,
    results: (data.Results || []).map(u => ({
      user:           u.User,
      ulid:           u.ULID,
      userPic:        u.UserPic        || null,
      points:         u.Points         || 0,
      pointsSoftcore: u.PointsSoftcore || 0,
      amIFollowing:   u.AmIFollowing   || false,
    })),
  };
}

/**
 * API_GetGameInfoAndUserProgress — full game metadata + user unlock state per achievement.
 * Params: { u, g (game ID) }
 */
export async function getGameInfoAndUserProgress(username, apiKey, { u, g } = {}) {
  const raw = await raFetch('API_GetGameInfoAndUserProgress.php', username, apiKey,
    { u: u || username, g });
  if (!raw) return null;

  const achievements = {};
  for (const [id, a] of Object.entries(raw.Achievements || {})) {
    achievements[id] = {
      id:                 a.ID,
      title:              a.Title,
      description:        a.Description         || '',
      points:             a.Points              || 0,
      trueRatio:          a.TrueRatio           || a.Points || 0,
      badgeName:          a.BadgeName,
      type:               a.Type                || null,
      displayOrder:       a.DisplayOrder        || 0,
      numAwarded:         a.NumAwarded          || 0,
      numAwardedHardcore: a.NumAwardedHardcore  || 0,
      dateEarned:         a.DateEarned          || null,
      dateEarnedHardcore: a.DateEarnedHardcore  || null,
    };
  }

  return {
    id:                         raw.ID,
    title:                      raw.Title,
    consoleId:                  raw.ConsoleID,
    consoleName:                raw.ConsoleName,
    forumTopicId:               raw.ForumTopicID              || null,
    imageIcon:                  raw.ImageIcon,
    imageTitle:                 raw.ImageTitle                || null,
    imageIngame:                raw.ImageIngame               || null,
    imageBoxArt:                raw.ImageBoxArt               || null,
    publisher:                  raw.Publisher                 || null,
    developer:                  raw.Developer                 || null,
    genre:                      raw.Genre                     || null,
    released:                   raw.Released                  || null,
    isFinal:                    raw.IsFinal                   || false,
    richPresencePatch:          raw.RichPresencePatch         || null,
    guideUrl:                   raw.GuideURL                  || null,
    parentGameId:               raw.ParentGameID              || null,
    numDistinctPlayers:         raw.NumDistinctPlayers        || 0,
    numDistinctPlayersCasual:   raw.NumDistinctPlayersCasual  || raw.NumDistinctPlayers || 0,
    numDistinctPlayersHardcore: raw.NumDistinctPlayersHardcore || 0,
    numAchievements:            raw.NumAchievements           || 0,
    // User-specific progress
    userTotalPlaytime:          raw.UserTotalPlaytime          || null,
    numAwardedToUser:           raw.NumAwardedToUser           || 0,
    numAwardedToUserHardcore:   raw.NumAwardedToUserHardcore   || 0,
    userCompletion:             raw.UserCompletion             || '0.00%',
    userCompletionHardcore:     raw.UserCompletionHardcore     || '0.00%',
    highestAwardKind:           raw.HighestAwardKind           || null,
    highestAwardDate:           raw.HighestAwardDate           || null,
    achievements,
  };
}

// ── ─────────────────────────────────────────────────────────────────────────
// ── GAME ENDPOINTS
// ── ─────────────────────────────────────────────────────────────────────────

/**
 * API_GetGame — basic game metadata (no achievements, no user data).
 * Params: { i (game ID) }
 */
export async function getGame(username, apiKey, { i } = {}) {
  const raw = await raFetch('API_GetGame.php', username, apiKey, { i });
  return {
    title:                 raw.Title,
    gameTitle:             raw.GameTitle,
    consoleId:             raw.ConsoleID,
    consoleName:           raw.ConsoleName,
    forumTopicId:          raw.ForumTopicID  || null,
    flags:                 raw.Flags,
    gameIcon:              raw.GameIcon,
    imageIcon:             raw.ImageIcon,
    imageTitle:            raw.ImageTitle    || null,
    imageIngame:           raw.ImageIngame   || null,
    imageBoxArt:           raw.ImageBoxArt   || null,
    publisher:             raw.Publisher     || null,
    developer:             raw.Developer     || null,
    genre:                 raw.Genre         || null,
    released:              raw.Released      || null,
    releasedAtGranularity: raw.ReleasedAtGranularity || null,
  };
}

/**
 * API_GetGameExtended — full game metadata including achievement list.
 * Params: { i (game ID), f (3 = official only, 5 = include unofficial) }
 */
export async function getGameExtended(username, apiKey, { i, f = 3 } = {}) {
  const raw = await raFetch('API_GetGameExtended.php', username, apiKey, { i, f });

  const achievements = {};
  for (const [id, a] of Object.entries(raw.Achievements || {})) {
    achievements[id] = {
      id:                 a.ID,
      numAwarded:         a.NumAwarded         || 0,
      numAwardedHardcore: a.NumAwardedHardcore  || 0,
      title:              a.Title,
      description:        a.Description        || '',
      points:             a.Points             || 0,
      trueRatio:          a.TrueRatio          || a.Points || 0,
      author:             a.Author,
      authorUlid:         a.AuthorULID,
      dateModified:       a.DateModified,
      dateCreated:        a.DateCreated,
      badgeName:          a.BadgeName,
      displayOrder:       a.DisplayOrder       || 0,
      type:               a.type               || null,
    };
  }

  return {
    id:                         raw.ID,
    title:                      raw.Title,
    consoleId:                  raw.ConsoleID,
    consoleName:                raw.ConsoleName,
    forumTopicId:               raw.ForumTopicID              || null,
    flags:                      raw.Flags,
    imageIcon:                  raw.ImageIcon,
    imageTitle:                 raw.ImageTitle                || null,
    imageIngame:                raw.ImageIngame               || null,
    imageBoxArt:                raw.ImageBoxArt               || null,
    publisher:                  raw.Publisher                 || null,
    developer:                  raw.Developer                 || null,
    genre:                      raw.Genre                     || null,
    released:                   raw.Released                  || null,
    releasedAtGranularity:      raw.ReleasedAtGranularity     || null,
    isFinal:                    raw.IsFinal                   || false,
    richPresencePatch:          raw.RichPresencePatch         || null,
    guideUrl:                   raw.GuideURL                  || null,
    updated:                    raw.Updated                   || null,
    parentGameId:               raw.ParentGameID              || null,
    numDistinctPlayers:         raw.NumDistinctPlayers        || 0,
    numDistinctPlayersCasual:   raw.NumDistinctPlayersCasual  || 0,
    numDistinctPlayersHardcore: raw.NumDistinctPlayersHardcore || 0,
    numAchievements:            raw.NumAchievements           || 0,
    claims:                     (Array.isArray(raw.Claims) ? raw.Claims : []).map(mapClaim),
    achievements,
  };
}

/**
 * API_GetGameList — games for a console.
 * Params: { i (console ID), f (1 = only games with achievements), h (1 = include hashes),
 *            c (count), o (offset) }
 */
export async function getGameList(username, apiKey, { i, f = 1, h = 0, c = 500, o = 0 } = {}) {
  const raw = await raFetch('API_GetGameList.php', username, apiKey, { i, f, h, c, o });
  return (Array.isArray(raw) ? raw : []).map(g => ({
    title:            g.Title,
    id:               g.ID,
    consoleId:        g.ConsoleID,
    consoleName:      g.ConsoleName,
    imageIcon:        g.ImageIcon,
    numAchievements:  g.NumAchievements  || 0,
    numLeaderboards:  g.NumLeaderboards  || 0,
    points:           g.Points           || 0,
    dateModified:     g.DateModified     || null,
    forumTopicId:     g.ForumTopicID     || null,
    hashes:           g.Hashes           || [],
  }));
}

/**
 * API_GetGameHashes — supported ROM hashes for a game.
 * Params: { i (game ID) }
 */
export async function getGameHashes(username, apiKey, { i } = {}) {
  const raw = await raFetch('API_GetGameHashes.php', username, apiKey, { i });
  return (raw.Results || []).map(h => ({
    md5:      h.MD5,
    name:     h.Name,
    labels:   h.Labels   || [],
    patchUrl: h.PatchUrl || null,
  }));
}

/**
 * API_GetGameLeaderboards — leaderboards for a game.
 * Params: { i (game ID), c (count, max 500, default 100), o (offset) }
 */
export async function getGameLeaderboards(username, apiKey, { i, c = 100, o = 0 } = {}) {
  const data = await raFetch('API_GetGameLeaderboards.php', username, apiKey, { i, c, o });
  return {
    count:   data.Count  || 0,
    total:   data.Total  || 0,
    results: (data.Results || []).map(lb => ({
      id:          lb.ID,
      rankAsc:     lb.RankAsc,
      title:       lb.Title,
      description: lb.Description || '',
      format:      lb.Format,
      author:      lb.Author,
      authorUlid:  lb.AuthorULID,
      topEntry:    lb.TopEntry ? {
        user:           lb.TopEntry.User,
        ulid:           lb.TopEntry.ULID,
        score:          lb.TopEntry.Score,
        formattedScore: lb.TopEntry.FormattedScore,
      } : null,
    })),
  };
}

/**
 * API_GetUserGameLeaderboards — leaderboard entries for a user on a specific game.
 * Params: { i (game ID), u, c (max 500, default 200), o (offset) }
 */
export async function getUserGameLeaderboards(username, apiKey, { i, u, c = 200, o = 0 } = {}) {
  const data = await raFetch('API_GetUserGameLeaderboards.php', username, apiKey,
    { i, u: u || username, c, o });
  return {
    count:   data.Count  || 0,
    total:   data.Total  || 0,
    results: (data.Results || []).map(lb => ({
      id:          lb.ID,
      rankAsc:     lb.RankAsc,
      title:       lb.Title,
      description: lb.Description || '',
      format:      lb.Format,
      userEntry:   lb.UserEntry ? {
        user:           lb.UserEntry.User,
        ulid:           lb.UserEntry.ULID,
        score:          lb.UserEntry.Score,
        formattedScore: lb.UserEntry.FormattedScore,
        rank:           lb.UserEntry.Rank,
        dateUpdated:    lb.UserEntry.DateUpdated,
      } : null,
    })),
  };
}

/**
 * API_GetGameRankAndScore — top scorers or latest masters for a game.
 * Params: { g (game ID), t (0 = high scores, 1 = latest masters) }
 */
export async function getGameRankAndScore(username, apiKey, { g, t = 0 } = {}) {
  const raw = await raFetch('API_GetGameRankAndScore.php', username, apiKey, { g, t });
  return (Array.isArray(raw) ? raw : []).map(r => ({
    user:             r.User,
    ulid:             r.ULID,
    userPic:          r.UserPic         || null,
    numAchievements:  r.NumAchievements || 0,
    totalScore:       r.TotalScore      || 0,
    lastAward:        r.LastAward,
    rank:             r.Rank,
  }));
}

/**
 * API_GetGameProgression — median completion/mastery times for a game.
 * Params: { i (game ID), h (1 = prefer hardcore) }
 */
export async function getGameProgression(username, apiKey, { i, h = 0 } = {}) {
  const raw = await raFetch('API_GetGameProgression.php', username, apiKey, { i, h });
  return {
    id:                              raw.ID,
    title:                           raw.Title,
    consoleId:                       raw.ConsoleID,
    consoleName:                     raw.ConsoleName,
    imageIcon:                       raw.ImageIcon,
    numDistinctPlayers:              raw.NumDistinctPlayers             || 0,
    medianTimeToBeat:                raw.MedianTimeToBeat               || null,
    medianTimeToBeatHardcore:        raw.MedianTimeToBeatHardcore       || null,
    medianTimeToComplete:            raw.MedianTimeToComplete           || null,
    medianTimeToMaster:              raw.MedianTimeToMaster             || null,
    numAchievements:                 raw.NumAchievements                || 0,
    achievements:                    raw.Achievements                   || [],
  };
}

// ── ─────────────────────────────────────────────────────────────────────────
// ── ACHIEVEMENT ENDPOINTS
// ── ─────────────────────────────────────────────────────────────────────────

/**
 * API_GetAchievementOfTheWeek — current achievement of the week with unlock stats.
 */
export async function getAchievementOfTheWeek(username, apiKey) {
  const raw = await raFetch('API_GetAchievementOfTheWeek.php', username, apiKey, {});
  return {
    achievement: raw.Achievement  || null,
    console:     raw.Console      || null,
    forumTopic:  raw.ForumTopic   || null,
    game:        raw.Game         || null,
    startAt:     raw.StartAt,
    totalPlayers:           raw.TotalPlayers           || 0,
    unlocksCount:           raw.UnlocksCount           || 0,
    unlocksHardcoreCount:   raw.UnlocksHardcoreCount   || 0,
    unlocks: (raw.Unlocks || []).map(u => ({
      user:              u.User,
      ulid:              u.ULID,
      raPoints:          u.RAPoints          || 0,
      raSoftcorePoints:  u.RASoftcorePoints  || 0,
      dateAwarded:       u.DateAwarded,
      hardcoreMode:      u.HardcoreMode === 1 || u.HardcoreMode === '1',
    })),
  };
}

/**
 * API_GetAchievementUnlocks — users who unlocked a specific achievement.
 * Params: { a (achievement ID), c (count, max 500, default 50), o (offset) }
 */
export async function getAchievementUnlocks(username, apiKey, { a, c = 50, o = 0 } = {}) {
  const data = await raFetch('API_GetAchievementUnlocks.php', username, apiKey, { a, c, o });
  const rawAch = data.Achievement || {};
  return {
    achievement: {
      id:           rawAch.ID           || null,
      title:        rawAch.Title        || '',
      description:  rawAch.Description  || '',
      points:       rawAch.Points       || 0,
      trueRatio:    rawAch.TrueRatio    || 0,
      author:       rawAch.Author       || '',
      dateCreated:  rawAch.DateCreated  || null,
      dateModified: rawAch.DateModified || null,
      badgeName:    rawAch.BadgeName    || '',
      displayOrder: rawAch.DisplayOrder || 0,
      gameId:       rawAch.GameID       || null,
      consoleId:    rawAch.ConsoleID    || null,
      type:         rawAch.Type         || null,
    },
    console: data.Console ? { id: data.Console.ID, title: data.Console.Title } : null,
    game:    data.Game    ? { id: data.Game.ID, title: data.Game.Title || '', consoleId: data.Game.ConsoleID } : null,
    unlocksCount:         data.UnlocksCount         || 0,
    unlocksHardcoreCount: data.UnlocksHardcoreCount || 0,
    totalPlayers:         data.TotalPlayers         || 0,
    unlocks: (data.Unlocks || []).map(u => ({
      user:             u.User,
      ulid:             u.ULID,
      userPic:          u.UserPic          || null,
      raPoints:         u.RAPoints         || 0,
      raSoftcorePoints: u.RASoftcorePoints || 0,
      dateAwarded:      u.DateAwarded,
      hardcoreMode:     u.HardcoreMode === 1 || u.HardcoreMode === '1',
    })),
  };
}

/**
 * API_GetAchievementCount — list of achievement IDs for a game.
 * Params: { i (game ID) }
 */
export async function getAchievementCount(username, apiKey, { i } = {}) {
  const raw = await raFetch('API_GetAchievementCount.php', username, apiKey, { i });
  return {
    gameId:         raw.GameID,
    achievementIds: raw.AchievementIDs || [],
  };
}

/**
 * API_GetAchievementDistribution — distribution of how many achievements players have earned.
 * Params: { i (game ID), h (1 = hardcore), f (3 = official, 5 = unofficial) }
 * Returns map of achievementCount → playerCount.
 */
export async function getAchievementDistribution(username, apiKey, { i, h = 0, f = 3 } = {}) {
  const raw = await raFetch('API_GetAchievementDistribution.php', username, apiKey, { i, h, f });
  return raw || {};
}

// ── ─────────────────────────────────────────────────────────────────────────
// ── SYSTEM ENDPOINTS
// ── ─────────────────────────────────────────────────────────────────────────

/**
 * API_GetConsoleIDs — all consoles/systems.
 * Params: { a (1 = active only), g (1 = gaming systems only) }
 */
export async function getConsoleIds(username, apiKey, { a = 0, g = 0 } = {}) {
  const raw = await raFetch('API_GetConsoleIDs.php', username, apiKey, { a, g });
  return (Array.isArray(raw) ? raw : []).map(c => ({
    id:          c.ID,
    name:        c.Name,
    iconUrl:     c.IconURL     || null,
    active:      c.Active      || false,
    isGameSystem: c.IsGameSystem || false,
  }));
}

// ── ─────────────────────────────────────────────────────────────────────────
// ── LEADERBOARD ENDPOINTS
// ── ─────────────────────────────────────────────────────────────────────────

/**
 * API_GetLeaderboardEntries — entries for a leaderboard.
 * Params: { i (leaderboard ID), c (count, max 500, default 100), o (offset) }
 */
export async function getLeaderboardEntries(username, apiKey, { i, c = 100, o = 0 } = {}) {
  const data = await raFetch('API_GetLeaderboardEntries.php', username, apiKey, { i, c, o });
  return {
    count:   data.Count  || 0,
    total:   data.Total  || 0,
    results: (data.Results || []).map(r => ({
      rank:           r.Rank,
      user:           r.User,
      ulid:           r.ULID,
      userPic:        r.UserPic        || null,
      score:          r.Score,
      formattedScore: r.FormattedScore,
      dateSubmitted:  r.DateSubmitted,
    })),
  };
}

// ── ─────────────────────────────────────────────────────────────────────────
// ── FEED ENDPOINTS
// ── ─────────────────────────────────────────────────────────────────────────

/**
 * API_GetRecentGameAwards — recent beaten/mastered game awards across all users.
 * Params: { d (start date YYYY-MM-DD), o (offset), c (count, max 100, default 25),
 *            k (comma-separated award kinds: beaten-softcore, beaten-hardcore, completed, mastered) }
 */
export async function getRecentGameAwards(username, apiKey,
  { d, o = 0, c = 25, k } = {}) {
  const params = { o, c };
  if (d) params.d = d;
  if (k) params.k = k;
  const data = await raFetch('API_GetRecentGameAwards.php', username, apiKey, params);
  return {
    count:   data.Count  || 0,
    total:   data.Total  || 0,
    results: (data.Results || []).map(r => ({
      user:        r.User,
      ulid:        r.ULID,
      awardKind:   r.AwardKind,
      awardDate:   r.AwardDate,
      gameId:      r.GameID,
      gameTitle:   r.GameTitle,
      consoleId:   r.ConsoleID,
      consoleName: r.ConsoleName,
    })),
  };
}

/**
 * API_GetActiveClaims — currently active achievement set claims.
 */
export async function getActiveClaims(username, apiKey) {
  const raw = await raFetch('API_GetActiveClaims.php', username, apiKey, {});
  return (Array.isArray(raw) ? raw : []).map(mapClaim);
}

/**
 * API_GetClaims — inactive (completed/dropped/expired) claims.
 * Params: { k (1 = completed, 2 = dropped, 3 = expired) }
 */
export async function getClaims(username, apiKey, { k = 1 } = {}) {
  const raw = await raFetch('API_GetClaims.php', username, apiKey, { k });
  return (Array.isArray(raw) ? raw : []).map(mapClaim);
}

// ── ─────────────────────────────────────────────────────────────────────────
// ── COMMENT ENDPOINTS
// ── ─────────────────────────────────────────────────────────────────────────

/**
 * API_GetComments — comments on a game, achievement, or user wall.
 * Params: { i (target ID), t (1 = game, 2 = achievement, 3 = user),
 *            c (count, max 500, default 100), o (offset),
 *            sort ('submitted' or '-submitted') }
 */
export async function getComments(username, apiKey,
  { i, t, c = 100, o = 0, sort = '-submitted' } = {}) {
  const data = await raFetch('API_GetComments.php', username, apiKey,
    { i, t, c, o, sort });
  return {
    count:   data.Count  || 0,
    total:   data.Total  || 0,
    results: (data.Results || []).map(r => ({
      user:        r.User,
      ulid:        r.ULID,
      userPic:     r.UserPic     || null,
      submitted:   r.Submitted,
      commentText: r.CommentText,
    })),
  };
}

// ── ─────────────────────────────────────────────────────────────────────────
// ── TICKET ENDPOINTS
// ── ─────────────────────────────────────────────────────────────────────────

/**
 * API_GetTicketData — ticket info. Mode is selected by which param is passed:
 *   { ticketId }        → single ticket by ID
 *   { achievementId }   → ticket stats for an achievement
 *   { gameId }          → ticket stats for a game
 *   { username }        → developer ticket stats
 *   { c, o }            → most recent tickets (paginated)
 *   { f: 1, c, o }      → most ticketed games
 */
export async function getTicketData(username, apiKey,
  { ticketId, achievementId, gameId, targetUser, f, c = 10, o = 0 } = {}) {
  const params = {};
  if (ticketId    != null) params.i = ticketId;
  if (achievementId != null) params.a = achievementId;
  if (gameId      != null) params.g = gameId;
  if (targetUser  != null) params.u = targetUser;
  if (f           != null) params.f = f;
  params.c = c;
  params.o = o;
  return raFetch('API_GetTicketData.php', username, apiKey, params);
}

// ── ─────────────────────────────────────────────────────────────────────────
// ── APP-LEVEL COMPOSITES  (used by app.js — include caching)
// ── ─────────────────────────────────────────────────────────────────────────

/**
 * Fetches all data needed for the initial profile render in one go.
 * Fires 5 parallel requests, then computes points7Days / points30Days from chunk 0.
 * Cached for 1 minute (CACHE_TTL) under key ra_profile_{username}.
 *
 * Returns { profileData, firstChunkAchievements }
 * where profileData is the raw merged object consumed by transformData().
 */
export async function fetchProfile(username, apiKey, targetUser) {
  const u = targetUser || username;
  const cacheKey = `ra_profile_${u}`;
  const cached = cacheGet(cacheKey);
  if (cached) return cached;

  const now       = new Date().toISOString();
  const nowTs     = Math.floor(Date.now() / 1000);
  const chunk0From = nowTs - 182 * 24 * 60 * 60;

  const [profileRaw, summaryRaw, completionResults, awardsRaw, achRaw] = await Promise.all([
    raFetch('API_GetUserProfile.php',              username, apiKey, { u }),
    raFetch('API_GetUserSummary.php',              username, apiKey, { u, g: 20, a: 5 }),
    paginate('API_GetUserCompletionProgress.php',  username, apiKey, { u }),
    raFetch('API_GetUserAwards.php',               username, apiKey, { u }),
    withRetry(() => raFetchOnce('API_GetAchievementsEarnedBetween.php', username, apiKey,
      { u, f: chunk0From, t: nowTs })),
  ]);

  const firstChunkAchievements = (Array.isArray(achRaw) ? achRaw : []).map(mapAchievementUnlock);

  // Build recentlyPlayed from summary
  const recentlyPlayed = (summaryRaw.RecentlyPlayed || []).map(g => ({
    gameId:      g.GameID,
    title:       g.Title,
    consoleName: g.ConsoleName,
    lastPlayed:  g.LastPlayed,
    imageIcon:   g.ImageIcon,
    imageIngame: g.ImageIngame  || null,
    imageTitle:  g.ImageTitle   || null,
    numAchieved: g.NumAchieved  || 0,
    numPossibleAchievements: g.AchievementsTotal || 0,
  }));

  // Most recent achievement
  let mostRecentAchievement = null;
  let latestDate = null;
  for (const [gameIdStr, gameAchs] of Object.entries(summaryRaw.RecentAchievements || {})) {
    const gameId = parseInt(gameIdStr, 10);
    const gameInfo = recentlyPlayed.find(g => g.gameId === gameId);
    for (const ach of Object.values(gameAchs)) {
      if (!latestDate || (ach.DateAwarded && ach.DateAwarded > latestDate)) {
        latestDate = ach.DateAwarded;
        mostRecentAchievement = {
          achievementId: ach.ID,
          title:         ach.Title,
          description:   ach.Description  || '',
          points:        ach.Points        || 0,
          trueRatio:     ach.TrueRatio     || 0,
          badgeName:     ach.BadgeName,
          hardcoreMode:  ach.HardcoreAchieved === 1 || ach.HardcoreAchieved === '1',
          gameId,
          gameTitle:     ach.GameTitle || gameInfo?.title || '',
          gameIcon:      gameInfo?.imageIcon || null,
          consoleName:   gameInfo?.consoleName || '',
          date:          ach.DateAwarded,
        };
      }
    }
  }

  // Most recent game
  const lastGame = summaryRaw.LastGame || null;
  const mostRecentGame = lastGame ? {
    gameId:      lastGame.ID,
    title:       lastGame.Title,
    consoleName: lastGame.ConsoleName,
    lastPlayed:  lastGame.LastPlayed || recentlyPlayed[0]?.lastPlayed || null,
    imageIcon:   lastGame.ImageIcon,
  } : recentlyPlayed[0] ? {
    gameId:      recentlyPlayed[0].gameId,
    title:       recentlyPlayed[0].title,
    consoleName: recentlyPlayed[0].consoleName,
    lastPlayed:  recentlyPlayed[0].lastPlayed,
    imageIcon:   recentlyPlayed[0].imageIcon,
  } : null;

  const profileData = {
    metadata: { extractionTimestamp: now },
    coreProfile: {
      user:                profileRaw.User,
      userPic:             profileRaw.UserPic,
      memberSince:         profileRaw.MemberSince,
      richPresenceMsg:     profileRaw.RichPresenceMsg     || '',
      totalPoints:         profileRaw.TotalPoints         || 0,
      totalSoftcorePoints: profileRaw.TotalSoftcorePoints || 0,
      totalTruePoints:     profileRaw.TotalTruePoints     || 0,
      motto:               profileRaw.Motto               || '',
    },
    userSummary: {
      rank:         summaryRaw.Rank,
      totalRanked:  summaryRaw.TotalRanked,
      softcoreRank: summaryRaw.SoftcoreRank || null,
      status:       summaryRaw.Status,
      lastActivity: null,
    },
    gameAwardsAndProgress: {
      total:   completionResults.length,
      results: completionResults.map(r => ({
        gameId:                r.GameID,
        title:                 r.Title,
        consoleName:           r.ConsoleName,
        imageIcon:             r.ImageIcon,
        numAwarded:            r.NumAwarded            || 0,
        numAwardedHardcore:    r.NumAwardedHardcore     || 0,
        maxPossible:           r.MaxPossible            || 0,
        highestAwardKind:      r.HighestAwardKind       || null,
        highestAwardDate:      r.HighestAwardDate       || null,
        mostRecentAwardedDate: r.MostRecentAwardedDate  || null,
      })),
    },
    pageAwards: {
      visibleUserAwards: (awardsRaw.VisibleUserAwards || []).map(a => ({
        awardType:    a.AwardType,
        imageIcon:    a.ImageIcon,
        awardData:    a.AwardData,
        title:        a.Title,
        consoleName:  a.ConsoleName,
        awardedAt:    a.AwardedAt,
        displayOrder: a.DisplayOrder ?? 0,
      })),
    },
    recentlyPlayedGames: recentlyPlayed,
    mostRecentGame,
    mostRecentAchievement,
    points7Days:  0,
    points30Days: 0,
  };

  // Compute points7Days / points30Days from chunk 0
  const nowMs        = Date.now();
  const sevenDaysMs  = 7  * 24 * 60 * 60 * 1000;
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
  for (const ach of firstChunkAchievements) {
    const diff = nowMs - new Date(ach.date).getTime();
    if (diff <= thirtyDaysMs) {
      profileData.points30Days += ach.points;
      if (diff <= sevenDaysMs) profileData.points7Days += ach.points;
    }
  }

  const result = { profileData, firstChunkAchievements };
  cacheSet(cacheKey, result);
  return result;
}

async function fetchChunk(username, apiKey, chunkIndex) {
  const nowTs     = Math.floor(Date.now() / 1000);
  const chunkSize = 182 * 24 * 60 * 60;
  const toTs      = nowTs - chunkIndex * chunkSize;
  const fromTs    = toTs - chunkSize;
  const raw = await withRetry(() => raFetchOnce('API_GetAchievementsEarnedBetween.php', username, apiKey,
    { u: username, f: fromTs, t: toTs }));
  return (Array.isArray(raw) ? raw : []).map(mapAchievementUnlock);
}

export async function clearProgress(username) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx    = db.transaction('progress', 'readwrite');
    const store = tx.objectStore('progress');
    store.index('username').openKeyCursor(IDBKeyRange.only(username)).onsuccess = e => {
      const cursor = e.target.result;
      if (cursor) { store.delete(cursor.primaryKey); cursor.continue(); }
    };
    tx.oncomplete = () => resolve();
    tx.onerror    = e => reject(e.target.error);
  });
}

/**
 * Fetches both 6-month achievement chunks (last 12 months total), IDB-backed with a 5-min TTL.
 * onPartial fires after chunk 0 arrives for progressive rendering during cache misses.
 */
export async function fetchAllAchievements(username, apiKey, { onPartial } = {}, forceRefresh = false) {
  const sortByDate = (a, b) => new Date(b.date) - new Date(a.date);

  if (!forceRefresh) {
    const cachedTs = await idbGet('meta', `progress_ts_${username}`);
    if (cachedTs && (Date.now() - cachedTs) < CHUNK_TTL) {
      const rows = await idbGetAllByIndex('progress', 'username', username);
      return rows.flatMap(r => r.achievements).sort(sortByDate);
    }
  }

  await clearProgress(username);

  const chunk0 = await fetchChunk(username, apiKey, 0);
  if (onPartial) onPartial([...chunk0].sort(sortByDate));

  await sleep(1000);
  const chunk1 = await fetchChunk(username, apiKey, 1);

  const all = [...chunk0, ...chunk1];
  const db  = await openDB();
  await new Promise((resolve, reject) => {
    const tx    = db.transaction('progress', 'readwrite');
    const store = tx.objectStore('progress');
    const byGame = {};
    all.forEach(ach => {
      if (!byGame[ach.gameId]) byGame[ach.gameId] = [];
      byGame[ach.gameId].push(ach);
    });
    Object.entries(byGame).forEach(([gameId, achs]) =>
      store.put({ username, gameId: Number(gameId), achievements: achs }));
    tx.oncomplete = () => resolve();
    tx.onerror    = e => reject(e.target.error);
  });
  await idbMetaPut(`progress_ts_${username}`, Date.now());

  return all.sort(sortByDate);
}

export async function getBacklog(username) {
  return idbGet('backlog', username); // returns { username, ts, total, results } or null
}

export async function setBacklog(username, total, results) {
  return idbPut('backlog', { username, ts: Date.now(), total, results });
}

export async function clearBacklog(username) {
  return idbDelete('backlog', username);
}

const BACKLOG_TTL  = 24 * 60 * 60 * 1000;
const CONSOLE_TTL  = 24 * 60 * 60 * 1000;
const CHUNK_TTL    =  5 * 60 * 1000;

/**
 * Fetches the user's want-to-play list (all pages, 500/page).
 * IDB-backed with 24h stale time.
 */
export async function fetchBacklog(username, apiKey, onPartial, forceRefresh = false) {
  if (!forceRefresh) {
    const cached = await getBacklog(username);
    if (cached && (Date.now() - cached.ts) < BACKLOG_TTL) {
      return { total: cached.total, results: cached.results };
    }
  }

  const mapGame = g => ({
    id:                    g.ID,
    title:                 g.Title,
    consoleName:           g.ConsoleName,
    imageIcon:             g.ImageIcon,
    pointsTotal:           g.PointsTotal           || 0,
    achievementsPublished: g.AchievementsPublished  || 0,
  });

  const allResults = [];
  let offset = 0;
  let total = 0;
  while (true) {
    const data = await withRetry(() =>
      raFetchOnce('API_GetUserWantToPlayList.php', username, apiKey, { u: username, c: 500, o: offset }));
    const page = data.Results || [];
    total = data.Total || total;
    allResults.push(...page.map(mapGame));
    if (onPartial) onPartial({ total, results: [...allResults] });
    if (allResults.length >= total || page.length < 500) break;
    offset += 500;
    await sleep(1000);
  }
  await setBacklog(username, total, allResults);
  return { total, results: allResults };
}

/**
 * Fetches all game systems, filtered and sorted alphabetically.
 * Cached under key ra_consoles.
 */
export async function fetchConsoles(username, apiKey) {
  const cacheKey = 'ra_consoles';
  const cached = lcacheGet(cacheKey);
  if (cached) return cached;

  const data = await getConsoleIds(username, apiKey);
  const result = data
    .filter(c => c.isGameSystem && c.active)
    .sort((a, b) => a.name.localeCompare(b.name));
  lcacheSet(cacheKey, result);
  return result;
}

/**
 * Fetches the full game list for a console, sorted alphabetically.
 * IDB-backed: cache hit if consoles.fetchedAt < CONSOLE_TTL.
 */
// onProgress(gamesSoFar): called after each page of 500 while the list loads (the Consoles page's cards)
export async function fetchConsoleGames(username, apiKey, consoleId, forceRefresh = false, onProgress) {
  if (!forceRefresh) {
    const row = await idbGet('consoles', consoleId);
    if (row?.fetchedAt && (Date.now() - row.fetchedAt) < CONSOLE_TTL) {
      return idbGetAllByIndex('games', 'consoleId', consoleId);
    }
  }

  // API_GetGameList returns a plain array (no Results/Total wrapper), so paginate manually.
  const PAGE = 500;
  const all = [];
  let offset = 0;
  while (true) {
    const page = await getGameList(username, apiKey, { i: consoleId, f: 0, c: PAGE, o: offset });
    all.push(...page);
    onProgress?.(all.length);
    if (page.length < PAGE) break;
    offset += PAGE;
    await sleep(1000);
  }

  const hasTilde = t => /~[^~]+~/.test(t);
  const result = all
    .filter(g => !g.title.includes('~z~') && !g.title.includes('~Z~'))
    .sort((a, b) => {
      const aTagged = hasTilde(a.title) ? 1 : 0;
      const bTagged = hasTilde(b.title) ? 1 : 0;
      if (aTagged !== bTagged) return aTagged - bTagged;
      return a.title.localeCompare(b.title);
    });
  await updateAllGamesForConsole(consoleId, result[0]?.consoleName || '', result);
  return result;
}

const COMPLETION_MAP_TTL = 60 * 60 * 1000;

/**
 * Completion progress for every game the user has touched, keyed by gameId.
 * Powers the library-coverage strip on the console page.
 * Cached in localStorage for 1 hour under ra_completion_{username}.
 */
export async function fetchCompletionMap(username, apiKey, forceRefresh = false) {
  const cacheKey = `ra_completion_${username}`;
  if (!forceRefresh) {
    const cached = lcacheGet(cacheKey, COMPLETION_MAP_TTL);
    if (cached) return cached;
  }

  const results = await getUserCompletionProgress(username, apiKey);
  const map = {};
  results.forEach(r => {
    map[r.gameId] = {
      numAwarded:  r.numAwarded,
      maxPossible: r.maxPossible,
      award:       r.highestAwardKind,
    };
  });
  lcacheSet(cacheKey, map);
  return map;
}

/**
 * Fetches detailed game metadata + per-achievement user progress for a single game.
 * Includes UserTotalPlaytime (seconds). Cached for 1 minute (CACHE_TTL) under ra_game_{username}_{gameId}.
 */
export async function fetchGameDetails(username, apiKey, gameId) {
  const cacheKey = `ra_game_${username}_${gameId}`;
  const cached = cacheGet(cacheKey);
  if (cached) return cached;

  const raw = await raFetch('API_GetGameInfoAndUserProgress.php', username, apiKey,
    { u: username, g: gameId });
  if (!raw) return null;

  const achievements = {};
  for (const [id, a] of Object.entries(raw.Achievements || {})) {
    achievements[id] = {
      id:                 a.ID,
      title:              a.Title,
      description:        a.Description         || '',
      points:             a.Points              || 0,
      trueRatio:          a.TrueRatio           || a.Points || 0,
      badgeName:          a.BadgeName,
      type:               a.Type                || null,
      displayOrder:       a.DisplayOrder        || 0,
      numAwarded:         a.NumAwarded          || 0,
      numAwardedHardcore: a.NumAwardedHardcore  || 0,
      dateEarned:         a.DateEarned          || null,
      dateEarnedHardcore: a.DateEarnedHardcore  || null,
    };
  }

  const result = {
    userTotalPlaytime:          raw.UserTotalPlaytime          || null,
    numAwardedToUser:           raw.NumAwardedToUser           || 0,
    numAwardedToUserHardcore:   raw.NumAwardedToUserHardcore   || 0,
    highestAwardKind:           raw.HighestAwardKind           || null,
    highestAwardDate:           raw.HighestAwardDate           || null,
    imageIngame:                raw.ImageIngame                || null,
    imageTitle:                 raw.ImageTitle                 || null,
    parentGameId:               raw.ParentGameID               || null,
    numDistinctPlayersCasual:   raw.NumDistinctPlayersCasual   || raw.NumDistinctPlayers || 0,
    numDistinctPlayersHardcore: raw.NumDistinctPlayersHardcore || 0,
    genre:                      raw.Genre                      || null,
    developer:                  raw.Developer                  || null,
    released:                   raw.Released                   || null,
    achievements,
  };
  cacheSet(cacheKey, result);
  return result;
}

/**
 * Everything the command palette (assets/palette.js) searches, read straight from what is stored on this
 * device: no network and no expiry (a stale cache is still worth finding things in).
 * Returns { catalog, consoles (catalog consoles saved), consolesTotal (every console, from the cached console list), progress, backlog, social, profiles,
 *   friendActivity, completion }.
 */
export async function getLocalSearchData(username) {
  const [catalog, progress, backlog, social, profiles, friendActivity] = await Promise.all([
    getAllGamesFromDB().catch(() => ({ games: [], consolesFetched: {} })),
    idbGetAllByIndex('progress', 'username', username).catch(() => []),
    idbGet('backlog', username).catch(() => null),
    idbGet('friend_list', username).catch(() => null),
    idbGetAll('social_profiles').catch(() => []),
    idbGetAll('friend_activity').catch(() => []),
  ]);
  let completion = {}, consoleList = [];
  try { completion = JSON.parse(localStorage.getItem(`ra_completion_${username}`))?.data ?? {}; } catch {}
  // The full console list (fetchConsoles' cache): the consoles store only has the ones already loaded
  try { consoleList = JSON.parse(localStorage.getItem('ra_consoles'))?.data ?? []; } catch {}
  return {
    catalog: catalog.games || [], consoles: Object.values(catalog.consolesFetched || {}).filter(Boolean).length,
    consoleList: consoleList.map(c => ({ id: c.id, name: c.name, iconUrl: c.iconUrl })),
    consolesTotal: Math.max(consoleList.length, Object.keys(catalog.consolesFetched || {}).length),
    progress, backlog: backlog?.results ?? backlog?.games ?? [], social, profiles, friendActivity, completion,
  };
}

export async function getSocialData(username) {
  return idbGet('friend_list', username); // returns { username, ts, following, followers } or null
}

export async function setSocialData(username, data) {
  return idbPut('friend_list', { username, ts: Date.now(), ...data });
}

const SOCIAL_TTL = 24 * 60 * 60 * 1000;

/**
 * Fetches both following and followers lists.
 * IDB-backed with 24h stale time.
 */
export async function fetchSocial(username, apiKey, forceRefresh = false) {
  if (!forceRefresh) {
    const cached = await getSocialData(username);
    if (cached && (Date.now() - cached.ts) < SOCIAL_TTL) {
      return { following: cached.following, followers: cached.followers };
    }
  }

  const following = await getUsersIFollow(username, apiKey);
  await sleep(500);
  const followers = await getUsersFollowingMe(username, apiKey);
  const result = { following, followers };
  await setSocialData(username, result);
  return result;
}

export const PROFILE_SYNC_TTL = 60 * 60 * 1000; // 1 hour

export async function getSocialProfilesSyncTs(username) {
  return idbGet('meta', `social_profiles_sync_${username}`);
}

export async function setSocialProfilesSyncTs(username) {
  return idbMetaPut(`social_profiles_sync_${username}`, Date.now());
}

/**
 * Batch-reads social_profiles from IDB.
 * Returns Map<username, { user, userPic, totalPoints, ts }>.
 */
export async function getSocialProfileMap(users) {
  const entries = await Promise.all(users.map(u => idbGet('social_profiles', u)));
  const map = new Map();
  entries.forEach((entry, i) => { if (entry) map.set(users[i], entry); });
  return map;
}

/**
 * Sequentially fetches individual profiles for each username, stores them in IDB.
 * 1 second between each fetch to respect rate limits.
 * Calls onProfile(username, record) after each successful fetch.
 */
export async function fetchAndCacheSocialProfiles(username, apiKey, userList, { onProfile } = {}) {
  for (let i = 0; i < userList.length; i++) {
    try {
      const profile = await getUserSummary(username, apiKey, { u: userList[i], g: 1, a: 0 });
      const rp = profile.recentlyPlayed?.[0];
      const record = {
        user:                userList[i],
        userPic:             profile.userPic,
        totalPoints:         profile.totalPoints,
        totalTruePoints:     profile.totalTruePoints,
        totalSoftcorePoints: profile.totalSoftcorePoints,
        rank:                profile.rank,
        totalRanked:         profile.totalRanked,
        richPresenceMsg:     profile.richPresenceMsg,
        motto:               profile.motto,
        lastPlayed:      rp ? {
          gameId:       rp.gameId,
          gameTitle:    rp.title,
          gameIcon:     rp.imageIcon,
          lastPlayedTs: new Date(toIso(rp.lastPlayed)).getTime(),
        } : null,
        ts:              Date.now(),
      };
      await idbPut('social_profiles', record);
      onProfile?.(userList[i], record);
    } catch { /* skip individual failures */ }
    if (i < userList.length - 1) await sleep(1000);
  }
}

/**
 * Reads cached friend_activity from IDB for the given usernames.
 * Returns a Map<username, { gameId, gameTitle, gameIcon, lastTs }> — only entries with data.
 */
const toIso = (s) =>
  typeof s === 'string' && !s.includes('T') && !s.endsWith('Z') ? s.replace(' ', 'T') + 'Z' : s;

export async function getFriendActivityMap(usernames) {
  const TTL_24H = 7 * 24 * 60 * 60 * 1000;
  const entries = await Promise.all(usernames.map(u => idbGet('friend_activity', u)));
  const map = new Map();
  entries.forEach((entry, i) => {
    if (!entry?.data?.length) return;
    // Scan all achievements to find the most recent — array order is not guaranteed newest-first
    let bestAch = null;
    let bestTs  = -Infinity;
    for (const ach of entry.data) {
      const ts = new Date(toIso(ach.date)).getTime();
      if (ts > bestTs) { bestTs = ts; bestAch = ach; }
    }
    if (!bestAch || Date.now() - bestTs > TTL_24H) return;
    map.set(usernames[i], {
      gameId:    bestAch.gameId,
      gameTitle: bestAch.gameTitle,
      gameIcon:  bestAch.gameIcon,
      lastTs:    bestTs,
    });
  });
  return map;
}

/**
 * Fetches 30-day achievement activity for each user in followingList.
 * Cache strategy:
 *   - No cache        → full fetch: 3 × 10-day windows
 *   - Fresh (< 1h)    → serve instantly, no API call
 *   - Stale (≥ 1h)    → serve stale data immediately, then incremental update:
 *       delta ≤ 10d   → 1 call
 *       delta ≤ 20d   → 2 calls (older part + last 10d)
 *       delta ≤ 30d   → 3 calls (oldest part + middle 10d + last 10d)
 *       delta  > 30d  → full refresh (treat as no cache)
 *
 * @param {string} username  - authed API caller
 * @param {string} apiKey
 * @param {Array<{user:string}>} followingList
 * @param {{ onProgress, onUser, onError }} callbacks
 */
export async function fetchFriendsActivity(username, apiKey, followingList, { onProgress, onUser, onError } = {}) {
  const TTL_1H     = 60 * 60 * 1000;
  const now        = Math.floor(Date.now() / 1000);
  const WINDOW_SEC = 10 * 24 * 60 * 60;
  const MAX_SEC    = 3 * WINDOW_SEC;
  const CUTOFF_SEC = now - MAX_SEC;
  const total      = followingList.length;
  let done = 0;

  async function fetchWindows(friendUser, windows) {
    const seen = new Set();
    const result = [];
    for (let c = 0; c < windows.length; c++) {
      const { f, t } = windows[c];
      const chunk = await withRetry(
        () => getAchievementsEarnedBetween(username, apiKey, { u: friendUser, f, t }),
        2, 1000
      );
      for (const ach of chunk) {
        const key = `${ach.achievementId}|${ach.date}`;
        if (!seen.has(key)) { seen.add(key); result.push(ach); }
      }
      if (c < windows.length - 1) await sleep(300);
    }
    return result;
  }

  function fullWindows() {
    return [0, 1, 2].map(c => ({
      f: now - (3 - c) * WINDOW_SEC,
      t: now - (2 - c) * WINDOW_SEC,
    }));
  }

  function incrementalWindows(sinceTs) {
    if (now - sinceTs > MAX_SEC) return null;
    const windows = [];
    let t = now;
    while (t > sinceTs) {
      const f = Math.max(sinceTs, t - WINDOW_SEC);
      windows.unshift({ f, t });
      t = f;
    }
    return windows;
  }

  // Phase 1 — parallel IDB reads so all cached data surfaces at once
  const cachedAll = await Promise.all(
    followingList.map(({ user }) => idbGet('friend_activity', user))
  );

  // Phase 2 — fire all onUser callbacks for cached entries before any API call
  // Only count fresh entries as done; stale entries are counted in Phase 4 after their API update
  cachedAll.forEach((cached, i) => {
    if (cached) {
      const { user: friendUser } = followingList[i];
      onUser?.(friendUser, cached.data);
      const isFresh = (Date.now() - cached.ts) <= TTL_1H;
      if (isFresh) onProgress?.(++done, total);
    }
  });

  // Phase 3 — build work queue: stale cached + never-fetched, in original order
  const needsFetch = cachedAll
    .map((cached, i) => ({ friendUser: followingList[i].user, cached }))
    .filter(({ cached }) => !cached || (Date.now() - cached.ts) > TTL_1H);

  // Phase 4 — sequential API fetches (rate-limited)
  for (let j = 0; j < needsFetch.length; j++) {
    const { friendUser, cached } = needsFetch[j];

    try {
      if (cached) {
        // Stale — incremental update
        const { ts, data } = cached;
        const sinceTs    = Math.floor(ts / 1000);
        const incWindows = incrementalWindows(sinceTs);
        const windows    = incWindows ?? fullWindows();
        const delta      = await fetchWindows(friendUser, windows);

        if (incWindows) {
          const deltaKeys = new Set(delta.map(a => `${a.achievementId}|${a.date}`));
          const kept      = data.filter(a =>
            new Date(a.date).getTime() / 1000 >= CUTOFF_SEC && !deltaKeys.has(`${a.achievementId}|${a.date}`)
          );
          if (delta.length > 0) {
            const merged = [...delta, ...kept];
            await idbPut('friend_activity', { username: friendUser, ts: Date.now(), data: merged });
            onUser?.(friendUser, merged);
          } else {
            await idbPut('friend_activity', { username: friendUser, ts: Date.now(), data: kept });
          }
        } else {
          await idbPut('friend_activity', { username: friendUser, ts: Date.now(), data: delta });
          onUser?.(friendUser, delta);
        }
        onProgress?.(++done, total);
      } else {
        // Never fetched — full load
        const allAchs = await fetchWindows(friendUser, fullWindows());
        await idbPut('friend_activity', { username: friendUser, ts: Date.now(), data: allAchs });
        onUser?.(friendUser, allAchs);
        onProgress?.(++done, total);
      }
    } catch (e) {
      if (e.message === 'AUTH_ERROR') throw e;
      console.warn(`[friends activity] fetch failed for ${friendUser}:`, e.message);
      if (!cached) onError?.(friendUser, e.message);
      onProgress?.(++done, total);
    }

    if (j < needsFetch.length - 1) await sleep(1000);
  }
}

/**
 * Returns true if every user in followingList has an IDB friend_activity entry (fresh or stale).
 * Stale entries will be updated incrementally — existing data is served immediately.
 */
export async function allFriendsCached(followingList) {
  const entries = await Promise.all(
    followingList.map(({ user }) => idbGet('friend_activity', user))
  );
  return entries.every(v => v !== null);
}

export async function staleFriendActivity(username) {
  const entry = await idbGet('friend_activity', username);
  if (entry) await idbPut('friend_activity', { ...entry, ts: 0 });
}

export async function clearAllFriendActivity() {
  return idbClear('friend_activity');
}

/**
 * Validates credentials with a minimal API call.
 * Throws 'AUTH_ERROR' if invalid.
 */
export async function validateCredentials(username, apiKey) {
  const data = await raFetch('API_GetUserProfile.php', username, apiKey, { u: username });
  if (!data?.User) throw new Error('AUTH_ERROR');
  return data;
}
