import { RequestMethod, type Type } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants.js';
import { Reflector } from '@nestjs/core';
import { ModulesContainer } from '@nestjs/core/injector/modules-container.js';
import {
  ALLOW_ANY_SESSION_KEY,
  IS_PUBLIC,
  PERMISSIONS_KEY,
  type PermissionsRequirement,
} from '@konnectere/bff-kit';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type Harness, ok, startHarness } from './support/harness.js';

function accessOf(reflector: Reflector, controller: Type, handler: () => unknown): string {
  const targets = [handler, controller];
  const declared: string[] = [];
  if (reflector.getAllAndOverride(IS_PUBLIC, targets)) declared.push('public');
  if (reflector.getAllAndOverride(ALLOW_ANY_SESSION_KEY, targets)) declared.push('any session');
  const required = reflector.getAllAndOverride<PermissionsRequirement | undefined>(
    PERMISSIONS_KEY,
    targets,
  );
  if (required?.permissions.length) declared.push(required.permissions.join(','));
  return declared.length === 1 ? declared[0]! : 'undeclared';
}

/** `MÉTODO Controlador/ruta` -> quién entra. */
function routeTable(harness: Harness): Record<string, string> {
  const reflector = harness.app.get(Reflector);
  const controllers = [...harness.app.get(ModulesContainer).values()].flatMap((module) =>
    [...module.controllers.values()].map((wrapper) => wrapper.metatype as Type),
  );
  const rows = controllers.flatMap((controller) => {
    const prototype = controller.prototype as Record<string, () => unknown>;
    return Object.getOwnPropertyNames(prototype).flatMap((name) => {
      if (name === 'constructor') return [];
      const handler = prototype[name]!;
      const method = reflector.get<RequestMethod | undefined>(METHOD_METADATA, handler);
      if (method === undefined) return [];
      const path = [controller, handler]
        .map((target) => reflector.get<string>(PATH_METADATA, target))
        .filter((part) => part && part !== '/')
        .join('/');
      return [[`${RequestMethod[method]} ${path}`, accessOf(reflector, controller, handler)]];
    });
  });
  return Object.fromEntries(rows) as Record<string, string>;
}

describe('declaración de acceso de cada ruta', () => {
  let bff: Harness;

  beforeAll(async () => {
    bff = await startHarness();
  });
  afterAll(() => bff.close());

  it('toda ruta declara exactamente quién entra', () => {
    const table = routeTable(bff);

    expect(Object.entries(table).filter(([, access]) => access === 'undeclared')).toEqual([]);
    expect(table).toEqual({
      'GET core/v1/health': 'public',
      'GET categories': 'teko:categories.read',
      'GET categories/:id': 'teko:categories.read',
      'POST categories': 'teko:categories.create',
      'PATCH categories/:id': 'teko:categories.update',
      'DELETE categories/:id': 'teko:categories.delete',
      'PATCH categories/:id/toggle-visibility': 'teko:categories.update',
      'PATCH categories/:id/status': 'teko:categories.update',
      'GET payments/:referenceId': 'teko:payments-audit.read',
      'GET refund-requests': 'teko:payments-refund.manage',
      'GET refund-requests/:referenceId': 'teko:payments-refund.manage',
      'POST refund-requests/:referenceId/approve': 'teko:payments-refund.manage',
      'POST refund-requests/:referenceId/reject': 'teko:payments-refund.manage',
      'POST users/:referenceId/mfa/reset': 'teko:user-mfa.reset',
      'GET panel/dashboard': 'teko:dashboard.read',
      'GET panel/payments-summary': 'teko:payments-audit.read',
      'GET panel/payments-trends': 'teko:payments-audit.read',
      'GET panel/counters': 'any session',
      'GET professionals': 'teko:professionals.read',
      'GET users': 'teko:user.read',
    });
  });

  it('una sesión sin permisos solo entra a los contadores', async () => {
    bff.signIn([]);
    bff.onCore(() => ok({}));

    expect((await bff.call('/operations/v1/panel/counters')).status).toBe(200);
    expect((await bff.call('/operations/v1/panel/dashboard')).status).toBe(403);
    expect((await bff.call('/catalogs/v1/categories')).status).toBe(403);
  });
});
