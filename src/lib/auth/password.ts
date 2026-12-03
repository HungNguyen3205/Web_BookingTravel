import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

/**
 * scrypt password hashing in "salt:hexHash" format.
 * Byte-for-byte compatible with the legacy server.mjs, so imported accounts keep their passwords.
 */
export function hashPassword(password: string, salt = randomBytes(16).toString("hex")): string {
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function verifyPassword(password: string, digest: string): boolean {
  const [salt] = digest.split(":");
  if (!salt) return false;
  const expected = Buffer.from(digest);
  const actual = Buffer.from(hashPassword(password, salt));
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export const MIN_PASSWORD_LENGTH = 12;
