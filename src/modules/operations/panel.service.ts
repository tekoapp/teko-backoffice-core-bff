import { HttpException, Injectable, Logger } from '@nestjs/common';
import { hasPermission } from '@konnectere/contracts';
import { CoreClient } from '../../common/core-client/core-client.js';
import { SessionRefreshError } from '../../common/core-client/session-token.service.js';
import type { RequestContext } from '../../common/http/request-context.js';
import { pick } from '../../common/mapping/pick.js';
import type { Dashboard, PaymentsSummary, PaymentsTrends, QueueCounters } from './panel.types.js';
import { QUEUE_SOURCES } from './queue-sources.js';

const isSessionFailure = (error: unknown): boolean =>
  error instanceof SessionRefreshError ||
  (error instanceof HttpException && error.getStatus() === 401);

@Injectable()
export class PanelService {
  private readonly logger = new Logger(PanelService.name);

  constructor(private readonly core: CoreClient) {}

  async dashboard(context: RequestContext, timeRange: string | undefined): Promise<Dashboard> {
    const data = await this.core.request<Dashboard>(context, {
      path: 'analytics/dashboard',
      query: { timeRange },
    });
    // El core repite un `success` dentro de `data`; se descarta.
    return pick(data, ['users', 'professionals', 'services', 'revenue', 'ratings', 'period']);
  }

  async paymentsSummary(context: RequestContext): Promise<PaymentsSummary> {
    const data = await this.core.request<PaymentsSummary>(context, { path: 'payments/summary' });
    return pick(data, [
      'totalPayments',
      'successfulPayments',
      'failedPayments',
      'pendingPayments',
      'totalAmount',
      'successRate',
      'averageAmount',
    ]);
  }

  async paymentsTrends(context: RequestContext, days: number): Promise<PaymentsTrends> {
    const data = await this.core.request<PaymentsTrends>(context, {
      path: 'payments/trends',
      query: { days },
    });
    return pick(data, ['trends', 'days']);
  }

  /** Consulta en paralelo las colas permitidas. Una cola caída se omite; un fallo de sesión o de refresh no. */
  async counters(context: RequestContext): Promise<QueueCounters> {
    const allowed = QUEUE_SOURCES.filter(({ permission }) =>
      hasPermission(context.session.permissions, [permission], 'any'),
    );
    const results = await Promise.allSettled(
      allowed.map(async ({ request, total }) => total(await this.core.request(context, request))),
    );
    const counters: QueueCounters = {};
    for (const [index, result] of results.entries()) {
      const counter = allowed[index]?.counter;
      if (!counter) continue;
      if (result.status === 'fulfilled') {
        counters[counter] = result.value;
      } else if (isSessionFailure(result.reason)) {
        throw result.reason;
      } else {
        this.logger.warn(`contador ${counter} no disponible`);
      }
    }
    return counters;
  }
}
