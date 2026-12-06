import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  Catch,
  Controller,
  Get,
  HttpCode,
  HttpException,
  Inject,
  Logger,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseFilters,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { z } from 'zod';
import { id } from '../identity/contracts.js';
import {
  clientAddress,
  cookieName,
  equalToken,
  fail,
  readCookie,
  readInput,
  setCookie,
} from '../identity/identity-controller.js';
import { administrationContracts as contract, paging } from './contracts.js';
import { AdministrationContext, AdministrationFailure, unauthorized } from './context.js';
import * as mfa from './mfa.js';
import * as organizations from './organizations.js';

export const administrationProvider = Symbol('AdministrationContext');

@Catch()
class AdministrationErrors implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<ServerResponse>();
    if (response.headersSent) return;
    let body: object | string;
    if (error instanceof AdministrationFailure) {
      response.statusCode = error.status;
      body = { code: error.code, message: error.message };
      if (error.retryAfter) response.setHeader('Retry-After', error.retryAfter);
    } else if (error instanceof HttpException) {
      response.statusCode = error.getStatus();
      body = error.getResponse();
    } else {
      Logger.error('Falha interna em operação administrativa.', AdministrationController.name);
      response.statusCode = 503;
      body = { code: 'administration_unavailable', message: 'A administração está indisponível.' };
    }
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.end(JSON.stringify(body));
  }
}

function uuid(value: string) {
  const result = id.safeParse(value);
  return result.success ? result.data : fail(400, 'invalid_input', 'Confira os dados informados.');
}

function page(query: unknown) {
  const result = paging.safeParse(query);
  if (!result.success) return fail(400, 'invalid_page', 'Confira os dados da página.');
  return { limit: result.data.limit ?? 20, offset: result.data.offset ?? 0 };
}

@Controller()
@UseFilters(AdministrationErrors)
export class AdministrationController {
  constructor(
    @Inject(administrationProvider) private readonly configured: AdministrationContext | null,
  ) {}

  private get service() {
    return (
      this.configured ??
      fail(503, 'administration_unavailable', 'A administração está indisponível.')
    );
  }

  private token(request: IncomingMessage) {
    return readCookie(request, cookieName('session', this.service.identity.config.secure));
  }

  private async mutation<T extends z.ZodType>(request: IncomingMessage, schema: T) {
    const token = this.token(request);
    if (!token) {
      request.resume();
      return unauthorized();
    }
    const { identity } = this.service;
    if (
      request.headers.origin !== identity.config.origin ||
      !equalToken(request.headers['x-csrf-token'], identity.csrfToken('session', token))
    ) {
      request.resume();
      return fail(403, 'csrf_denied', 'Recarregue a página para confirmar a solicitação.');
    }
    return { token, body: await readInput(request, schema) };
  }

  @Get('organizations')
  ownOrganizations(@Req() request: IncomingMessage, @Query() query: unknown) {
    const paging = page(query);
    return this.service.run(this.token(request), {}, ({ database }) =>
      organizations.ownOrganizations(database, paging),
    );
  }

  @Get('organizations/:id')
  organization(@Req() request: IncomingMessage, @Param('id') id: string) {
    const tenant = uuid(id);
    return this.service.run(
      this.token(request),
      { organization: tenant },
      async ({ database, roles }) => ({
        organization: await organizations.organization(database, tenant),
        roles,
      }),
    );
  }

  @Patch('organizations/:id')
  async settings(@Req() request: IncomingMessage, @Param('id') id: string) {
    const { token, body } = await this.mutation(request, contract.settings.input);
    const tenant = uuid(id);
    return this.service.run(
      token,
      {
        organization: tenant,
        capability: 'settings:edit',
        exclusive: true,
        action: 'organization_settings',
        target: tenant,
      },
      ({ database }) => organizations.updateSettings(database, tenant, body),
    );
  }

  @Get('organizations/:id/memberships')
  memberships(@Req() request: IncomingMessage, @Param('id') id: string, @Query() query: unknown) {
    const tenant = uuid(id);
    const paging = page(query);
    return this.service.run(
      this.token(request),
      { organization: tenant, capability: 'memberships:list' },
      ({ database }) => organizations.listMemberships(database, tenant, paging),
    );
  }

  @Patch('organizations/:id/memberships/:membershipId')
  async membership(
    @Req() request: IncomingMessage,
    @Param('id') id: string,
    @Param('membershipId') membershipId: string,
  ) {
    const { token, body } = await this.mutation(request, contract.membership.input);
    const tenant = uuid(id);
    const target = uuid(membershipId);
    return this.service.run(
      token,
      {
        organization: tenant,
        capability: 'memberships:edit',
        exclusive: true,
        action: 'roles' in body ? 'membership_roles' : 'membership_status',
        target,
      },
      ({ database, account }) =>
        organizations.changeMembership(database, tenant, target, account.id, body),
    );
  }

  @Get('platform/organizations')
  platformOrganizations(@Req() request: IncomingMessage, @Query() query: unknown) {
    const paging = page(query);
    return this.service.run(this.token(request), { platform: 'verified' }, ({ database }) =>
      organizations.platformOrganizations(database, paging),
    );
  }

  @Post('platform/organizations')
  @HttpCode(200)
  async createOrganization(@Req() request: IncomingMessage) {
    const { token, body } = await this.mutation(request, contract.createOrganization.input);
    return this.service.run(
      token,
      { platform: 'sensitive', action: 'organization_create', target: body.administratorId },
      async ({ database, recordTarget }) => {
        const organization = await organizations.createOrganization(database, body);
        recordTarget(organization.id, organization.id);
        return organization;
      },
    );
  }

  @Patch('platform/organizations/:id/status')
  async organizationStatus(@Req() request: IncomingMessage, @Param('id') id: string) {
    const { token, body } = await this.mutation(request, contract.organizationStatus.input);
    const target = uuid(id);
    return this.service.run(
      token,
      { platform: 'sensitive', action: 'organization_status', target, tenant: target },
      ({ database }) => organizations.changeOrganizationStatus(database, target, body.active),
    );
  }

  @Get('platform/administrators')
  administrators(@Req() request: IncomingMessage, @Query() query: unknown) {
    const paging = page(query);
    return this.service.run(this.token(request), { platform: 'verified' }, ({ database }) =>
      organizations.administrators(database, paging),
    );
  }

  @Post('platform/administrators')
  @HttpCode(200)
  async grantAdministrator(@Req() request: IncomingMessage) {
    const { token, body } = await this.mutation(request, contract.grantAdministrator.input);
    return this.service.run(
      token,
      {
        platform: 'sensitive',
        action: 'platform_grant',
        target: body.accountId,
        exclusive: true,
      },
      ({ database, account }) =>
        organizations.grantAdministrator(database, body.accountId, account.id),
    );
  }

  @Patch('platform/administrators/:accountId')
  async administratorStatus(
    @Req() request: IncomingMessage,
    @Param('accountId') accountId: string,
  ) {
    const { token, body } = await this.mutation(request, contract.administratorStatus.input);
    const target = uuid(accountId);
    return this.service.run(
      token,
      { platform: 'sensitive', action: 'platform_status', target, exclusive: true },
      ({ database, account }) =>
        organizations.changeAdministrator(database, target, account.id, body.active),
    );
  }

  @Get('platform/mfa/status')
  mfaStatus(@Req() request: IncomingMessage) {
    return this.service.run(this.token(request), {}, mfa.enrollmentStatus);
  }

  @Post('platform/mfa/enroll')
  @HttpCode(200)
  async enroll(@Req() request: IncomingMessage) {
    const { token, body } = await this.mutation(request, contract.enroll.input);
    return this.service.run(
      token,
      { platform: 'mfa', action: 'mfa_enroll', rateAddress: clientAddress(request) },
      (session) => mfa.enroll(session, this.service.key, body),
    );
  }

  @Post('platform/mfa/recover')
  @HttpCode(200)
  async recover(@Req() request: IncomingMessage) {
    const { token, body } = await this.mutation(request, contract.recover.input);
    return this.service.run(
      token,
      { platform: 'mfa', action: 'mfa_recover', rateAddress: clientAddress(request) },
      (session) => mfa.recover(session, this.service.key, body),
    );
  }

  @Post('platform/mfa/replace')
  @HttpCode(200)
  async replace(@Req() request: IncomingMessage) {
    const { token, body } = await this.mutation(request, contract.replace.input);
    return this.service.run(
      token,
      { platform: 'mfa', action: 'mfa_replace', rateAddress: clientAddress(request) },
      (session) => mfa.replace(session, this.service.key, body),
    );
  }

  @Post('platform/mfa/confirm')
  @HttpCode(200)
  async confirm(
    @Req() request: IncomingMessage,
    @Res({ passthrough: true }) response: ServerResponse,
  ) {
    const { token, body } = await this.mutation(request, contract.confirm.input);
    const result = await this.service.run(
      token,
      {
        platform: 'mfa',
        action: 'mfa_confirm',
        rateAddress: clientAddress(request),
        exclusive: true,
      },
      (session) => mfa.confirm(session, this.service.key, body),
    );
    setCookie(
      response,
      this.service.identity.config.secure,
      'session',
      result.token ?? '',
      result.token ? undefined : 0,
    );
    return result.response;
  }

  @Post('platform/mfa/verify')
  @HttpCode(200)
  async verify(
    @Req() request: IncomingMessage,
    @Res({ passthrough: true }) response: ServerResponse,
  ) {
    const { token, body } = await this.mutation(request, contract.verify.input);
    const verified = await this.service.run(
      token,
      {
        platform: 'mfa',
        action: 'mfa_verify',
        rateAddress: clientAddress(request),
      },
      (session) => mfa.verify(session, this.service.key, body),
    );
    setCookie(response, this.service.identity.config.secure, 'session', verified);
    return organizations.ok;
  }

  @Post('platform/mfa/recovery-codes')
  @HttpCode(200)
  async recoveryCodes(@Req() request: IncomingMessage) {
    const { token } = await this.mutation(request, contract.recoveryCodes.input);
    return this.service.run(
      token,
      { platform: 'sensitive', action: 'recovery_codes' },
      mfa.regenerate,
    );
  }
}
