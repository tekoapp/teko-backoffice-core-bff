import { applyDecorators } from '@nestjs/common';
import { ApiProperty, ApiResponse, getSchemaPath, ApiExtraModels } from '@nestjs/swagger';

export class ProblemDto {
  @ApiProperty({ example: 'about:blank' }) type!: string;
  @ApiProperty() title!: string;
  @ApiProperty({ type: 'integer' }) status!: number;
  @ApiProperty({ example: 'CONFLICT' }) code!: string;
  @ApiProperty({ required: false }) detail?: string;
  @ApiProperty({ required: false, type: [String] }) errors?: string[];
  @ApiProperty({ required: false }) instance?: string;
  @ApiProperty({ required: false }) requestId?: string;
}

/** Documenta las respuestas de error (RFC 9457) de un controller. */
export function ApiProblems(): ClassDecorator & MethodDecorator {
  return applyDecorators(
    ApiExtraModels(ProblemDto),
    ApiResponse({
      status: 'default',
      description: 'Error (RFC 9457)',
      content: { 'application/problem+json': { schema: { $ref: getSchemaPath(ProblemDto) } } },
    }),
  );
}
