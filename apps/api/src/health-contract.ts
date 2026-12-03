import { z } from 'zod';

export const healthResponse = z.strictObject({ status: z.literal('ok') });

export const openApi = {
  openapi: '3.1.0',
  info: { title: 'Concentus API', version: '0.1.0' },
  paths: {
    '/api/health': {
      get: {
        operationId: 'getHealth',
        responses: {
          200: {
            description: 'Processo em execução',
            content: {
              'application/json': {
                schema: z.toJSONSchema(healthResponse, { target: 'draft-2020-12' }),
              },
            },
          },
        },
      },
    },
  },
};
