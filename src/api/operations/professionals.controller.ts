import { Controller, Get, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '@konnectere/bff-kit';
import { Context, type RequestContext } from '../../common/http/request-context.js';
import { LimitSearch } from '../../common/rate-limit/route-limits.js';
import { ApiProblems } from '../../common/openapi/responses.js';
import { ProfessionalSearchService } from '../../modules/operations/professional-search.service.js';
import {
  ProfessionalSearchQueryDto,
  ProfessionalSearchResultDto,
} from './dto/professional-search.dto.js';

@ApiTags('professionals')
@ApiCookieAuth()
@ApiProblems()
@Controller('professionals')
export class ProfessionalsController {
  constructor(private readonly professionals: ProfessionalSearchService) {}

  @Get()
  @LimitSearch()
  @RequirePermissions('teko:professionals.read')
  @ApiOkResponse({ type: ProfessionalSearchResultDto })
  async search(
    @Context() context: RequestContext,
    @Query() { search, size }: ProfessionalSearchQueryDto,
  ): Promise<ProfessionalSearchResultDto> {
    return { data: await this.professionals.search(context, search, size) };
  }
}
