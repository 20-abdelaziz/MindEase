// Envelope encryption. A master key (environment) wraps one random key per user;
// the user key encrypts their content with AES-256-GCM. The additional data binds
// each ciphertext to its owner and field, so rows cannot be swapped around.
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";

export function seal(key: Buffer, data: Buffer, context: string): Buffer {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(context));
  const body = Buffer.concat([cipher.update(data), cipher.final()]);
  return Buffer.concat([Buffer.from([1]), iv, cipher.getAuthTag(), body]);
}

export function open(key: Buffer, sealed: Buffer, context: string): Buffer {
  if (sealed.length < 29 || sealed[0] !== 1) throw new Error("Unknown ciphertext format");
  const decipher = createDecipheriv("aes-256-gcm", key, sealed.subarray(1, 13));
  decipher.setAAD(Buffer.from(context));
  decipher.setAuthTag(sealed.subarray(13, 29));
  return Buffer.concat([decipher.update(sealed.subarray(29)), decipher.final()]);
}

export type Vault = {
  lock: (value: unknown, field: string) => string;
  unlock: <T>(sealed: string, field: string) => T;
  lockBytes: (data: Buffer, field: string) => Buffer;
  unlockBytes: (data: Buffer, field: string) => Buffer;
};

export function vaultFor(master: Buffer, userId: string, wrappedKey: string): Vault {
  const key = open(master, Buffer.from(wrappedKey, "base64"), `key:${userId}`);
  const ctx = (field: string) => `${userId}:${field}`;
  return {
    lock: (value, field) => seal(key, Buffer.from(JSON.stringify(value)), ctx(field)).toString("base64"),
    unlock: (sealed, field) => JSON.parse(open(key, Buffer.from(sealed, "base64"), ctx(field)).toString("utf8")),
    lockBytes: (data, field) => seal(key, data, ctx(field)),
    unlockBytes: (data, field) => open(key, data, ctx(field)),
  };
}

export const newWrappedKey = (master: Buffer, userId: string) =>
  seal(master, randomBytes(32), `key:${userId}`).toString("base64");

export const newToken = () => randomBytes(32).toString("base64url");
export const keyedHash = (key: Buffer, purpose: string, value: string) =>
  createHmac("sha256", key).update(`${purpose}:${value}`).digest("base64url");
