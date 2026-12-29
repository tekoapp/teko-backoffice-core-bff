import { Injectable } from '@nestjs/common';
import { CoreClient } from '../../common/core-client/core-client.js';
import type { RequestContext } from '../../common/http/request-context.js';
import { type CorePage, type Page, toOrderBy, toPage } from '../../common/pagination/page.js';
import { toRefundRequest } from './finance.mapper.js';
import type { RefundRequest, RefundRequestFilters } from './finance.types.js';

export type Decision = 'approve' | 'reject';

const PATH = 'refund-requests';

@Injectable()
export class RefundRequestsService {
  constructor(private readonly core: CoreClient) {}

  async list(context: RequestContext, filters: RefundRequestFilters): Promise<Page<RefundRequest>> {
    const data = await this.core.request<CorePage<RefundRequest>>(context, {
      path: PATH,
      query: {
        status: filters.status,
        paymentReferenceId: filters.paymentReferenceId,
        startDate: filters.from,
        endDate: filters.to,
        page: filters.page,
        pageSize: filters.size,
        orderBy: toOrderBy(filters.sort),
      },
    });
    return toPage(data, toRefundRequest);
  }

  async get(context: RequestContext, referenceId: string): Promise<RefundRequest> {
    const data = await this.core.request<RefundRequest>(context, {
      path: `${PATH}/${encodeURIComponent(referenceId)}`,
    });
    return toRefundRequest(data);
  }

  async decide(
    context: RequestContext,
    referenceId: string,
    decision: Decision,
    decisionReason: string,
  ): Promise<RefundRequest> {
    const data = await this.core.request<RefundRequest>(context, {
      method: 'POST',
      path: `${PATH}/${encodeURIComponent(referenceId)}/${decision}`,
      body: { decisionReason },
    });
    return toRefundRequest(data);
  }
}
