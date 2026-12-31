# Informe de pruebas: teko-backoffice-core-bff

| Dato          | Valor                                                         |
| ------------- | ------------------------------------------------------------- |
| Fecha         | 2026-12-31                                                    |
| Rama / commit | feat/m2m-guardian / 920bef5                                   |
| Entorno       | Windows 11, local, Node 22.16.0, pnpm 12.29.0, Docker 29.10.1 |
| Comando       | `vitest run --maxWorkers=2`                                   |
| Ejecutor      | ejecución local automatizada                                  |

## Unitarias y de integración

BFF real contra un core, un auth-bff y un endpoint de tokens de guardian falsos, con el store de sesión en memoria.
Los casos nuevos se escribieron primero y fallaron antes de implementar.

Totales: 148 pasaron, 0 fallaron, 0 omitidos, de 148 (8 archivos).

| Archivo                      | Casos | Pasaron | Fallaron |
| ---------------------------- | ----- | ------- | -------- |
| test/architecture.test.ts    | 7     | 7       | 0        |
| test/catalogs.e2e.test.ts    | 26    | 26      | 0        |
| test/config.test.ts          | 25    | 25      | 0        |
| test/core-client.e2e.test.ts | 47    | 47      | 0        |
| test/finance.e2e.test.ts     | 18    | 18      | 0        |
| test/openapi.test.ts         | 3     | 3       | 0        |
| test/operations.e2e.test.ts  | 16    | 16      | 0        |
| test/rate-limit.e2e.test.ts  | 6     | 6       | 0        |

Lint sin errores ni advertencias, typecheck, format check, build, `openapi:check` y `verify:forbidden` en verde.

## Defectos

Ninguno abierto. El real contra guardian está en el informe e2e del shell.

## Observaciones

- El engine del repo pide Node 24; esta corrida usó Node 22.

## Veredicto

APROBADO.
