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

## Segunda corrida: correcciones de revisión

Rama / commit: develop / af71b4f. Mismo entorno que la corrida anterior.

Cambio verificado: las librerías de konnectere pasan a `@konnectere/*` en npmjs y se ajusta la documentación.

install --frozen-lockfile desde limpio en verde; typecheck, format check y build en verde. `pnpm audit --prod`: sin vulnerabilidades conocidas.

Totales: 9 pasaron, 0 fallaron, de 9 (2 archivos). Lint: 0 errores, 1 advertencia.

Veredicto: APROBADO CON OBSERVACIONES. Siguen abiertas las observaciones de la primera corrida.

## Tercera corrida: segunda revisión

Rama / commit: develop / f368279. Windows 11, Node 24.24.0, pnpm 12.29.0, sin Docker.

Clon limpio con `--frozen-lockfile`: typecheck, lint (0 errores, 0 advertencias), format check, build, `verify:forbidden` y `pnpm audit` (nivel alto) en verde.

Totales: 9 pasaron, 0 fallaron, de 9 (2 archivos).

Cambio verificado: se elimina la advertencia de lint, se agregan commitlint y husky y se corrige la documentación.

Veredicto: APROBADO.

## Cuarta corrida: nombres en inglés

Rama / commit: develop / da041e4. Windows 11, Node 24.24.0, pnpm 12.29.0, sin Docker.

Cambio verificado: módulos, rutas, paquetes e identificadores pasan a inglés.

typecheck, lint (0 errores, 0 advertencias), format check, build y verify:forbidden en verde.

Totales: 9 pasaron, 0 fallaron, de 9 (2 archivos). En la primera ejecución en frío un caso excedió los 5 s de timeout; las dos siguientes pasaron completas.

Veredicto: APROBADO.
