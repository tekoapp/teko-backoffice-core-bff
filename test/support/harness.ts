import { createServer, type IncomingMessage, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { createApp } from '../../src/app.js';

// BFF real contra un core y un auth-bff falsos; el store de sesión es un Map. No necesita Redis ni red.
export const SID = 'sid-aaaaaaaaaaaaaaaaaaaa';
export const UUID = '3b241101-e2bb-4255-8caf-4136c566a962';
export const ADMIN_PATH = '/tekoapp-backend/api/v1/admin';
export const BFF_KEY = 'clave-bff-de-prueba';
export const SERVICE_KEY = 'clave-de-servicio';

export interface Seen {
  method: string;
  url: string;
  headers: IncomingMessage['headers'];
  body: unknown;
}

export interface Reply {
  status?: number;
  body?: unknown;
  headers?: Record<string, string>;
  delayMs?: number;
}

export type Handler = (seen: Seen) => Reply;

export const ok = (data: unknown): Reply => ({ body: { success: true, data } });

export const paged = (data: unknown[], total = data.length): Reply =>
  ok({ data, pagination: { total, page: 1, pageSize: 20, totalPages: Math.ceil(total / 20) } });

export const fail = (status: number, error: Record<string, unknown> = {}): Reply => ({
  status,
  body: { success: false, error: { code: status, message: 'mensaje del core', ...error } },
});

async function listen(handler: Handler, seen: Seen[]): Promise<Server> {
  const server = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      const request: Seen = {
        method: req.method ?? '',
        url: req.url ?? '',
        headers: req.headers,
        body: raw ? (JSON.parse(raw) as unknown) : undefined,
      };
      seen.push(request);
      const { status = 200, body, headers = {}, delayMs = 0 } = handler(request);
      setTimeout(() => {
        res.writeHead(status, { 'Content-Type': 'application/json', ...headers });
        res.end(body === undefined ? undefined : JSON.stringify(body));
      }, delayMs);
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  return server;
}

const urlOf = (server: Server): string =>
  `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

export interface Harness {
  app: NestExpressApplication;
  /** Peticiones recibidas por el core falso. */
  core: Seen[];
  /** Peticiones recibidas por el auth-bff falso. */
  auth: Seen[];
  onCore(handler: Handler): void;
  onAuth(handler: Handler): void;
  signIn(
    permissions: string[],
    options?: { accessToken?: string; expiresInMs?: number; sid?: string },
  ): void;
  call(path: string, init?: RequestInit, cookie?: string): Promise<Response>;
  send(method: string, path: string, body?: unknown): Promise<Response>;
  reset(): void;
  close(): Promise<void>;
}

const emptyReply: Handler = (_seen) => ok({});
const freshToken: Handler = (_seen) => ({ body: { accessToken: 'token-nuevo' } });

export async function startHarness(env: Record<string, string> = {}): Promise<Harness> {
  const core: Seen[] = [];
  const auth: Seen[] = [];
  let coreHandler = emptyReply;
  let authHandler = freshToken;
  const coreServer = await listen((seen) => coreHandler(seen), core);
  const authServer = await listen((seen) => authHandler(seen), auth);
  const store = new Map<string, string>();
  const app = await createApp({
    quiet: true,
    session: {
      strategy: 'redis',
      redis: { get: (key) => Promise.resolve(store.get(key) ?? null) },
      cookies: { prefix: 'tkb', secure: false },
    },
    env: {
      PROXY_UPSTREAM_URL: urlOf(coreServer),
      PROXY_AUTH_BFF_URL: `${urlOf(authServer)}/api/auth/v1/internal/session/refresh`,
      PROXY_AUTH_BFF_API_KEY: SERVICE_KEY,
      BACKEND_BFF_FORWARD_KEY: BFF_KEY,
      TRUST_PROXY: 'true',
      ...env,
    },
  });
  await app.listen(0, '127.0.0.1');
  const base = `${urlOf(app.getHttpServer() as Server)}/api`;

  // `sec-fetch-site: same-origin` como un navegador en el mismo origen.
  const call: Harness['call'] = (path, init = {}, cookie = `tkb_sid=${SID}; tkb_csrf=t`) =>
    fetch(`${base}${path}`, {
      ...init,
      headers: {
        cookie,
        'x-csrf-token': 't',
        'content-type': 'application/json',
        'sec-fetch-site': 'same-origin',
        ...init.headers,
      },
    });

  return {
    app,
    core,
    auth,
    onCore: (handler) => {
      coreHandler = handler;
    },
    onAuth: (handler) => {
      authHandler = handler;
    },
    signIn: (
      permissions,
      { accessToken = 'token-de-sesion', expiresInMs = 3_600_000, sid = SID } = {},
    ) => {
      store.set(
        `knx:sess:${sid}`,
        JSON.stringify({
          sid,
          userId: 'u1',
          provider: 'guardian',
          authMethod: 'oidc',
          username: 'ana',
          roles: [],
          permissions,
          expiresAt: Date.now() + 3_600_000,
          createdAt: Date.now(),
          tokens: { accessToken, accessTokenExpiresAt: Date.now() + expiresInMs },
        }),
      );
    },
    call,
    send: (method, path, body) =>
      call(path, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }),
    reset: () => {
      core.length = 0;
      auth.length = 0;
      store.clear();
      coreHandler = emptyReply;
      authHandler = freshToken;
    },
    close: async () => {
      await app.close();
      for (const server of [coreServer, authServer]) {
        server.closeAllConnections();
        await new Promise((resolve) => server.close(resolve));
      }
    },
  };
}
