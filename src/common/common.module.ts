import { type DynamicModule, Global, Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { CsrfGuard, PermissionsGuard, SessionGuard } from '@konnectere/bff-kit';
import { AuditInterceptor } from './audit/audit.interceptor.js';
import { CoreClient } from './core-client/core-client.js';
import type { CoreConfig } from './core-client/core.config.js';
import { SessionTokenService } from './core-client/session-token.service.js';
import { CORE_CONFIG } from './core-client/tokens.js';
import { ProblemFilter } from './http/problem.filter.js';
import { createValidationPipe } from './http/validation.pipe.js';

/**
 * Lo transversal a todos los dominios. Los guards son globales y en este orden: toda ruta exige sesión salvo `@Public()`,
 * las mutaciones exigen CSRF y `@RequirePermissions` autoriza. Requiere `SessionModule` en la app.
 */
@Global()
@Module({})
export class CommonModule {
  static forRoot(config: CoreConfig): DynamicModule {
    return {
      module: CommonModule,
      providers: [
        { provide: CORE_CONFIG, useValue: config },
        SessionTokenService,
        CoreClient,
        { provide: APP_GUARD, useExisting: SessionGuard },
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
