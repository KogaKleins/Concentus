import { timingSafeEqual } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { isIP } from 'node:net';
import {
  Catch,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpException,
  Inject,
  Logger,
  Param,
  Patch,
  Post,
  Req,
  Res,
  UseFilters,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { z } from 'zod';
import { id, identityContracts as contracts, tokenPattern } from './contracts.js';
import { freshToken, IdentityService } from './identity-service.js';

export const identityProvider = Symbol('IdentityService');

export function fail(status: number, code: string, message: string): never {
  throw new HttpException({ code, message }, status);
}

const invalid = () => fail(400, 'invalid_input', 'Confira os dados informados.');
const denied = () => fail(401, 'unauthorized', 'Credenciais inválidas ou sessão indisponível.');
const forbidden = () =>
  fail(403, 'csrf_denied', 'Recarregue a página para confirmar a solicitação.');
const unavailable = () =>
  fail(503, 'identity_unavailable', 'Não foi possível acessar a identidade.');

@Catch()
class IdentityHttpErrors implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<ServerResponse>();
    if (response.headersSent) return;
    if (error instanceof HttpException) {
      response.statusCode = error.getStatus();
    } else {
      Logger.error('Falha interna em operação de identidade.', IdentityController.name);
      response.statusCode = 503;
    }
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.end(
      JSON.stringify(
        error instanceof HttpException
          ? error.getResponse()
          : {
              code: 'identity_unavailable',
              message: 'Não foi possível acessar a identidade.',
            },
      ),
    );
  }
}

function limited(response: ServerResponse, seconds: number): never {
  response.setHeader('Retry-After', seconds);
  return fail(429, 'rate_limited', 'Muitas tentativas. Tente mais tarde.');
}

export function cookieName(kind: 'csrf' | 'session', secure: boolean) {
  return (secure ? '__Host-' : '') + 'concentus_' + kind;
}

export function readCookie(request: IncomingMessage, name: string) {
  const matching = request.headers.cookie
    ?.split(';')
    .map((value) => value.trim())
    .filter((value) => value.startsWith(name + '='));
  if (matching?.length !== 1) return undefined;
  const value = matching[0]?.slice(name.length + 1);
  return value && tokenPattern.test(value) ? value : undefined;
}

export function setCookie(
  response: ServerResponse,
  secure: boolean,
  kind: 'csrf' | 'session',
  value: string,
  seconds?: number,
) {
  const parts = [`${cookieName(kind, secure)}=${value}`, 'Path=/', 'HttpOnly', 'SameSite=Lax'];
  if (secure) parts.push('Secure');
  if (seconds !== undefined) parts.push(`Max-Age=${seconds}`);
  response.appendHeader('Set-Cookie', parts.join('; '));
}

export function clientAddress(request: IncomingMessage) {
  const address = request.socket.remoteAddress ?? '';
  const forwarded = request.headers['x-real-ip'];
  if (
    process.env.CONCENTUS_TRUST_LOCAL_PROXY === '1' &&
    (address === '127.0.0.1' || address === '::1') &&
    typeof forwarded === 'string' &&
    isIP(forwarded)
  ) {
    return forwarded;
  }
  return address;
}

export function equalToken(received: unknown, expected: string) {
  return (
    typeof received === 'string' &&
    tokenPattern.test(received) &&
    timingSafeEqual(Buffer.from(received), Buffer.from(expected))
  );
}

export async function readInput<T extends z.ZodType>(
  request: IncomingMessage,
  schema: T,
): Promise<z.output<T>> {
  const contentType = request.headers['content-type']?.split(';')[0]?.trim().toLowerCase();
  const emptyDeletion =
    request.method === 'DELETE' &&
    contentType === undefined &&
    !request.headers['transfer-encoding'] &&
    !Number(request.headers['content-length']);
  if (emptyDeletion) return schema.parse({});
  if (contentType !== 'application/json') {
    request.resume();
    return fail(415, 'invalid_media_type', 'Use uma solicitação JSON.');
  }
  if (Number(request.headers['content-length']) > 8192) {
    request.resume();
    return fail(413, 'payload_too_large', 'Limite de tamanho excedido.');
  }
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false }) as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > 8192) {
      request.resume();
      return fail(413, 'payload_too_large', 'Limite de tamanho excedido.');
    }
    chunks.push(chunk);
  }
  let body: unknown;
  try {
    body = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)));
  } catch {
    return invalid();
  }
  const result = schema.safeParse(body);
  return result.success ? result.data : invalid();
}

@Controller('identity')
@UseFilters(IdentityHttpErrors)
export class IdentityController {
  constructor(@Inject(identityProvider) private readonly configured: IdentityService | null) {}

  private get service() {
    return this.configured ?? unavailable();
  }

  private get secure() {
    return this.service.config.secure;
  }

  private sessionCookie(request: IncomingMessage) {
    return readCookie(request, cookieName('session', this.secure));
  }

  private visitorCsrf(request: IncomingMessage) {
    const visitor = readCookie(request, cookieName('csrf', this.secure));
    return visitor ? this.service.csrfToken('visitor', visitor) : undefined;
  }

  private async protect(request: IncomingMessage) {
    if (request.headers.origin !== this.service.config.origin) {
      request.resume();
      return forbidden();
    }
    const session = this.sessionCookie(request);
    const token = session ? this.service.csrfToken('session', session) : this.visitorCsrf(request);
    if (
      !token ||
      !equalToken(request.headers['x-csrf-token'], token) ||
      (session && !(await this.service.sessionActive(session)))
    ) {
      request.resume();
      return forbidden();
    }
  }

  @Get('csrf')
  async csrf(
    @Req() request: IncomingMessage,
    @Res({ passthrough: true }) response: ServerResponse,
  ) {
    if (request.headers.origin && request.headers.origin !== this.service.config.origin)
      return forbidden();
    const session = this.sessionCookie(request);
    if (session) {
      if (await this.service.sessionActive(session)) {
        return { csrfToken: this.service.csrfToken('session', session) };
      }
      setCookie(response, this.secure, 'session', '', 0);
    }
    const existing = this.visitorCsrf(request);
    if (existing) return { csrfToken: existing };
    const visitor = freshToken();
    setCookie(response, this.secure, 'csrf', visitor);
    return { csrfToken: this.service.csrfToken('visitor', visitor) };
  }

  @Get('account')
  async account(@Req() request: IncomingMessage) {
    const account = await this.service.account(this.sessionCookie(request));
    return account ? { account } : denied();
  }

  @Post('verify')
  @HttpCode(200)
  async verify(
    @Req() request: IncomingMessage,
    @Res({ passthrough: true }) response: ServerResponse,
  ) {
    await this.protect(request);
    const { code } = await readInput(request, contracts.verify.input);
    const result = await this.service.verify(code, clientAddress(request));
    if (typeof result === 'object') return limited(response, result.retryAfter);
    if (!result) return fail(400, 'invalid_code', 'Código de confirmação inválido ou expirado.');
    return { status: 'ok' };
  }

  @Post('login')
  @HttpCode(200)
  async login(
    @Req() request: IncomingMessage,
    @Res({ passthrough: true }) response: ServerResponse,
  ) {
    await this.protect(request);
    const input = await readInput(request, contracts.login.input);
    const session = await this.service.login(
      input,
      clientAddress(request),
      this.sessionCookie(request),
    );
    if (!session) return denied();
    if ('retryAfter' in session) return limited(response, session.retryAfter);
    setCookie(response, this.secure, 'session', session.token, session.seconds);
    setCookie(response, this.secure, 'csrf', '', 0);
    return {
      account: session.account,
      csrfToken: this.service.csrfToken('session', session.token),
    };
  }

  @Post('logout')
  @HttpCode(200)
  async logout(
    @Req() request: IncomingMessage,
    @Res({ passthrough: true }) response: ServerResponse,
  ) {
    await this.protect(request);
    await readInput(request, contracts.logout.input);
    if (!(await this.service.logout(this.sessionCookie(request)))) return denied();
    setCookie(response, this.secure, 'session', '', 0);
    return { status: 'ok' };
  }

  @Post('reauthenticate')
  @HttpCode(200)
  async reauthenticate(
    @Req() request: IncomingMessage,
    @Res({ passthrough: true }) response: ServerResponse,
  ) {
    await this.protect(request);
    const { password } = await readInput(request, contracts.reauthenticate.input);
    const session = await this.service.reauthenticate(
      this.sessionCookie(request),
      password,
      clientAddress(request),
    );
    if (!session) return denied();
    if ('retryAfter' in session) return limited(response, session.retryAfter);
    setCookie(response, this.secure, 'session', session.token, session.seconds);
    return { csrfToken: this.service.csrfToken('session', session.token) };
  }

  @Patch('profile')
  async profile(@Req() request: IncomingMessage) {
    await this.protect(request);
    const input = await readInput(request, contracts.profile.input);
    const account = await this.service.updateAccount(this.sessionCookie(request), input);
    return account ? { account } : denied();
  }

  @Patch('appearance')
  async appearance(@Req() request: IncomingMessage) {
    await this.protect(request);
    const input = await readInput(request, contracts.appearance.input);
    const account = await this.service.updateAccount(this.sessionCookie(request), input);
    return account ? { account } : denied();
  }

  @Get('sessions')
  async sessions(@Req() request: IncomingMessage) {
    const sessions = await this.service.sessions(this.sessionCookie(request));
    return sessions ? { sessions } : denied();
  }

  @Delete('sessions/:id')
  async revoke(@Req() request: IncomingMessage, @Param('id') idParam: string) {
    await this.protect(request);
    await readInput(request, contracts.revokeSession.input);
    const target = id.safeParse(idParam);
    if (!target.success) return invalid();
    const result = await this.service.revoke(this.sessionCookie(request), target.data);
    if (!result) return denied();
    if (result === 'reauthenticate')
      return fail(403, 'reauthentication_required', 'Confirme sua senha.');
    if (result === 'missing') return fail(404, 'session_not_found', 'Sessão indisponível.');
    return { status: 'ok' };
  }
}
