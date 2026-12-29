# Contribuir

Gracias por aportar. Este proyecto es parte del ecosistema **TekoApp Backoffice**.

## Flujo de ramas (gitflow)

| Rama      | Rol            | Release (semantic-release) |
| --------- | -------------- | -------------------------- |
| `master`  | producción     | estable, dist-tag `latest` |
| `qa`      | pre-producción | prerelease `next`          |
| `develop` | integración    | prerelease `beta`          |

- `feature/*` y `bugfix/*` nacen de `develop` y vuelven a `develop` por PR.
- `release/*` nace de `develop`, se integra a `qa` y luego a `master`.
- `hotfix/*` nace de `master`, vuelve a `master` y se hace back-merge a `qa` y `develop`.
- Las promociones entre ramas largas se hacen con merge commit (no squash) para conservar el historial.

## Commits

[Conventional Commits](https://www.conventionalcommits.org/): `feat`, `fix`, `perf`, `refactor`, `docs`, `test`, `chore`, `ci`.
Un `!` o `BREAKING CHANGE:` en el pie sube la versión mayor. commitlint y husky validan el mensaje.

```
feat(crm): agregar filtro por estado en contactos
fix(auth): renovar sesión antes de expirar
```

## Correr en local

```bash
corepack enable    # Node 24 (.nvmrc); o instalar pnpm 12.29.0
pnpm install
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

## Antes de abrir el PR

- lint, typecheck, test y build en verde.
- Tests nuevos o actualizados para el cambio.
- Sin secretos ni credenciales en el código.
- Descripción del PR completa (usar la plantilla).
