import { type DynamicModule, Global, Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { CsrfGuard, PermissionsGuard } from '@konnectere/bff-kit';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuditInterceptor } from './audit/audit.interceptor.js';
import { ClientIpForwarder } from './core-client/client-ip-forwarder.js';
import { CoreClient } from './core-client/core-client.js';
import type { CoreConfig } from './core-client/core.config.js';
import { SessionTokenService } from './core-client/session-token.service.js';
import { CORE_CONFIG } from './core-client/tokens.js';
import { ProblemFilter } from './http/problem.filter.js';
import { createValidationPipe } from './http/validation.pipe.js';
import type { RateLimitConfig } from './rate-limit/rate-limit.config.js';
import {
  RequestThrottlerGuard,
  SessionRateLimitGuard,
  throttlerOptions,
} from './rate-limit/rate-limit.guard.js';

/**
 * Lo transversal a todos los dominios. Los guards son globales y en este orden: toda ruta exige sesión salvo `@Public()`
 * (y descuenta cupo), las mutaciones exigen CSRF y `@RequirePermissions` autoriza. Requiere `SessionModule` en la app.
 */
@Global()
@Module({})
export class CommonModule {
  static forRoot(config: CoreConfig, rateLimit: RateLimitConfig): DynamicModule {
    return {
      module: CommonModule,
      imports: [ThrottlerModule.forRoot(throttlerOptions(rateLimit))],
      providers: [
        { provide: CORE_CONFIG, useValue: config },
        SessionTokenService,
        ClientIpForwarder,
        CoreClient,
        RequestThrottlerGuard,
        { provide: APP_GUARD, useClass: SessionRateLimitGuard },
        { provide: APP_GUARD, useExisting: CsrfGuard },
        { provide: APP_GUARD, useExisting: PermissionsGuard },
        { provide: APP_INTERCEPTOR, useClass: AuditInterceptor },
        { provide: APP_PIPE, useFactory: createValidationPipe },
        { provide: APP_FILTER, useClass: ProblemFilter },
      ],
      exports: [CoreClient],
    };
  }
}
