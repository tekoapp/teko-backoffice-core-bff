import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, type TransformFnParams } from 'class-transformer';
import {
  IsBoolean,
  IsHexColor,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import type { CategoryInput, CategoryStatus } from '../../../modules/catalogs/category.types.js';

export const CATEGORY_STATUSES = ['ACTIVE', 'INACTIVE', 'PENDING'] as const;

const trim = ({ value }: TransformFnParams): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class CreateCategoryDto implements CategoryInput {
  @ApiProperty({ maxLength: 100 })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @ApiPropertyOptional({ maxLength: 150, description: 'Si falta se genera desde el nombre' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  slug?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  icon?: string;

  @ApiPropertyOptional({ example: '#1a9c6b' })
  @IsOptional()
  @IsHexColor()
  color?: string;

  @ApiPropertyOptional({ type: 'integer', minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional({ enum: CATEGORY_STATUSES })
  @IsOptional()
  @IsIn(CATEGORY_STATUSES)
  status?: CategoryStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isVisible?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  requiresVerification?: boolean;

  @ApiPropertyOptional({ type: 'integer', minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  maxBudgetOptionsPerRequest?: number;

  @ApiPropertyOptional({ type: 'integer', description: 'id de la categoría padre' })
  @IsOptional()
  @IsInt()
  @Min(1)
  parentCategoryId?: number;
}

export class UpdateCategoryDto extends PartialType(CreateCategoryDto) {}

export class ChangeCategoryStatusDto {
  @ApiProperty({ enum: CATEGORY_STATUSES })
  @IsIn(CATEGORY_STATUSES)
  status!: CategoryStatus;
}
