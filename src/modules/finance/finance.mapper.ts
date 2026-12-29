import { pick } from '../../common/mapping/pick.js';
import type { Payment, RefundRequest } from './finance.types.js';

export function toRefundRequest(source: RefundRequest): RefundRequest {
  return {
    ...pick(source, [
      'referenceId',
      'paymentReferenceId',
      'amount',
      'currencyCode',
      'reason',
      'status',
      'decisionReason',
      'decidedAt',
      'createdAt',
      'decidedBy',
      'refundTransactionRef',
      'processingAt',
      'paymentStatus',
      'paymentTotalAmount',
      'refundableAmount',
    ]),
    requestedBy: pick(source.requestedBy, ['referenceId', 'firstName', 'lastName']),
  };
}

export function toPayment(source: Payment): Payment {
  const { professional } = source;
  return {
    ...pick(source, [
      'referenceId',
      'serviceReferenceId',
      'status',
      'amount',
      'fee',
      'platformFee',
      'tax',
      'totalAmount',
      'currencyCode',
      'refundedAmount',
      'refundableAmount',
      'paymentMethod',
      'paymentProvider',
      'gatewayProvider',
      'transactionId',
      'description',
      'failureReason',
      'createdAt',
      'paidAt',
      'processedAt',
      'failedAt',
    ]),
    payer: pick(source.payer, ['referenceId', 'firstName', 'lastName', 'email']),
    professional: professional
      ? pick(professional, ['referenceId', 'firstName', 'lastName'])
      : null,
    refunds: source.refunds.map((refund) =>
      pick(refund, [
        'transactionId',
        'amount',
        'status',
        'method',
        'manualReason',
        'refundReason',
        'createdAt',
        'processedAt',
        'failureReason',
        'confirmedBy',
        'confirmedAt',
        'confirmationNote',
      ]),
    ),
  };
}
