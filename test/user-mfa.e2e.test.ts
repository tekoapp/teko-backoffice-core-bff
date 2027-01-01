/**
 * Suite: restablecer la verificación en dos pasos de un usuario (`POST /operations/v1/users/:id/mfa/reset`)
 * Tipo: integración (BFF real contra core y guardian falsos)   Prioridad: P1
 * Precondiciones: harness de `test/support/harness.ts`; sin red ni bases de datos.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ADMIN_PATH, fail, type Harness, startHarness } from './support/harness.js';

const ID = '7b1f0f5e-9c1a-4a53-9b53-0a2f7a1c9d11';
const PATH = `/operations/v1/users/${ID}/mfa/reset`;
const REASON = 'Perdió el teléfono; identidad verificada';

let bff: Harness;

beforeAll(async () => {
  bff = await startHarness();
});
afterAll(() => bff.close());
beforeEach(() => {
  bff.reset();
  bff.signIn(['teko:user-mfa.reset']);
});

const post = (body: object) => bff.send('POST', PATH, body);

describe('restablecer la verificación en dos pasos', () => {
  it('reenvía el motivo al core y responde 204', async () => {
    bff.onCore(() => ({ status: 204 }));

    const res = await post({ reason: `  ${REASON}  ` });

    expect(res.status).toBe(204);
    expect(bff.core[0]?.url).toBe(`${ADMIN_PATH}/users/reference/${ID}/mfa/reset`);
    expect(bff.core[0]?.body).toEqual({ reason: REASON });
  });

  it.each([{}, { reason: 'corto' }, { reason: REASON, extra: true }])(
    'rechaza el cuerpo %j sin llamar al core',
    async (body) => {
      expect((await post(body)).status).toBe(400);
      expect(bff.core).toHaveLength(0);
    },
  );

  it('sin el permiso responde 403 (leer usuarios no alcanza)', async () => {
    bff.signIn(['teko:user.read', 'teko:user.update']);

    expect((await post({ reason: REASON })).status).toBe(403);
    expect(bff.core).toHaveLength(0);
  });

  it('propaga el rechazo del core', async () => {
    bff.onCore(() => fail(409));

    expect((await post({ reason: REASON })).status).toBe(409);
  });
});
