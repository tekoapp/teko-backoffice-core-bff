# Informe de pruebas: búsqueda de usuarios para el buscador global

| Dato          | Valor                                         |
| ------------- | --------------------------------------------- |
| Fecha         | 2026-12-31                                    |
| Rama / commit | feature/command-palette sobre be7a535         |
| Entorno       | Windows 11, local, Node 22.16.0, pnpm 12.29.0 |
| Comando       | `vitest run --maxWorkers=2`                   |
| Ejecutor      | ejecución local automatizada                  |

## Unitarias y de integración

Casos nuevos en `test/user-search.e2e.test.ts`: nombre y correo sin duplicados, un solo campo según el término,
tope de resultados, validación de la query, 401/403 y rechazo del core. No salen documento ni teléfono.

| Archivo                      | Casos | Pasaron | Fallaron |
| ---------------------------- | ----- | ------- | -------- |
| test/architecture.test.ts    | 7     | 7       | 0        |
| test/catalogs.e2e.test.ts    | 26    | 26      | 0        |
| test/config.test.ts          | 28    | 28      | 0        |
| test/core-client.e2e.test.ts | 50    | 50      | 0        |
| test/finance.e2e.test.ts     | 18    | 18      | 0        |
| test/openapi.test.ts         | 3     | 3       | 0        |
| test/operations.e2e.test.ts  | 16    | 16      | 0        |
| test/rate-limit.e2e.test.ts  | 6     | 6       | 0        |
| test/user-search.e2e.test.ts | 11    | 11      | 0        |

Totales: 165 pasaron, 0 fallaron, 0 omitidos, de 165 (9 archivos).

Lint, typecheck, build, format check, `openapi:check` y `verify:forbidden` en verde.

## Desvíos y observaciones

Con la máquina cargada (otros procesos en paralelo) hubo dos fallos intermitentes, en casos preexistentes y distintos:
el de renovación del token de `test/core-client.e2e.test.ts` y un timeout de 5 s en `test/openapi.test.ts`. La tabla es
de la corrida posterior, sin carga concurrente.

No se probó contra el core real: el guardian local y el core no se levantaron en esta corrida.

## Veredicto

APROBADO CON OBSERVACIONES.
