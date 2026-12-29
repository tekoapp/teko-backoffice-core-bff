import { Inject, Injectable, Logger } from '@nestjs/common';
import type { StoredSession } from '@konnectere/bff-kit';
import { BffProblem } from '../http/bff-problem.js';
import { CORE_CONFIG } from './tokens.js';
import type { CoreConfig } from './core.config.js';

const SKEW_MS = 30_000;
const AUTH_TIMEOUT_MS = 5000;
/**
 * `detail` de los 401 de auth-bff que hablan de la sesión. Cualquier otro 401 (p. ej. la clave de servicio mal
 * cargada) es un fallo de configuración: tratarlo como sesión vencida dejaría al usuario en un bucle de login.
 */
const SESSION_GONE_DETAILS = new Set([
  'Sesión inexistente o expirada',
  'La sesión no tiene refresh token',
  'Sesión sin refresh token',
  'No se pudo refrescar la sesión',
  'El token refrescado pertenece a otro sujeto',
]);

interface AuthReply {
  accessToken?: unknown;
  detail?: unknown;
}

const sessionIsGone = (status: number, detail: unknown): boolean =>
  status === 404 || (status === 401 && SESSION_GONE_DETAILS.has(String(detail)));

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
    if (sessionIsGone(response.status, data?.detail)) {
      this.logger.warn(`auth-bff: la sesión ya no existe (${response.status})`);
      throw new BffProblem(401, 'UNAUTHENTICATED', { detail: 'La sesión venció' });
    }
    this.logger.error(
      `auth-bff rechazó el refresh (${response.status}): revisar PROXY_AUTH_BFF_URL y PROXY_AUTH_BFF_API_KEY`,
    );
    throw new BffProblem(502, 'AUTH_REFRESH_FAILED');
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
      throw new BffProblem(502, 'AUTH_REFRESH_FAILED');
    }
  }
}
