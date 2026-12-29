import { Controller, Get } from '@nestjs/common';
import { Public } from '@konnectere/bff-kit';
import { HEALTH_PATH } from './constants.js';

/** Única ruta pública del BFF (probes de k8s). Nada de negocio es `@Public`. */
@Controller(HEALTH_PATH)
export class HealthController {
  @Public()
  @Get()
  check(): { status: 'ok' } {
    return { status: 'ok' };
  }
}
