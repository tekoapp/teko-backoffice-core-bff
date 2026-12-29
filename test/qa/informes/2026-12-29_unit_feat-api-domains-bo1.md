# Informe de pruebas: teko-backoffice-core-bff

| Dato          | Valor                                                     |
| ------------- | --------------------------------------------------------- |
| Fecha         | 2026-12-29                                                |
| Rama / commit | feat/api-domains-bo1 / 35a24b2                            |
| Entorno       | Windows 11, local, Node 24.24.0, pnpm 12.29.0, sin Docker |
| Comando       | `vitest run --maxWorkers=2`                               |
| Ejecutor      | agente implementador                                      |

## Unitarias y de integración

BFF real contra un core y un auth-bff falsos, con el store de sesión en memoria.

Totales: 106 pasaron, 0 fallaron, 0 omitidos, de 106.

| Archivo                      | Casos | Pasaron | Fallaron |
| ---------------------------- | ----- | ------- | -------- |
| test/architecture.test.ts    | 7     | 7       | 0        |
| test/catalogs.e2e.test.ts    | 26    | 26      | 0        |
| test/config.test.ts          | 15    | 15      | 0        |
| test/core-client.e2e.test.ts | 25    | 25      | 0        |
| test/finance.e2e.test.ts     | 18    | 18      | 0        |
| test/openapi.test.ts         | 3     | 3       | 0        |
| test/operations.e2e.test.ts  | 12    | 12      | 0        |

Desde `node_modules` borrado: `install --frozen-lockfile`, typecheck, lint (0 errores, 0 advertencias), format check,
build, `openapi:check`, `verify:forbidden` en verde. `pnpm audit` (nivel alto) sin vulnerabilidades conocidas y jscpd sin
clones.

## Defectos

Ninguno abierto.

## Observaciones

- No se probó contra el core, auth-bff ni guardian reales: queda para el e2e cruzado de la ola.
- No se probó la imagen Docker (sin Docker disponible).
- El limitador de peticiones propio de la allowlist anterior ya no existe; limita el core por la IP reenviada.

## Veredicto

APROBADO CON OBSERVACIONES: todo en verde en la última corrida; pendiente lo listado arriba.

## Segunda corrida: limitador propio y errores del refresh de sesión

Mismo entorno. Tests escritos primero (15 en rojo antes de implementar).

Totales: 126 pasaron, 0 fallaron, de 126 (8 archivos). typecheck, lint (0 errores, 0 advertencias), format check, build,
openapi:check, verify:forbidden, audit (nivel alto) y jscpd en verde.

La observación sobre el limitador de la primera corrida queda cerrada: el BFF limita por sesión (o por IP sin sesión),
en memoria de cada réplica.

Veredicto: APROBADO CON OBSERVACIONES: sigue pendiente la prueba contra los servicios reales.

## Tercera corrida: codes de auth-bff

Mismo entorno. Tests escritos primero (11 en rojo antes de implementar). El BFF decide por el `code` de auth-bff y los
contadores propagan los fallos de refresh.

Totales: 132 pasaron, 0 fallaron, de 132 (8 archivos). typecheck, lint (0 errores, 0 advertencias), format check, build,
openapi:check y verify:forbidden en verde.

Veredicto: APROBADO CON OBSERVACIONES: sigue pendiente la prueba contra los servicios reales.
