import type { Permission } from '@konnectere/contracts';
import type { CoreRequest } from '../../common/core-client/core-client.js';
import type { CorePage } from '../../common/pagination/page.js';
import type { QueueCounters } from './panel.types.js';

export interface QueueSource {
  counter: keyof QueueCounters;
  permission: Permission;
  request: CoreRequest;
  total(data: unknown): number;
}

const pagedTotal = (data: unknown): number => (data as CorePage<unknown>).pagination.total;
const length = (data: unknown): number => (data as unknown[]).length;

const paged = (path: string, status: string): CoreRequest => ({
  path,
  query: { status, pageSize: 1 },
});

export const QUEUE_SOURCES: readonly QueueSource[] = [
  {
    counter: 'refundRequestsPending',
    permission: 'teko:payments-refund.manage',
    request: paged('refund-requests', 'PENDING'),
    total: pagedTotal,
  },
  {
    counter: 'disputesOpen',
    permission: 'teko:disputes-adjudication.manage',
    request: paged('disputes', 'OPEN'),
    total: pagedTotal,
  },
  {
    counter: 'manualRefundsPending',
    permission: 'teko:payments-audit.read',
    // El core no pagina esta cola: el contador es el largo del array.
    request: { path: 'payments/refunds/pending-manual' },
    total: length,
  },
  {
    counter: 'documentsPending',
    permission: 'teko:professional-documents-review.manage',
    request: paged('professional-documents', 'PENDING'),
    total: pagedTotal,
  },
  {
    counter: 'portfolioPending',
    permission: 'teko:professional-portfolio-review.manage',
    request: paged('professional-portfolio', 'PENDING'),
    total: pagedTotal,
  },
];
