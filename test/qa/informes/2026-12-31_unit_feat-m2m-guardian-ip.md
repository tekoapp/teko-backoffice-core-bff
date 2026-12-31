# Informe de pruebas: reenvío de la IP con token de guardian

| Dato          | Valor                                         |
| ------------- | --------------------------------------------- |
| Fecha         | 2026-12-31                                    |
| Rama / commit | feat/m2m-guardian / 6246d46                   |
| Entorno       | Windows 11, local, Node 22.16.0, pnpm 12.29.0 |
| Comando       | `vitest run --maxWorkers=2`                   |
| Ejecutor      | ejecución local automatizada                  |

## Unitarias y de integración

Casos nuevos escritos primero (6 en rojo): envío de `X-Teko-Client-Token`, caché y una sola renovación, fallo del
endpoint de tokens (la petición sigue sin IP, avisa y no reintenta enseguida) y configuración a medias.

Totales: 154 pasaron, 0 fallaron, 0 omitidos, de 154 (8 archivos).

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

Lint, typecheck, build, format check, `openapi:check` y `verify:forbidden` en verde.

## Defectos

Cierra DEF-BO-006 (informe e2e del shell). La comprobación real está en el informe e2e del shell.

## Veredicto

APROBADO.
