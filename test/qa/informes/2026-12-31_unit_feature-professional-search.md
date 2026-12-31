# Informe de pruebas: búsqueda de profesionales para el buscador global

| Dato          | Valor                                         |
| ------------- | --------------------------------------------- |
| Fecha         | 2026-12-31                                    |
| Rama / commit | feature/professional-search sobre 80b88a0     |
| Entorno       | Windows 11, local, Node 22.16.0, pnpm 12.29.0 |
| Comando       | `vitest run --maxWorkers=2`                   |
| Ejecutor      | ejecución local automatizada                  |

## Unitarias y de integración

172 pasaron, 0 fallaron, 0 omitidos (10 archivos). Casos nuevos en `test/professional-search.e2e.test.ts`: consulta
al core con el token canjeado, campos expuestos (sin documento ni teléfono), validación de la query, 401/403 y rechazo
del core.

Lint, typecheck, build, format check, `openapi:check` y `verify:forbidden` en verde.

## Desvíos y observaciones

Node local 22 (el repo pide 24): el CI valida con la versión exigida. No se probó contra el core real.

## Veredicto

APROBADO CON OBSERVACIONES.
