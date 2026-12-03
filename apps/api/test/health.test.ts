import { expect, test } from 'vitest';
import { healthResponse, openApi } from '../src/health-contract.js';

test('ENG-001.6 — especificação e schema descrevem a resposta mínima do health', () => {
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
