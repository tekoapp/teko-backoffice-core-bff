import { Injectable } from '@nestjs/common';
import { CoreClient } from '../../common/core-client/core-client.js';
import type { RequestContext } from '../../common/http/request-context.js';

@Injectable()
export class UserMfaService {
  constructor(private readonly core: CoreClient) {}

  /** El core da de baja la verificación en dos pasos, cierra las sesiones y avisa por correo. */
  async reset(context: RequestContext, referenceId: string, reason: string): Promise<void> {
    await this.core.request(context, {
      method: 'POST',
      path: `users/reference/${encodeURIComponent(referenceId)}/mfa/reset`,
      body: { reason },
    });
  }
}
