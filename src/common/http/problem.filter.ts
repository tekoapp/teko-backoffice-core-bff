import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import { PROBLEM_JSON } from '@konnectere/bff-kit';
import type { Request, Response } from 'express';
import { BffProblem } from './bff-problem.js';

const TITLES: Record<number, string> = {
  400: 'Solicitud inválida',
  401: 'No autenticado',
  403: 'Acceso denegado',
  404: 'Recurso no encontrado',
  409: 'Conflicto',
  422: 'Entidad no procesable',
  429: 'Demasiadas solicitudes',
  502: 'El servicio de origen falló',
  503: 'Servicio no disponible',
  504: 'El servicio de origen no respondió',
};

const CODES: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  413: 'PAYLOAD_TOO_LARGE',
  429: 'TOO_MANY_REQUESTS',
};

export interface Problem {
  type: string;
  title: string;
  status: number;
  code: string;
  detail?: string;
  errors?: string[];
  instance?: string;
  requestId?: string;
}

/** Status de un error de Express (p. ej. el parser del cuerpo); 500 para todo lo demás. */
function statusOf(exception: unknown): number {
  if (exception instanceof HttpException) return exception.getStatus();
  const status = (exception as { status?: unknown } | null)?.status;
  return typeof status === 'number' && status >= 400 && status < 500 ? status : 500;
}

function describe(exception: unknown): Partial<Problem> {
  if (exception instanceof BffProblem) {
    const { detail, errors } = exception.extras;
    return { code: exception.code, ...(detail ? { detail } : {}), ...(errors ? { errors } : {}) };
  }
  // El mensaje de una excepción que no es HTTP puede contener datos internos: no se publica.
  return exception instanceof HttpException ? { detail: exception.message } : {};
}

/** Toda respuesta de error del BFF es `application/problem+json` con un `code` estable. */
@Catch()
export class ProblemFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request & { requestId?: string }>();
    const response = http.getResponse<Response>();
    const status = statusOf(exception);
    if (status === 500) {
      const cause = exception instanceof Error ? (exception.stack ?? exception.message) : 'error';
      this.logger.error(`[${request.requestId ?? '-'}] ${cause}`);
    }
    if (exception instanceof BffProblem && exception.extras.retryAfter !== undefined) {
      response.setHeader('Retry-After', String(exception.extras.retryAfter));
    }
    const problem: Problem = {
      type: 'about:blank',
      title: TITLES[status] ?? 'Error',
      status,
      code: CODES[status] ?? (status >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR'),
      instance: request.originalUrl.split('?')[0],
      ...(request.requestId ? { requestId: request.requestId } : {}),
      ...describe(exception),
    };
    response.status(status).type(PROBLEM_JSON).send(JSON.stringify(problem));
  }
}
