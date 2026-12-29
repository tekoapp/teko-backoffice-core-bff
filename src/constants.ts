/** Prefijo global. Cada dominio se monta debajo, en `/api/<dominio>/v1`. */
export const GLOBAL_PREFIX = 'api';

/** Ruta del health de este BFF, relativa al prefijo global. */
export const HEALTH_PATH = 'core/v1/health';

/** Versión de la API que publica cada dominio. */
export const API_VERSION = 'v1';
