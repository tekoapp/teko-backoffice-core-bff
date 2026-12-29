import type { LoggerService } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { RequestIdMiddleware } from '@konnectere/bff-kit';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { AppModule, type AppModuleOptions } from './app.module.js';
import { loadConfig } from './config.js';
import { GLOBAL_PREFIX } from './constants.js';

export { AppModule, type AppModuleOptions } from './app.module.js';
export { GLOBAL_PREFIX } from './constants.js';

export interface CreateAppOptions extends AppModuleOptions {
  /** Prefijo global; los dominios se montan en `/<prefix>/<dominio>/v1`. */
  prefix?: string;
  /** Silencia el logger de Nest (tests). */
  quiet?: boolean;
  /** Logger del host (allinone); por defecto el de Nest. */
  logger?: LoggerService;
  /** Adaptador HTTP; hoy solo `express`. */
  adapter?: 'express';
}

/**
 * Crea la aplicación sin escuchar un puerto. Opciones como las de los demás BFF: `env` (entorno aislado), `prefix`,
 * `redis` (cliente compartido), `logger` y `adapter`. Es el punto de entrada de `main.ts` y también del host `allinone`
 * (varios BFF en un proceso) y de los tests e2e.
 */
export async function createApp(options: CreateAppOptions = {}): Promise<NestExpressApplication> {
  const { quiet, logger, adapter = 'express', prefix = GLOBAL_PREFIX, ...moduleOptions } = options;
  if (adapter !== 'express') throw new Error(`Adaptador no soportado: ${String(adapter)}`);
  const nestLogger = quiet ? false : logger;
  const app = await NestFactory.create<NestExpressApplication>(AppModule.forRoot(moduleOptions), {
    ...(nestLogger === undefined ? {} : { logger: nestLogger }),
    abortOnError: false,
  });
  app.disable('x-powered-by');
  const { trustProxy } = loadConfig(moduleOptions.env);
  if (trustProxy !== false) app.set('trust proxy', trustProxy);
  const requestId = new RequestIdMiddleware();
  app.use((request: Request, response: Response, next: NextFunction) => {
    response.setHeader('Cache-Control', 'no-store');
    requestId.use(request as never, response, next);
  });
  app.use(helmet());
  app.setGlobalPrefix(prefix);
  app.enableShutdownHooks();
  await app.init();
  return app;
}
