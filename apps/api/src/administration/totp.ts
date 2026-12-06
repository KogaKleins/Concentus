import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { Secret, TOTP } from 'otpauth';

export function newSecret() {
  return new Secret({ size: 20 }).base32;
}

export function totpStep(secret: string, token: string, timestamp: number) {
  const authenticator = new TOTP({
    secret: Secret.fromBase32(secret),
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
  });
  const delta = authenticator.validate({ token, timestamp, window: 1 });
  return delta === null ? null : Math.floor(timestamp / 30_000) + delta;
}

export function sealSecret(key: Buffer, account: string, secret: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(account));
  const ciphertext = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), ciphertext]
    .map((value) => value.toString('base64url'))
    .join('.');
}

export function openSecret(key: Buffer, account: string, value: string) {
  const [iv, tag, ciphertext, extra] = value.split('.');
  if (!iv || !tag || !ciphertext || extra !== undefined)
    throw new Error('Formato de cifra inválido.');
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64url'));
  decipher.setAAD(Buffer.from(account));
  decipher.setAuthTag(Buffer.from(tag, 'base64url'));
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertext, 'base64url')),
    decipher.final(),
  ]).toString('utf8');
}
