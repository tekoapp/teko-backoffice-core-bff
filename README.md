# teko-backoffice-core-bff

BFF **compartido** por los micro frontends del backoffice de TekoApp. Usa la sesión que crea auth-bff (cookie `tkb_sid`,
Redis) y habla con el core (TekoApp-Backend, rutas `/admin/*`) con el access token de guardian. No tiene base de datos.

Hoy es la base de configuración: expone `GET /api/core/v1/health` y una allowlist de proxy vacía. No hay lógica de negocio.

## Estructura prevista

```
src/
  common/          transversal, extraíble como @tekoapp/teko-backoffice-bff-common: cliente al core,
                   adaptadores (sobre, paginación, query), errores RFC 9457, guard de permiso, auditoría
  api/<dominio>/   capa HTTP que ve el MFE: controllers, DTOs y permisos
  modules/<dominio>/  integración con el core: services, mappers y tipos
openapi/<dominio>.openapi.json   contrato publicado por dominio
```

Dominio = grupo consumidor (`operacion`, `finanzas`, `catalogos`), cada uno montado en `/api/<dominio>/v1/*`. Un dominio
no importa de otro, solo de `common`. Para partirlo en un BFF por MFE se mueven `api/<d>` y `modules/<d>` a un repo nuevo
y se apunta `/api/<d>` a ese BFF; los MFE no cambian.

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
cp .env.template .env    # completar PROXY_AUTH_BFF_API_KEY
pnpm build && pnpm start
```

Verificación: `pnpm typecheck && pnpm lint && pnpm format:check && pnpm test && pnpm build`.

## GitHub Actions

| Variable                                                                 | Apaga (con `false`)                               | Sin definir              |
| ------------------------------------------------------------------------ | ------------------------------------------------- | ------------------------ |
| `ACTIONS_ENABLED`                                                        | todos los jobs                                    | encendido                |
| `ACTIONS_ON_PRIVATE`                                                     | (con `true` permite correr si el repo es privado) | en privado no corre nada |
| `SECURITY_SCAN_ENABLED`                                                  | gitleaks, Trivy, jscpd, CodeQL, dependency-review | encendido                |
| `DOCKER_ENABLED`                                                         | build y escaneo de imagen (no se publica)         | encendido                |
| `RELEASE_ENABLED`                                                        | release (tag y GitHub Release)                    | encendido                |
| `SECURITY_CODEQL`, `SECURITY_DEPENDENCY_REVIEW`, `SECURITY_SARIF_UPLOAD` | con `true` los activa en privado                  | solo en público          |

Secreto opcional `GH_TOKEN`: sin él el release no commitea `CHANGELOG.md`/`package.json` (avisa y sigue).
No instala nada de GitHub Packages.

Con el plan Free de GitHub, las variables y los secretos de organización no llegan a repos privados. Al pasar este
repo a privado, para volver a encender el CI hay que cargar en el propio repo `ACTIONS_ON_PRIVATE=true` y `GH_TOKEN` si se usa (o
subir de plan). El apagado por defecto no depende de esa carga.
