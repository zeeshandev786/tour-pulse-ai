import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { env } from '../config/env.js';

// `v` is `number` rather than the literal `1` so Mongoose's inferred subdocument type (which widens
// numeric literals) is assignable here too — the schema still only ever writes 1 at runtime.
export type EncryptedSecret = { v: number; iv: string; tag: string; ct: string };

const ALGO = 'aes-256-gcm';
const IV_BYTES = 12;

function key(): Buffer {
  if (!env.CODES_ENCRYPTION_KEY) throw new Error('CODES_ENCRYPTION_KEY is not set');
  return env.CODES_ENCRYPTION_KEY;
}

export function encryptSecret(plain: string): EncryptedSecret {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGO, key(), iv);
  const ct = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  return { v: 1, iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), ct: ct.toString('base64') };
}

export function decryptSecret(secret: EncryptedSecret): string {
  const decipher = createDecipheriv(ALGO, key(), Buffer.from(secret.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(secret.tag, 'base64'));
  const plain = Buffer.concat([decipher.update(Buffer.from(secret.ct, 'base64')), decipher.final()]);
  return plain.toString('utf8');
}
