import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { SessionGuard, type StoredSession } from '@konnectere/bff-kit';
import {
  ThrottlerGuard,
  type ThrottlerLimitDetail,
  type ThrottlerModuleOptions,
} from '@nestjs/throttler';
import { BffProblem } from '../http/bff-problem.js';
import type { RateLimitConfig } from './rate-limit.config.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

const isRead = (context: ExecutionContext): boolean =>
  SAFE_METHODS.has(context.switchToHttp().getRequest<{ method: string }>().method);

/** Dos cupos independientes, en memoria del proceso: con varias réplicas cada una lleva el suyo. */
export function throttlerOptions(config: RateLimitConfig): ThrottlerModuleOptions {
  const { ttlMs: ttl } = config;
  return [
    { name: 'read', ttl, limit: config.readMax, skipIf: (context) => !isRead(context) },
    { name: 'mutation', ttl, limit: config.mutationMax, skipIf: isRead },
  ];
}

/** Cupo por sesión (o por IP sin sesión), sumando todas las rutas. */
@Injectable()
export class RequestThrottlerGuard extends ThrottlerGuard {
  protected override getTracker(request: Record<string, unknown>): Promise<string> {
    const { session, ip } = request as { session?: StoredSession; ip?: string };
    return Promise.resolve(session ? `sid:${session.sid}` : `ip:${String(ip)}`);
  }

  protected override generateKey(
    _context: ExecutionContext,
    tracker: string,
    name: string,
  ): string {
    return `${name}:${tracker}`;
  }

  protected override throwThrottlingException(
    _context: ExecutionContext,
    detail: ThrottlerLimitDetail,
  ): Promise<void> {
    return Promise.reject(
      new BffProblem(429, 'TOO_MANY_REQUESTS', {
        detail: 'Demasiadas solicitudes',
        retryAfter: Math.max(1, detail.timeToBlockExpire),
      }),
    );
  }
}

/**
 * Carga la sesión y después descuenta el cupo, también cuando la sesión es inválida: el `sid` solo identifica al cliente
 * si existe en el store, así que cambiar la cookie no abre un cupo nuevo.
 */
@Injectable()
export class SessionRateLimitGuard implements CanActivate {
  constructor(
    private readonly session: SessionGuard,
    private readonly throttler: RequestThrottlerGuard,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    let allowed: boolean;
    try {
      allowed = await this.session.canActivate(context);
    } catch (error) {
      await this.throttler.canActivate(context);
      throw error;
    }
    await this.throttler.canActivate(context);
    return allowed;
  }
}
