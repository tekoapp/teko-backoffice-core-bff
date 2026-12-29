import { createParamDecorator, type ExecutionContext, UnauthorizedException } from '@nestjs/common';
import type { StoredSession } from '@konnectere/bff-kit';
import type { Request } from 'express';
import { nextTraceparent } from './traceparent.js';

/** Lo que el cliente del core necesita saber de la petición del navegador. */
export interface RequestContext {
  session: StoredSession;
  clientIp: string | undefined;
  userAgent: string | undefined;
  language: string | undefined;
  requestId: string | undefined;
  traceparent: string;
}

type BffRequest = Request & { session?: StoredSession; requestId?: string };

const MAX_HEADER = 512;

const headerText = (value: string | undefined): string | undefined =>
  value?.replaceAll(/[\r\n]/g, ' ').slice(0, MAX_HEADER);

export function requestContextOf(request: BffRequest): RequestContext {
  if (!request.session) throw new UnauthorizedException('Sesión requerida');
  return {
    session: request.session,
    clientIp: request.ip?.replace(/^::ffff:(?=\d+\.\d+\.\d+\.\d+$)/i, ''),
    userAgent: headerText(request.headers['user-agent']),
    language: headerText(request.headers['accept-language']),
    requestId: request.requestId,
    traceparent: nextTraceparent(request.headers.traceparent),
  };
}

/** Inyecta el `RequestContext` de una ruta con sesión. */
export const Context = createParamDecorator((_data: unknown, context: ExecutionContext) =>
  requestContextOf(context.switchToHttp().getRequest<BffRequest>()),
);
