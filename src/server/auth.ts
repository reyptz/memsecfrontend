import "server-only";

import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/utils/session";
import { COLLECTIONS, getDb } from "./mongo";

/**
 * Dashboard accounts. The audit backend has no notion of users, so the
 * dashboard authenticates its own users and keeps their data in its own
 * MongoDB collections. Passwords are hashed with scrypt; session tokens are
 * random and only their SHA-256 is stored.
 */

export const MIN_PASSWORD_LENGTH = 10;
const MAX_PASSWORD_LENGTH = 128; // bounds scrypt's CPU/memory cost
export const SESSION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

const SCRYPT = { N: 16_384, r: 8, p: 1, keyLength: 32 };
const EMAIL_RE = /^[^@\s]{1,64}@[^@\s]{1,255}\.[^@\s]{2,}$/;

export interface User {
  id: string;
  email: string;
  createdAt: string;
}

interface UserDocument extends User {
  passwordHash: string;
}

export class AuthInputError extends Error {}

export function normalizeEmail(raw: string): string {
  const email = raw.trim().toLowerCase();
  if (email.length > 254 || !EMAIL_RE.test(email)) throw new AuthInputError("Adresse e-mail invalide.");
  return email;
}

export function validatePassword(password: string): void {
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new AuthInputError(`Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères.`);
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    throw new AuthInputError(`Le mot de passe ne doit pas dépasser ${MAX_PASSWORD_LENGTH} caractères.`);
  }
}

function derive(password: string, salt: Buffer, params = SCRYPT): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(
      password,
      salt,
      params.keyLength,
      { N: params.N, r: params.r, p: params.p, maxmem: 64 * 1024 * 1024 },
      (error, key) => (error ? reject(error) : resolve(key)),
    );
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString("hex")}$${key.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, n, r, p, saltHex, keyHex] = stored.split("$");
  if (scheme !== "scrypt" || !saltHex || !keyHex) return false;
  try {
    const expected = Buffer.from(keyHex, "hex");
    const candidate = await derive(password, Buffer.from(saltHex, "hex"), {
      N: Number(n),
      r: Number(r),
      p: Number(p),
      keyLength: expected.length,
    });
    return candidate.length === expected.length && timingSafeEqual(candidate, expected);
  } catch {
    return false;
  }
}

// Verified when the email is unknown, so response time does not reveal whether an account exists.
const dummyHash = hashPassword(randomBytes(16).toString("hex"));

const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");

const publicUser = ({ id, email, createdAt }: User): User => ({ id, email, createdAt });

/* --------------------------- login rate limit --------------------------- */

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;
const failures = new Map<string, number[]>();

function recentFailures(email: string): number[] {
  const now = Date.now();
  const recent = (failures.get(email) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length) failures.set(email, recent);
  else failures.delete(email);
  return recent;
}

/* ------------------------------ operations ------------------------------ */

export type AuthResult =
  | { ok: true; user: User; token: string; expiresAt: Date }
  | { ok: false; status: 401 | 409 | 422 | 429; message: string };

async function openSession(user: User): Promise<{ token: string; expiresAt: Date }> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_LIFETIME_MS);
  const db = await getDb();
  await db.collection(COLLECTIONS.sessions).insertOne({
    tokenHash: tokenHash(token),
    userId: user.id,
    createdAt: new Date(),
    expiresAt,
  });
  return { token, expiresAt };
}

export async function register(rawEmail: string, password: string): Promise<AuthResult> {
  let email: string;
  try {
    email = normalizeEmail(rawEmail);
    validatePassword(password);
  } catch (error) {
    return { ok: false, status: 422, message: (error as Error).message };
  }
  const user: UserDocument = {
    id: randomUUID().replace(/-/g, ""),
    email,
    createdAt: new Date().toISOString(),
    passwordHash: await hashPassword(password),
  };
  const db = await getDb();
  try {
    await db.collection<UserDocument>(COLLECTIONS.users).insertOne({ ...user });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      return { ok: false, status: 409, message: "Un compte existe déjà avec cet e-mail." };
    }
    throw error;
  }
  return { ok: true, user: publicUser(user), ...(await openSession(user)) };
}

const INVALID_CREDENTIALS = "E-mail ou mot de passe incorrect.";

export async function login(rawEmail: string, password: string): Promise<AuthResult> {
  let email: string;
  try {
    email = normalizeEmail(rawEmail);
  } catch {
    return { ok: false, status: 401, message: INVALID_CREDENTIALS };
  }
  if (recentFailures(email).length >= MAX_FAILURES) {
    return { ok: false, status: 429, message: "Trop de tentatives. Réessayez dans quelques minutes." };
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return { ok: false, status: 401, message: INVALID_CREDENTIALS };
  }

  const db = await getDb();
  const user = await db
    .collection<UserDocument>(COLLECTIONS.users)
    .findOne({ email }, { projection: { _id: 0 } });
  const valid = user
    ? await verifyPassword(password, user.passwordHash)
    : (await verifyPassword(password, await dummyHash), false);

  if (!user || !valid) {
    failures.set(email, [...recentFailures(email), Date.now()]);
    return { ok: false, status: 401, message: INVALID_CREDENTIALS };
  }
  failures.delete(email);
  return { ok: true, user: publicUser(user), ...(await openSession(user)) };
}

export async function logout(token: string): Promise<void> {
  const db = await getDb();
  await db.collection(COLLECTIONS.sessions).deleteOne({ tokenHash: tokenHash(token) });
}

/** The signed-in user for this request, or `null` (missing, unknown or expired session). */
export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const db = await getDb();
  const session = await db
    .collection<{ userId: string; expiresAt: Date }>(COLLECTIONS.sessions)
    .findOne({ tokenHash: tokenHash(token) });
  if (!session || session.expiresAt.getTime() <= Date.now()) return null;
  const user = await db
    .collection<UserDocument>(COLLECTIONS.users)
    .findOne({ id: session.userId }, { projection: { _id: 0 } });
  return user ? publicUser(user) : null;
}
