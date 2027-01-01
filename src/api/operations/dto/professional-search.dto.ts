import { ApiProperty } from '@nestjs/swagger';
import type { ProfessionalMatch } from '../../../modules/operations/professional-search.types.js';
import { UserSearchQueryDto } from './user-search.dto.js';

/** Mismos límites que la búsqueda de usuarios; aquí el término también puede ser un documento. */
export class ProfessionalSearchQueryDto extends UserSearchQueryDto {
  // Solo cambia la descripción: la validación se hereda.
  @ApiProperty({
    minLength: 2,
    maxLength: 100,
    description: 'Nombre, correo o número de documento (parcial)',
  })
  override search!: string;
}

export class ProfessionalMatchDto implements ProfessionalMatch {
  @ApiProperty({ format: 'uuid' }) referenceId!: string;
  @ApiProperty() firstName!: string;
  @ApiProperty() lastName!: string;
  @ApiProperty() email!: string;
  @ApiProperty() status!: string;
  @ApiProperty() categoryName!: string;
}

export class ProfessionalSearchResultDto {
  @ApiProperty({ type: [ProfessionalMatchDto] }) data!: ProfessionalMatchDto[];
}
