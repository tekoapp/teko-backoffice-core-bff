import { type DynamicModule, Module } from '@nestjs/common';
import { RouterModule } from '@nestjs/core';
import {
  type RedisLike,
  SessionModule,
  type SessionModuleOptions,
  sessionOptionsFromEnv,
  TelemetryModule,
} from '@konnectere/bff-kit';
import { CommonModule } from './common/common.module.js';
import { coreConfigFromEnv } from './common/core-client/core.config.js';
import { rateLimitFromEnv } from './common/rate-limit/rate-limit.config.js';
import { API_VERSION } from './constants.js';
import { DOMAINS } from './domains.js';
import { HealthController } from './health.controller.js';

export interface AppModuleOptions {
  /** Sesión (Redis o JWT); por defecto desde `SESSION_*`/`REDIS_URL`. */
  session?: SessionModuleOptions;
  /** Variables de entorno propias (host allinone); por defecto `process.env`. */
  env?: Record<string, string | undefined>;
  /** Cliente Redis compartido (host allinone); si falta se crea desde `REDIS_URL`. */
  redis?: RedisLike;
}

@Module({})
export class AppModule {
  static forRoot(options: AppModuleOptions = {}): DynamicModule {
    const env = options.env ?? process.env;
    const session = options.session ?? sessionOptionsFromEnv(env);
    return {
      module: AppModule,
      imports: [
        // OpenTelemetry: apagado salvo OTEL_ENABLED=true (ver docs/guide/observabilidad.md de platform).
        TelemetryModule.forRoot({ env, serviceName: 'teko-backoffice-core-bff' }),
        SessionModule.forRoot(options.redis ? { ...session, redis: options.redis } : session),
        CommonModule.forRoot(coreConfigFromEnv(env), rateLimitFromEnv(env)),
        ...DOMAINS.map((domain) => domain.module),
        RouterModule.register(
          DOMAINS.map(({ name, module }) => ({ path: `${name}/${API_VERSION}`, module })),
        ),
      ],
      controllers: [HealthController],
    };
  }
}
