import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { type Harness, ok, SID, startHarness } from './support/harness.js';

const LIST = '/catalogs/v1/categories/7';
const OTHER_SID = 'sid-bbbbbbbbbbbbbbbbbbbb';
const PERMISSIONS = ['teko:categories.read', 'teko:categories.delete', 'teko:dashboard.read'];

let bff: Harness;

beforeEach(async () => {
  bff = await startHarness({ RATE_LIMIT_READ_MAX: '3', RATE_LIMIT_MUTATION_MAX: '2' });
  bff.signIn(PERMISSIONS);
  bff.onCore(() => ok({}));
});
afterEach(() => bff.close());

async function statuses(times: number, request: () => Promise<Response>): Promise<number[]> {
  const result: number[] = [];
  for (let i = 0; i < times; i += 1) result.push((await request()).status);
  return result;
}

const read = () => bff.call(LIST);
const remove = () => bff.send('DELETE', LIST);

describe('cupo por ruta', () => {
  it('las búsquedas tienen un tope propio de 60 por minuto', async () => {
    // Arrange: cupo general holgado para que solo actúe el de la ruta.
    await bff.close();
    bff = await startHarness();
    bff.signIn(['teko:user.read']);
    bff.onCore(() => ok({}));
    const search = () => bff.call('/operations/v1/users?search=ana');
    const first = await statuses(60, search);

    // Act
    const res = await search();

    // Assert
    expect(first).not.toContain(429);
    expect(res.status).toBe(429);
    expect(Number(res.headers.get('retry-after'))).toBeGreaterThan(0);
    expect(await res.json()).toMatchObject({ code: 'TOO_MANY_REQUESTS' });
  });
});

describe('limitador del BFF', () => {
  it('al pasar el tope responde 429 problem+json con Retry-After y no llama al core', async () => {
    // Arrange
    await statuses(3, read);

    // Act
    const res = await read();

    // Assert
    expect(res.status).toBe(429);
    expect(res.headers.get('content-type')).toContain('application/problem+json');
    expect(Number(res.headers.get('retry-after'))).toBeGreaterThan(0);
    expect(await res.json()).toMatchObject({ status: 429, code: 'TOO_MANY_REQUESTS' });
    expect(bff.core).toHaveLength(3);
  });

  it('el cupo es de la sesión, sumando todas las rutas', async () => {
    // Arrange
    await statuses(2, read);
    await bff.call('/operations/v1/panel/counters');

    // Act
    const res = await bff.call('/operations/v1/panel/dashboard');

    // Assert
    expect(res.status).toBe(429);
  });

  it('lecturas y mutaciones tienen cupos separados', async () => {
    // Arrange
    await statuses(4, read);

    // Act
    const mutations = await statuses(3, remove);

    // Assert
    expect(mutations).toEqual([204, 204, 429]);
  });

  it('una sesión agotada no afecta a otra', async () => {
    // Arrange
    bff.signIn(PERMISSIONS, { sid: OTHER_SID });
    await statuses(4, read);

    // Act
    const res = await bff.call(LIST, {}, `tkb_sid=${OTHER_SID}`);

    // Assert
    expect(res.status).toBe(200);
  });

  it('sin sesión válida el cupo es por IP, aunque cambie la cookie', async () => {
    // Arrange
    let attempt = 0;
    const anonymous = () => {
      attempt += 1;
      return bff.call(LIST, {}, `tkb_sid=${SID.slice(0, -1)}${String(attempt)}`);
    };

    // Act
    const result = await statuses(4, anonymous);

    // Assert
    expect(result).toEqual([401, 401, 401, 429]);
  });

  it('health no se limita', async () => {
    expect(await statuses(5, () => bff.call('/core/v1/health', {}, ''))).not.toContain(429);
  });
});
