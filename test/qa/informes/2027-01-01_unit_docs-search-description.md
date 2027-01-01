# Informe de pruebas: teko-backoffice-core-bff

| Dato          | Valor                                                  |
| ------------- | ------------------------------------------------------ |
| Fecha         | 2027-01-01                                             |
| Rama / commit | docs/search-description-professionals / 5686bd3 + diff |
| Entorno       | Windows 11, local, Node 22.16.0, sin Docker            |
| Comando       | `vitest run --maxWorkers=2`                            |
| Ejecutor      | ejecución local automatizada                           |

## Unitarias

Totales: 175 pasaron, 0 fallaron, 0 omitidos, de 175 (11 archivos).
Typecheck, lint, build, `openapi:check` y `verify:forbidden` en verde.

## Defectos

Ninguno.

## Observaciones

- La corrida local usa Node 22; el repo pide Node 24, que es el que usa CI.

## Veredicto

APROBADO.
