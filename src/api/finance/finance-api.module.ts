import { Module } from '@nestjs/common';
import { FinanceModule } from '../../modules/finance/finance.module.js';
import { PaymentsController } from './payments.controller.js';
import { RefundRequestsController } from './refund-requests.controller.js';

@Module({ imports: [FinanceModule], controllers: [PaymentsController, RefundRequestsController] })
export class FinanceApiModule {}
