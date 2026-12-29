export interface AppConfig {
  port: number;
  /** Valor para `app.set('trust proxy', …)`: cantidad de saltos o lista de redes; `false` = no confiar. */
  trustProxy: number | string | false;
}

function parseTrustProxy(raw: string | undefined): AppConfig['trustProxy'] {
  const value = raw?.trim() ?? '';
  if (value === '' || value === 'false' || value === '0') return false;
  // `true` confía en un solo salto: confiar en toda la cadena dejaría elegir la IP al cliente.
  if (value === 'true') return 1;
  return /^\d+$/.test(value) ? Number(value) : value;
}

export function loadConfig(env: Record<string, string | undefined> = process.env): AppConfig {
  const port = Number(env.PORT ?? 3000);
  if (!Number.isInteger(port) || port <= 0) throw new Error(`PORT inválido: ${env.PORT}`);
  return { port, trustProxy: parseTrustProxy(env.TRUST_PROXY) };
}
