import { Controller, Get, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '@konnectere/bff-kit';
import { Context, type RequestContext } from '../../common/http/request-context.js';
import { LimitSearch } from '../../common/rate-limit/route-limits.js';
import { ApiProblems } from '../../common/openapi/responses.js';
import { UserSearchService } from '../../modules/operations/user-search.service.js';
import { UserSearchQueryDto, UserSearchResultDto } from './dto/user-search.dto.js';

@ApiTags('users')
@ApiCookieAuth()
@ApiProblems()
@Controller('users')
export class UsersController {
  constructor(private readonly users: UserSearchService) {}

  @Get()
  @LimitSearch()
  @RequirePermissions('teko:user.read')
  @ApiOkResponse({ type: UserSearchResultDto })
  async search(
    @Context() context: RequestContext,
    @Query() { search, size }: UserSearchQueryDto,
  ): Promise<UserSearchResultDto> {
    return { data: await this.users.search(context, search, size) };
  }
}
