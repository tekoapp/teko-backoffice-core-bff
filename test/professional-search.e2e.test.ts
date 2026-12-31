/**
 * Suite: búsqueda de profesionales para el buscador global (`GET /operations/v1/professionals`)
 * Tipo: integración (BFF real contra core y guardian falsos)   Prioridad: P1
 * Precondiciones: harness de `test/support/harness.ts`; sin red ni bases de datos.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  ADMIN_PATH,
  exchanged,
  fail,
  type Harness,
  paged,
  startHarness,
} from './support/harness.js';

const PATH = '/operations/v1/professionals';

const match = {
  referenceId: 'p1',
  firstName: 'Ana',
  lastName: 'Ruiz',
  email: 'ana@example.test',
  status: 'APPROVED',
  categoryName: 'Plomería',
};

let bff: Harness;

beforeAll(async () => {
  bff = await startHarness();
});
afterAll(() => bff.close());
beforeEach(() => {
  bff.reset();
  bff.signIn(['teko:professionals.read']);
});

describe('búsqueda de profesionales', () => {
  it('consulta el listado de staff con el token canjeado y sin datos sensibles', async () => {
    bff.onCore(() => paged([{ ...match, id: 7, documentNumber: '123', isActive: true }]));

    const res = await bff.call(`${PATH}?search=ana%20ruiz&size=3`);

    expect(bff.core).toHaveLength(1);
    const url = new URL(bff.core[0]?.url ?? '', 'http://core.invalid');
    expect(url.pathname).toBe(`${ADMIN_PATH}/professionals`);
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      search: 'ana ruiz',
      page: '1',
      pageSize: '3',
    });
    expect(bff.core[0]?.headers.authorization).toBe(`Bearer ${exchanged('token-de-sesion')}`);
    expect(await res.json()).toEqual({ data: [match] });
  });

  it.each(['', 'search=a', 'search=ana&size=11', 'search=ana&page=2'])(
    'rechaza la query «%s» sin llamar al core',
    async (query) => {
      expect((await bff.call(`${PATH}?${query}`)).status).toBe(400);
      expect(bff.core).toHaveLength(0);
    },
  );

  it('sin el permiso responde 403 y sin sesión 401', async () => {
    bff.signIn(['teko:user.read']);

    expect((await bff.call(`${PATH}?search=ana`)).status).toBe(403);
    expect((await bff.call(`${PATH}?search=ana`, {}, '')).status).toBe(401);
    expect(bff.core).toHaveLength(0);
  });

  it('propaga el rechazo del core', async () => {
    bff.onCore(() => fail(403));

    expect((await bff.call(`${PATH}?search=ana`)).status).toBe(403);
  });
});
