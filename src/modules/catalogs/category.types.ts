export type CategoryStatus = 'ACTIVE' | 'INACTIVE' | 'PENDING';

export interface Category {
  id: number;
  referenceId: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  sortOrder: number;
  status: CategoryStatus;
  isVisible: boolean;
  requiresVerification: boolean;
  maxBudgetOptionsPerRequest: number;
  parentCategoryId: number | null;
  lastChangedAt: string | null;
}

export interface CategoryInput {
  name?: string;
  slug?: string;
  description?: string;
  icon?: string;
  color?: string;
  sortOrder?: number;
  status?: CategoryStatus;
  isVisible?: boolean;
  requiresVerification?: boolean;
  maxBudgetOptionsPerRequest?: number;
  parentCategoryId?: number;
}
