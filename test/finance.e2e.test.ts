import { Logger } from '@nestjs/common';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ADMIN_PATH,
  fail,
  type Harness,
  ok,
  paged,
  startHarness,
  UUID,
} from './support/harness.js';

const BASE = '/finance/v1';
const person = { referenceId: UUID, firstName: 'Ana', lastName: 'Ruiz' };
const refund = {
  referenceId: UUID,
  status: 'PENDING',
  amount: null,
  requestedBy: { ...person, documentNumber: '123' },
};
const payment = {
  referenceId: UUID,
  status: 'COMPLETED',
  payer: { ...person, email: 'ana@example.test' },
  professional: null,
  refunds: [{ transactionId: 't1', amount: 10, interno: true }],
};

let bff: Harness;

beforeAll(async () => {
  bff = await startHarness();
});
afterAll(() => bff.close());
beforeEach(() => {
  bff.reset();
  bff.signIn(['teko:payments-refund.manage', 'teko:payments-audit.read']);
});

describe('solicitudes de reembolso', () => {
  it('traduce filtros, orden y paginación y normaliza el listado', async () => {
    // Arrange
    bff.onCore(() => paged([refund], 3));
    const query = `status=PENDING&paymentReferenceId=${UUID}&from=2026-12-01&to=2026-12-29&page=2&size=5&sort=-createdAt`;

    // Act
    const res = await bff.call(`${BASE}/refund-requests?${query}`);

    // Assert
    const url = new URL(bff.core[0]?.url ?? '', 'http://core.invalid');
    expect(url.pathname).toBe(`${ADMIN_PATH}/refund-requests`);
    expect(Object.fromEntries(url.searchParams)).toEqual({
      status: 'PENDING',
      paymentReferenceId: UUID,
      startDate: '2026-12-01',
      endDate: '2026-12-29',
      page: '2',
      pageSize: '5',
      orderBy: 'createdAt:desc',
    });
    const body = (await res.json()) as { data: Array<{ requestedBy: object }>; total: number };
    expect(body).toMatchObject({ total: 3, page: 1, pageSize: 20, totalPages: 1 });
    expect(body.data[0]?.requestedBy).not.toHaveProperty('documentNumber');
  });

  it.each(['sort=name', 'status=OTRO', 'from=ayer', 'from=2026-13-01', 'orderBy=createdAt:asc'])(
    'rechaza la query %s',
    async (query) => {
      expect((await bff.call(`${BASE}/refund-requests?${query}`)).status).toBe(400);
      expect(bff.core).toHaveLength(0);
    },
  );

  it('devuelve el detalle', async () => {
    // Arrange
    bff.onCore(() => ok(refund));

    // Act
    const res = await bff.call(`${BASE}/refund-requests/${UUID}`);

    // Assert
    expect(await res.json()).toMatchObject({ referenceId: UUID, amount: null });
    expect(bff.core[0]?.url).toBe(`${ADMIN_PATH}/refund-requests/${UUID}`);
  });

  it.each(['approve', 'reject'])('%s envía el motivo recortado y audita sin él', async (action) => {
    // Arrange
    bff.onCore(() => ok(refund));
    const log = vi.spyOn(Logger.prototype, 'log');

    // Act
    const res = await bff.send('POST', `${BASE}/refund-requests/${UUID}/${action}`, {
      decisionReason: '  motivo suficiente  ',
    });

    // Assert
    expect(res.status).toBe(200);
    expect(bff.core[0]).toMatchObject({
      method: 'POST',
      url: `${ADMIN_PATH}/refund-requests/${UUID}/${action}`,
      body: { decisionReason: 'motivo suficiente' },
    });
    const audit = String(log.mock.calls.at(-1)?.[0]);
    expect(JSON.parse(audit)).toMatchObject({
      event: 'BFF_MUTATION',
      actor: 'u1',
      action: `RefundRequestsController.${action}`,
      resource: { referenceId: UUID },
      outcome: 'success',
    });
    expect(audit).not.toContain('motivo');
    log.mockRestore();
  });

  it('una decisión repetida llega como 409 con el mensaje del core y se audita como fallo', async () => {
    // Arrange
    bff.onCore(() => fail(409, { message: 'La solicitud ya fue decidida' }));
    const log = vi.spyOn(Logger.prototype, 'log');

    // Act
    const res = await bff.send('POST', `${BASE}/refund-requests/${UUID}/approve`, {
      decisionReason: 'motivo suficiente',
    });

    // Assert
    expect(await res.json()).toMatchObject({ status: 409, detail: 'La solicitud ya fue decidida' });
    expect(String(log.mock.calls.at(-1)?.[0])).toContain('"outcome":"failure"');
    log.mockRestore();
  });

  it.each([{}, { decisionReason: 'corto' }, { decisionReason: 'x'.repeat(1001) }])(
    'exige un motivo de 10 a 1000 caracteres',
    async (body) => {
      const res = await bff.send('POST', `${BASE}/refund-requests/${UUID}/approve`, body);

      expect(res.status).toBe(400);
      expect(bff.core).toHaveLength(0);
    },
  );

  it('un referenceId que no es UUID es 400', async () => {
    expect((await bff.call(`${BASE}/refund-requests/1`)).status).toBe(400);
  });

  it('sin permiso de reembolsos es 403', async () => {
    bff.signIn(['teko:payments-audit.read']);

    expect((await bff.call(`${BASE}/refund-requests`)).status).toBe(403);
  });
});

describe('detalle de pago', () => {
  it('devuelve solo los campos declarados', async () => {
    // Arrange
    bff.onCore(() => ok(payment));

    // Act
    const res = await bff.call(`${BASE}/payments/${UUID}`);

    // Assert
    expect(bff.core[0]?.url).toBe(`${ADMIN_PATH}/payments/${UUID}`);
    const body = (await res.json()) as { refunds: object[]; professional: unknown };
    expect(body.professional).toBeNull();
    expect(body.refunds[0]).not.toHaveProperty('interno');
  });

  it('con profesional conserva sus datos públicos', async () => {
    bff.onCore(() => ok({ ...payment, professional: { ...person, phone: '1' } }));

    const body = (await (await bff.call(`${BASE}/payments/${UUID}`)).json()) as {
      professional: object;
    };

    expect(body.professional).toEqual(person);
  });

  it('exige el permiso de auditoría de pagos', async () => {
    bff.signIn(['teko:payments-refund.manage']);

    expect((await bff.call(`${BASE}/payments/${UUID}`)).status).toBe(403);
  });
});
