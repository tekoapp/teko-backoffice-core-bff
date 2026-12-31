import { proxyOptionsFromEnv, type ProxyAuthOptions } from '@konnectere/bff-kit';

/** Prefijo de la API de staff en el core. */
export const CORE_ADMIN_PATH = '/tekoapp-backend/api/v1/admin';

const DEFAULT_TIMEOUT_MS = 10_000;
const AUTH_BFF_AUDIENCE = 'urn:teko-backoffice:auth-bff';
/** Único scope que este BFF pide para auth-bff: no administra usuarios ni roles. */
const AUTH_BFF_SCOPE = 'auth-bff:session.refresh';
const CORE_API_AUDIENCE = 'urn:tekoapp:api';
const IP_FORWARD_SCOPE = 'tekoapp:ip.forward';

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
  /** Token con el que el core acepta la IP del navegador; sin ese cliente no se reenvía. */
  coreApiAuth: Mode<'client-credentials'> | undefined;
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

/** `client_credentials` de otro cliente propio (variables `<prefix>_CLIENT_*`), con su audiencia y su scope. */
function serviceAuth(
  env: Env,
  prefix: string,
  audience: string,
  scope: string,
): Mode<'client-credentials'> {
  required(env, `${prefix}_CLIENT_ID`);
  if (!env[`${prefix}_CLIENT_SECRET`] && !env[`${prefix}_CLIENT_SECRET_FILE`]) {
    throw new Error(`Falta la variable ${prefix}_CLIENT_SECRET`);
  }
  // Se leen con el mismo lector del kit que las `M2M_*`.
  const own = {
    ...env,
    M2M_CLIENT_ID: env[`${prefix}_CLIENT_ID`],
    M2M_CLIENT_SECRET: env[`${prefix}_CLIENT_SECRET`],
    M2M_CLIENT_SECRET_FILE: env[`${prefix}_CLIENT_SECRET_FILE`],
    M2M_CLIENT_SECRET_PREVIOUS: env[`${prefix}_CLIENT_SECRET_PREVIOUS`],
    M2M_AUDIENCE: env[`${prefix}_AUDIENCE`]?.trim() || audience,
    M2M_SCOPE: scope,
  };
  return m2m(own, 'client-credentials') as Mode<'client-credentials'>;
}

/** Opcional como grupo: sin id ni secreto no se reenvía la IP; a medias no arranca. */
function ipForwardAuth(env: Env): Mode<'client-credentials'> | undefined {
  const configured = ['ID', 'SECRET', 'SECRET_FILE'].some((name) =>
    env[`CORE_API_M2M_CLIENT_${name}`]?.trim(),
  );
  return configured
    ? serviceAuth(env, 'CORE_API_M2M', CORE_API_AUDIENCE, IP_FORWARD_SCOPE)
    : undefined;
}

function machineAuth(env: Env): Pick<CoreConfig, 'exchange' | 'authBffAuth' | 'coreApiAuth'> {
  httpUrl(env, 'M2M_TOKEN_URL');
  required(env, 'M2M_CLIENT_ID');
  return {
    exchange: m2m(env, 'token-exchange') as Mode<'token-exchange'>,
    authBffAuth: serviceAuth(env, 'AUTH_BFF_M2M', AUTH_BFF_AUDIENCE, AUTH_BFF_SCOPE),
    coreApiAuth: ipForwardAuth(env),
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
    timeoutMs: timeout(env.CORE_TIMEOUT_MS),
  };
}
