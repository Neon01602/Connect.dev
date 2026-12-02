import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

const COOKIE = "connect_session";
const secret = () => process.env.SESSION_SECRET || process.env.NEXTAUTH_SECRET || "development-only-change-this-secret";
export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return salt + ":" + hash;
}
export function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const actual = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("hex");
}
export async function createSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  const tokenHash = createHmac("sha256", secret()).update(token).digest("hex");
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 14);
  await prisma.userSession.create({ data: { userId, tokenHash, expiresAt } });
  const value = userId + "." + token + "." + sign(userId + "." + token);
  const jar = await cookies();
  jar.set(COOKIE, value, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", expires: expiresAt });
}
export async function getCurrentUser() {
  const jar = await cookies();
  const value = jar.get(COOKIE)?.value;
  if (!value) return null;
  const [userId, token, signature] = value.split(".");
  if (!userId || !token || !signature || sign(userId + "." + token) !== signature) return null;
  const tokenHash = createHmac("sha256", secret()).update(token).digest("hex");
  const session = await prisma.userSession.findFirst({ where: { userId, tokenHash, revokedAt: null, expiresAt: { gt: new Date() } }, include: { user: { include: { profile: true } } } });
  return session?.user ?? null;
}
export async function destroySession() {
  const jar = await cookies();
  const value = jar.get(COOKIE)?.value;
  if (value) {
    const [userId, token] = value.split(".");
    if (userId && token) {
      const tokenHash = createHmac("sha256", secret()).update(token).digest("hex");
      await prisma.userSession.updateMany({ where: { userId, tokenHash, revokedAt: null }, data: { revokedAt: new Date() } });
    }
  }
  jar.delete(COOKIE);
}
