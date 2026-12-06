import { z } from 'zod';
import { id, name, tokenPattern } from '../identity/contracts.js';

const institutionalRole = z.enum([
  'organization_admin',
  'member_manager',
  'library_manager',
  'communication_manager',
  'contextual_leader',
  'member',
]);
export type InstitutionalRole = z.infer<typeof institutionalRole>;
const preset = z.enum(['concentus', 'alto', 'ossa']);
const monogram = z
  .string()
  .trim()
  .regex(/^[\p{L}\p{N}]{1,3}$/u)
  .nullable();
const organization = z.strictObject({ id, name, monogram, preset });
const platformOrganization = organization.extend({ active: z.boolean() });
const membership = z.strictObject({
  id,
  accountId: id,
  name,
  active: z.boolean(),
  roles: z.array(institutionalRole),
});
const administrator = z.strictObject({
  accountId: id,
  name,
  state: z.enum(['pending', 'active', 'revoked']),
});
export type Organization = z.infer<typeof organization>;
export type PlatformOrganization = z.infer<typeof platformOrganization>;
export type Membership = z.infer<typeof membership>;
export type Administrator = z.infer<typeof administrator>;

const page = <T extends z.ZodType>(item: T) =>
  z.strictObject({ items: z.array(item), nextOffset: z.number().int().nonnegative().nullable() });
export const paging = z.strictObject({
  limit: z
    .string()
    .regex(/^\d{1,2}$/)
    .transform(Number)
    .pipe(z.number().int().min(1).max(50))
    .optional(),
  offset: z
    .string()
    .regex(/^\d{1,9}$/)
    .transform(Number)
    .optional(),
});
export type Paging = { limit: number; offset: number };

const ok = z.strictObject({ status: z.literal('ok') });
const error = z.strictObject({ code: z.string(), message: z.string() });
const password = z.string().min(1).max(512);
const totp = z.string().regex(/^\d{6}$/);
const token = z.string().regex(tokenPattern);
const challenge = z.strictObject({ enrollmentId: id, secret: z.string().regex(/^[A-Z2-7]+$/) });
const recovery = z.strictObject({ recoveryCodes: z.array(token) });
const mfaStatus = z.strictObject({
  state: z.enum(['unavailable', 'bootstrap', 'pending', 'challenge', 'verified', 'persistent']),
  recent: z.boolean(),
});
const status = z.strictObject({ active: z.boolean() });

const inputSettings = z
  .strictObject({ name: name.optional(), monogram: monogram.optional(), preset: preset.optional() })
  .refine((value) => Object.keys(value).length > 0);
const inputMembership = z.union([
  status,
  z.strictObject({ roles: z.array(institutionalRole).max(institutionalRole.options.length) }),
]);

export const administrationContracts = {
  ownOrganizations: {
    method: 'get',
    path: '/organizations',
    success: page(organization),
    paging: true,
  },
  organization: {
    method: 'get',
    path: '/organizations/{id}',
    success: z.strictObject({ organization, roles: z.array(institutionalRole) }),
  },
  settings: {
    method: 'patch',
    path: '/organizations/{id}',
    input: inputSettings,
    success: organization,
  },
  memberships: {
    method: 'get',
    path: '/organizations/{id}/memberships',
    success: page(membership),
    paging: true,
  },
  membership: {
    method: 'patch',
    path: '/organizations/{id}/memberships/{membershipId}',
    input: inputMembership,
    success: ok,
  },
  platformOrganizations: {
    method: 'get',
    path: '/platform/organizations',
    success: page(platformOrganization),
    paging: true,
  },
  createOrganization: {
    method: 'post',
    path: '/platform/organizations',
    input: z.strictObject({ name, monogram: monogram.optional(), administratorId: id }),
    success: platformOrganization,
  },
  organizationStatus: {
    method: 'patch',
    path: '/platform/organizations/{id}/status',
    input: status,
    success: ok,
  },
  administrators: {
    method: 'get',
    path: '/platform/administrators',
    success: page(administrator),
    paging: true,
  },
  grantAdministrator: {
    method: 'post',
    path: '/platform/administrators',
    input: z.strictObject({ accountId: id }),
    success: ok,
  },
  administratorStatus: {
    method: 'patch',
    path: '/platform/administrators/{accountId}',
    input: status,
    success: ok,
  },
  mfaStatus: { method: 'get', path: '/platform/mfa/status', success: mfaStatus },
  enroll: {
    method: 'post',
    path: '/platform/mfa/enroll',
    input: z.strictObject({ password, bootstrapCode: token.optional() }),
    success: challenge,
  },
  confirm: {
    method: 'post',
    path: '/platform/mfa/confirm',
    input: z.strictObject({ enrollmentId: id, totp }),
    success: recovery,
  },
  verify: {
    method: 'post',
    path: '/platform/mfa/verify',
    input: z.strictObject({ totp, password: password.optional() }),
    success: ok,
  },
  recover: {
    method: 'post',
    path: '/platform/mfa/recover',
    input: z.strictObject({ password, recoveryCode: token }),
    success: challenge,
  },
  replace: {
    method: 'post',
    path: '/platform/mfa/replace',
    input: z.strictObject({ password, totp }),
    success: challenge,
  },
  recoveryCodes: {
    method: 'post',
    path: '/platform/mfa/recovery-codes',
    input: z.strictObject({}),
    success: recovery,
  },
} as const;

export type OrganizationSettings = z.infer<typeof inputSettings>;
export type MembershipChange = z.infer<typeof inputMembership>;

const json = (schema: z.ZodType, io: 'input' | 'output' = 'output') => ({
  'application/json': { schema: z.toJSONSchema(schema, { target: 'draft-2020-12', io }) },
});

export const administrationPaths = Object.entries(administrationContracts).reduce<
  Record<string, Record<string, unknown>>
>((paths, [operationId, contract]) => {
  const path = `/api${contract.path}`;
  const parameters = [...contract.path.matchAll(/\{(\w+)\}/g)].map((match) => ({
    name: match[1],
    in: 'path',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  }));
  const errors = [400, 401, 403, 404, 409, 413, 415, 429, 503];
  paths[path] = {
    ...paths[path],
    [contract.method]: {
      operationId,
      parameters: [
        ...parameters,
        ...('input' in contract
          ? [{ name: 'X-CSRF-Token', in: 'header', required: true, schema: { type: 'string' } }]
          : []),
        ...('paging' in contract
          ? [
              {
                name: 'limit',
                in: 'query',
                schema: { type: 'integer', minimum: 1, maximum: 50, default: 20 },
              },
              { name: 'offset', in: 'query', schema: { type: 'integer', minimum: 0, default: 0 } },
            ]
          : []),
      ],
      ...('input' in contract
        ? { requestBody: { required: true, content: json(contract.input, 'input') } }
        : {}),
      responses: {
        200: { description: 'Operação concluída', content: json(contract.success) },
        ...Object.fromEntries(
          errors.map((code) => [code, { description: 'Operação recusada', content: json(error) }]),
        ),
      },
    },
  };
  return paths;
}, {});
