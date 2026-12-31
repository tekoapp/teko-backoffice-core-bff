import { Injectable } from '@nestjs/common';
import { CoreClient } from '../../common/core-client/core-client.js';
import type { RequestContext } from '../../common/http/request-context.js';
import { pick } from '../../common/mapping/pick.js';
import type { CorePage } from '../../common/pagination/page.js';
import type { ProfessionalMatch } from './professional-search.types.js';

@Injectable()
export class ProfessionalSearchService {
  constructor(private readonly core: CoreClient) {}

  /** El core busca en nombre, apellido, correo y documento con un solo parámetro. */
  async search(context: RequestContext, term: string, size: number): Promise<ProfessionalMatch[]> {
    const page = await this.core.request<CorePage<ProfessionalMatch>>(context, {
      path: 'professionals',
      query: { search: term, page: 1, pageSize: size },
    });
    return page.data.map((professional) =>
      pick(professional, [
        'referenceId',
        'firstName',
        'lastName',
        'email',
        'status',
        'categoryName',
      ]),
    );
  }
}
