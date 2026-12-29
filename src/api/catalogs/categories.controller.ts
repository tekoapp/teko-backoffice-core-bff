import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RequirePermissions } from '@konnectere/bff-kit';
import { Context, type RequestContext } from '../../common/http/request-context.js';
import { ApiProblems } from '../../common/openapi/responses.js';
import { PageQueryDto } from '../../common/pagination/page-query.dto.js';
import { CategoriesService } from '../../modules/catalogs/categories.service.js';
import {
  ChangeCategoryStatusDto,
  CreateCategoryDto,
  UpdateCategoryDto,
} from './dto/category.request.dto.js';
import { CategoryDto, CategoryPageDto } from './dto/category.response.dto.js';

const READ = 'teko:categories.read';
const CREATE = 'teko:categories.create';
const UPDATE = 'teko:categories.update';
const DELETE = 'teko:categories.delete';

@ApiTags('categories')
@ApiCookieAuth()
@ApiProblems()
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  @RequirePermissions(READ)
  @ApiOkResponse({ type: CategoryPageDto })
  list(@Context() context: RequestContext, @Query() query: PageQueryDto): Promise<CategoryPageDto> {
    return this.categories.list(context, query.page, query.size);
  }

  @Get(':id')
  @RequirePermissions(READ)
  @ApiOkResponse({ type: CategoryDto })
  get(
    @Context() context: RequestContext,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<CategoryDto> {
    return this.categories.get(context, id);
  }

  @Post()
  @RequirePermissions(CREATE)
  @ApiCreatedResponse({ type: CategoryDto })
  create(
    @Context() context: RequestContext,
    @Body() body: CreateCategoryDto,
  ): Promise<CategoryDto> {
    return this.categories.create(context, body);
  }

  @Patch(':id')
  @RequirePermissions(UPDATE)
  @ApiOkResponse({ type: CategoryDto })
  update(
    @Context() context: RequestContext,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateCategoryDto,
  ): Promise<CategoryDto> {
    return this.categories.update(context, id, body);
  }

  @Delete(':id')
  @RequirePermissions(DELETE)
  @HttpCode(204)
  @ApiNoContentResponse()
  remove(@Context() context: RequestContext, @Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.categories.remove(context, id);
  }

  @Patch(':id/toggle-visibility')
  @RequirePermissions(UPDATE)
  @ApiOkResponse({ type: CategoryDto })
  toggleVisibility(
    @Context() context: RequestContext,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<CategoryDto> {
    return this.categories.toggleVisibility(context, id);
  }

  @Patch(':id/status')
  @RequirePermissions(UPDATE)
  @ApiOkResponse({ type: CategoryDto })
  changeStatus(
    @Context() context: RequestContext,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: ChangeCategoryStatusDto,
  ): Promise<CategoryDto> {
    return this.categories.changeStatus(context, id, body.status);
  }
}
