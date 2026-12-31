import { proxyOptionsFromEnv, type ProxyAuthOptions } from '@konnectere/bff-kit';

/** Prefijo de la API de staff en el core. */
export const CORE_ADMIN_PATH = '/tekoapp-backend/api/v1/admin';

const DEFAULT_TIMEOUT_MS = 10_000;
const AUTH_BFF_AUDIENCE = 'urn:teko-backoffice:auth-bff';
/** Único scope que este BFF pide para auth-bff: no administra usuarios ni roles. */
const AUTH_BFF_SCOPE = 'auth-bff:session.refresh';

type Mode<M extends ProxyAuthOptions['mode']> = Extract<ProxyAuthOptions, { mode: M }>;

export interface CoreConfig {
  /** Origen del core (sin path). */
  upstreamUrl: string;
  /** Endpoint interno de auth-bff que entrega el access token de una sesión. */
  authBffUrl: string;
  /** Canje del token del usuario hacia el core (RFC 8693), con el cliente de este BFF. */
  exchange: Mode<'token-exchange'>;
  /** Token de servicio (client_credentials, con otro cliente) para la API interna de auth-bff. */
  authBffAuth: Mode<'client-credentials'>;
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

/** Variables `M2M_*` del kit (incluye `_FILE` y el secreto anterior de una rotación), para un cliente y un modo. */
function m2m(env: Env, mode: 'token-exchange' | 'client-credentials'): ProxyAuthOptions {
  return proxyOptionsFromEnv({
    ...env,
    PROXY_AUTH_MODE: mode,
    // El refresh de la sesión lo hace este BFF, con su token de servicio; el actor va en `act`.
    PROXY_AUTH_BFF_URL: undefined,
    PROXY_ACTOR_ASSERTION_ALG: undefined,
  }).auth;
}

function machineAuth(env: Env): Pick<CoreConfig, 'exchange' | 'authBffAuth'> {
  httpUrl(env, 'M2M_TOKEN_URL');
  required(env, 'M2M_CLIENT_ID');
  required(env, 'AUTH_BFF_M2M_CLIENT_ID');
  if (!env.AUTH_BFF_M2M_CLIENT_SECRET && !env.AUTH_BFF_M2M_CLIENT_SECRET_FILE) {
    throw new Error('Falta la variable AUTH_BFF_M2M_CLIENT_SECRET');
  }
  // El cliente de la API interna de auth-bff es otro: se leen sus variables con el mismo lector.
  const internal = {
    ...env,
    M2M_CLIENT_ID: env.AUTH_BFF_M2M_CLIENT_ID,
    M2M_CLIENT_SECRET: env.AUTH_BFF_M2M_CLIENT_SECRET,
    M2M_CLIENT_SECRET_FILE: env.AUTH_BFF_M2M_CLIENT_SECRET_FILE,
    M2M_CLIENT_SECRET_PREVIOUS: env.AUTH_BFF_M2M_CLIENT_SECRET_PREVIOUS,
    M2M_AUDIENCE: env.AUTH_BFF_M2M_AUDIENCE?.trim() || AUTH_BFF_AUDIENCE,
    M2M_SCOPE: AUTH_BFF_SCOPE,
  };
  return {
    exchange: m2m(env, 'token-exchange') as Mode<'token-exchange'>,
    authBffAuth: m2m(internal, 'client-credentials') as Mode<'client-credentials'>,
  };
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
    ...machineAuth(env),
    bffForwardKey: env.BACKEND_BFF_FORWARD_KEY?.trim() || undefined,
    timeoutMs: timeout(env.CORE_TIMEOUT_MS),
  };
}
