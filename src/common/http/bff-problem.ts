import { HttpException } from '@nestjs/common';

export interface ProblemExtras {
  detail?: string;
  errors?: string[];
  /** Segundos para la cabecera `Retry-After`. */
  retryAfter?: number;
}

/** Error con `code` estable para el MFE; lo traduce `ProblemFilter` a RFC 9457. */
export class BffProblem extends HttpException {
  constructor(
    status: number,
    readonly code: string,
    readonly extras: ProblemExtras = {},
  ) {
    super(extras.detail ?? code, status);
  }
}
