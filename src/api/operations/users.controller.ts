import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiNoContentResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '@konnectere/bff-kit';
import { Context, type RequestContext } from '../../common/http/request-context.js';
import { LimitDecisions, LimitSearch } from '../../common/rate-limit/route-limits.js';
import { ApiProblems } from '../../common/openapi/responses.js';
import { UserMfaService } from '../../modules/operations/user-mfa.service.js';
import { UserSearchService } from '../../modules/operations/user-search.service.js';
import { ResetUserMfaDto } from './dto/user-mfa.request.dto.js';
import { UserSearchQueryDto, UserSearchResultDto } from './dto/user-search.dto.js';

@ApiTags('users')
@ApiCookieAuth()
@ApiProblems()
@Controller('users')
export class UsersController {
  constructor(
    private readonly users: UserSearchService,
    private readonly mfa: UserMfaService,
  ) {}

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

  @Post(':referenceId/mfa/reset')
  @LimitDecisions()
  @RequirePermissions('teko:user-mfa.reset')
  @HttpCode(204)
  @ApiNoContentResponse({ description: 'Verificación en dos pasos dada de baja' })
  resetMfa(
    @Context() context: RequestContext,
    @Param('referenceId', ParseUUIDPipe) referenceId: string,
    @Body() { reason }: ResetUserMfaDto,
  ): Promise<void> {
    return this.mfa.reset(context, referenceId, reason);
  }
}
