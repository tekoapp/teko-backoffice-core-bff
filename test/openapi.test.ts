import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { writeOpenApi } from '../src/openapi.js';

interface Document {
  servers: Array<{ url: string }>;
  paths: Record<string, Record<string, unknown>>;
}

const committed = (name: string): Document =>
  JSON.parse(readFileSync(`openapi/${name}.openapi.json`, 'utf8')) as Document;

describe('contrato OpenAPI', () => {
  it('lo commiteado coincide con lo que genera el código', async () => {
    expect(await writeOpenApi(true)).toEqual([]);
  });

  it('en modo check señala lo desactualizado sin escribirlo y sin él lo escribe', async () => {
    // Arrange
    const directory = mkdtempSync(join(tmpdir(), 'openapi-'));

    // Act
    const checked = await writeOpenApi(true, directory);
    const written = await writeOpenApi(false, directory);
    const again = await writeOpenApi(true, directory);

    // Assert
    expect(checked).toHaveLength(3);
    expect(written).toHaveLength(3);
    expect(again).toEqual([]);
    rmSync(directory, { recursive: true });
  });

  it('publica paths relativos a la base del dominio', () => {
    const { servers, paths } = committed('catalogs');

    expect(servers).toEqual([{ url: '/api/catalogs/v1' }]);
    expect(Object.keys(paths).sort()).toEqual([
      '/categories',
      '/categories/{id}',
      '/categories/{id}/status',
      '/categories/{id}/toggle-visibility',
    ]);
  });
});
