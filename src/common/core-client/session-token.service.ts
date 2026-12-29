import { Inject, Injectable, Logger } from '@nestjs/common';
import type { StoredSession } from '@konnectere/bff-kit';
import { BffProblem } from '../http/bff-problem.js';
import { CORE_CONFIG } from './tokens.js';
import type { CoreConfig } from './core.config.js';

const SKEW_MS = 30_000;
const AUTH_TIMEOUT_MS = 5000;
/**
 * `code` de auth-bff que significan que ya no hay sesión con la que seguir. Cualquier otro rechazo (p. ej. la clave de
 * servicio mal cargada) es un fallo de configuración: tratarlo como sesión vencida dejaría al usuario en un bucle de
 * login.
 */
const SESSION_GONE_CODES = new Set([
  'SESSION_NOT_FOUND',
  'SESSION_REFRESH_REJECTED',
  'SESSION_NO_REFRESH_TOKEN',
]);

interface AuthReply {
  accessToken?: unknown;
  code?: unknown;
}

/** auth-bff no pudo entregar el token aunque la sesión puede seguir viva. */
export class SessionRefreshError extends BffProblem {}

const failure = (status: number, code: unknown): BffProblem => {
  if (status === 401 && SESSION_GONE_CODES.has(String(code))) {
    return new BffProblem(401, 'UNAUTHENTICATED', { detail: 'La sesión venció' });
  }
  // El proveedor de identidad no respondió: auth-bff conserva la sesión.
  if (status === 503 && code === 'IDP_UNAVAILABLE') return new SessionRefreshError(503, code);
  return new SessionRefreshError(502, 'AUTH_REFRESH_FAILED');
};

/**
 * Access token de la sesión. Si venció (o el core lo rechazó) se pide a auth-bff, que lo refresca y lo guarda en la
 * sesión; este BFF nunca escribe en el store.
 */
@Injectable()
export class SessionTokenService {
  private readonly logger = new Logger(SessionTokenService.name);
  private readonly inflight = new Map<string, Promise<string>>();

  constructor(@Inject(CORE_CONFIG) private readonly config: CoreConfig) {}

  get(session: StoredSession, options: { force?: boolean } = {}): Promise<string> {
    const { accessToken, accessTokenExpiresAt } = session.tokens;
    if (!options.force && accessToken && accessTokenExpiresAt - SKEW_MS > Date.now()) {
      return Promise.resolve(accessToken);
    }
    let pending = this.inflight.get(session.sid);
    if (!pending) {
      pending = this.fetchToken(session.sid).finally(() => this.inflight.delete(session.sid));
      this.inflight.set(session.sid, pending);
    }
    return pending;
  }

  private async fetchToken(sid: string): Promise<string> {
    const response = await this.post(sid);
    const data = (await response.json().catch(() => undefined)) as AuthReply | undefined;
    if (response.ok && typeof data?.accessToken === 'string') return data.accessToken;
    const problem = failure(response.status, data?.code);
    const reason = `auth-bff no entregó el token (${response.status} ${problem.code})`;
    if (problem.getStatus() === 401) this.logger.warn(reason);
    else this.logger.error(reason);
    throw problem;
  }

  private async post(sid: string): Promise<Response> {
    try {
      return await fetch(this.config.authBffUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Api-Key': this.config.authBffApiKey },
        body: JSON.stringify({ sid }),
        redirect: 'error',
        signal: AbortSignal.timeout(AUTH_TIMEOUT_MS),
      });
    } catch {
      this.logger.error('auth-bff no respondió al refresh');
      throw new SessionRefreshError(503, 'AUTH_REFRESH_FAILED');
    }
  }
}
