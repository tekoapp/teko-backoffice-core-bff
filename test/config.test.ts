import { readFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { parseEnv } from 'node:util';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { coreConfigFromEnv } from '../src/common/core-client/core.config.js';
import { rateLimitFromEnv } from '../src/common/rate-limit/rate-limit.config.js';
import { loadConfig } from '../src/config.js';

const template = () => parseEnv(readFileSync('.env.template', 'utf8')) as Record<string, string>;
const filled = () => ({
  ...template(),
  M2M_CLIENT_ID: 'cl_prueba',
  M2M_CLIENT_SECRET: 'secreto-de-prueba',
  AUTH_BFF_M2M_CLIENT_ID: 'cl_interno',
  AUTH_BFF_M2M_CLIENT_SECRET: 'secreto-interno',
});

describe('configuración de desarrollo', () => {
  it('escucha en 3205 y apunta a auth-bff (3201) y al core (3100)', () => {
    // Arrange
    const env = filled();

    // Act
    const config = coreConfigFromEnv(env);

    // Assert
    expect(loadConfig(env).port).toBe(3205);
    expect(config).toEqual({
      upstreamUrl: 'http://localhost:3100',
      authBffUrl: 'http://localhost:3201/api/auth/v1/internal/session/refresh',
      exchange: {
        mode: 'token-exchange',
        tokenUrl: 'http://localhost:8090/oauth2/token',
        clientId: 'cl_prueba',
        clientSecrets: ['secreto-de-prueba'],
      },
      authBffAuth: {
        mode: 'client-credentials',
        tokenUrl: 'http://localhost:8090/oauth2/token',
        clientId: 'cl_interno',
        clientSecrets: ['secreto-interno'],
        audience: 'urn:teko-backoffice:auth-bff',
        scope: 'auth-bff:session.refresh',
      },
      coreApiAuth: undefined,
      timeoutMs: 10_000,
    });
  });

  it.each([
    ['PROXY_UPSTREAM_URL', ''],
    ['PROXY_UPSTREAM_URL', 'ftp://core'],
    ['PROXY_UPSTREAM_URL', 'http://usuario:clave@core'],
    ['PROXY_AUTH_BFF_URL', 'no-es-url'],
    ['M2M_TOKEN_URL', 'no-es-url'],
    ['M2M_CLIENT_ID', ''],
    ['M2M_CLIENT_SECRET', ''],
    ['AUTH_BFF_M2M_CLIENT_ID', ''],
    ['AUTH_BFF_M2M_CLIENT_SECRET', ''],
    ['CORE_TIMEOUT_MS', '-1'],
  ])('no arranca con %s=%s', (name, value) => {
    expect(() => coreConfigFromEnv({ ...filled(), [name]: value })).toThrow(name);
  });

  it('acepta el secreto anterior durante una rotación y client_secret_post', () => {
    const config = coreConfigFromEnv({
      ...filled(),
      M2M_CLIENT_SECRET_PREVIOUS: 'anterior',
      M2M_CLIENT_AUTH: 'post',
    });

    expect(config.exchange).toMatchObject({
      clientSecrets: ['secreto-de-prueba', 'anterior'],
      clientAuth: 'post',
    });
    expect(config.authBffAuth).toMatchObject({
      clientAuth: 'post',
      clientSecrets: ['secreto-interno'],
    });
  });

  it('la plantilla no trae secretos ni claves de servicio', () => {
    expect(template()['M2M_CLIENT_SECRET']).toBe('');
    expect(template()['PROXY_AUTH_BFF_API_KEY']).toBeUndefined();
  });

  it('con el tercer cliente pide el token para reenviar la IP', () => {
    const config = coreConfigFromEnv({
      ...filled(),
      CORE_API_M2M_CLIENT_ID: 'cl_ip',
      CORE_API_M2M_CLIENT_SECRET: 'secreto-ip',
    });

    expect(config.coreApiAuth).toMatchObject({
      mode: 'client-credentials',
      clientId: 'cl_ip',
      clientSecrets: ['secreto-ip'],
      audience: 'urn:tekoapp:api',
      scope: 'tekoapp:ip.forward',
    });
  });

  it.each(['CORE_API_M2M_CLIENT_ID', 'CORE_API_M2M_CLIENT_SECRET'])(
    'a medio configurar no arranca (solo %s)',
    (name) => {
      expect(() => coreConfigFromEnv({ ...filled(), [name]: 'x' })).toThrow('CORE_API_M2M_CLIENT');
    },
  );

  it('quita la barra final del origen del core', () => {
    const config = coreConfigFromEnv({ ...filled(), PROXY_UPSTREAM_URL: 'http://core:3000//' });

    expect(config.upstreamUrl).toBe('http://core:3000');
  });

  it.each([
    [undefined, false],
    ['false', false],
    ['true', 1],
    ['2', 2],
    ['loopback', 'loopback'],
  ])('TRUST_PROXY=%s', (raw, expected) => {
    expect(loadConfig({ TRUST_PROXY: raw }).trustProxy).toBe(expected);
  });

  it('rechaza un PORT inválido', () => {
    expect(() => loadConfig({ PORT: 'x' })).toThrow('PORT');
  });

  it('limita por defecto 300 lecturas y 60 mutaciones por minuto', () => {
    expect(rateLimitFromEnv({})).toEqual({ ttlMs: 60_000, readMax: 300, mutationMax: 60 });
    expect(rateLimitFromEnv(filled())).toEqual({ ttlMs: 60_000, readMax: 300, mutationMax: 60 });
  });

  it.each(['RATE_LIMIT_TTL_SECONDS', 'RATE_LIMIT_READ_MAX', 'RATE_LIMIT_MUTATION_MAX'])(
    'no arranca con %s inválida',
    (name) => {
      expect(() => rateLimitFromEnv({ [name]: '0' })).toThrow(name);
    },
  );

  it('arranca con la plantilla completada, con prefijo propio y sin tocar process.env', async () => {
    // Arrange
    const before = process.env.PROXY_UPSTREAM_URL;
    const app = await createApp({
      quiet: true,
      prefix: 'alt',
      env: filled(),
      redis: { get: () => Promise.resolve(null) },
    });

    try {
      await app.listen(0, '127.0.0.1');
      const { port } = app.getHttpServer().address() as AddressInfo;

      // Act
      const res = await fetch(`http://127.0.0.1:${port}/alt/core/v1/health`);

      // Assert
      expect(res.status).toBe(200);
      expect(process.env.PROXY_UPSTREAM_URL).toBe(before);
    } finally {
      await app.close();
    }
  });
});
