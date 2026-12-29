import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '@konnectere/bff-kit';
import { Context, type RequestContext } from '../../common/http/request-context.js';
import { ApiProblems } from '../../common/openapi/responses.js';
import { PaymentsService } from '../../modules/finance/payments.service.js';
import { PaymentDto } from './dto/finance.response.dto.js';

@ApiTags('payments')
@ApiCookieAuth()
@ApiProblems()
@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Get(':referenceId')
  @RequirePermissions('teko:payments-audit.read')
  @ApiOkResponse({ type: PaymentDto })
  get(
    @Context() context: RequestContext,
    @Param('referenceId', ParseUUIDPipe) referenceId: string,
  ): Promise<PaymentDto> {
    return this.payments.get(context, referenceId);
  }
}
