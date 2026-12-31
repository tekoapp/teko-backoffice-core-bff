import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { createApp } from './app.js';
import { API_VERSION, GLOBAL_PREFIX } from './constants.js';
import { DOMAINS } from './domains.js';

/** Entorno ficticio: generar el contrato no abre conexiones ni usa claves reales. */
const STUB = 'openapi';
const STUB_URL = 'https://openapi.invalid';
const ENV = {
  SESSION_STRATEGY: 'redis',
  REDIS_URL: 'redis://openapi.invalid:6379',
  PROXY_UPSTREAM_URL: STUB_URL,
  PROXY_AUTH_BFF_URL: STUB_URL,
  M2M_TOKEN_URL: STUB_URL,
  M2M_CLIENT_ID: STUB,
  M2M_CLIENT_SECRET: STUB,
  AUTH_BFF_M2M_CLIENT_ID: STUB,
  AUTH_BFF_M2M_CLIENT_SECRET: STUB,
};

/** Un documento OpenAPI por dominio, con paths relativos a `/api/<dominio>/v1`. */
export async function buildOpenApiDocuments(): Promise<Record<string, string>> {
  const app = await createApp({
    quiet: true,
    env: ENV,
    redis: { get: () => Promise.resolve(null) },
  });
  try {
    return Object.fromEntries(
      DOMAINS.map(({ name, module }) => {
        const base = `/${name}/${API_VERSION}`;
        const config = new DocumentBuilder()
          .setTitle(`TekoApp Backoffice: ${name}`)
          .setVersion('1')
          .addServer(`/${GLOBAL_PREFIX}${base}`)
          .addCookieAuth('tkb_sid')
          .build();
        const document = SwaggerModule.createDocument(app, config, {
          include: [module],
          ignoreGlobalPrefix: true,
        });
        document.paths = Object.fromEntries(
          Object.entries(document.paths).map(([path, item]) => [path.slice(base.length), item]),
        );
        return [name, `${JSON.stringify(document, null, 2)}\n`];
      }),
    );
  } finally {
    await app.close();
  }
}

const read = (path: string): string => {
  try {
    return readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
  } catch {
    return '';
  }
};

/** Escribe `openapi/<dominio>.openapi.json`; con `check` no escribe y devuelve los desactualizados. */
export async function writeOpenApi(check: boolean, directory = 'openapi'): Promise<string[]> {
  const stale: string[] = [];
  if (!check) mkdirSync(directory, { recursive: true });
  for (const [name, content] of Object.entries(await buildOpenApiDocuments())) {
    const path = `${directory}/${name}.openapi.json`;
    if (read(path) === content) continue;
    stale.push(path);
    if (!check) writeFileSync(path, content);
  }
  return stale;
}

async function main(): Promise<void> {
  const check = process.argv.includes('--check');
  const changed = await writeOpenApi(check);
  if (check && changed.length > 0) {
    console.error(`OpenAPI desactualizado (correr pnpm openapi): ${changed.join(', ')}`);
    process.exit(1);
  }
  const summary = changed.length > 0 ? `Escrito: ${changed.join(', ')}` : 'OpenAPI al día';
  process.stdout.write(`${summary}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
