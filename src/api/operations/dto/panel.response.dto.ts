import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type {
  Dashboard,
  PaymentsSummary,
  PaymentsTrends,
  QueueCounters,
} from '../../../modules/operations/panel.types.js';

export class UserStatsDto {
  @ApiProperty() total!: number;
  @ApiProperty() new!: number;
  @ApiProperty() active!: number;
  @ApiProperty() growth!: number;
}

export class ProfessionalStatsDto {
  @ApiProperty() total!: number;
  @ApiProperty() new!: number;
  @ApiProperty() verified!: number;
  @ApiProperty() growth!: number;
}

export class ServiceStatsDto {
  @ApiProperty() total!: number;
  @ApiProperty() active!: number;
  @ApiProperty() completed!: number;
  @ApiProperty() pending!: number;
  @ApiProperty() growth!: number;
}

export class RevenueStatsDto {
  @ApiProperty() total!: number;
  @ApiProperty() period!: number;
  @ApiProperty() average!: number;
  @ApiProperty() growth!: number;
}

export class RatingStatsDto {
  @ApiProperty() average!: number;
  @ApiProperty() total!: number;
  @ApiProperty() period!: number;
  @ApiProperty({ type: 'object', additionalProperties: { type: 'number' } })
  distribution!: Record<string, number>;
}

export class DateRangeDto {
  @ApiProperty({ format: 'date-time' }) startDate!: string;
  @ApiProperty({ format: 'date-time' }) endDate!: string;
}

export class DashboardDto implements Dashboard {
  @ApiProperty({ type: UserStatsDto }) users!: UserStatsDto;
  @ApiProperty({ type: ProfessionalStatsDto }) professionals!: ProfessionalStatsDto;
  @ApiProperty({ type: ServiceStatsDto }) services!: ServiceStatsDto;
  @ApiProperty({ type: RevenueStatsDto }) revenue!: RevenueStatsDto;
  @ApiProperty({ type: RatingStatsDto }) ratings!: RatingStatsDto;
  @ApiProperty({ type: DateRangeDto }) period!: DateRangeDto;
}

export class PaymentsSummaryDto implements PaymentsSummary {
  @ApiProperty() totalPayments!: number;
  @ApiProperty() successfulPayments!: number;
  @ApiProperty() failedPayments!: number;
  @ApiProperty() pendingPayments!: number;
  @ApiProperty() totalAmount!: number;
  @ApiProperty() successRate!: number;
  @ApiProperty() averageAmount!: number;
}

export class PaymentTrendDto {
  @ApiProperty() date!: string;
  @ApiProperty() count!: number;
  @ApiProperty() amount!: number;
}

export class PaymentsTrendsDto implements PaymentsTrends {
  @ApiProperty({ type: [PaymentTrendDto] }) trends!: PaymentTrendDto[];
  @ApiProperty() days!: number;
}

export class QueueCountersDto implements QueueCounters {
  @ApiPropertyOptional({ type: 'integer' }) refundRequestsPending?: number;
  @ApiPropertyOptional({ type: 'integer' }) disputesOpen?: number;
  @ApiPropertyOptional({ type: 'integer' }) manualRefundsPending?: number;
  @ApiPropertyOptional({ type: 'integer' }) documentsPending?: number;
  @ApiPropertyOptional({ type: 'integer' }) portfolioPending?: number;
}
