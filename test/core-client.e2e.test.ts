import { Logger } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ADMIN_PATH,
  CLIENT_ID,
  CLIENT_SECRET,
  exchanged,
  fail,
  type Harness,
  IP_CLIENT_ID,
  IP_CLIENT_SECRET,
  IP_FORWARD_ENV,
  IP_TOKEN,
  issueToken,
  ok,
  SERVICE_CLIENT_ID,
  SERVICE_CLIENT_SECRET,
  SERVICE_TOKEN,
  SID,
  startHarness,
  tokenReply,
} from './support/harness.js';

const PATH = '/catalogs/v1/categories/7';
const READ = 'teko:categories.read';

let bff: Harness;

// Un BFF por test: las cachés de tokens viven en la instancia.
beforeEach(async () => {
  bff = await startHarness({ CORE_TIMEOUT_MS: '300' });
  bff.signIn([READ]);
});
afterEach(() => bff.close());

describe('identidad hacia el core', () => {
  it('envía el token canjeado de la sesión y el User-Agent del navegador', async () => {
    // Arrange
    const headers = {
      'x-forwarded-for': '203.0.113.9',
      'user-agent': 'Navegador/1.0',
      traceparent: '00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01',
      'x-request-id': 'peticion-123456',
    };

    // Act
    await bff.call(PATH, { headers });

    // Assert
    const [seen] = bff.core;
    expect(seen?.url).toBe(`${ADMIN_PATH}/categories/7`);
    expect(seen?.headers).toMatchObject({
      authorization: `Bearer ${exchanged('token-de-sesion')}`,
      'user-agent': 'Navegador/1.0',
      'x-request-id': 'peticion-123456',
    });
    expect(seen?.headers.traceparent).toMatch(
      /^00-0af7651916cd43dd8448eb211c80319c-[0-9a-f]{16}-01$/,
    );
    expect(seen?.headers.cookie).toBeUndefined();
    // Sin el tercer cliente configurado no se reenvía la IP.
    expect(seen?.headers['x-teko-client-ip']).toBeUndefined();
    expect(seen?.headers['x-teko-client-token']).toBeUndefined();
    expect(bff.auth).toHaveLength(0);
  });

  it('canjea el token de la sesión (RFC 8693) con su propio cliente y sin ampliar scopes', async () => {
    // Act
    await bff.call(PATH);

    // Assert
    expect(bff.idp).toHaveLength(1);
    expect(bff.idp[0]?.body).toEqual({
      grant_type: 'urn:ietf:params:oauth:grant-type:token-exchange',
      subject_token: 'token-de-sesion',
      subject_token_type: 'urn:ietf:params:oauth:token-type:access_token',
      requested_token_type: 'urn:ietf:params:oauth:token-type:access_token',
    });
    const basic = Buffer.from([CLIENT_ID, CLIENT_SECRET].join(':')).toString('base64');
    expect(bff.idp[0]?.headers.authorization).toBe(`Basic ${basic}`);
  });

  it('reutiliza el token canjeado mientras siga vigente', async () => {
    // Act
    await bff.call(PATH);
    await bff.call(PATH);

    // Assert
    expect(bff.idp).toHaveLength(1);
    expect(bff.core).toHaveLength(2);
  });

  it('con el token por vencer lo pide a auth-bff con su token de servicio', async () => {
    // Arrange
    bff.signIn([READ], { expiresInMs: 1000 });

    // Act
    await bff.call(PATH);

    // Assert
    expect(bff.idp[0]?.body).toEqual({
      grant_type: 'client_credentials',
      scope: 'auth-bff:session.refresh',
      audience: 'urn:teko-backoffice:auth-bff',
    });
    const own = Buffer.from([SERVICE_CLIENT_ID, SERVICE_CLIENT_SECRET].join(':')).toString(
      'base64',
    );
    expect(bff.idp[0]?.headers.authorization).toBe(`Basic ${own}`);
    expect(bff.auth[0]).toMatchObject({ method: 'POST', body: { sid: SID, userId: 'u1' } });
    expect(bff.auth[0]?.headers.authorization).toBe(`Bearer ${SERVICE_TOKEN}`);
    expect(bff.auth[0]?.headers['x-api-key']).toBeUndefined();
    expect(bff.core[0]?.headers.authorization).toBe(`Bearer ${exchanged('token-nuevo')}`);
  });

  it('pide un solo token de servicio para varios refrescos', async () => {
    // Arrange
    bff.signIn([READ], { expiresInMs: 1000 });

    // Act
    await Promise.all([bff.call(PATH), bff.call(PATH)]);
    await bff.call(PATH);

    // Assert
    const grants = bff.idp.map((seen) => (seen.body as Record<string, string>)['grant_type']);
    expect(grants.filter((grant) => grant === 'client_credentials')).toHaveLength(1);
  });

  it.each([
    [400, { error: 'invalid_grant' }],
    [401, { error: 'invalid_client' }],
    [500, {}],
    [200, { token_type: 'Bearer' }],
  ])(
    'si guardian rechaza el canje (%i) es 502 sin llamar al core ni registrar secretos',
    async (status, body) => {
      // Arrange
      bff.onIdp(() => ({ status, body }));
      const log = vi.spyOn(Logger.prototype, 'error');

      // Act
      const res = await bff.call(PATH);

      // Assert
      expect(res.status).toBe(502);
      expect(await res.json()).toMatchObject({ code: 'AUTH_REFRESH_FAILED' });
      const logged = JSON.stringify(log.mock.calls);
      expect(logged).not.toContain(CLIENT_SECRET);
      expect(logged).not.toContain('token-de-sesion');
      expect(bff.core).toHaveLength(0);
      log.mockRestore();
    },
  );

  it('si el endpoint de tokens no responde es 503 IDP_UNAVAILABLE', async () => {
    // Arrange
    const offline = await startHarness({ M2M_TOKEN_URL: 'http://127.0.0.1:1/oauth2/token' });
    offline.signIn([READ]);

    // Act
    const res = await offline.call(PATH);
    await offline.close();

    // Assert
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ code: 'IDP_UNAVAILABLE' });
  });

  it('solo envía al core lo que devuelve el canje', async () => {
    // Arrange
    bff.onIdp(() => tokenReply('solo-el-canjeado'));

    // Act
    await bff.call(PATH);

    // Assert
    expect(bff.core[0]?.headers.authorization).toBe('Bearer solo-el-canjeado');
  });

  it('ante TOKEN_EXPIRED refresca y reintenta una sola vez', async () => {
    // Arrange
    bff.onCore(() => fail(401, { errorCode: 'TOKEN_EXPIRED' }));

    // Act
    const res = await bff.call(PATH);

    // Assert
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ code: 'TOKEN_EXPIRED' });
    expect(bff.auth).toHaveLength(1);
    expect(bff.core.map((seen) => seen.headers.authorization)).toEqual([
      `Bearer ${exchanged('token-de-sesion')}`,
      `Bearer ${exchanged('token-nuevo')}`,
    ]);
  });

  it('el reintento exitoso devuelve el dato', async () => {
    // Arrange
    bff.onCore((seen) =>
      seen.headers.authorization === `Bearer ${exchanged('token-nuevo')}`
        ? ok({ id: 7 })
        : fail(401, { errorCode: 'TOKEN_EXPIRED' }),
    );

    // Act
    const res = await bff.call(PATH);

    // Assert
    expect(await res.json()).toEqual({ id: 7 });
  });

  it('no reintenta si auth-bff devuelve el mismo token', async () => {
    // Arrange
    bff.onCore(() => fail(401, { errorCode: 'TOKEN_EXPIRED' }));
    bff.onAuth(() => ({ body: { accessToken: 'token-de-sesion' } }));

    // Act
    await bff.call(PATH);

    // Assert
    expect(bff.core).toHaveLength(1);
  });

  // Lo que responde auth-bff cuando ya no hay sesión con la que seguir: el shell vuelve a pedir login.
  it.each(['SESSION_NOT_FOUND', 'SESSION_REFRESH_REJECTED', 'SESSION_NO_REFRESH_TOKEN'])(
    'auth-bff 401 %s es 401 UNAUTHENTICATED',
    async (authCode) => {
      // Arrange
      bff.signIn([READ], { expiresInMs: 0 });
      bff.onAuth(() => ({ status: 401, body: { status: 401, code: authCode } }));

      // Act
      const res = await bff.call(PATH);

      // Assert
      expect(res.status).toBe(401);
      expect(await res.json()).toMatchObject({ code: 'UNAUTHENTICATED' });
      expect(bff.core).toHaveLength(0);
    },
  );

  // Un fallo de configuración no puede disfrazarse de sesión vencida: el shell entraría en bucle de login.
  it.each([
    [401, { code: 'INVALID_SERVICE_TOKEN' }],
    [403, { code: 'SERVICE_FORBIDDEN' }],
    [401, { detail: 'Sesión inexistente o expirada' }],
    [403, { code: 'SESSION_NOT_FOUND' }],
    [400, { code: 'SESSION_WITHOUT_IDP_TOKEN' }],
    [400, { code: 'INVALID_REQUEST' }],
    [404, {}],
    [500, { code: 'INTERNAL_ERROR' }],
    [503, {}],
    [200, { otra: 'cosa' }],
  ])(
    'auth-bff %i %j es 502 AUTH_REFRESH_FAILED y se registra sin secretos',
    async (status, body) => {
      // Arrange
      bff.signIn([READ], { expiresInMs: 0 });
      bff.onAuth(() => ({ status, body }));
      const log = vi.spyOn(Logger.prototype, 'error');

      // Act
      const res = await bff.call(PATH);

      // Assert
      expect(res.status).toBe(502);
      expect(await res.json()).toMatchObject({ code: 'AUTH_REFRESH_FAILED' });
      const logged = JSON.stringify(log.mock.calls);
      expect(logged).toContain(`(${String(status)}`);
      expect(logged).not.toContain(SERVICE_TOKEN);
      expect(logged).not.toContain(SID);
      expect(bff.core).toHaveLength(0);
      log.mockRestore();
    },
  );

  it('si guardian no responde es 503 IDP_UNAVAILABLE y no se pide login de nuevo', async () => {
    // Arrange
    bff.signIn([READ], { expiresInMs: 0 });
    bff.onAuth(() => ({ status: 503, body: { status: 503, code: 'IDP_UNAVAILABLE' } }));

    // Act
    const res = await bff.call(PATH);

    // Assert
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ code: 'IDP_UNAVAILABLE' });
    expect(bff.core).toHaveLength(0);
  });

  it('si no hay respuesta de auth-bff es 503 AUTH_REFRESH_FAILED', async () => {
    // Arrange
    const offline = await startHarness({ PROXY_AUTH_BFF_URL: 'http://127.0.0.1:1/refresh' });
    offline.signIn([READ], { expiresInMs: 0 });

    // Act
    const res = await offline.call(PATH);
    await offline.close();

    // Assert
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ code: 'AUTH_REFRESH_FAILED' });
  });
});

describe('IP del navegador hacia el core', () => {
  const IP = { 'x-forwarded-for': '203.0.113.9' };
  let forwarding: Harness;

  beforeEach(async () => {
    forwarding = await startHarness(IP_FORWARD_ENV);
    forwarding.signIn([READ]);
  });
  afterEach(() => forwarding.close());

  const ipGrants = () =>
    forwarding.idp.filter(
      (seen) => (seen.body as Record<string, string>)['scope'] === 'tekoapp:ip.forward',
    );

  it('la envía con un token propio en X-Teko-Client-Token, sin tocar Authorization', async () => {
    // Act
    await forwarding.call(PATH, { headers: IP });

    // Assert
    expect(forwarding.core[0]?.headers).toMatchObject({
      authorization: `Bearer ${exchanged('token-de-sesion')}`,
      'x-teko-client-ip': '203.0.113.9',
      'x-teko-client-token': IP_TOKEN,
    });
    expect(forwarding.core[0]?.headers['x-teko-bff-key']).toBeUndefined();
    expect(ipGrants()[0]?.body).toEqual({
      grant_type: 'client_credentials',
      scope: 'tekoapp:ip.forward',
      audience: 'urn:tekoapp:api',
    });
    const basic = Buffer.from([IP_CLIENT_ID, IP_CLIENT_SECRET].join(':')).toString('base64');
    expect(ipGrants()[0]?.headers.authorization).toBe(`Basic ${basic}`);
  });

  it('pide un solo token para varias llamadas, también simultáneas', async () => {
    // Act
    await Promise.all([forwarding.call(PATH), forwarding.call(PATH)]);
    await forwarding.call(PATH);

    // Assert
    expect(ipGrants()).toHaveLength(1);
    expect(forwarding.core).toHaveLength(3);
  });

  it('sin token responde igual, no envía la IP, avisa y no insiste enseguida', async () => {
    // Arrange
    forwarding.onIdp((seen) =>
      (seen.body as Record<string, string>)['scope'] === 'tekoapp:ip.forward'
        ? { status: 401, body: { error: 'invalid_client' } }
        : issueToken(seen),
    );
    const warn = vi.spyOn(Logger.prototype, 'warn');

    // Act
    const first = await forwarding.call(PATH, { headers: IP });
    await forwarding.call(PATH, { headers: IP });

    // Assert
    expect(first.status).toBe(200);
    for (const seen of forwarding.core) {
      expect(seen.headers['x-teko-client-ip']).toBeUndefined();
      expect(seen.headers['x-teko-client-token']).toBeUndefined();
    }
    expect(ipGrants()).toHaveLength(1);
    const logged = JSON.stringify(warn.mock.calls);
    expect(logged).toContain('sin reenviar la IP');
    expect(logged).not.toContain(IP_CLIENT_SECRET);
    warn.mockRestore();
  });
});

describe('errores del core como problem+json', () => {
  it.each([
    [400, {}, 400, 'BAD_REQUEST'],
    [404, {}, 404, 'NOT_FOUND'],
    [409, { errorCode: 'REFUND_NOT_PENDING' }, 409, 'REFUND_NOT_PENDING'],
    [422, {}, 422, 'UNPROCESSABLE_ENTITY'],
    [403, {}, 403, 'FORBIDDEN'],
    [401, { errorCode: 'INVALID_TOKEN' }, 401, 'INVALID_TOKEN'],
  ])('%i conserva el mensaje y lleva code', async (coreStatus, error, status, code) => {
    // Arrange
    bff.onCore(() => fail(coreStatus, error));

    // Act
    const res = await bff.call(PATH);

    // Assert
    expect(res.status).toBe(status);
    expect(res.headers.get('content-type')).toContain('application/problem+json');
    expect(await res.json()).toMatchObject({ status, code, detail: 'mensaje del core' });
  });

  it('publica los errores de campo sin el valor recibido', async () => {
    // Arrange
    const errors = [{ field: 'name', value: 'secreto', constraints: { isString: 'no es texto' } }];
    bff.onCore(() => fail(400, { errors }));

    // Act
    const res = await bff.call(PATH);

    // Assert
    const problem = await res.text();
    expect(JSON.parse(problem)).toMatchObject({ errors: ['name: no es texto'] });
    expect(problem).not.toContain('secreto');
  });

  it('429 conserva Retry-After', async () => {
    // Arrange
    bff.onCore(() => ({ ...fail(429), headers: { 'retry-after': '30' } }));

    // Act
    const res = await bff.call(PATH);

    // Assert
    expect(res.status).toBe(429);
    expect(res.headers.get('retry-after')).toBe('30');
  });

  it.each([
    ['un 500 sin sobre', { status: 500, body: { statusCode: 500, message: 'stack interno' } }, 502],
    ['un 503 cualquiera', fail(503, { message: 'detalle interno' }), 502],
    ['una redirección', { status: 302, headers: { location: 'http://otro.test/' } }, 502],
    ['un 200 sin sobre', { body: { otra: 'cosa' } }, 502],
  ])('%s no filtra detalles', async (_name, reply, status) => {
    // Arrange
    bff.onCore(() => reply);

    // Act
    const res = await bff.call(PATH);

    // Assert
    expect(res.status).toBe(status);
    expect(await res.text()).not.toContain('interno');
  });

  it('el proveedor de identidad caído sigue siendo 503', async () => {
    // Arrange
    bff.onCore(() => fail(503, { errorCode: 'AUTH_PROVIDER_UNAVAILABLE' }));

    // Act
    const res = await bff.call(PATH);

    // Assert
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ code: 'AUTH_PROVIDER_UNAVAILABLE' });
  });

  it('un core que no responde a tiempo es 504', async () => {
    // Arrange
    bff.onCore(() => ({ ...ok({}), delayMs: 1000 }));

    // Act
    const res = await bff.call(PATH);

    // Assert
    expect(res.status).toBe(504);
    expect(await res.json()).toMatchObject({ code: 'UPSTREAM_TIMEOUT' });
  });
});

describe('controles de entrada', () => {
  it('health es público', async () => {
    expect((await bff.call('/core/v1/health', {}, '')).status).toBe(200);
  });

  it('sin sesión es 401 y no llega al core', async () => {
    // Act
    const res = await bff.call(PATH, {}, '');

    // Assert
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ code: 'UNAUTHENTICATED' });
    expect(bff.core).toHaveLength(0);
  });

  it('una ruta no declarada es 404 y el JSON mal formado 400', async () => {
    // Arrange
    bff.signIn(['teko:categories.create']);

    // Act
    const missing = await bff.call('/catalogs/v1/users');
    const broken = await bff.call('/catalogs/v1/categories', { method: 'POST', body: '{' });

    // Assert
    expect([missing.status, broken.status]).toEqual([404, 400]);
    expect(bff.core).toHaveLength(0);
  });

  it('las respuestas no se guardan en caché', async () => {
    expect((await bff.call(PATH)).headers.get('cache-control')).toBe('no-store');
  });
});
