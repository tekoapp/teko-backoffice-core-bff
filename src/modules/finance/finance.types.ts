export type RefundRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface RefundRequest {
  referenceId: string;
  paymentReferenceId: string;
  /** `null` = reembolso total. */
  amount: number | null;
  currencyCode: string;
  reason: string;
  status: RefundRequestStatus;
  decisionReason: string | null;
  decidedAt: string | null;
  createdAt: string;
  requestedBy: { referenceId: string; firstName: string; lastName: string };
  decidedBy: string | null;
  refundTransactionRef: string | null;
  processingAt: string | null;
  paymentStatus: string;
  paymentTotalAmount: number;
  refundableAmount: number;
}

export interface PaymentRefund {
  transactionId: string;
  amount: number;
  status: string;
  method: string | null;
  manualReason: string | null;
  refundReason: string | null;
  createdAt: string;
  processedAt: string | null;
  failureReason: string | null;
  confirmedBy: string | null;
  confirmedAt: string | null;
  confirmationNote: string | null;
}

export interface Payment {
  referenceId: string;
  serviceReferenceId: string;
  payer: { referenceId: string; firstName: string; lastName: string; email: string };
  professional: { referenceId: string; firstName: string; lastName: string } | null;
  status: string;
  amount: number;
  fee: number;
  platformFee: number;
  tax: number;
  totalAmount: number;
  currencyCode: string;
  refundedAmount: number;
  refundableAmount: number;
  paymentMethod: string;
  paymentProvider: string;
  gatewayProvider: string | null;
  transactionId: string;
  description: string | null;
  failureReason: string | null;
  createdAt: string;
  paidAt: string | null;
  processedAt: string | null;
  failedAt: string | null;
  refunds: PaymentRefund[];
}

export interface RefundRequestFilters {
  status?: RefundRequestStatus;
  paymentReferenceId?: string;
  from?: string;
  to?: string;
  page: number;
  size: number;
  sort?: string;
}
