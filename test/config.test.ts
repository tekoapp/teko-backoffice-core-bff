import { readFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { parseEnv } from 'node:util';
import { parseRoutes } from '@konnectere/bff-kit';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';

const template = () => parseEnv(readFileSync('.env.template', 'utf8')) as Record<string, string>;

describe('configuración de desarrollo', () => {
  it('escucha en 3205 y apunta a auth-bff (3201) y al core (3100) en modo session-token', () => {
    // Arrange
    const env = template();

    // Act
    const config = loadConfig(env);

    // Assert
    expect(config.port).toBe(3205);
    expect(env).toMatchObject({
      PROXY_AUTH_MODE: 'session-token',
      PROXY_AUTH_BFF_URL: 'http://localhost:3201/api/auth/v1/internal/session/refresh',
      PROXY_AUTH_BFF_API_KEY: '',
      PROXY_UPSTREAM_URL: 'http://localhost:3100',
      COOKIE_PREFIX: 'tkb',
      REDIS_URL: 'redis://localhost:56380',
    });
  });

  it('no expone rutas proxeadas: proxy-routes.yaml está vacío', () => {
    expect(parseRoutes(readFileSync('proxy-routes.yaml', 'utf8'))).toEqual([]);
  });

  it('arranca con la plantilla completada y responde health', async () => {
    const app = await createApp({
      quiet: true,
      env: { ...template(), PROXY_AUTH_BFF_API_KEY: 'clave-de-prueba' },
      redis: { get: () => Promise.resolve(null) },
    });
    try {
      await app.listen(0, '127.0.0.1');
      const { port } = app.getHttpServer().address() as AddressInfo;

      const res = await fetch(`http://127.0.0.1:${port}/api/core/v1/health`);

      expect(res.status).toBe(200);
    } finally {
      await app.close();
    }
  });
});
