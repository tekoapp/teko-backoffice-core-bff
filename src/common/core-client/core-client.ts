import { Inject, Injectable, Logger } from '@nestjs/common';
import { BffProblem } from '../http/bff-problem.js';
import type { RequestContext } from '../http/request-context.js';
import { toProblem } from './core-error.js';
import { CORE_ADMIN_PATH, type CoreConfig } from './core.config.js';
import { SessionTokenService } from './session-token.service.js';
import { CORE_CONFIG } from './tokens.js';

export interface CoreRequest {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  /** Path relativo a la API de staff del core, sin barra inicial. */
  path: string;
  query?: Record<string, string | number | undefined>;
  body?: object;
}

interface CoreResponse {
  status: number;
  ok: boolean;
  body: unknown;
  retryAfter: string | null;
}

/** Único punto de salida hacia el core: identidad, trazas, timeouts, sobre y errores. */
@Injectable()
export class CoreClient {
  private readonly logger = new Logger(CoreClient.name);

  constructor(
    @Inject(CORE_CONFIG) private readonly config: CoreConfig,
    private readonly tokens: SessionTokenService,
  ) {}

  /** Devuelve el `data` del sobre del core; los errores salen como `BffProblem`. */
  async request<T>(context: RequestContext, request: CoreRequest): Promise<T> {
    const token = await this.tokens.get(context.session);
    let response = await this.send(context, request, token);
    if (isExpired(response)) {
      // El core rechaza antes de ejecutar: repetir también una mutación es seguro.
      const renewed = await this.tokens.get(context.session, { force: true });
      if (renewed !== token) response = await this.send(context, request, renewed);
    }
    if (!response.ok) {
      if (response.status >= 500) {
        this.logger.error(`[${context.requestId ?? '-'}] el core respondió ${response.status}`);
      }
      throw toProblem(response.status, response.body, response.retryAfter);
    }
    return unwrap(response) as T;
  }

  private headers(context: RequestContext, token: string, hasBody: boolean): Headers {
    const headers = new Headers({
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
      traceparent: context.traceparent,
    });
    if (hasBody) headers.set('Content-Type', 'application/json');
    if (context.requestId) headers.set('X-Request-Id', context.requestId);
    if (context.userAgent) headers.set('User-Agent', context.userAgent);
    if (context.language) headers.set('Accept-Language', context.language);
    if (this.config.bffForwardKey && context.clientIp) {
      headers.set('X-Teko-Bff-Key', this.config.bffForwardKey);
      headers.set('X-Teko-Client-Ip', context.clientIp);
    }
    return headers;
  }

  private url({ path, query = {} }: CoreRequest): URL {
    const url = new URL(`${this.config.upstreamUrl}${CORE_ADMIN_PATH}/${path}`);
    for (const [name, value] of Object.entries(query)) {
      if (value !== undefined) url.searchParams.set(name, String(value));
    }
    return url;
  }

  private async send(
    context: RequestContext,
    request: CoreRequest,
    token: string,
  ): Promise<CoreResponse> {
    try {
      const response = await fetch(this.url(request), {
        method: request.method ?? 'GET',
        headers: this.headers(context, token, request.body !== undefined),
        ...(request.body ? { body: JSON.stringify(request.body) } : {}),
        redirect: 'manual',
        signal: AbortSignal.timeout(this.config.timeoutMs),
      });
      const raw = await response.text();
      return {
        status: response.status,
        ok: response.ok,
        body: parseJson(raw),
        retryAfter: response.headers.get('retry-after'),
      };
    } catch (error) {
      const timedOut = error instanceof Error && error.name === 'TimeoutError';
      this.logger.error(
        `[${context.requestId ?? '-'}] ${timedOut ? 'timeout' : 'sin respuesta'} del core`,
      );
      throw timedOut
        ? new BffProblem(504, 'UPSTREAM_TIMEOUT')
        : new BffProblem(502, 'UPSTREAM_UNAVAILABLE');
    }
  }
}

function parseJson(raw: string): unknown {
  try {
    return raw === '' ? undefined : (JSON.parse(raw) as unknown);
  } catch {
    return null;
  }
}

function isExpired({ status, body }: CoreResponse): boolean {
  const error = (body as { error?: { errorCode?: unknown } } | undefined)?.error;
  return status === 401 && error?.errorCode === 'TOKEN_EXPIRED';
}

function unwrap({ status, body }: CoreResponse): unknown {
  if (status === 204) return undefined;
  if (typeof body === 'object' && body !== null && 'success' in body) {
    return (body as { data?: unknown }).data;
  }
  throw new BffProblem(502, 'UPSTREAM_INVALID_RESPONSE');
}
