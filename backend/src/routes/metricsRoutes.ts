import { collectDefaultMetrics, Counter, Gauge, Histogram, register } from '@prometheus-io/client';
import express from 'express';
import { GameMode, GameStatus, Rarity } from '../../generated/client.ts';
import {
  gameSessionRepository,
  userRepository,
  guessRepository,
  cardRepository,
  scryfallSyncRepository,
  dailyGameRepository,
} from '../data/repositories/index.ts';
import { getOnlineUsers } from '../services/users-status.ts';

const router = express.Router();
collectDefaultMetrics(); // collect default metrics like process_cpu_user_seconds_total, process_resident_memory_bytes, etc.

// a failing query must not break the whole /metrics endpoint
async function safe(fn: () => Promise<void>) {
  try {
    await fn();
  } catch (err) {
    console.error('metrics collect failed:', err);
  }
}

// ---- HTTP ----

export const httpRequests = new Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status'],
});

export const httpDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'route'],
});

export const httpServed = new Counter({
  name: 'http_requests_served_total',
  help: 'Total number of HTTP responses sent',
});

export const httpServerErrors = new Counter({
  name: 'http_server_errors_total',
  help: 'Number of HTTP responses with a 5xx status',
});

// Create every series the map can produce at zero, so that they are always present in the metrics output.
httpServed.inc(0);
httpServerErrors.inc(0);

// ---- Auth ----

const AUTH_EVENTS: Record<string, Record<number, { event: string; result: string }>> = {
  '/auth/login': {
    200: { event: 'login', result: 'success' },
    401: { event: 'login', result: 'failure' },
  },
  '/auth/login/verify': {
    200: { event: 'login_2fa', result: 'success' },
    400: { event: 'login_2fa', result: 'failure' },
  },
  '/auth/logout': {
    200: { event: 'logout', result: 'success' },
  },
  // registering signs the cookie itself and never goes through /auth/login,
  // so it is counted as a registration, not as a login
  '/auth/register': {
    201: { event: 'register', result: 'success' },
    409: { event: 'register', result: 'conflict' },
  },
};

export const authEvents = new Counter({
  name: 'mtgdle_auth_events_total',
  help: 'Authentication events',
  labelNames: ['event', 'result'],
});

// Create every series the map can produce at zero, for the same reason as the two counters above.
for (const statuses of Object.values(AUTH_EVENTS))
  for (const labels of Object.values(statuses)) authEvents.inc(labels, 0);

// Returns the auth event a finished response stands for, if any.
export function authEventFor(route: string, status: number) {
  return AUTH_EVENTS[route]?.[status];
}

// ---- Users ----

new Gauge({
  name: 'mtgdle_users_total',
  help: 'Number of registered users',
  async collect() {
    await safe(async () => {
      this.set(await userRepository.countAll());
    });
  },
});

// read from the presence sockets, so it is exact and instant
new Gauge({
  name: 'mtgdle_online_users',
  help: 'Users with at least one open socket',
  collect() {
    this.set(getOnlineUsers().length);
  },
});

new Gauge({
  name: 'mtgdle_private_users_total',
  help: 'Number of users with a private profile',
  async collect() {
    await safe(async () => {
      this.set(await userRepository.countByPrivateStatus(true));
    });
  },
});

// ---- Games ----

// Real counters, incremented by the game routes when the action happens.
// The gauges below count database rows, which drop when the cleanup deletes some:
// a graph of how many happened over time must come from these counters instead.
export const gamesStarted = new Counter({
  name: 'mtgdle_games_started_total',
  help: 'Game sessions started',
});

export const guessesMade = new Counter({
  name: 'mtgdle_guesses_total',
  help: 'Guesses made',
});

// No session is ever set to LOST (no guess limit): the dashboard shows games won / games started.
export const gamesWon = new Counter({
  name: 'mtgdle_games_won_total',
  help: 'Game sessions won',
});

new Gauge({
  name: 'mtgdle_game_sessions',
  help: 'Number of game sessions per status',
  labelNames: ['status'],
  async collect() {
    await safe(async () => {
      const rows = await gameSessionRepository.countByStatus();
      for (const status of Object.values(GameStatus)) this.set({ status }, 0);
      for (const row of rows) this.set({ status: row.status }, row._count);
    });
  },
});

new Gauge({
  name: 'mtgdle_sessions_today',
  help: 'Number of game sessions started today',
  async collect() {
    await safe(async () => {
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      this.set(await gameSessionRepository.countSince(startOfToday));
    });
  },
});

new Gauge({
  name: 'mtgdle_guesses_stored_total',
  help: 'Number of guesses stored in the database',
  async collect() {
    await safe(async () => {
      this.set(await guessRepository.countAll());
    });
  },
});

new Gauge({
  name: 'mtgdle_daily_games',
  help: 'Number of daily games generated per mode',
  labelNames: ['mode'],
  async collect() {
    await safe(async () => {
      const rows = await dailyGameRepository.countByMode();
      for (const mode of Object.values(GameMode)) this.set({ mode }, 0);
      for (const row of rows) this.set({ mode: row.mode }, row._count);
    });
  },
});

// ---- Cards ----

new Gauge({
  name: 'mtgdle_cards_total',
  help: 'Number of cards in the database',
  async collect() {
    await safe(async () => {
      this.set(await cardRepository.countAll());
    });
  },
});

new Gauge({
  name: 'mtgdle_cards_by_rarity',
  help: 'Number of cards per rarity',
  labelNames: ['rarity'],
  async collect() {
    await safe(async () => {
      const rows = await cardRepository.countByRarity();
      for (const rarity of Object.values(Rarity)) this.set({ rarity }, 0);
      for (const row of rows) this.set({ rarity: row.rarity }, row._count);
    });
  },
});

// ---- Scryfall sync ----

// This metric tracks the last time the Scryfall sync was run for each key (e.g. "default", "custom").
new Gauge({
  name: 'mtgdle_card_sync_last_timestamp_seconds',
  help: 'Unix time of the last Scryfall sync',
  labelNames: ['key'],
  async collect() {
    await safe(async () => {
      const rows = await scryfallSyncRepository.findAll();
      this.reset();
      for (const row of rows) this.set({ key: row.key }, row.lastSyncAt.getTime() / 1000);
    });
  },
});

router.get('/', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

export default router;
