import { ValidationPipe, type ValidationError } from '@nestjs/common';
import { BffProblem } from './bff-problem.js';

function messages(errors: ValidationError[], parent = ''): string[] {
  return errors.flatMap((error) => {
    const path = `${parent}${error.property}`;
    return [
      ...Object.values(error.constraints ?? {}).map((text) => `${path}: ${text}`),
      ...messages(error.children ?? [], `${path}.`),
    ];
  });
}

/** DTOs estrictos: un campo o parámetro no declarado es 400. */
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    exceptionFactory: (errors) =>
      new BffProblem(400, 'VALIDATION_ERROR', {
        detail: 'La solicitud tiene datos inválidos',
        errors: messages(errors),
      }),
  });
}
