import { hashPassword } from "../src/server/auth/password";

const password = process.argv[2];
if (!password) {
  console.error('Usage: bun run scripts/hash-password.ts "<your-password>"');
  process.exit(1);
}

const hash = await hashPassword(password);
console.log(hash);
