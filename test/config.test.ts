import { readFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { parseEnv } from 'node:util';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { coreConfigFromEnv } from '../src/common/core-client/core.config.js';
import { rateLimitFromEnv } from '../src/common/rate-limit/rate-limit.config.js';
import { loadConfig } from '../src/config.js';

const template = () => parseEnv(readFileSync('.env.template', 'utf8')) as Record<string, string>;
const filled = () => ({ ...template(), PROXY_AUTH_BFF_API_KEY: 'clave-de-prueba' });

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
      authBffApiKey: 'clave-de-prueba',
      bffForwardKey: undefined,
      timeoutMs: 10_000,
    });
  });

  it.each([
    ['PROXY_UPSTREAM_URL', ''],
    ['PROXY_UPSTREAM_URL', 'ftp://core'],
    ['PROXY_UPSTREAM_URL', 'http://usuario:clave@core'],
    ['PROXY_AUTH_BFF_URL', 'no-es-url'],
    ['PROXY_AUTH_BFF_API_KEY', ''],
    ['CORE_TIMEOUT_MS', '-1'],
  ])('no arranca con %s=%s', (name, value) => {
    expect(() => coreConfigFromEnv({ ...filled(), [name]: value })).toThrow(name);
  });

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
