## [1.0.0-beta.7](https://github.com/tekoapp/teko-backoffice-core-bff/compare/v1.0.0-beta.6...v1.0.0-beta.7) (2027-01-01)

### Bug Fixes

* **deps:** actualizar minimatch a una versión sin la alerta de Dependabot ([#14](https://github.com/tekoapp/teko-backoffice-core-bff/issues/14)) ([f39f1cf](https://github.com/tekoapp/teko-backoffice-core-bff/commit/f39f1cf1a6a83d81c6089fdd39f1f32cb89aa64b))

## [1.0.0-beta.6](https://github.com/tekoapp/teko-backoffice-core-bff/compare/v1.0.0-beta.5...v1.0.0-beta.6) (2027-01-01)

### Features

* **operations:** restablecer la verificación en dos pasos de un usuario ([#13](https://github.com/tekoapp/teko-backoffice-core-bff/issues/13)) ([3cef233](https://github.com/tekoapp/teko-backoffice-core-bff/commit/3cef233ba87c5165acd02176f2672c4acf894982))

## [1.0.0-beta.5](https://github.com/tekoapp/teko-backoffice-core-bff/compare/v1.0.0-beta.4...v1.0.0-beta.5) (2026-12-31)

### Features

* bff-kit 2.0 con acceso declarado por ruta y cupos en operaciones costosas ([#10](https://github.com/tekoapp/teko-backoffice-core-bff/issues/10)) ([db1e5bf](https://github.com/tekoapp/teko-backoffice-core-bff/commit/db1e5bf938afbbbe750800a64c6ecbd423e798ce))

## [1.0.0-beta.4](https://github.com/tekoapp/teko-backoffice-core-bff/compare/v1.0.0-beta.3...v1.0.0-beta.4) (2026-12-31)

### Features

* **operations:** búsqueda de profesionales para el buscador global ([#9](https://github.com/tekoapp/teko-backoffice-core-bff/issues/9)) ([24a1d12](https://github.com/tekoapp/teko-backoffice-core-bff/commit/24a1d1230f20b7cda665753563cda3ca76feafc9))

## [1.0.0-beta.3](https://github.com/tekoapp/teko-backoffice-core-bff/compare/v1.0.0-beta.2...v1.0.0-beta.3) (2026-12-31)

### Features

* **operations:** búsqueda de usuarios para el buscador global ([#8](https://github.com/tekoapp/teko-backoffice-core-bff/issues/8)) ([78770da](https://github.com/tekoapp/teko-backoffice-core-bff/commit/78770da6f485e917659b91b05983b396c357a1be))

## [1.0.0-beta.2](https://github.com/tekoapp/teko-backoffice-core-bff/compare/v1.0.0-beta.1...v1.0.0-beta.2) (2026-12-31)

### ⚠ BREAKING CHANGES

* **auth:** se eliminan BACKEND_BFF_FORWARD_KEY y X-Teko-Bff-Key; el reenvío usa CORE_API_M2M_CLIENT_ID/SECRET.

  * docs(qa): informe del reenvío de la IP del navegador
* **auth:** se eliminan PROXY_AUTH_BFF_API_KEY y el reenvío del token de sesión; son obligatorias M2M_TOKEN_URL, M2M_CLIENT_ID/SECRET y AUTH_BFF_M2M_CLIENT_ID/SECRET.

  * docs: documentar el canje y los clientes de guardian de core-bff

  * docs(qa): informe de pruebas de las identidades M2M con guardian

  * feat(m2m)!: reenviar la IP del navegador con un token de guardian

  Tercer cliente (client_credentials, urn:tekoapp:api, tekoapp:ip.forward); el token viaja en X-Teko-Client-Token. Sin token la petición sigue sin la IP.

### Features

* **auth:** clientes de máquina de guardian hacia el backend y auth-bff ([#6](https://github.com/tekoapp/teko-backoffice-core-bff/issues/6)) ([fc41cde](https://github.com/tekoapp/teko-backoffice-core-bff/commit/fc41cdecd347b5ae03f67e1c9f4263994ada9e20))

# Changelog

Las versiones y notas las genera semantic-release.
