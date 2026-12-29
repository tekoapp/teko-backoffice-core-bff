import { Controller, Get, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '@konnectere/bff-kit';
import { Context, type RequestContext } from '../../common/http/request-context.js';
import { ApiProblems } from '../../common/openapi/responses.js';
import { PanelService } from '../../modules/operations/panel.service.js';
import { DashboardQueryDto, TrendsQueryDto } from './dto/panel.query.dto.js';
import {
  DashboardDto,
  PaymentsSummaryDto,
  PaymentsTrendsDto,
  QueueCountersDto,
} from './dto/panel.response.dto.js';

@ApiTags('panel')
@ApiCookieAuth()
@ApiProblems()
@Controller('panel')
export class PanelController {
  constructor(private readonly panel: PanelService) {}

  @Get('dashboard')
  @RequirePermissions('teko:dashboard.read')
  @ApiOkResponse({ type: DashboardDto })
  dashboard(
    @Context() context: RequestContext,
    @Query() query: DashboardQueryDto,
  ): Promise<DashboardDto> {
    return this.panel.dashboard(context, query.timeRange);
  }

  @Get('payments-summary')
  @RequirePermissions('teko:payments-audit.read')
  @ApiOkResponse({ type: PaymentsSummaryDto })
  paymentsSummary(@Context() context: RequestContext): Promise<PaymentsSummaryDto> {
    return this.panel.paymentsSummary(context);
  }

  @Get('payments-trends')
  @RequirePermissions('teko:payments-audit.read')
  @ApiOkResponse({ type: PaymentsTrendsDto })
  paymentsTrends(
    @Context() context: RequestContext,
    @Query() query: TrendsQueryDto,
  ): Promise<PaymentsTrendsDto> {
    return this.panel.paymentsTrends(context, query.days);
  }

  /** Sin permiso fijo: cada contador se filtra por el permiso de su cola. */
  @Get('counters')
  @ApiOkResponse({ type: QueueCountersDto })
  counters(@Context() context: RequestContext): Promise<QueueCountersDto> {
    return this.panel.counters(context);
  }
}
