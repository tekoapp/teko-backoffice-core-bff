export interface RateLimitConfig {
  ttlMs: number;
  /** Lecturas (GET, HEAD, OPTIONS) por sesión en cada ventana. */
  readMax: number;
  /** Mutaciones por sesión en cada ventana. */
  mutationMax: number;
}

type Env = Record<string, string | undefined>;

function positive(env: Env, name: string, fallback: number): number {
  const raw = env[name]?.trim();
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) throw new Error(`${name} inválida: ${raw}`);
  return value;
}

export function rateLimitFromEnv(env: Env = process.env): RateLimitConfig {
  return {
    ttlMs: positive(env, 'RATE_LIMIT_TTL_SECONDS', 60) * 1000,
    readMax: positive(env, 'RATE_LIMIT_READ_MAX', 300),
    mutationMax: positive(env, 'RATE_LIMIT_MUTATION_MAX', 60),
  };
}
