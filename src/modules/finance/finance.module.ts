import { Module } from '@nestjs/common';
import { PaymentsService } from './payments.service.js';
import { RefundRequestsService } from './refund-requests.service.js';

@Module({
  providers: [PaymentsService, RefundRequestsService],
  exports: [PaymentsService, RefundRequestsService],
})
export class FinanceModule {}
