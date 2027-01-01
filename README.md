# teko-backoffice-core-bff

BFF **compartido** por los micro frontends del backoffice de TekoApp. Usa la sesión que crea auth-bff (cookie `tkb_sid`,
Redis) y habla con el core (TekoApp-Backend, rutas `/admin/*`) con un token de guardian canjeado en nombre del usuario (ver "Identidad de servicio"). No tiene base de datos.

## API

Cada dominio se monta en `/api/<dominio>/v1` y publica su contrato en `openapi/<dominio>.openapi.json`, generado desde
los DTOs (`pnpm openapi`; el job `verify` falla si quedó desactualizado). `GET /api/core/v1/health` es la única ruta
pública.

| Dominio      | Rutas                                                                                                            | Permiso                                           |
| ------------ | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| `operations` | `GET panel/dashboard`                                                                                            | `teko:dashboard.read`                             |
| `operations` | `GET panel/payments-summary`, `GET panel/payments-trends`                                                        | `teko:payments-audit.read`                        |
| `operations` | `GET panel/counters`                                                                                             | sesión; cada contador exige el permiso de su cola |
| `operations` | `GET users?search=&size=` (búsqueda global por nombre o correo; `GET admin/users` del core)                      | `teko:user.read`                                  |
| `operations` | `GET professionals?search=&size=` (nombre, correo o documento; `GET admin/professionals` del core)               | `teko:professionals.read`                         |
| `operations` | `POST users/:referenceId/mfa/reset` (`{ reason }`; `POST admin/users/reference/:referenceId/mfa/reset` del core) | `teko:user-mfa.reset`                             |
| `finance`    | `GET refund-requests`, `GET refund-requests/:referenceId`, `POST …/approve`, `POST …/reject`                     | `teko:payments-refund.manage`                     |
| `finance`    | `GET payments/:referenceId`                                                                                      | `teko:payments-audit.read`                        |
| `catalogs`   | `GET categories`, `GET categories/:id`                                                                           | `teko:categories.read`                            |
| `catalogs`   | `POST categories`                                                                                                | `teko:categories.create`                          |
| `catalogs`   | `PATCH categories/:id`, `PATCH categories/:id/status` (`{status}`), `PATCH categories/:id/toggle-visibility`     | `teko:categories.update`                          |
| `catalogs`   | `DELETE categories/:id`                                                                                          | `teko:categories.delete`                          |

`platform:admin` alcanza para todo. El core vuelve a autorizar con el token.

### Contrato hacia los MFE

- Éxito: el dato sin sobre. Listados: `{ data, total, page, pageSize, totalPages }`.
- Query: `page` (desde 1), `size` (máximo 100) y, donde se declare, `sort=campo|-campo`. Un parámetro o campo no
  declarado responde 400. `categories` solo pagina (el core no ordena ni busca ese listado).
- Errores: `application/problem+json` con `{ type, title, status, detail, code, errors? }`.
  - `UNAUTHENTICATED` (sin sesión), `TOKEN_EXPIRED` o `INVALID_TOKEN` (401); `VALIDATION_ERROR` (400).
  - `TOO_MANY_REQUESTS` (429 del limitador del BFF, con `Retry-After`; el cupo es en memoria, por réplica).
  - 400, 403, 404, 409 y 422 del core conservan su mensaje; 429 conserva `Retry-After`.
  - Fallos del core: 502, 503 (`AUTH_PROVIDER_UNAVAILABLE`) o 504 (`UPSTREAM_TIMEOUT`), sin detalles.
  - Refresh de la sesión: 401 `UNAUTHENTICATED` si ya no hay sesión; 503 `IDP_UNAVAILABLE` si el proveedor de
    identidad no responde; `AUTH_REFRESH_FAILED` con 503 si auth-bff no responde y 502 en cualquier otro caso.
- Las mutaciones exigen `X-CSRF-Token` y quedan registradas (actor, acción, id y resultado, sin cuerpo).

## Identidad de servicio

Todo sale con la identidad de este BFF en guardian; no hay claves de servicio. Son clientes confidenciales, uno por destino:

| Cliente                             | Grant              | Audiencias                     | Scopes                     |
| ----------------------------------- | ------------------ | ------------------------------ | -------------------------- |
| `teko-backoffice-core-bff`          | token exchange     | `urn:tekoapp:admin`, el issuer | `openid profile email`     |
| `teko-backoffice-core-bff-internal` | client_credentials | `urn:teko-backoffice:auth-bff` | `auth-bff:session.refresh` |
| `teko-backoffice-core-bff-api`      | client_credentials | `urn:tekoapp:api`              | `tekoapp:ip.forward`       |

- **Hacia el core (`/admin/*`)**: token exchange (RFC 8693). El access token del usuario se canjea por uno que conserva
  `sub`, `tid`, `acr`, `sid` y sus permisos, y agrega `act.sub` = cliente del canje (también en `client_id`). El core
  nunca recibe el token original.
- El canje **no pide `audience`**: sale con las del cliente. El issuer tiene que estar entre ellas para que el core pueda
  leer correo y nombre del staff en `/userinfo`.
- **Hacia auth-bff**: `client_credentials`; el pedido lleva `sid` y el `userId` de la sesión. Este BFF no administra
  usuarios ni roles.

- **IP del navegador**: con el tercer cliente, cada llamada al core lleva `X-Teko-Client-Ip` y su token en
  `X-Teko-Client-Token` (`Authorization` sigue llevando el del usuario). Su `client_id` tiene que estar en
  `TRUSTED_CLIENT_IDS` del core, con `GUARDIAN_TENANT_ID`. Si el token no se consigue, la petición sigue sin la IP,
  se avisa en el log y no se reintenta por 30 s.

Los tokens se cachean en memoria con una sola renovación en vuelo (`createUpstreamAuth` de bff-kit). Si guardian no
responde: 503 `IDP_UNAVAILABLE`; si rechaza el canje o el cliente: 502 `AUTH_REFRESH_FAILED`.

## Estructura

```
src/
  common/             transversal, extraíble como @tekoapp/teko-backoffice-bff-common: cliente al core,
                      paginación, errores RFC 9457, guards, auditoría y decoradores OpenAPI
  api/<dominio>/      capa HTTP que ve el MFE: controllers, DTOs y permisos
  modules/<dominio>/  integración con el core: services, mappers y tipos
  domains.ts          dominios montados
openapi/              contrato publicado por dominio
```

Un dominio no importa de otro, solo de `common` (lo verifica `test/architecture.test.ts`). Para partirlo en un BFF por
MFE se mueven `api/<d>` y `modules/<d>` a un repo nuevo y se apunta `/api/<d>` a ese BFF; los MFE no cambian.

## Variables

`.env.template` tiene los valores de desarrollo. Propias de este BFF:

| Variable                     | Uso                                                                       | Sin definir                    |
| ---------------------------- | ------------------------------------------------------------------------- | ------------------------------ |
| `PROXY_UPSTREAM_URL`         | origen del core                                                           | no arranca                     |
| `PROXY_AUTH_BFF_URL`         | endpoint de auth-bff que entrega el token de la sesión                    | no arranca                     |
| `M2M_TOKEN_URL`              | endpoint de tokens de guardian                                            | no arranca                     |
| `M2M_CLIENT_ID`              | cliente de guardian del canje (`teko-backoffice-core-bff`)                | no arranca                     |
| `M2M_CLIENT_SECRET`          | su secreto (admite `_FILE` y `_PREVIOUS` para rotar)                      | no arranca                     |
| `AUTH_BFF_M2M_CLIENT_ID`     | cliente de la API interna (`…-core-bff-internal`)                         | no arranca                     |
| `AUTH_BFF_M2M_CLIENT_SECRET` | su secreto (admite `_FILE` y `_PREVIOUS`)                                 | no arranca                     |
| `M2M_AUDIENCE`               | dejar sin definir (ver "Identidad de servicio")                           | las del cliente                |
| `AUTH_BFF_M2M_AUDIENCE`      | audiencia de la API interna de auth-bff                                   | `urn:teko-backoffice:auth-bff` |
| `CORE_API_M2M_CLIENT_ID`     | cliente para reenviar la IP (`…-core-bff-api`)                            | no se reenvía la IP            |
| `CORE_API_M2M_CLIENT_SECRET` | su secreto (admite `_FILE` y `_PREVIOUS`)                                 | no se reenvía la IP            |
| `CORE_TIMEOUT_MS`            | tiempo máximo por llamada al core                                         | `10000`                        |
| `RATE_LIMIT_TTL_SECONDS`     | ventana del limitador del BFF                                             | `60`                           |
| `RATE_LIMIT_READ_MAX`        | lecturas por sesión (sin sesión, por IP) en la ventana                    | `300`                          |
| `RATE_LIMIT_MUTATION_MAX`    | mutaciones por sesión en la ventana                                       | `60`                           |
| `TRUST_PROXY`                | `false`, cantidad de saltos (`true` = 1) o lista de redes delante del BFF | `false`                        |

Además, por sesión y por minuto: agregados del panel (30), búsquedas de usuarios y profesionales (60) y decisiones de
reembolso (20). Se cuentan en Redis cuando hay `REDIS_URL`.

Cada ruta declara quién entra: `@RequirePermissions(...)`, `@AllowAnySession()` (solo `panel/counters`, que filtra cada
contador por permiso) o `@Public()` (solo health). Una ruta sin declaración responde 403.

## Puertos

| Pieza                       | Puerto |
| --------------------------- | ------ |
| core-bff                    | 3205   |
| auth-bff                    | 3201   |
| core (TekoApp-Backend e2e)  | 3100   |
| Redis (compose de auth-bff) | 56380  |

## Correr en local

Requiere Node 24 (`.nvmrc`), pnpm 12.29.0 y el Redis de auth-bff (`docker compose up -d` en ese repo).

```bash
pnpm install --frozen-lockfile
cp .env.template .env    # completar los dos clientes de guardian
pnpm build && pnpm start
```

Verificación: `pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build && pnpm openapi:check`.

## GitHub Actions

| Variable                                                                 | Apaga (con `false`)                                       | Sin definir              |
| ------------------------------------------------------------------------ | --------------------------------------------------------- | ------------------------ |
| `ACTIONS_ENABLED`                                                        | todos los jobs                                            | encendido                |
| `ACTIONS_ON_PRIVATE`                                                     | (con `true` permite correr si el repo es privado)         | en privado no corre nada |
| `SECURITY_SCAN_ENABLED`                                                  | gitleaks, Trivy, jscpd, CodeQL, dependency-review         | encendido                |
| `DOCKER_ENABLED`                                                         | build y escaneo de imagen (el release la publica en ghcr) | encendido                |
| `IMAGE_PUBLISH_ENABLED`                                                  | publicación de la imagen en ghcr desde el release         | encendido                |
| `RELEASE_ENABLED`                                                        | release (tag y GitHub Release)                            | encendido                |
| `SECURITY_CODEQL`, `SECURITY_DEPENDENCY_REVIEW`, `SECURITY_SARIF_UPLOAD` | con `true` los activa en privado                          | solo en público          |

Secreto opcional `GH_TOKEN`: sin él el release no commitea `CHANGELOG.md`/`package.json` (avisa y sigue).
No instala nada de GitHub Packages.

Con el plan Free de GitHub, las variables y los secretos de organización no llegan a repos privados. Al pasar este
repo a privado, para volver a encender el CI hay que cargar en el propio repo `ACTIONS_ON_PRIVATE=true` y `GH_TOKEN` si se usa (o
subir de plan). El apagado por defecto no depende de esa carga.
