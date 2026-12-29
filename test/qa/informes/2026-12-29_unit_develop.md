# Informe de pruebas: teko-backoffice-core-bff

| Dato          | Valor                                                     |
| ------------- | --------------------------------------------------------- |
| Fecha         | 2026-12-29                                                |
| Rama / commit | develop / db6b03d                                         |
| Entorno       | Windows 11, local, Node 24.24.0, pnpm 12.29.0, sin Docker |
| Comando       | `vitest run --reporter=json`                              |
| Ejecutor      | agente implementador                                      |

## Unitarias

Totales: 9 pasaron, 0 fallaron, 0 omitidos, de 9.
Typecheck, format check y build en verde. Lint: 0 errores, 1 advertencia (código heredado del kit).

| Archivo                | Casos | Pasaron | Fallaron |
| ---------------------- | ----- | ------- | -------- |
| test/config.test.ts    | 3     | 3       | 0        |
| test/proxy.e2e.test.ts | 6     | 6       | 0        |

## Defectos

Ninguno abierto.

## Observaciones

- No se probó la imagen Docker (sin Docker disponible).

## Veredicto

APROBADO CON OBSERVACIONES: todo en verde en la última corrida; pendiente lo listado arriba.
