import { z } from 'zod';

export const email = z.string().trim().toLowerCase().email().max(254);
export const name = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .regex(/^[^\p{Cc}\p{Cs}]+$/u);
const appearance = z.enum(['light', 'dark', 'system']);
const password = z.string().min(1).max(512);
export const tokenPattern = /^[A-Za-z0-9_-]{43}$/;
export const id = z.uuid();
const accountResponse = z.strictObject({
  account: z.strictObject({ id, email, name, appearance }),
});
const csrfResponse = z.strictObject({ csrfToken: z.string().regex(tokenPattern) });
const okResponse = z.strictObject({ status: z.literal('ok') });
const sessionResponse = z.strictObject({
  id,
  current: z.boolean(),
  createdAt: z.iso.datetime(),
  lastSeenAt: z.iso.datetime(),
  expiresAt: z.iso.datetime(),
  remember: z.boolean(),
});
const errorResponse = z.strictObject({ code: z.string(), message: z.string() });

export const identityContracts = {
  csrf: { method: 'get', path: '/csrf', success: csrfResponse, errors: [403, 503] },
  account: { method: 'get', path: '/account', success: accountResponse, errors: [401, 503] },
  verify: {
    method: 'post',
    path: '/verify',
    input: z.strictObject({ code: z.string().regex(tokenPattern) }),
    success: okResponse,
    errors: [400, 403, 413, 415, 429, 503],
  },
  login: {
    method: 'post',
    path: '/login',
    input: z.strictObject({ email, password, remember: z.boolean().default(false) }),
    success: accountResponse.extend(csrfResponse.shape),
    errors: [400, 401, 403, 413, 415, 429, 503],
  },
  logout: {
    method: 'post',
    path: '/logout',
    input: z.strictObject({}),
    success: okResponse,
    errors: [400, 401, 403, 413, 415, 503],
  },
  reauthenticate: {
    method: 'post',
    path: '/reauthenticate',
    input: z.strictObject({ password }),
    success: csrfResponse,
    errors: [400, 401, 403, 413, 415, 429, 503],
  },
  profile: {
    method: 'patch',
    path: '/profile',
    input: z.strictObject({ name }),
    success: accountResponse,
    errors: [400, 401, 403, 413, 415, 503],
  },
  appearance: {
    method: 'patch',
    path: '/appearance',
    input: z.strictObject({ appearance }),
    success: accountResponse,
    errors: [400, 401, 403, 413, 415, 503],
  },
  sessions: {
    method: 'get',
    path: '/sessions',
    success: z.strictObject({ sessions: z.array(sessionResponse) }),
    errors: [401, 503],
  },
  revokeSession: {
    method: 'delete',
    path: '/sessions/{id}',
    input: z.strictObject({}),
    parameters: [
      { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
    ],
    success: okResponse,
    errors: [400, 401, 403, 404, 413, 415, 503],
  },
} as const;

export type Account = z.output<typeof accountResponse>['account'];

const json = (schema: z.ZodType, io: 'input' | 'output' = 'output') => ({
  'application/json': { schema: z.toJSONSchema(schema, { target: 'draft-2020-12', io }) },
});

export const identityPaths = Object.fromEntries(
  Object.entries(identityContracts).map(([operationId, contract]) => [
    `/api/identity${contract.path}`,
    {
      [contract.method]: {
        operationId,
        ...('parameters' in contract ? { parameters: contract.parameters } : {}),
        ...('input' in contract
          ? {
              requestBody: {
                required: contract.method !== 'delete',
                content: json(contract.input, 'input'),
              },
              parameters: [
                ...('parameters' in contract ? contract.parameters : []),
                { name: 'X-CSRF-Token', in: 'header', required: true, schema: { type: 'string' } },
              ],
            }
          : {}),
        responses: {
          200: { description: 'Operação concluída', content: json(contract.success) },
          ...Object.fromEntries(
            contract.errors.map((status) => [
              status,
              { description: 'Operação recusada', content: json(errorResponse) },
            ]),
          ),
        },
      },
    },
  ]),
);
