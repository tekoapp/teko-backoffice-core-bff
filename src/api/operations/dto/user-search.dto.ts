import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Length, Max, Min } from 'class-validator';
import type { UserMatch } from '../../../modules/operations/user-search.types.js';

export const DEFAULT_SEARCH_SIZE = 5;
export const MAX_SEARCH_SIZE = 10;

export class UserSearchQueryDto {
  @ApiProperty({ minLength: 2, maxLength: 100, description: 'Nombre o correo (parcial)' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(2, 100)
  search!: string;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 1,
    maximum: MAX_SEARCH_SIZE,
    default: DEFAULT_SEARCH_SIZE,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_SEARCH_SIZE)
  size: number = DEFAULT_SEARCH_SIZE;
}

export class UserMatchDto implements UserMatch {
  @ApiProperty({ format: 'uuid' }) referenceId!: string;
  @ApiProperty() firstName!: string;
  @ApiProperty() lastName!: string;
  @ApiProperty() email!: string;
  @ApiProperty() status!: string;
}

export class UserSearchResultDto {
  @ApiProperty({ type: [UserMatchDto] }) data!: UserMatchDto[];
}
