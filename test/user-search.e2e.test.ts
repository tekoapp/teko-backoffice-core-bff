/**
 * Suite: búsqueda de usuarios para el buscador global (`GET /operations/v1/users`)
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

const PATH = '/operations/v1/users';

const user = (referenceId: string, email: string) => ({
  referenceId,
  firstName: 'Ana',
  lastName: 'Ruiz',
  email,
  status: 'ACTIVE',
  documentNumber: '123',
  phoneNumber: '+595000',
});

let bff: Harness;

beforeAll(async () => {
  bff = await startHarness();
});
afterAll(() => bff.close());
beforeEach(() => {
  bff.reset();
  bff.signIn(['teko:user.read']);
});

const queries = () =>
  bff.core.map(({ url }) => Object.fromEntries(new URL(url, 'http://core.invalid').searchParams));

describe('búsqueda de usuarios', () => {
  it('una palabra busca por nombre y por correo, sin repetir y sin datos sensibles', async () => {
    bff.onCore(() => paged([user('u1', 'ana@example.test')]));

    const res = await bff.call(`${PATH}?search=ana`);

    expect(queries()).toEqual(
      [
        { name: 'ana', page: '1', pageSize: '5' },
        { email: 'ana', page: '1', pageSize: '5' },
      ].map((query) => expect.objectContaining(query) as object),
    );
    expect(bff.core[0]?.url.startsWith(`${ADMIN_PATH}/users?`)).toBe(true);
    expect(bff.core[0]?.headers.authorization).toBe(`Bearer ${exchanged('token-de-sesion')}`);
    expect(await res.json()).toEqual({
      data: [
        {
          referenceId: 'u1',
          firstName: 'Ana',
          lastName: 'Ruiz',
          email: 'ana@example.test',
          status: 'ACTIVE',
        },
      ],
    });
  });

  it.each([
    ['ana@example', { email: 'ana@example' }],
    ['ana ruiz', { name: 'ana ruiz' }],
  ])('«%s» consulta un solo campo', async (term, expected) => {
    bff.onCore(() => paged([]));

    await bff.call(`${PATH}?search=${encodeURIComponent(term)}&size=3`);

    expect(queries()).toHaveLength(1);
    expect(queries()[0]).toMatchObject({ ...expected, pageSize: '3' });
  });

  it('no devuelve más resultados que `size`', async () => {
    bff.onCore(({ url }) =>
      paged(
        url.includes('name=')
          ? [user('u1', 'a@x.test'), user('u2', 'b@x.test')]
          : [user('u3', 'c@x.test')],
      ),
    );

    const res = await bff.call(`${PATH}?search=ana&size=2`);

    expect(((await res.json()) as { data: unknown[] }).data).toHaveLength(2);
  });

  it.each(['', 'search=a', 'search=%20a%20', 'search=ana&size=11', 'search=ana&page=2'])(
    'rechaza la query «%s» sin llamar al core',
    async (query) => {
      expect((await bff.call(`${PATH}?${query}`)).status).toBe(400);
      expect(bff.core).toHaveLength(0);
    },
  );

  it('sin el permiso responde 403 y sin sesión 401', async () => {
    bff.signIn(['teko:dashboard.read']);

    expect((await bff.call(`${PATH}?search=ana`)).status).toBe(403);
    expect((await bff.call(`${PATH}?search=ana`, {}, '')).status).toBe(401);
    expect(bff.core).toHaveLength(0);
  });

  it('propaga el rechazo del core', async () => {
    bff.onCore(() => fail(403));

    expect((await bff.call(`${PATH}?search=ana`)).status).toBe(403);
  });
});
