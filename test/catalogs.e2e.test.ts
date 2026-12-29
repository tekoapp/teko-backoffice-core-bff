import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ADMIN_PATH, type Harness, ok, paged, startHarness } from './support/harness.js';

const BASE = '/catalogs/v1/categories';
const ALL = ['read', 'create', 'update', 'delete'].map((action) => `teko:categories.${action}`);
const category = { id: 7, referenceId: 'ref', name: 'Plomería', status: 'ACTIVE' };

let bff: Harness;

beforeAll(async () => {
  bff = await startHarness();
});
afterAll(() => bff.close());
beforeEach(() => {
  bff.reset();
  bff.signIn(ALL);
  bff.onCore(() => ok({ ...category, interno: 'no sale' }));
});

describe('categorías', () => {
  it('lista con page y size traducidos y sin campos de más', async () => {
    // Arrange
    bff.onCore(() => paged([{ ...category, interno: 'no sale' }], 41));

    // Act
    const res = await bff.call(`${BASE}?page=2&size=10`);

    // Assert
    expect(bff.core[0]?.url).toBe(`${ADMIN_PATH}/categories/all?page=2&pageSize=10`);
    const body = (await res.json()) as { data: object[]; total: number };
    expect(body.total).toBe(41);
    expect(body.data[0]).not.toHaveProperty('interno');
    expect(body.data[0]).toMatchObject({ id: 7, name: 'Plomería' });
  });

  it.each(['sort=name', 'q=x', 'size=101', 'page=0'])('rechaza la query %s', async (query) => {
    // Act
    const res = await bff.call(`${BASE}?${query}`);

    // Assert
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(bff.core).toHaveLength(0);
  });

  const forwarded = [
    {
      method: 'POST',
      path: '',
      body: { name: ' Gas ' },
      status: 201,
      url: '',
      sent: { name: 'Gas' },
    },
    {
      method: 'PATCH',
      path: '/7',
      body: { isVisible: false },
      url: '/7',
      sent: { isVisible: false },
    },
    { method: 'PATCH', path: '/7/toggle-visibility', url: '/7/toggle-visibility' },
    {
      method: 'PATCH',
      path: '/7/status',
      body: { status: 'INACTIVE' },
      url: '/7/status?status=INACTIVE',
    },
  ];

  it.each(forwarded)('$method $path se reenvía al core', async (route) => {
    // Act
    const res = await bff.send(route.method, `${BASE}${route.path}`, route.body);

    // Assert
    expect(res.status).toBe(route.status ?? 200);
    expect(bff.core[0]).toMatchObject({
      method: route.method,
      url: `${ADMIN_PATH}/categories${route.url}`,
    });
    expect(bff.core[0]?.body).toEqual(route.sent);
  });

  it('borra y responde 204', async () => {
    // Arrange
    bff.onCore(() => ({ status: 204 }));

    // Act
    const res = await bff.send('DELETE', `${BASE}/7`);

    // Assert
    expect(res.status).toBe(204);
    expect(bff.core[0]).toMatchObject({ method: 'DELETE', url: `${ADMIN_PATH}/categories/7` });
  });

  it.each([
    ['POST', '', {}],
    ['POST', '', { name: 'Gas', isAdmin: true }],
    ['PATCH', '/7', { color: 'rojo' }],
    ['PATCH', '/7/status', { status: 'BORRADA' }],
    ['PATCH', '/abc', { name: 'Gas' }],
  ])('%s %s con datos inválidos es 400', async (method, path, body) => {
    // Act
    const res = await bff.send(method, `${BASE}${path}`, body);

    // Assert
    expect(res.status).toBe(400);
    expect(bff.core).toHaveLength(0);
  });

  it.each([
    ['GET', ''],
    ['GET', '/7'],
    ['POST', ''],
    ['PATCH', '/7'],
    ['DELETE', '/7'],
    ['PATCH', '/7/toggle-visibility'],
    ['PATCH', '/7/status'],
  ])('%s %s sin permiso es 403', async (method, path) => {
    // Arrange
    bff.signIn(['teko:dashboard.read']);

    // Act
    const res = await bff.send(method, `${BASE}${path}`, method === 'GET' ? undefined : {});

    // Assert
    expect(res.status).toBe(403);
    expect(bff.core).toHaveLength(0);
  });

  it('platform:admin alcanza para todo', async () => {
    // Arrange
    bff.signIn(['platform:admin']);

    // Act
    const res = await bff.send('POST', BASE, { name: 'Gas' });

    // Assert
    expect(res.status).toBe(201);
  });

  it.each([
    ['sin token CSRF', { 'x-csrf-token': '' }],
    ['desde otro sitio', { 'sec-fetch-site': 'cross-site' }],
    ['con otro origen', { origin: 'https://evil.example.test' }],
  ])('una mutación %s es 403', async (_name, headers) => {
    // Act
    const res = await bff.call(`${BASE}/7`, { method: 'DELETE', headers });

    // Assert
    expect(res.status).toBe(403);
    expect(bff.core).toHaveLength(0);
  });
});
