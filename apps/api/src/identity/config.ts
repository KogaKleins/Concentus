const loopbackHosts = new Set(['127.0.0.1', 'localhost', '[::1]']);

function localIdentityEnabled() {
  if (process.env.CONCENTUS_LOCAL_IDENTITY !== '1') return false;
  if (process.env.NODE_ENV === 'production')
    throw new Error('Modo de identidade local em produção.');
  return true;
}

export function localDatabaseUrl() {
  if (!localIdentityEnabled() || !process.env.DATABASE_URL) {
    throw new Error('Operação requer autorização local e banco local.');
  }
  const url = new URL(process.env.DATABASE_URL);
  const socket = url.searchParams.get('host');
  const knownSocket =
    socket === '/var/run/postgresql' &&
    url.pathname === '/concentus_browser' &&
    url.searchParams.size === 1;
  if (
    !['postgresql:', 'postgres:'].includes(url.protocol) ||
    !loopbackHosts.has(url.hostname) ||
    (url.search !== '' && !knownSocket) ||
    !url.pathname.slice(1)
  ) {
    throw new Error('A conexão para provisionamento deve usar um banco local.');
  }
  return url;
}

export function identityConfig() {
  const local = localIdentityEnabled();
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return null;
  const origin = new URL(process.env.CONCENTUS_ORIGIN ?? '');
  const secret = process.env.CONCENTUS_IDENTITY_SECRET ?? '';
  if (
    origin.href !== origin.origin + '/' ||
    (origin.protocol !== 'https:' &&
      !(local && origin.protocol === 'http:' && loopbackHosts.has(origin.hostname))) ||
    !/^[a-f0-9]{64}$/i.test(secret)
  ) {
    throw new Error('Origem ou chave de identidade inválida.');
  }
  return {
    origin: origin.origin,
    secret: Buffer.from(secret, 'hex'),
    secure: origin.protocol === 'https:',
    connectionString,
  };
}

export type IdentityConfig = NonNullable<ReturnType<typeof identityConfig>>;
