import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  ADMIN_PATH,
  fail,
  type Handler,
  type Harness,
  ok,
  paged,
  startHarness,
} from './support/harness.js';

const BASE = '/operations/v1/panel';
const ALL_QUEUES = [
  'teko:payments-refund.manage',
  'teko:disputes-adjudication.manage',
  'teko:payments-audit.read',
  'teko:professional-documents-review.manage',
  'teko:professional-portfolio-review.manage',
];

const queues: Handler = ({ url }) => (url.includes('pending-manual') ? ok([{}, {}]) : paged([], 4));

let bff: Harness;

beforeAll(async () => {
  bff = await startHarness();
});
afterAll(() => bff.close());
beforeEach(() => {
  bff.reset();
  bff.signIn(['teko:dashboard.read', ...ALL_QUEUES]);
});

describe('panel', () => {
  it('dashboard reenvía timeRange y descarta el success duplicado', async () => {
    // Arrange
    bff.onCore(() => ok({ success: true, users: { total: 1 } }));

    // Act
    const res = await bff.call(`${BASE}/dashboard?timeRange=WEEK`);

    // Assert
    expect(bff.core[0]?.url).toBe(`${ADMIN_PATH}/analytics/dashboard?timeRange=WEEK`);
    const body = (await res.json()) as object;
    expect(body).not.toHaveProperty('success');
    expect(body).toMatchObject({ users: { total: 1 } });
  });

  it('resumen y tendencia de pagos llegan desenvueltos, con 30 días por defecto', async () => {
    // Arrange
    bff.onCore(({ url }) =>
      ok(url.includes('trends') ? { days: 30, trends: [] } : { totalPayments: 2 }),
    );

    // Act
    const summary = await bff.call(`${BASE}/payments-summary`);
    const trends = await bff.call(`${BASE}/payments-trends`);

    // Assert
    expect(await summary.json()).toMatchObject({ totalPayments: 2 });
    expect(await trends.json()).toEqual({ days: 30, trends: [] });
    expect(bff.core[1]?.url).toBe(`${ADMIN_PATH}/payments/trends?days=30`);
  });

  it.each(['payments-trends?days=0', 'dashboard?userId=1'])('rechaza %s', async (path) => {
    expect((await bff.call(`${BASE}/${path}`)).status).toBe(400);
  });

  it.each(['dashboard', 'payments-summary', 'payments-trends'])(
    '%s sin permiso es 403',
    async (path) => {
      bff.signIn([]);

      expect((await bff.call(`${BASE}/${path}`)).status).toBe(403);
    },
  );
});

describe('contadores de colas', () => {
  it('consulta las cinco colas con su filtro', async () => {
    // Arrange
    bff.onCore(queues);

    // Act
    const res = await bff.call(`${BASE}/counters`);

    // Assert
    expect(await res.json()).toEqual({
      refundRequestsPending: 4,
      disputesOpen: 4,
      manualRefundsPending: 2,
      documentsPending: 4,
      portfolioPending: 4,
    });
    expect(bff.core.map((seen) => seen.url.replace(ADMIN_PATH, '')).sort()).toEqual([
      '/disputes?status=OPEN&pageSize=1',
      '/payments/refunds/pending-manual',
      '/professional-documents?status=PENDING&pageSize=1',
      '/professional-portfolio?status=PENDING&pageSize=1',
      '/refund-requests?status=PENDING&pageSize=1',
    ]);
  });

  it('solo consulta las colas permitidas', async () => {
    // Arrange
    bff.signIn(['teko:disputes-adjudication.manage']);
    bff.onCore(queues);

    // Act
    const res = await bff.call(`${BASE}/counters`);

    // Assert
    expect(await res.json()).toEqual({ disputesOpen: 4 });
    expect(bff.core).toHaveLength(1);
  });

  it('una cola que falla se omite sin tirar el resto', async () => {
    // Arrange
    bff.onCore((seen) => (seen.url.includes('disputes') ? fail(500) : queues(seen)));

    // Act
    const res = await bff.call(`${BASE}/counters`);

    // Assert
    const body = (await res.json()) as object;
    expect(res.status).toBe(200);
    expect(body).not.toHaveProperty('disputesOpen');
    expect(body).toHaveProperty('refundRequestsPending', 4);
  });

  it('un token rechazado no se disfraza de contadores vacíos', async () => {
    // Arrange
    bff.onCore(() => fail(401, { errorCode: 'INVALID_TOKEN' }));

    // Act
    const res = await bff.call(`${BASE}/counters`);

    // Assert
    expect(res.status).toBe(401);
  });

  it('con el token vencido pide uno solo a auth-bff para todas las colas', async () => {
    // Arrange
    bff.signIn(ALL_QUEUES, { expiresInMs: 0 });
    bff.onCore(queues);
    bff.onAuth(() => ({ body: { accessToken: 'token-nuevo' }, delayMs: 100 }));

    // Act
    await bff.call(`${BASE}/counters`);

    // Assert
    expect(bff.auth).toHaveLength(1);
    expect(bff.core).toHaveLength(5);
  });
});
