import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '@konnectere/bff-kit';
import { Context, type RequestContext } from '../../common/http/request-context.js';
import { LimitDecisions } from '../../common/rate-limit/route-limits.js';
import { ApiProblems } from '../../common/openapi/responses.js';
import { RefundRequestsService } from '../../modules/finance/refund-requests.service.js';
import { RefundRequestDto, RefundRequestPageDto } from './dto/finance.response.dto.js';
import {
  DecideRefundRequestDto,
  RefundRequestsQueryDto,
} from './dto/refund-requests.request.dto.js';

@ApiTags('refund-requests')
@ApiCookieAuth()
@ApiProblems()
@Controller('refund-requests')
@RequirePermissions('teko:payments-refund.manage')
export class RefundRequestsController {
  constructor(private readonly refundRequests: RefundRequestsService) {}

  @Get()
  @ApiOkResponse({ type: RefundRequestPageDto })
  list(
    @Context() context: RequestContext,
    @Query() query: RefundRequestsQueryDto,
  ): Promise<RefundRequestPageDto> {
    return this.refundRequests.list(context, query);
  }

  @Get(':referenceId')
  @ApiOkResponse({ type: RefundRequestDto })
  get(
    @Context() context: RequestContext,
    @Param('referenceId', ParseUUIDPipe) referenceId: string,
  ): Promise<RefundRequestDto> {
    return this.refundRequests.get(context, referenceId);
  }

  @Post(':referenceId/approve')
  @LimitDecisions()
  @HttpCode(200)
  @ApiOkResponse({ type: RefundRequestDto })
  approve(
    @Context() context: RequestContext,
    @Param('referenceId', ParseUUIDPipe) referenceId: string,
    @Body() body: DecideRefundRequestDto,
  ): Promise<RefundRequestDto> {
    return this.refundRequests.decide(context, referenceId, 'approve', body.decisionReason);
  }

  @Post(':referenceId/reject')
  @LimitDecisions()
  @HttpCode(200)
  @ApiOkResponse({ type: RefundRequestDto })
  reject(
    @Context() context: RequestContext,
    @Param('referenceId', ParseUUIDPipe) referenceId: string,
    @Body() body: DecideRefundRequestDto,
  ): Promise<RefundRequestDto> {
    return this.refundRequests.decide(context, referenceId, 'reject', body.decisionReason);
  }
}
