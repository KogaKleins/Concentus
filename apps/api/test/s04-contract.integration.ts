import { execFileSync } from 'node:child_process';
import { beforeAll, expect, test } from 'vitest';

const operations = [
  ['get', '/api/organizations'],
  ['get', '/api/organizations/{id}'],
  ['patch', '/api/organizations/{id}'],
  ['get', '/api/organizations/{id}/memberships'],
  ['patch', '/api/organizations/{id}/memberships/{membershipId}'],
  ['get', '/api/platform/organizations'],
  ['post', '/api/platform/organizations'],
  ['patch', '/api/platform/organizations/{id}/status'],
  ['get', '/api/platform/administrators'],
  ['post', '/api/platform/administrators'],
  ['patch', '/api/platform/administrators/{accountId}'],
  ['get', '/api/platform/mfa/status'],
  ['post', '/api/platform/mfa/enroll'],
  ['post', '/api/platform/mfa/confirm'],
  ['post', '/api/platform/mfa/verify'],
  ['post', '/api/platform/mfa/recover'],
  ['post', '/api/platform/mfa/replace'],
  ['post', '/api/platform/mfa/recovery-codes'],
] as const;

let paths: Readonly<Record<string, unknown>>;

beforeAll(() => {
  const document = JSON.parse(
    execFileSync(process.execPath, ['apps/api/dist/print-openapi.js'], { encoding: 'utf8' }),
  ) as { openapi: string; paths: Record<string, unknown> };
  expect(document.openapi).toBe('3.1.0');
  expect(document.paths).toHaveProperty('/api/identity/login');
  paths = document.paths;
});

test.each(operations)('SEC-002.19 — OpenAPI documenta %s %s', (method, path) => {
  const json = { 'application/json': { schema: expect.any(Object) } };
  const rejection = {
    content: {
      'application/json': {
        schema: {
          type: 'object',
          required: expect.arrayContaining(['code', 'message']),
          additionalProperties: false,
          properties: { code: { type: 'string' }, message: { type: 'string' } },
        },
      },
    },
  };
  expect(
    paths[path],
    `A operação ${method.toUpperCase()} ${path} está ausente do OpenAPI`,
  ).toMatchObject({
    [method]: {
      ...(method === 'get' ? {} : { requestBody: { required: true, content: json } }),
      responses: { 200: { content: json }, 401: rejection, 403: rejection },
    },
  });
});
