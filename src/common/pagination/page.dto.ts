import { ApiProperty } from '@nestjs/swagger';

/** Metadatos de un listado; cada dominio agrega su `data` tipado. */
export class PageDto {
  @ApiProperty({ type: 'integer' }) total!: number;
  @ApiProperty({ type: 'integer' }) page!: number;
  @ApiProperty({ type: 'integer' }) pageSize!: number;
  @ApiProperty({ type: 'integer' }) totalPages!: number;
}
