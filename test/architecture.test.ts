import { readdirSync, readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DOMAINS } from '../src/domains.js';

const IMPORT = /(?:from|import\s*\()\s*'(\.{1,2}\/[^']+)'/g;

interface Zone {
  layer: 'common' | 'api' | 'modules' | 'root';
  domain: string | undefined;
}

function zoneOf(path: string): Zone {
  const [layer, domain] = path.split('/');
  if (layer === 'common') return { layer, domain: undefined };
  if (layer === 'api' || layer === 'modules') return { layer, domain };
  return { layer: 'root', domain: undefined };
}

/** `common` no depende de nadie; un dominio solo de `common` y de sí mismo; `modules` nunca de `api`. */
function allowed(from: Zone, to: Zone): boolean {
  if (from.layer === 'root') return true;
  if (to.layer === 'common') return true;
  if (from.layer === 'common' || to.layer === 'root') return false;
  if (from.layer === 'modules' && to.layer === 'api') return false;
  return from.domain === to.domain;
}

function violations(file: string, source: string): string[] {
  return [...source.matchAll(IMPORT)]
    .map(([, specifier = '']) => posix.join(posix.dirname(file), specifier))
    .filter((target) => !allowed(zoneOf(file), zoneOf(target)))
    .map((target) => `${file} -> ${target}`);
}

const sources = readdirSync('src', { recursive: true, encoding: 'utf8' })
  .map((file) => file.replaceAll('\\', '/'))
  .filter((file) => file.endsWith('.ts'));

describe('aislamiento entre dominios', () => {
  it('ningún archivo importa de otro dominio ni invierte las capas', () => {
    const found = sources.flatMap((file) => violations(file, readFileSync(`src/${file}`, 'utf8')));

    expect(found).toEqual([]);
  });

  it.each([
    ['api/finance/x.ts', "from '../../modules/catalogs/a.js'"],
    ['modules/finance/x.ts', "from '../operations/a.js'"],
    ['modules/finance/x.ts', "from '../../api/finance/a.js'"],
    ['common/x.ts', "from '../modules/finance/a.js'"],
    ['api/finance/x.ts', "await import('../catalogs/a.js')"],
  ])('detecta que %s no puede usar %s', (file, source) => {
    expect(violations(file, source)).toHaveLength(1);
  });

  it('cada dominio tiene sus carpetas en api y modules, y está montado', () => {
    const names = DOMAINS.map(({ name }) => name).sort();

    expect(readdirSync('src/api').sort()).toEqual(names);
    expect(readdirSync('src/modules').sort()).toEqual(names);
  });
});
