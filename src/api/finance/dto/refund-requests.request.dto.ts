import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, type TransformFnParams } from 'class-transformer';
import {
  IsIn,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { PageQueryDto } from '../../../common/pagination/page-query.dto.js';
import type { RefundRequestStatus } from '../../../modules/finance/finance.types.js';

export const REFUND_REQUEST_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'] as const;

/** Campos por los que se puede ordenar; `-` = descendente. */
export const REFUND_REQUEST_SORTS = [
  'createdAt',
  '-createdAt',
  'decidedAt',
  '-decidedAt',
  'amount',
  '-amount',
  'status',
  '-status',
] as const;

export const REASON_MIN_LENGTH = 10;
export const REASON_MAX_LENGTH = 1000;

const DAY = /^\d{4}-\d{2}-\d{2}$/;

const trim = ({ value }: TransformFnParams): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class RefundRequestsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ enum: REFUND_REQUEST_STATUSES })
  @IsOptional()
  @IsIn(REFUND_REQUEST_STATUSES)
  status?: RefundRequestStatus;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('4')
  paymentReferenceId?: string;

  @ApiPropertyOptional({ format: 'date', description: 'Creadas desde este día' })
  @IsOptional()
  @Matches(DAY)
  @IsISO8601({ strict: true })
  from?: string;

  @ApiPropertyOptional({ format: 'date', description: 'Creadas hasta este día, inclusive' })
  @IsOptional()
  @Matches(DAY)
  @IsISO8601({ strict: true })
  to?: string;

  @ApiPropertyOptional({ enum: REFUND_REQUEST_SORTS })
  @IsOptional()
  @IsIn(REFUND_REQUEST_SORTS)
  sort?: (typeof REFUND_REQUEST_SORTS)[number];
}

export class DecideRefundRequestDto {
  @ApiProperty({ minLength: REASON_MIN_LENGTH, maxLength: REASON_MAX_LENGTH })
  @Transform(trim)
  @IsString()
  @MinLength(REASON_MIN_LENGTH)
  @MaxLength(REASON_MAX_LENGTH)
  decisionReason!: string;
}
