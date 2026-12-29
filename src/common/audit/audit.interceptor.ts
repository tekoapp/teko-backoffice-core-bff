import {
  type CallHandler,
  type ExecutionContext,
  HttpException,
  Injectable,
  Logger,
  type NestInterceptor,
} from '@nestjs/common';
import type { StoredSession } from '@konnectere/bff-kit';
import type { Request, Response } from 'express';
import { catchError, type Observable, tap, throwError } from 'rxjs';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

type AuditedRequest = Request & { session?: StoredSession; requestId?: string };

/** Registra cada mutación: quién, qué acción, sobre qué id y con qué resultado. Sin cuerpo ni datos personales. */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger('Audit');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<AuditedRequest>();
    if (SAFE_METHODS.has(request.method)) return next.handle();
    const entry = {
      event: 'BFF_MUTATION',
      actor: request.session?.userId,
      action: `${context.getClass().name}.${context.getHandler().name}`,
      resource: request.params,
      requestId: request.requestId,
    };
    return next.handle().pipe(
      tap(() => this.write(entry, http.getResponse<Response>().statusCode)),
      catchError((error: unknown) => {
        this.write(entry, error instanceof HttpException ? error.getStatus() : 500);
        return throwError(() => error);
      }),
    );
  }

  private write(entry: object, status: number): void {
    const outcome = status < 400 ? 'success' : 'failure';
    this.logger.log(JSON.stringify({ ...entry, status, outcome }));
  }
}
