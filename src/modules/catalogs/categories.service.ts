import { Injectable } from '@nestjs/common';
import { CoreClient, type CoreRequest } from '../../common/core-client/core-client.js';
import type { RequestContext } from '../../common/http/request-context.js';
import { pick } from '../../common/mapping/pick.js';
import { type CorePage, type Page, toPage } from '../../common/pagination/page.js';
import type { Category, CategoryInput, CategoryStatus } from './category.types.js';

const PATH = 'categories';

const toCategory = (source: Category): Category =>
  pick(source, [
    'id',
    'referenceId',
    'name',
    'slug',
    'description',
    'icon',
    'color',
    'sortOrder',
    'status',
    'isVisible',
    'requiresVerification',
    'maxBudgetOptionsPerRequest',
    'parentCategoryId',
    'lastChangedAt',
  ]);

@Injectable()
export class CategoriesService {
  constructor(private readonly core: CoreClient) {}

  /** El core solo acepta `page` y `pageSize` en este listado. */
  async list(context: RequestContext, page: number, size: number): Promise<Page<Category>> {
    const data = await this.core.request<CorePage<Category>>(context, {
      path: `${PATH}/all`,
      query: { page, pageSize: size },
    });
    return toPage(data, toCategory);
  }

  get(context: RequestContext, id: number): Promise<Category> {
    return this.one(context, { path: `${PATH}/${id}` });
  }

  create(context: RequestContext, body: CategoryInput): Promise<Category> {
    return this.one(context, { method: 'POST', path: PATH, body });
  }

  update(context: RequestContext, id: number, body: CategoryInput): Promise<Category> {
    return this.one(context, { method: 'PATCH', path: `${PATH}/${id}`, body });
  }

  async remove(context: RequestContext, id: number): Promise<void> {
    await this.core.request(context, { method: 'DELETE', path: `${PATH}/${id}` });
  }

  toggleVisibility(context: RequestContext, id: number): Promise<Category> {
    return this.one(context, { method: 'PATCH', path: `${PATH}/${id}/toggle-visibility` });
  }

  /** El core espera el estado en la query. */
  changeStatus(context: RequestContext, id: number, status: CategoryStatus): Promise<Category> {
    return this.one(context, { method: 'PATCH', path: `${PATH}/${id}/status`, query: { status } });
  }

  private async one(context: RequestContext, request: CoreRequest): Promise<Category> {
    return toCategory(await this.core.request<Category>(context, request));
  }
}
