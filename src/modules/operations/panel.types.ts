export interface Dashboard {
  users: { total: number; new: number; active: number; growth: number };
  professionals: { total: number; new: number; verified: number; growth: number };
  services: { total: number; active: number; completed: number; pending: number; growth: number };
  revenue: { total: number; period: number; average: number; growth: number };
  ratings: {
    average: number;
    total: number;
    period: number;
    distribution: Record<string, number>;
  };
  period: { startDate: string; endDate: string };
}

export interface PaymentsSummary {
  totalPayments: number;
  successfulPayments: number;
  failedPayments: number;
  pendingPayments: number;
  totalAmount: number;
  successRate: number;
  averageAmount: number;
}

export interface PaymentsTrends {
  trends: Array<{ date: string; count: number; amount: number }>;
  days: number;
}

/** Cada contador aparece solo si la sesión tiene permiso sobre su cola y el core respondió. */
export interface QueueCounters {
  refundRequestsPending?: number;
  disputesOpen?: number;
  manualRefundsPending?: number;
  documentsPending?: number;
  portfolioPending?: number;
}
