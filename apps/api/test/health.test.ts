import { acceptance } from '../../../tests/acceptance.mjs';
import { expect, test } from 'vitest';
import { healthResponse, openApi } from '../src/health-contract.js';

const health = acceptance.health.titles;

test(health.contrato, () => {
  expect(healthResponse.parse({ status: 'ok' })).toEqual({ status: 'ok' });
  for (const value of [{}, { status: 'down' }, { status: 'ok', details: 'extra' }]) {
    expect(healthResponse.safeParse(value).success).toBe(false);
  }
  expect(
    openApi.paths['/api/health'].get.responses[200].content['application/json'].schema,
  ).toMatchObject({
    type: 'object',
    required: ['status'],
    additionalProperties: false,
    properties: { status: { const: 'ok' } },
  });
});
