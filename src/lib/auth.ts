import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { hash, verify } from "@node-rs/argon2";
import { asUser, db } from "./db";
import { hashOf, newToken, vault } from "./vault";
import { isHttps } from "./env";

const DAY = 86_400_000;
const LIFETIME = 14 * DAY;
const IDLE = 3 * DAY;
export const cookieName = () => (isHttps() ? "__Host-mindease" : "mindease");

const ARGON = { algorithm: 2 as const /* Argon2id */, memoryCost: 19_456, timeCost: 2, parallelism: 1 };
export const hashPassword = (p: string) => hash(p, ARGON);
let decoy: Promise<string> | undefined;
/** Always does the same amount of work, so timing does not reveal whether an account exists. */
export async function checkPassword(stored: string | undefined, given: string) {
  const ok = await verify(stored ?? (await (decoy ??= hashPassword(newToken()))), given).catch(() => false);
  return Boolean(stored) && ok;
}

export async function startAuthSession(userId: string) {
  const token = newToken();
  const expiresAt = new Date(Date.now() + LIFETIME);
  await db.authSession.deleteMany({ where: { userId, expiresAt: { lt: new Date() } } });
  await db.authSession.create({ data: { tokenHash: hashOf("session", token), userId, expiresAt } });
  (await cookies()).set(cookieName(), token, { httpOnly: true, secure: isHttps(), sameSite: "lax", path: "/", expires: expiresAt });
}

export async function endAuthSession() {
  const jar = await cookies();
  const token = jar.get(cookieName())?.value;
  if (token) await db.authSession.deleteMany({ where: { tokenHash: hashOf("session", token) } });
  jar.set(cookieName(), "", { httpOnly: true, secure: isHttps(), sameSite: "lax", path: "/", maxAge: 0 });
}

export const currentUser = cache(async () => {
  const token = (await cookies()).get(cookieName())?.value;
  if (!token || token.length > 100) return null;
  const tokenHash = hashOf("session", token);
  const found = await db.authSession.findUnique({ where: { tokenHash }, include: { user: true } });
  if (!found) return null;
  const now = Date.now();
  if (found.expiresAt.getTime() < now || found.lastUsedAt.getTime() < now - IDLE) {
    await db.authSession.deleteMany({ where: { tokenHash } });
    return null;
  }
  if (found.lastUsedAt.getTime() < now - 10 * 60_000)
    await db.authSession.updateMany({ where: { tokenHash }, data: { lastUsedAt: new Date() } });
  const { id, email, displayName, role, dataKey } = found.user;
  const preferences = await asUser(id, (tx) => tx.userPreference.findUniqueOrThrow({ where: { userId: id } }));
  return { id, email, displayName, role, preferences, vault: vault({ id, dataKey }) };
});
export type CurrentUser = NonNullable<Awaited<ReturnType<typeof currentUser>>>;

export async function requireUser({ onboarded = true } = {}): Promise<CurrentUser> {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (onboarded && !user.preferences.onboardedAt) redirect("/onboarding");
  return user;
}
