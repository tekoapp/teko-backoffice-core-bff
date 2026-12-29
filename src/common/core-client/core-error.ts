import { BffProblem, type ProblemExtras } from '../http/bff-problem.js';

interface CoreErrorBody {
  message?: unknown;
  errorCode?: unknown;
  code?: unknown;
  errors?: unknown;
  retryAfter?: unknown;
}

const CLIENT_CODES: Record<number, string> = {
  400: 'BAD_REQUEST',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  422: 'UNPROCESSABLE_ENTITY',
};

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value !== '' ? value : undefined;

/** `errors` del core (`{field, constraints}`) como textos `campo: mensaje`, sin el valor recibido. */
function fieldErrors(errors: unknown): string[] | undefined {
  if (!Array.isArray(errors)) return undefined;
  const list = errors.flatMap((item: unknown) => {
    if (typeof item === 'string') return [item];
    const { field, constraints } = (item ?? {}) as { field?: unknown; constraints?: unknown };
    if (typeof constraints !== 'object' || constraints === null) return [];
    return Object.values(constraints).map((message) => `${String(field)}: ${String(message)}`);
  });
  return list.length > 0 ? list : undefined;
}

function seconds(header: string | null, body: unknown): number | undefined {
  const value = Number(header ?? body);
  return Number.isFinite(value) && value > 0 ? Math.ceil(value) : undefined;
}

function detailOf(error: CoreErrorBody): ProblemExtras {
  const detail = text(error.message);
  const errors = fieldErrors(error.errors);
  return { ...(detail ? { detail } : {}), ...(errors ? { errors } : {}) };
}

function serverError(status: number, code: string | undefined): BffProblem {
  if (status === 503 && code === 'AUTH_PROVIDER_UNAVAILABLE') return new BffProblem(503, code);
  // Los 5xx del core no publican detalles internos.
  return new BffProblem(502, 'UPSTREAM_ERROR');
}

/** Traduce un error del core (`{success:false, error}` o `{statusCode, message}`) al contrato del MFE. */
export function toProblem(status: number, body: unknown, retryAfter: string | null): BffProblem {
  const error = (body as { error?: CoreErrorBody } | undefined)?.error ?? {};
  const code = text(error.errorCode) ?? text(error.code);
  if (status === 401) {
    return new BffProblem(
      401,
      code === 'TOKEN_EXPIRED' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN',
      detailOf(error),
    );
  }
  if (status === 429) {
    const wait = seconds(retryAfter, error.retryAfter);
    return new BffProblem(429, code ?? 'TOO_MANY_REQUESTS', {
      ...detailOf(error),
      ...(wait ? { retryAfter: wait } : {}),
    });
  }
  const fallback = CLIENT_CODES[status];
  if (fallback) return new BffProblem(status, code ?? fallback, detailOf(error));
  return serverError(status, code);
}
