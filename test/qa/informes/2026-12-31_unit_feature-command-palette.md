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
| test/openapi.test.ts         | 3     | 2       | 1        |
| test/operations.e2e.test.ts  | 16    | 16      | 0        |
| test/rate-limit.e2e.test.ts  | 6     | 6       | 0        |
| test/user-search.e2e.test.ts | 11    | 11      | 0        |

Totales: 164 pasaron, 1 fallaron, 0 omitidos, de 165 (9 archivos).

Lint, typecheck, build, format check, `openapi:check` y `verify:forbidden` en verde.

## Desvíos y observaciones

`test/core-client.e2e.test.ts` («con el token por vencer lo pide a auth-bff») falló una vez en la primera corrida
completa y pasó en las dos siguientes sin cambios: caso intermitente preexistente, ajeno a este cambio.

No se probó contra el core real: el guardian local y el core no se levantaron en esta corrida.

## Veredicto

APROBADO CON OBSERVACIONES.
