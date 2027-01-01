# Informe de pruebas: restablecer la verificación en dos pasos

| Dato          | Valor                                |
| ------------- | ------------------------------------ |
| Fecha         | 2027-01-01                           |
| Rama / commit | feature/user-mfa-reset sobre 4b33b8c |
| Entorno       | Windows 11, local, Node 22.16.0      |
| Comando       | `vitest run --maxWorkers=2`          |
| Ejecutor      | ejecución local automatizada         |

## Integración (BFF real contra core y guardian falsos)

181 pasaron, 0 fallaron, 0 omitidos (12 archivos). Casos nuevos (`test/user-mfa.e2e.test.ts`): reenvío del motivo y 204,
cuerpo inválido sin llamar al core, 403 sin `teko:user-mfa.reset` y propagación del rechazo del core.

Lint, typecheck, build y OpenAPI al día.

## Desvíos y observaciones

Node local 22 (el repo pide 24). No se probó contra el core real.

## Veredicto

APROBADO CON OBSERVACIONES.
