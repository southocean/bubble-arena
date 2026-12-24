/* The club: one Durable Object (named "club") that remembers finished games, profiles and achievements.
   Profiles are "remembered on this device": the browser keeps a secret key, the club keeps the rest.
   Every room reports its finished games here; phones read their stats back over /api/me. */
import { DurableObject } from 'cloudflare:workers';

/* Trophies: tracks with three levels (đồng, bạc, vàng). Club tracks count every game; each game has its own track.
   Worked out from the recorded results, so a new track or level counts past games too.
   val(t) reads the totals (t.all for the club, t.g.<game> for one game); lv = the three thresholds. */
const G0 = { games: 0, wins: 0, seconds: 0, firstOut: 0 };
const g = (t, id) => t.g[id] || G0;
export const TRACKS = [
  { id: 'games', scope: 'club', icon: '🎴', name: 'Dân Chơi', what: 'games played', val: t => t.all.games, lv: [1, 10, 50] },
  { id: 'wins', scope: 'club', icon: '🏆', name: 'Chiến Thắng', what: 'games won', val: t => t.all.wins, lv: [1, 5, 25] },
  { id: 'streak', scope: 'club', icon: '🔥', name: 'Chuỗi Thắng', what: 'wins in a row', val: t => t.all.bestStreak, lv: [2, 3, 5] },
  { id: 'nights', scope: 'club', icon: '🌙', name: 'Hội Bạn', what: 'nights played', val: t => t.all.nights, lv: [1, 5, 20] },
  { id: 'allgames', scope: 'club', icon: '🎲', name: 'Đa Tài', what: 'different games played', val: t => t.all.kinds, lv: [2, 4, 6] },

  { id: 'phao-wins', scope: 'phao', icon: '👑', name: 'Vua Pháo', what: 'Pháo Nổ wins', val: t => g(t, 'phao').wins, lv: [1, 3, 10] },
  { id: 'defuse', scope: 'phao', icon: '💦', name: 'Lính Cứu Hỏa', what: 'Pháo doused with a Xô Nước', val: t => g(t, 'phao').defused || 0, lv: [3, 10, 30] },
  { id: 'nope', scope: 'phao', icon: '✋', name: 'Đéo Master', what: 'Đéo! played', val: t => g(t, 'phao').nopes || 0, lv: [10, 30, 100] },
  { id: 'steal', scope: 'phao', icon: '🫳', name: 'Móc Túi', what: 'cards stolen with pairs', val: t => g(t, 'phao').stole || 0, lv: [5, 15, 40] },
  { id: 'snipe', scope: 'phao', icon: '🎯', name: 'Bắn Tỉa', what: 'right cards named with three of a kind', val: t => g(t, 'phao').sniped || 0, lv: [1, 3, 10] },
  { id: 'held', scope: 'phao', icon: '🧿', name: 'Ôm Bom', what: 'Pháo held with the Bùa Hộ Mệnh', val: t => g(t, 'phao').held || 0, lv: [1, 3, 5] },
  { id: 'ghost', scope: 'phao', icon: '👻', name: 'Ma Lanh', what: 'ghost powers used', val: t => g(t, 'phao').ghost || 0, lv: [5, 15, 40] },
  { id: 'second', scope: 'phao', icon: '🥈', name: 'Về Nhì', what: 'second places', val: t => g(t, 'phao').seconds, lv: [3, 10, 25] },
  { id: 'firstout', scope: 'phao', icon: '💥', name: 'Cảm Tử', what: 'times first out', val: t => g(t, 'phao').firstOut, lv: [3, 10, 25] },

  { id: 'tala-wins', scope: 'tala', icon: '🀄', name: 'Vua Phỏm', what: 'Tá Lả games won', val: t => g(t, 'tala').wins, lv: [1, 3, 10] },
  { id: 'tala-hands', scope: 'tala', icon: '🥇', name: 'Về Nhất', what: 'hands won', val: t => g(t, 'tala').handWins || 0, lv: [5, 20, 60] },
  { id: 'u', scope: 'tala', icon: '🎉', name: 'Ù', what: 'Ù', val: t => g(t, 'tala').u || 0, lv: [1, 3, 10] },
  { id: 'chot', scope: 'tala', icon: '🥢', name: 'Ăn Chốt', what: 'last cards eaten', val: t => g(t, 'tala').chot || 0, lv: [1, 5, 15] },
  { id: 'mom', scope: 'tala', icon: '🌧️', name: 'Vua Móm', what: 'hands móm', val: t => g(t, 'tala').mom || 0, lv: [1, 5, 15] },

  { id: 'sam-wins', scope: 'sam', icon: '🎴', name: 'Thánh Sâm', what: 'Sâm games won', val: t => g(t, 'sam').wins, lv: [1, 3, 10] },
  { id: 'sam-hands', scope: 'sam', icon: '🏁', name: 'Về Đích', what: 'hands won', val: t => g(t, 'sam').handWins || 0, lv: [5, 20, 60] },
  { id: 'baosam', scope: 'sam', icon: '📣', name: 'Báo Sâm', what: 'Sâm made', val: t => g(t, 'sam').samWin || 0, lv: [1, 3, 5] },
  { id: 'chop', scope: 'sam', icon: '🪓', name: 'Chặt Heo', what: '2s cut with tứ quý', val: t => g(t, 'sam').chop || 0, lv: [1, 3, 10] },
  { id: 'cong', scope: 'sam', icon: '🧊', name: 'Cóng', what: 'hands cóng', val: t => g(t, 'sam').cong || 0, lv: [1, 5, 15] },

  { id: 'tienlen-wins', scope: 'tienlen', icon: '🂡', name: 'Vua Tiến Lên', what: 'Tiến Lên games won', val: t => g(t, 'tienlen').wins, lv: [1, 3, 10] },
  { id: 'tienlen-hands', scope: 'tienlen', icon: '🏃', name: 'Về Nhất', what: 'hands won', val: t => g(t, 'tienlen').handWins || 0, lv: [5, 20, 60] },
  { id: 'tienlen-chop', scope: 'tienlen', icon: '🪓', name: 'Đồ Tể', what: 'chặt', val: t => g(t, 'tienlen').chop || 0, lv: [1, 5, 15] },
  { id: 'tienlen-toi', scope: 'tienlen', icon: '✨', name: 'Tới Trắng', what: 'tới trắng', val: t => g(t, 'tienlen').toiTrang || 0, lv: [1, 2, 5] },
  { id: 'tienlen-cong', scope: 'tienlen', icon: '🥶', name: 'Đóng Băng', what: 'hands cóng', val: t => g(t, 'tienlen').cong || 0, lv: [1, 5, 15] },

  { id: 'uno-wins', scope: 'uno', icon: '🌈', name: 'Unô King', what: 'Unô games won', val: t => g(t, 'uno').wins, lv: [1, 3, 10] },
  { id: 'uno-hands', scope: 'uno', icon: '🏁', name: 'Out First', what: 'hands won', val: t => g(t, 'uno').handWins || 0, lv: [5, 20, 60] },
  { id: 'uno-call', scope: 'uno', icon: '📣', name: 'Unô!', what: 'Unô! calls', val: t => g(t, 'uno').uno || 0, lv: [5, 20, 60] },
  { id: 'uno-catch', scope: 'uno', icon: '🫵', name: 'Gotcha', what: 'players caught', val: t => g(t, 'uno').caught || 0, lv: [1, 5, 15] },
  { id: 'uno-plus4', scope: 'uno', icon: '💣', name: 'Draw Four', what: 'Wild +4s played', val: t => g(t, 'uno').plus4 || 0, lv: [5, 20, 60] },

  { id: 'masoi-wins', scope: 'masoi', icon: '🐺', name: 'Trưởng Làng', what: 'Ma Sói games won', val: t => g(t, 'masoi').wins, lv: [1, 5, 15] },
  { id: 'masoi-wolf', scope: 'masoi', icon: '🌕', name: 'Sói Già', what: 'games won as a werewolf', val: t => g(t, 'masoi').wolfWins || 0, lv: [1, 3, 10] },
  { id: 'masoi-survive', scope: 'masoi', icon: '🛖', name: 'Sống Sót', what: 'games survived to the end', val: t => g(t, 'masoi').survived || 0, lv: [1, 5, 15] },

  { id: 'poker-wins', scope: 'poker', icon: '🃏', name: 'Thần Bài', what: 'Poker games won', val: t => g(t, 'poker').wins, lv: [1, 3, 10] },
  { id: 'pots', scope: 'poker', icon: '💰', name: 'Ăn Pot', what: 'pots won', val: t => g(t, 'poker').pots || 0, lv: [10, 50, 150] },
  { id: 'showdowns', scope: 'poker', icon: '🂡', name: 'Lật Bài', what: 'showdowns won', val: t => g(t, 'poker').showdowns || 0, lv: [5, 20, 60] },
  { id: 'allin', scope: 'poker', icon: '🔥', name: 'Tất Tay', what: 'all-ins survived', val: t => g(t, 'poker').allinSurvived || 0, lv: [1, 5, 15] }
];
export const LEVELS = ['Đồng', 'Bạc', 'Vàng'];
const MEDALS = ['🥉', '🥈', '🥇'];
const level = (tr, t) => tr.lv.filter(x => tr.val(t) >= x).length;

const rid = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');

// Old names of the same people: their scores go under the new one
const ALIAS = { dau: 'Emma', mit: 'Mít', ut: 'Út' };
const canon = n => ALIAS[String(n || '').toLowerCase()] || n;

export class Club extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    ctx.blockConcurrencyWhile(async () => {
      this.sql.exec(`CREATE TABLE IF NOT EXISTS profiles (key TEXT PRIMARY KEY, id TEXT UNIQUE NOT NULL, name TEXT NOT NULL, created INTEGER, updated INTEGER);
        CREATE TABLE IF NOT EXISTS games (id INTEGER PRIMARY KEY AUTOINCREMENT, room TEXT, at INTEGER, n INTEGER, winner TEXT, packs TEXT);
        CREATE TABLE IF NOT EXISTS results (game INTEGER, pid TEXT, name TEXT, place INTEGER, n INTEGER, stats TEXT);
        CREATE INDEX IF NOT EXISTS results_pid ON results (pid);
        CREATE INDEX IF NOT EXISTS profiles_name ON profiles (lower(name));
        CREATE TABLE IF NOT EXISTS swish (name TEXT PRIMARY KEY, number TEXT NOT NULL, updated INTEGER);
        CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT);`);
      if (this.meta('renames') === '1') return; // whole-table scans: once, not on every start (the free plan counts rows read)
      // Renames (idempotent; new scores get theirs from canon(). To add one to ALIAS, raise the '1' here and below): Dau is Emma (her history merges into Emma's), Mit → Mít, Ut → Út.
      // SQLite's lower() only folds ASCII, so 'mít' never matches 'mit' again once renamed.
      for (const [from, to] of Object.entries(ALIAS)) {
        this.sql.exec('UPDATE profiles SET name = ? WHERE lower(name) = ?', to, from);
        this.sql.exec('UPDATE results SET name = ? WHERE lower(name) = ?', to, from);
        this.sql.exec('UPDATE games SET winner = ? WHERE lower(winner) = ?', to, from);
      }
      this.meta('renames', '1'); this.stale();
    });
  }

  meta(k, v) {
    if (v === undefined) return (this.sql.exec('SELECT v FROM meta WHERE k = ?', k).toArray()[0] || {}).v;
    this.sql.exec('INSERT INTO meta (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v', k, v);
  }
  stale() { this.sql.exec("DELETE FROM meta WHERE k = 'board'"); } // the scores or a name changed: the next look works the board out again

  /* A profile is a name: whoever plays as "Huy" adds to Huy's history, on any phone (no accounts, it's a friends' club).
     The device key only creates the profile the first time a name is seen. */
  profileFor(key, name) {
    const byName = name && this.sql.exec('SELECT id FROM profiles WHERE lower(name) = lower(?) LIMIT 1', name).toArray()[0];
    if (byName) return byName.id;
    const id = rid(8);
    const taken = this.sql.exec('SELECT id FROM profiles WHERE key = ?', key).toArray()[0];
    this.sql.exec('INSERT INTO profiles (key, id, name, created, updated) VALUES (?, ?, ?, ?, ?)', taken ? 'n' + rid(16) : key, id, name || '?', Date.now(), Date.now());
    return id;
  }

  // Every result filed under this name (old rows from before profiles were names count too).
  // CROSS JOIN fixes the order: the name, then its results, then their games. Left to itself SQLite reads the whole history for each name.
  totals(name) {
    const rows = this.sql.exec(`SELECT r.place, r.n, r.stats, g.packs, g.at FROM profiles p CROSS JOIN results r ON r.pid = p.id CROSS JOIN games g ON g.id = r.game
      WHERE lower(p.name) = lower(?) ORDER BY r.game`, name).toArray();
    const all = { games: 0, wins: 0, streak: 0, bestStreak: 0, nights: 0, kinds: 0 }, days = new Set(), kinds = new Set(), byGame = {};
    for (const r of rows) {
      let pk = {}; try { pk = JSON.parse(r.packs) || {}; } catch (e) { /* old row */ }
      const id = pk.game || 'phao', gt = byGame[id] || (byGame[id] = { games: 0, wins: 0, seconds: 0, firstOut: 0 });
      all.games++; gt.games++; kinds.add(id);
      days.add(new Date((r.at || 0) - 6 * 3600 * 1000).toISOString().slice(0, 10)); // a night runs past midnight
      if (r.place === 1) { all.wins++; gt.wins++; all.streak++; all.bestStreak = Math.max(all.bestStreak, all.streak); } else all.streak = 0;
      if (r.place === 2) gt.seconds++;
      if (r.place === r.n && r.n > 2) gt.firstOut++;
      let st = {}; try { st = JSON.parse(r.stats) || {}; } catch (e) { /* old row */ }
      Object.keys(st).forEach(k => { gt[k] = (gt[k] || 0) + (+st[k] || 0); });
    }
    all.nights = days.size; all.kinds = kinds.size;
    const ph = byGame.phao || {};
    // flat fields kept for the leaderboard and older pages
    return { all, g: byGame, games: all.games, wins: all.wins, bestStreak: all.bestStreak, defused: ph.defused || 0, nopes: ph.nopes || 0, stole: ph.stole || 0, ghost: ph.ghost || 0 };
  }
  earned(t) { const o = {}; TRACKS.forEach(tr => { o[tr.id] = level(tr, t); }); return o; }
  badges(t) { return TRACKS.reduce((n, tr) => n + level(tr, t), 0); }
  trophies(t) {
    return TRACKS.map(tr => { const lvl = level(tr, t), v = tr.val(t); return { id: tr.id, scope: tr.scope, icon: tr.icon, name: tr.name, what: tr.what, level: lvl, value: v, next: lvl < 3 ? tr.lv[lvl] : null, prev: lvl ? tr.lv[lvl - 1] : 0, lv: tr.lv }; });
  }

  /* Called by a room when a game ends. Returns { name: [new achievements] } for the game-over screen. */
  async record(g) {
    const called = (g.players || []).slice(0, 8), players = called.map(p => Object.assign({}, p, { name: canon(p.name) }));
    const before = {};
    const ids = players.map(p => (p.key && /^[a-z0-9]{12,40}$/.test(p.key) ? this.profileFor(p.key, p.name) : null));
    ids.forEach((pid, i) => { if (pid) before[i] = this.earned(this.totals(players[i].name)); });
    const winner = (players.find(p => p.place === 1) || {}).name || null;
    const gid = this.sql.exec('INSERT INTO games (room, at, n, winner, packs) VALUES (?, ?, ?, ?, ?) RETURNING id',
      g.room || '', Date.now(), players.length, winner, JSON.stringify(g.packs || {})).one().id;
    players.forEach((p, i) => {
      this.sql.exec('INSERT INTO results (game, pid, name, place, n, stats) VALUES (?, ?, ?, ?, ?, ?)',
        gid, ids[i], p.name, p.place, players.length, JSON.stringify(p.stats || {}));
    });
    this.stale();
    const awards = {};
    ids.forEach((pid, i) => {
      if (!pid) return;
      const now = this.earned(this.totals(players[i].name)), up = TRACKS.filter(tr => now[tr.id] > (before[i][tr.id] || 0));
      if (up.length) awards[called[i].name] = up.map(tr => MEDALS[now[tr.id] - 1] + ' ' + tr.name + ' · ' + LEVELS[now[tr.id] - 1]);
    });
    return awards;
  }

  /* Everything one phone needs for its profile page. */
  async me(key, name) {
    name = canon(name);
    const row = (name && this.sql.exec('SELECT id, name FROM profiles WHERE lower(name) = lower(?) LIMIT 1', name).toArray()[0]) ||
      this.sql.exec('SELECT id, name FROM profiles WHERE key = ?', key).toArray()[0];
    if (!row) { const t0 = this.totals('\u0000'); return { profile: null, totals: t0, trophies: this.trophies(t0), history: [] }; }
    const t = this.totals(row.name);
    const history = this.sql.exec(`SELECT r.place, r.n, g.at, g.winner, g.room, g.packs FROM profiles p CROSS JOIN results r ON r.pid = p.id
      CROSS JOIN games g ON g.id = r.game WHERE lower(p.name) = lower(?) ORDER BY r.game DESC LIMIT 20`, row.name).toArray();
    history.forEach(h => { let pk = {}; try { pk = JSON.parse(h.packs) || {}; } catch (e) { /* old row */ } h.game = pk.game || 'phao'; delete h.packs; });
    return { profile: row, totals: t, trophies: this.trophies(t), history };
  }

  /* Swish numbers, by name (lower case): only for the pay breakdown at the end of a card game. A player adds their own. */
  async setSwish(name, number) {
    const n = String(number || '').replace(/[^0-9+]/g, '').slice(0, 15);
    if (!name) return false;
    if (!n) { this.sql.exec('DELETE FROM swish WHERE name = ?', name.toLowerCase()); return true; }
    this.sql.exec('INSERT INTO swish (name, number, updated) VALUES (?, ?, ?) ON CONFLICT(name) DO UPDATE SET number = excluded.number, updated = excluded.updated', name.toLowerCase(), n, Date.now());
    return true;
  }
  async getSwish(names) {
    const out = {};
    (names || []).slice(0, 12).forEach(nm => { const r = this.sql.exec('SELECT number FROM swish WHERE name = ?', String(nm).toLowerCase()).toArray()[0]; if (r) out[nm] = r.number; });
    return out;
  }
  async rename(key, name) {
    const row = this.sql.exec('SELECT id FROM profiles WHERE key = ?', key).toArray()[0];
    if (row) this.sql.exec('UPDATE profiles SET name = ?, updated = ? WHERE key = ?', canon(name), Date.now(), key);
    this.stale();
    return !!row;
  }

  /* The club leaderboard: everyone with a profile, most wins first. Every page asks for it and working it out reads the whole
     history several times over, so it is kept until the scores change. */
  async board() {
    const kept = this.meta('board'); if (kept) return JSON.parse(kept);
    const rows = this.sql.exec(`SELECT MIN(p.id) AS id, MIN(p.name) AS name, COUNT(*) AS games, SUM(r.place = 1) AS wins
      FROM results r JOIN profiles p ON p.id = r.pid GROUP BY lower(p.name) ORDER BY wins DESC, games DESC LIMIT 40`).toArray();
    const recent = this.sql.exec('SELECT at, n, winner FROM games ORDER BY id DESC LIMIT 10').toArray();
    const out = { players: rows.map(r => Object.assign(r, { badges: this.badges(this.totals(r.name)) })), recent, total: TRACKS.length * 3 };
    this.meta('board', JSON.stringify(out));
    return out;
  }
}
