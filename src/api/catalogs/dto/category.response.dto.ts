import { ApiProperty } from '@nestjs/swagger';
import { PageDto } from '../../../common/pagination/page.dto.js';
import type { Category, CategoryStatus } from '../../../modules/catalogs/category.types.js';
import { CATEGORY_STATUSES } from './category.request.dto.js';

const NULLABLE_TEXT = { type: String, nullable: true } as const;

export class CategoryDto implements Category {
  @ApiProperty({ type: 'integer' }) id!: number;
  @ApiProperty({ format: 'uuid' }) referenceId!: string;
  @ApiProperty() name!: string;
  @ApiProperty() slug!: string;
  @ApiProperty(NULLABLE_TEXT) description!: string | null;
  @ApiProperty(NULLABLE_TEXT) icon!: string | null;
  @ApiProperty(NULLABLE_TEXT) color!: string | null;
  @ApiProperty({ type: 'integer' }) sortOrder!: number;
  @ApiProperty({ enum: CATEGORY_STATUSES }) status!: CategoryStatus;
  @ApiProperty() isVisible!: boolean;
  @ApiProperty() requiresVerification!: boolean;
  @ApiProperty({ type: 'integer' }) maxBudgetOptionsPerRequest!: number;
  @ApiProperty({ type: 'integer', nullable: true }) parentCategoryId!: number | null;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) lastChangedAt!: string | null;
}

export class CategoryPageDto extends PageDto {
  @ApiProperty({ type: [CategoryDto] }) data!: CategoryDto[];
}
