import { Injectable } from '@nestjs/common';
import { CoreClient } from '../../common/core-client/core-client.js';
import type { RequestContext } from '../../common/http/request-context.js';
import { toPayment } from './finance.mapper.js';
import type { Payment } from './finance.types.js';

@Injectable()
export class PaymentsService {
  constructor(private readonly core: CoreClient) {}

  async get(context: RequestContext, referenceId: string): Promise<Payment> {
    const data = await this.core.request<Payment>(context, {
      path: `payments/${encodeURIComponent(referenceId)}`,
    });
    return toPayment(data);
  }
}
