import 'reflect-metadata';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { Controller, Get, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AdministrationContext } from './administration/context.js';
import { AdministrationController, administrationProvider } from './administration/controller.js';
import { healthResponse } from './health-contract.js';
import { identityConfig } from './identity/config.js';
import { IdentityController, identityProvider } from './identity/identity-controller.js';
import { IdentityService } from './identity/identity-service.js';

@Controller('health')
class HealthController {
  @Get()
  getHealth(): { status: 'ok' } {
    return healthResponse.parse({ status: 'ok' });
  }
}

@Module({
  controllers: [HealthController, IdentityController, AdministrationController],
  providers: [
    {
      provide: administrationProvider,
      inject: [identityProvider],
      useFactory: (identity: IdentityService | null) =>
        identity ? new AdministrationContext(identity) : null,
    },
    {
      provide: identityProvider,
      useFactory: () => {
        const config = identityConfig();
        return config ? new IdentityService(config) : null;
      },
    },
  ],
})
class AppModule {}

async function bootstrap(): Promise<void> {
  const config = identityConfig();
  const port = Number(process.env.PORT ?? '3000');
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Porta inválida.');
  const api = await NestFactory.create(AppModule, { abortOnError: false, bodyParser: false });
  api.use(
    ['/api/identity', '/api/organizations', '/api/platform'],
    (_request: IncomingMessage, response: ServerResponse, next: () => void) => {
      response.setHeader('Cache-Control', 'no-store');
      response.setHeader('Referrer-Policy', 'no-referrer');
      response.setHeader('X-Content-Type-Options', 'nosniff');
      response.setHeader('X-Frame-Options', 'DENY');
      if (config?.secure) response.setHeader('Strict-Transport-Security', 'max-age=31536000');
      next();
    },
  );
  api.setGlobalPrefix('api');
  api.enableShutdownHooks();
  await api.listen(port, '127.0.0.1');
}

bootstrap().catch(() => {
  console.error('Falha ao iniciar a API. Confira a configuração do ambiente.');
  process.exitCode = 1;
});
