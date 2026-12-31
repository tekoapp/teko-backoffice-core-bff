import { Injectable } from '@nestjs/common';
import { CoreClient } from '../../common/core-client/core-client.js';
import type { RequestContext } from '../../common/http/request-context.js';
import { pick } from '../../common/mapping/pick.js';
import type { CorePage } from '../../common/pagination/page.js';
import type { UserMatch } from './user-search.types.js';

/** El core filtra nombre y correo por separado (y los une con AND): no hay un `search` unificado. */
type Field = 'name' | 'email';

/** Con `@` es un correo y con espacios un nombre completo; una sola palabra puede ser cualquiera de los dos. */
function fieldsFor(term: string): Field[] {
  if (term.includes('@')) return ['email'];
  return /\s/.test(term) ? ['name'] : ['name', 'email'];
}

@Injectable()
export class UserSearchService {
  constructor(private readonly core: CoreClient) {}

  async search(context: RequestContext, term: string, size: number): Promise<UserMatch[]> {
    const pages = await Promise.all(
      fieldsFor(term).map((field) =>
        this.core.request<CorePage<UserMatch>>(context, {
          path: 'users',
          query: { [field]: term, page: 1, pageSize: size },
        }),
      ),
    );
    const found = new Map<string, UserMatch>();
    for (const user of pages.flatMap((page) => page.data)) {
      found.set(
        user.referenceId,
        pick(user, ['referenceId', 'firstName', 'lastName', 'email', 'status']),
      );
    }
    return [...found.values()].slice(0, size);
  }
}
