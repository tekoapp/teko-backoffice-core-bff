# Informe de pruebas: teko-backoffice-core-bff

| Dato          | Valor                                         |
| ------------- | --------------------------------------------- |
| Fecha         | 2026-12-31                                    |
| Rama / commit | feat/bff-kit-2 / deca043                      |
| Entorno       | Windows 11, local, Node 22.16.0, pnpm 12.29.0 |
| Comando       | `vitest run --maxWorkers=2`                   |
| Ejecutor      | ejecución local automatizada                  |

## Resumen

Totales: 175 pasaron, 0 fallaron, 0 omitidos, de 175 (11 archivos).

BFF real contra core, auth-bff y guardian falsos. Cubre la tabla de rutas y su acceso declarado, la sesión sin permisos (solo contadores) y el cupo por ruta. Lint, typecheck, format check, build, OpenAPI al día y `verify:forbidden` en verde.

## Resultados por suite

| Archivo                              | Casos | Pasaron | Fallaron |
| ------------------------------------ | ----- | ------- | -------- |
| test/architecture.test.ts            | 7     | 7       | 0        |
| test/catalogs.e2e.test.ts            | 26    | 26      | 0        |
| test/config.test.ts                  | 28    | 28      | 0        |
| test/core-client.e2e.test.ts         | 50    | 50      | 0        |
| test/finance.e2e.test.ts             | 18    | 18      | 0        |
| test/openapi.test.ts                 | 3     | 3       | 0        |
| test/operations.e2e.test.ts          | 16    | 16      | 0        |
| test/professional-search.e2e.test.ts | 7     | 7       | 0        |
| test/rate-limit.e2e.test.ts          | 7     | 7       | 0        |
| test/route-declarations.e2e.test.ts  | 2     | 2       | 0        |
| test/user-search.e2e.test.ts         | 11    | 11      | 0        |

## Defectos

Ninguno abierto.

## Observaciones

- Sin Redis real: el cupo se prueba con el contador en memoria.

## Veredicto

APROBADO.
