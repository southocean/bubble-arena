/* The club: one Durable Object (named "club") that remembers finished games, profiles and achievements.
   Profiles are "remembered on this device": the browser keeps a secret key, the club keeps the rest.
   Every room reports its finished games here; phones read their stats back over /api/me. */
import { DurableObject } from 'cloudflare:workers';

// Achievements are worked out from the totals, so adding one later counts past games too.
export const ACH = [
  { id: 'first', icon: '🎉', name: 'Lần Đầu', desc: 'Play your first game', test: t => t.games >= 1 },
  { id: 'win1', icon: '🏆', name: 'Chiến Thắng', desc: 'Win a game', test: t => t.wins >= 1 },
  { id: 'win3', icon: '👑', name: 'Vua Pháo', desc: 'Win 3 games', test: t => t.wins >= 3 },
  { id: 'win10', icon: '🐉', name: 'Huyền Thoại', desc: 'Win 10 games', test: t => t.wins >= 10 },
  { id: 'streak3', icon: '🔥', name: 'Chuỗi Thắng', desc: 'Win 3 games in a row', test: t => t.bestStreak >= 3 },
  { id: 'games10', icon: '🎴', name: 'Dân Chơi', desc: 'Play 10 games', test: t => t.games >= 10 },
  { id: 'games50', icon: '🧓', name: 'Lão Làng', desc: 'Play 50 games', test: t => t.games >= 50 },
  { id: 'defuse3', icon: '💦', name: 'Lính Cứu Hỏa', desc: 'Douse 3 Pháo with a Xô Nước', test: t => t.defused >= 3 },
  { id: 'nope10', icon: '✋', name: 'Đéo Master', desc: 'Play 10 Đéo!', test: t => t.nopes >= 10 },
  { id: 'steal5', icon: '🫳', name: 'Móc Túi', desc: 'Steal 5 cards with pairs', test: t => t.stole >= 5 },
  { id: 'snipe', icon: '🎯', name: 'Bắn Tỉa', desc: 'Name the right card with three of a kind', test: t => t.sniped >= 1 },
  { id: 'held', icon: '🧿', name: 'Ôm Bom', desc: 'Hold a Pháo safely with the Bùa Hộ Mệnh', test: t => t.held >= 1 },
  { id: 'ghost5', icon: '👻', name: 'Ma Lanh', desc: 'Use 5 ghost powers', test: t => t.ghost >= 5 },
  { id: 'second3', icon: '🥈', name: 'Về Nhì', desc: 'Finish 2nd three times', test: t => t.seconds >= 3 },
  { id: 'firstout3', icon: '💥', name: 'Cảm Tử', desc: 'Be the first one out 3 times', test: t => t.firstOut >= 3 }
];
const STATS = ['played', 'nopes', 'defused', 'stole', 'sniped', 'held', 'ghost'];

const rid = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');

export class Club extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    ctx.blockConcurrencyWhile(async () => {
      this.sql.exec(`CREATE TABLE IF NOT EXISTS profiles (key TEXT PRIMARY KEY, id TEXT UNIQUE NOT NULL, name TEXT NOT NULL, created INTEGER, updated INTEGER);
        CREATE TABLE IF NOT EXISTS games (id INTEGER PRIMARY KEY AUTOINCREMENT, room TEXT, at INTEGER, n INTEGER, winner TEXT, packs TEXT);
        CREATE TABLE IF NOT EXISTS results (game INTEGER, pid TEXT, name TEXT, place INTEGER, n INTEGER, stats TEXT);
        CREATE INDEX IF NOT EXISTS results_pid ON results (pid);
        CREATE TABLE IF NOT EXISTS swish (name TEXT PRIMARY KEY, number TEXT NOT NULL, updated INTEGER);`);
      // Renames (idempotent, run on every start): Dau is Emma (her history merges into Emma's), Mit → Mít, Ut → Út.
      // SQLite's lower() only folds ASCII, so 'mít' never matches 'mit' again once renamed.
      for (const [from, to] of [['dau', 'Emma'], ['mit', 'Mít'], ['ut', 'Út']]) {
        this.sql.exec('UPDATE profiles SET name = ? WHERE lower(name) = ?', to, from);
        this.sql.exec('UPDATE results SET name = ? WHERE lower(name) = ?', to, from);
        this.sql.exec('UPDATE games SET winner = ? WHERE lower(winner) = ?', to, from);
      }
    });
  }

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
  totals(name) {
    const rows = this.sql.exec(`SELECT r.place, r.n, r.stats FROM results r JOIN profiles p ON p.id = r.pid
      WHERE lower(p.name) = lower(?) ORDER BY r.game`, name).toArray();
    const t = { games: 0, wins: 0, seconds: 0, firstOut: 0, streak: 0, bestStreak: 0 };
    STATS.forEach(k => { t[k] = 0; });
    for (const r of rows) {
      t.games++;
      if (r.place === 1) { t.wins++; t.streak++; t.bestStreak = Math.max(t.bestStreak, t.streak); } else t.streak = 0;
      if (r.place === 2) t.seconds++;
      if (r.place === r.n && r.n > 2) t.firstOut++;
      let st = {}; try { st = JSON.parse(r.stats) || {}; } catch (e) { /* old row */ }
      STATS.forEach(k => { t[k] += st[k] || 0; });
    }
    return t;
  }
  earned(t) { return ACH.filter(a => a.test(t)).map(a => a.id); }

  /* Called by a room when a game ends. Returns { name: [new achievements] } for the game-over screen. */
  async record(g) {
    const players = (g.players || []).slice(0, 8);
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
    const awards = {};
    ids.forEach((pid, i) => {
      if (!pid) return;
      const fresh = this.earned(this.totals(players[i].name)).filter(a => before[i].indexOf(a) < 0);
      if (fresh.length) awards[players[i].name] = fresh.map(id => { const a = ACH.find(x => x.id === id); return a.icon + ' ' + a.name; });
    });
    return awards;
  }

  /* Everything one phone needs for its profile page. */
  async me(key, name) {
    const row = (name && this.sql.exec('SELECT id, name FROM profiles WHERE lower(name) = lower(?) LIMIT 1', name).toArray()[0]) ||
      this.sql.exec('SELECT id, name FROM profiles WHERE key = ?', key).toArray()[0];
    if (!row) return { profile: null, totals: this.totals('\u0000'), achievements: ACH.map(a => ({ id: a.id, icon: a.icon, name: a.name, desc: a.desc, got: false })), history: [] };
    const t = this.totals(row.name), got = this.earned(t);
    const history = this.sql.exec(`SELECT r.place, r.n, g.at, g.winner, g.room FROM results r JOIN games g ON g.id = r.game
      JOIN profiles p ON p.id = r.pid WHERE lower(p.name) = lower(?) ORDER BY r.game DESC LIMIT 20`, row.name).toArray();
    return { profile: row, totals: t, achievements: ACH.map(a => ({ id: a.id, icon: a.icon, name: a.name, desc: a.desc, got: got.indexOf(a.id) >= 0 })), history };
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
    if (row) this.sql.exec('UPDATE profiles SET name = ?, updated = ? WHERE key = ?', name, Date.now(), key);
    return !!row;
  }

  /* The club leaderboard: everyone with a profile, most wins first. */
  async board() {
    const rows = this.sql.exec(`SELECT MIN(p.id) AS id, MIN(p.name) AS name, COUNT(*) AS games, SUM(r.place = 1) AS wins
      FROM results r JOIN profiles p ON p.id = r.pid GROUP BY lower(p.name) ORDER BY wins DESC, games DESC LIMIT 40`).toArray();
    const recent = this.sql.exec('SELECT at, n, winner FROM games ORDER BY id DESC LIMIT 10').toArray();
    return { players: rows.map(r => Object.assign(r, { badges: this.earned(this.totals(r.name)).length })), recent, total: ACH.length };
  }
}
