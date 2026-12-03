import crypto from "node:crypto";

const KEY_LEN = 64;
const SCRYPT_OPTIONS: crypto.ScryptOptions = { N: 16384, r: 8, p: 1 };

function deriveScryptKey(password: string, salt: string, keylen: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, keylen, SCRYPT_OPTIONS, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

/**
 * Hashes a plaintext password using scrypt and a random 16-byte salt.
 * Uses colon delimiters so `.env` files never trigger `$` variable expansion.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = await deriveScryptKey(password, salt, KEY_LEN);
  return `scrypt:${salt}:${derived.toString("hex")}`;
}

/**
 * Verifies a plaintext password against a stored `scrypt:<salt>:<hash>` string in constant time.
 */
export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }
  const [, salt, hashHex] = parts;
  if (!salt || !hashHex || !/^[0-9a-f]+$/i.test(hashHex)) {
    return false;
  }

  const storedBuf = Buffer.from(hashHex, "hex");
  const derivedBuf = await deriveScryptKey(password, salt, storedBuf.length);

  if (derivedBuf.byteLength !== storedBuf.byteLength) {
    return false;
  }
  return crypto.timingSafeEqual(derivedBuf, storedBuf);
}
