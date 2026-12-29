import { Inject, Injectable, Logger } from '@nestjs/common';
import type { StoredSession } from '@konnectere/bff-kit';
import { BffProblem } from '../http/bff-problem.js';
import { CORE_CONFIG } from './tokens.js';
import type { CoreConfig } from './core.config.js';

const SKEW_MS = 30_000;
const AUTH_TIMEOUT_MS = 5000;
const SESSION_GONE = new Set([400, 401, 404]);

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
    if (SESSION_GONE.has(response.status)) {
      this.logger.warn(`auth-bff no entregó token (${response.status})`);
      throw new BffProblem(401, 'TOKEN_EXPIRED', { detail: 'La sesión venció' });
    }
    const data = (await response.json().catch(() => undefined)) as
      { accessToken?: unknown } | undefined;
    if (!response.ok || typeof data?.accessToken !== 'string') {
      this.logger.error(`refresh de sesión fallido (${response.status})`);
      throw new BffProblem(502, 'AUTH_REFRESH_FAILED');
    }
    return data.accessToken;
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
