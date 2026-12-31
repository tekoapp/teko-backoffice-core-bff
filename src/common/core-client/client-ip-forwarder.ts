import { Inject, Injectable, Logger } from '@nestjs/common';
import { createUpstreamAuth, type UpstreamAuth } from '@konnectere/bff-kit';
import type { RequestContext } from '../http/request-context.js';
import type { CoreConfig } from './core.config.js';
import { CORE_CONFIG } from './tokens.js';

/** Tras un fallo no se vuelve a pedir el token enseguida: cada intento puede tardar hasta el timeout del kit. */
const RETRY_AFTER_MS = 30_000;

/**
 * Cabeceras para que el core registre la IP del navegador y no la de este BFF. El core solo la acepta junto a un token
 * `client_credentials` propio (`tekoapp:ip.forward`), que va aparte porque `Authorization` lleva el del usuario.
 * Es un dato accesorio: si el token no se consigue, la petición sigue sin él.
 */
@Injectable()
export class ClientIpForwarder {
  private readonly logger = new Logger(ClientIpForwarder.name);
  private readonly auth: UpstreamAuth | undefined;
  private retryAt = 0;

  constructor(@Inject(CORE_CONFIG) config: CoreConfig) {
    this.auth = config.coreApiAuth ? createUpstreamAuth(config.coreApiAuth) : undefined;
  }

  async headers({ clientIp, session }: RequestContext): Promise<Record<string, string>> {
    if (!this.auth || !clientIp || Date.now() < this.retryAt) return {};
    try {
      const { Authorization = '' } = await this.auth.headers({ session, sid: session.sid });
      return {
        'X-Teko-Client-Token': Authorization.replace(/^Bearer /, ''),
        'X-Teko-Client-Ip': clientIp,
      };
    } catch (error) {
      // Las peticiones que esperaban el mismo pedido fallan juntas: se avisa una vez.
      if (Date.now() >= this.retryAt) {
        // El mensaje del kit solo trae el status del endpoint de tokens, nunca credenciales.
        const reason = error instanceof Error ? error.message : 'error desconocido';
        this.logger.warn(`sin reenviar la IP del navegador al core: ${reason}`);
        this.retryAt = Date.now() + RETRY_AFTER_MS;
      }
      return {};
    }
  }
}
