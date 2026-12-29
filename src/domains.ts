import type { Type } from '@nestjs/common';
import { CatalogsApiModule } from './api/catalogs/catalogs-api.module.js';
import { FinanceApiModule } from './api/finance/finance-api.module.js';
import { OperationsApiModule } from './api/operations/operations-api.module.js';

export interface Domain {
  name: string;
  module: Type;
}

/** Dominios publicados: cada uno se monta en `/api/<name>/v1` y tiene su OpenAPI. */
export const DOMAINS: readonly Domain[] = [
  { name: 'operations', module: OperationsApiModule },
  { name: 'finance', module: FinanceApiModule },
  { name: 'catalogs', module: CatalogsApiModule },
];
