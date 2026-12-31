import { Inject, Injectable, Logger } from '@nestjs/common';
import { createUpstreamAuth, type StoredSession, type UpstreamAuth } from '@konnectere/bff-kit';
import { BffProblem } from '../http/bff-problem.js';
import { CORE_CONFIG } from './tokens.js';
import type { CoreConfig } from './core.config.js';

const SKEW_MS = 30_000;
const AUTH_TIMEOUT_MS = 5000;
/** Mensaje del kit cuando el endpoint de tokens no contesta (red o timeout). */
const IDP_SILENT = 'no respondió';
/**
 * `code` de auth-bff que significan que ya no hay sesión con la que seguir. Cualquier otro rechazo (p. ej. el cliente
 * de este BFF mal configurado) es un fallo de configuración: tratarlo como sesión vencida dejaría al usuario en un bucle
 * de login.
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

/** No se pudo obtener el token hacia el core aunque la sesión puede seguir viva. */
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
 * Token con el que este BFF llama al core en nombre del usuario: el access token de guardian de la sesión, canjeado
 * (RFC 8693) por uno de audiencia del core con `act` = este BFF. Si el de la sesión venció (o el core rechazó el canjeado)
 * se pide a auth-bff, que lo refresca y lo guarda; este BFF nunca escribe en el store. El canje y el token de servicio
 * los cachea el kit (una sola renovación en vuelo por clave).
 */
@Injectable()
export class SessionTokenService {
  private readonly logger = new Logger(SessionTokenService.name);
  private readonly inflight = new Map<string, Promise<string>>();
  private readonly exchange: UpstreamAuth;
  private readonly authBff: UpstreamAuth;

  constructor(@Inject(CORE_CONFIG) private readonly config: CoreConfig) {
    this.exchange = createUpstreamAuth(config.exchange);
    this.authBff = createUpstreamAuth(config.authBffAuth);
  }

  async get(session: StoredSession, options: { force?: boolean } = {}): Promise<string> {
    const { accessToken, accessTokenExpiresAt } = session.tokens;
    const usable = !options.force && accessToken && accessTokenExpiresAt - SKEW_MS > Date.now();
    const subject = usable ? accessToken : await this.refresh(session);
    return this.bearer(this.exchange, {
      ...session,
      // La vigencia ya se resolvió acá: el kit solo tiene que canjear.
      tokens: { accessToken: subject, accessTokenExpiresAt: Number.MAX_SAFE_INTEGER },
    });
  }

  private refresh(session: StoredSession): Promise<string> {
    let pending = this.inflight.get(session.sid);
    if (!pending) {
      pending = this.fetchToken(session).finally(() => this.inflight.delete(session.sid));
      this.inflight.set(session.sid, pending);
    }
    return pending;
  }

  /** Pide una credencial a guardian por el kit y devuelve solo el token. */
  private async bearer(auth: UpstreamAuth, session: StoredSession): Promise<string> {
    try {
      const { Authorization = '' } = await auth.headers({ session, sid: session.sid });
      return Authorization.replace(/^Bearer /, '');
    } catch (error) {
      // El mensaje del kit solo trae el status del endpoint de tokens, nunca credenciales.
      const reason = error instanceof Error ? error.message : 'error desconocido';
      this.logger.error(`guardian no entregó el token (${auth.mode}): ${reason}`);
      throw reason.includes(IDP_SILENT)
        ? new SessionRefreshError(503, 'IDP_UNAVAILABLE')
        : new SessionRefreshError(502, 'AUTH_REFRESH_FAILED');
    }
  }

  private async fetchToken(session: StoredSession): Promise<string> {
    const response = await this.post(session, await this.bearer(this.authBff, session));
    const data = (await response.json().catch(() => undefined)) as AuthReply | undefined;
    if (response.ok && typeof data?.accessToken === 'string') return data.accessToken;
    const problem = failure(response.status, data?.code);
    const reason = `auth-bff no entregó el token (${response.status} ${problem.code})`;
    if (problem.getStatus() === 401) this.logger.warn(reason);
    else this.logger.error(reason);
    throw problem;
  }

  private async post({ sid, userId }: StoredSession, serviceToken: string): Promise<Response> {
    try {
      return await fetch(this.config.authBffUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${serviceToken}` },
        // `userId` ata el pedido al usuario de la sesión que este BFF está atendiendo.
        body: JSON.stringify({ sid, userId }),
        redirect: 'error',
        signal: AbortSignal.timeout(AUTH_TIMEOUT_MS),
      });
    } catch {
      this.logger.error('auth-bff no respondió al refresh');
      throw new SessionRefreshError(503, 'AUTH_REFRESH_FAILED');
    }
  }
}
