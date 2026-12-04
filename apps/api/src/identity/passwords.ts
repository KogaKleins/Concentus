import { argon2, createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const parameters = { memory: 19_456, passes: 2, parallelism: 1, tagLength: 32 };
const encoding = '$argon2id$v=19$m=19456,t=2,p=1$';
const hashPattern = /^\$argon2id\$v=19\$m=19456,t=2,p=1\$([A-Za-z0-9+/]{22})\$([A-Za-z0-9+/]{43})$/;
const absentAccount =
  encoding + 'AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
const common = new Set(['passwordpassword', 'concentusconcentus', '123456789012345']);
let blocked: Set<string> | undefined;

export function digest(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

export function validNewPassword(password: string, email: string) {
  const normalized = password.normalize('NFC');
  const length = [...normalized].length;
  if (length < 15 || length > 128 || Buffer.from(normalized).toString() !== normalized)
    return false;
  const folded = normalized.trim().toLowerCase();
  blocked ??= new Set(
    readFileSync(resolve(__dirname, '../../identity-data/blocked-passwords.sha256'), 'utf8')
      .trimEnd()
      .split('\n'),
  );
  return (
    folded.length > 0 && folded !== email && !common.has(folded) && !blocked.has(digest(folded))
  );
}

function derive(password: string, nonce: Buffer) {
  return new Promise<Buffer>((accept, reject) =>
    argon2(
      'argon2id',
      { ...parameters, message: Buffer.from(password.normalize('NFC')), nonce },
      (error, value) => (error ? reject(error) : accept(value)),
    ),
  );
}

function base64(value: Buffer) {
  return value.toString('base64').replace(/=+$/, '');
}

export async function hashPassword(password: string) {
  const nonce = randomBytes(16);
  return encoding + base64(nonce) + '$' + base64(await derive(password, nonce));
}

export async function checkPassword(password: string, stored: string | undefined) {
  const parts = hashPattern.exec(stored ?? absentAccount);
  const salt = Buffer.from(parts?.[1] ?? 'AAAAAAAAAAAAAAAAAAAAAA', 'base64');
  const hash = Buffer.from(parts?.[2] ?? 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA', 'base64');
  const equal = timingSafeEqual(await derive(password, salt), hash);
  return equal && Boolean(stored && parts);
}
