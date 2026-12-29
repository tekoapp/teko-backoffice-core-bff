/** Prefijo de la API de staff en el core. */
export const CORE_ADMIN_PATH = '/tekoapp-backend/api/v1/admin';

const DEFAULT_TIMEOUT_MS = 10_000;

export interface CoreConfig {
  /** Origen del core (sin path). */
  upstreamUrl: string;
  /** Endpoint interno de auth-bff que entrega el access token de una sesión. */
  authBffUrl: string;
  /** Clave de servicio de este BFF ante auth-bff. */
  authBffApiKey: string;
  /** Clave con la que el core acepta la IP del navegador; vacía = no se reenvía. */
  bffForwardKey: string | undefined;
  timeoutMs: number;
}

type Env = Record<string, string | undefined>;

function required(env: Env, name: string): string {
  const value = env[name]?.trim();
  if (!value) throw new Error(`Falta la variable ${name}`);
  return value;
}

function trimTrailingSlashes(value: string): string {
  let end = value.length;
  while (value[end - 1] === '/') end -= 1;
  return value.slice(0, end);
}

function httpUrl(env: Env, name: string): string {
  const value = required(env, name);
  const url = URL.parse(value);
  if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new Error(`${name} debe ser una URL http(s) sin credenciales`);
  }
  return trimTrailingSlashes(value);
}

function timeout(raw: string | undefined): number {
  if (!raw) return DEFAULT_TIMEOUT_MS;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) throw new Error(`CORE_TIMEOUT_MS inválido: ${raw}`);
  return value;
}

export function coreConfigFromEnv(env: Env = process.env): CoreConfig {
  return {
    upstreamUrl: httpUrl(env, 'PROXY_UPSTREAM_URL'),
    authBffUrl: httpUrl(env, 'PROXY_AUTH_BFF_URL'),
    authBffApiKey: required(env, 'PROXY_AUTH_BFF_API_KEY'),
    bffForwardKey: env.BACKEND_BFF_FORWARD_KEY?.trim() || undefined,
    timeoutMs: timeout(env.CORE_TIMEOUT_MS),
  };
}
