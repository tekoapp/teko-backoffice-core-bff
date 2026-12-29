import { ApiProperty } from '@nestjs/swagger';
import { PageDto } from '../../../common/pagination/page.dto.js';
import type {
  Payment,
  PaymentRefund,
  RefundRequest,
  RefundRequestStatus,
} from '../../../modules/finance/finance.types.js';
import { REFUND_REQUEST_STATUSES } from './refund-requests.request.dto.js';

const NULLABLE_TEXT = { type: String, nullable: true } as const;
const DATE_TIME = { format: 'date-time' } as const;
const NULLABLE_DATE_TIME = { type: String, format: 'date-time', nullable: true } as const;

export class PersonDto {
  @ApiProperty({ format: 'uuid' }) referenceId!: string;
  @ApiProperty() firstName!: string;
  @ApiProperty() lastName!: string;
}

export class PayerDto extends PersonDto {
  @ApiProperty() email!: string;
}

export class RefundRequestDto implements RefundRequest {
  @ApiProperty({ format: 'uuid' }) referenceId!: string;
  @ApiProperty({ format: 'uuid' }) paymentReferenceId!: string;
  @ApiProperty({ type: Number, nullable: true, description: '`null` = reembolso total' })
  amount!: number | null;
  @ApiProperty() currencyCode!: string;
  @ApiProperty() reason!: string;
  @ApiProperty({ enum: REFUND_REQUEST_STATUSES }) status!: RefundRequestStatus;
  @ApiProperty(NULLABLE_TEXT) decisionReason!: string | null;
  @ApiProperty(NULLABLE_DATE_TIME) decidedAt!: string | null;
  @ApiProperty(DATE_TIME) createdAt!: string;
  @ApiProperty({ type: PersonDto }) requestedBy!: PersonDto;
  @ApiProperty(NULLABLE_TEXT) decidedBy!: string | null;
  @ApiProperty(NULLABLE_TEXT) refundTransactionRef!: string | null;
  @ApiProperty(NULLABLE_DATE_TIME) processingAt!: string | null;
  @ApiProperty() paymentStatus!: string;
  @ApiProperty() paymentTotalAmount!: number;
  @ApiProperty() refundableAmount!: number;
}

export class RefundRequestPageDto extends PageDto {
  @ApiProperty({ type: [RefundRequestDto] }) data!: RefundRequestDto[];
}

export class PaymentRefundDto implements PaymentRefund {
  @ApiProperty() transactionId!: string;
  @ApiProperty() amount!: number;
  @ApiProperty() status!: string;
  @ApiProperty(NULLABLE_TEXT) method!: string | null;
  @ApiProperty(NULLABLE_TEXT) manualReason!: string | null;
  @ApiProperty(NULLABLE_TEXT) refundReason!: string | null;
  @ApiProperty(DATE_TIME) createdAt!: string;
  @ApiProperty(NULLABLE_DATE_TIME) processedAt!: string | null;
  @ApiProperty(NULLABLE_TEXT) failureReason!: string | null;
  @ApiProperty(NULLABLE_TEXT) confirmedBy!: string | null;
  @ApiProperty(NULLABLE_DATE_TIME) confirmedAt!: string | null;
  @ApiProperty(NULLABLE_TEXT) confirmationNote!: string | null;
}

export class PaymentDto implements Payment {
  @ApiProperty({ format: 'uuid' }) referenceId!: string;
  @ApiProperty() serviceReferenceId!: string;
  @ApiProperty({ type: PayerDto }) payer!: PayerDto;
  @ApiProperty({ type: PersonDto, nullable: true }) professional!: PersonDto | null;
  @ApiProperty() status!: string;
  @ApiProperty() amount!: number;
  @ApiProperty() fee!: number;
  @ApiProperty() platformFee!: number;
  @ApiProperty() tax!: number;
  @ApiProperty() totalAmount!: number;
  @ApiProperty() currencyCode!: string;
  @ApiProperty() refundedAmount!: number;
  @ApiProperty() refundableAmount!: number;
  @ApiProperty() paymentMethod!: string;
  @ApiProperty() paymentProvider!: string;
  @ApiProperty(NULLABLE_TEXT) gatewayProvider!: string | null;
  @ApiProperty() transactionId!: string;
  @ApiProperty(NULLABLE_TEXT) description!: string | null;
  @ApiProperty(NULLABLE_TEXT) failureReason!: string | null;
  @ApiProperty(DATE_TIME) createdAt!: string;
  @ApiProperty(NULLABLE_DATE_TIME) paidAt!: string | null;
  @ApiProperty(NULLABLE_DATE_TIME) processedAt!: string | null;
  @ApiProperty(NULLABLE_DATE_TIME) failedAt!: string | null;
  @ApiProperty({ type: [PaymentRefundDto] }) refunds!: PaymentRefundDto[];
}
