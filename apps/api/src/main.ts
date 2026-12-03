import 'reflect-metadata';
import { Controller, Get, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { healthResponse } from './health-contract.js';

@Controller('health')
class HealthController {
  @Get()
  getHealth(): { status: 'ok' } {
    return healthResponse.parse({ status: 'ok' });
  }
}

@Module({ controllers: [HealthController] })
class AppModule {}

async function bootstrap(): Promise<void> {
  const api = await NestFactory.create(AppModule);
  api.setGlobalPrefix('api');
  api.enableShutdownHooks();
  await api.listen(3000, '127.0.0.1');
}

bootstrap().catch((error: unknown) => {
  console.error('Falha ao iniciar a API local.', error);
  process.exitCode = 1;
});
