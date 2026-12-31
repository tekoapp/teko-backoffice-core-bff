import {
  MemoryRateLimitStore,
  RateLimit,
  type RateLimitStore,
  type RedisCounterLike,
  RedisRateLimitStore,
} from '@konnectere/bff-kit';

const perMinute = (max: number) => RateLimit({ max, windowMs: 60_000, key: 'session' });

/** Cupos propios de las operaciones que cuestan caro en el core, además del cupo general por sesión. */
export const LimitAggregates = () => perMinute(30);
export const LimitSearch = () => perMinute(60);
export const LimitDecisions = () => perMinute(20);

/** Cupo en Redis (compartido entre réplicas) si el cliente cuenta; si no (sesión `jwt` sin Redis), en memoria. */
export function rateLimitStore(redis: unknown): RateLimitStore {
  const client = redis as Partial<RedisCounterLike> | null | undefined;
  return typeof client?.incr === 'function'
    ? new RedisRateLimitStore(client as RedisCounterLike)
    : new MemoryRateLimitStore();
}
