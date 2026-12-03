import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

const COOKIE = "connect_session";
const JWT_ISSUER = "connect.dev";
const JWT_AUDIENCE = "connect.dev";
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 14;

type SessionClaims = {
  sub: string;
  jti: string;
  iat: number;
  exp: number;
  iss: string;
  aud: string;
};

function secret() {
  const value = process.env.SESSION_SECRET || process.env.NEXTAUTH_SECRET;
  if (value) {
    if (process.env.NODE_ENV === "production" && value.length < 32) {
      throw new Error("SESSION_SECRET must contain at least 32 characters in production.");
    }
    return value;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("Set SESSION_SECRET before deploying Connect.dev.");
  }
  return "connect-dev-local-development-secret-change-before-deployment";
}

function encode(value: object | string) {
  return Buffer.from(typeof value === "string" ? value : JSON.stringify(value)).toString("base64url");
}

function tokenHash(token: string) {
  return createHmac("sha256", secret()).update(token).digest("hex");
}

function signJwt(userId: string) {
  const now = Math.floor(Date.now() / 1000);
  const claims: SessionClaims = {
    sub: userId,
    jti: randomBytes(32).toString("base64url"),
    iat: now,
    exp: now + SESSION_DURATION_SECONDS,
    iss: JWT_ISSUER,
    aud: JWT_AUDIENCE
  };
  const unsigned = encode({ alg: "HS256", typ: "JWT" }) + "." + encode(claims);
  const signature = createHmac("sha256", secret()).update(unsigned).digest("base64url");
  return { token: unsigned + "." + signature, claims };
}

function verifyJwt(token: string): SessionClaims | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const [headerPart, payloadPart, signaturePart] = parts;
  if (!headerPart || !payloadPart || !signaturePart) return null;

  try {
    const header = JSON.parse(Buffer.from(headerPart, "base64url").toString("utf8")) as { alg?: string; typ?: string };
    if (header.alg !== "HS256" || header.typ !== "JWT") return null;

    const unsigned = headerPart + "." + payloadPart;
    const expected = createHmac("sha256", secret()).update(unsigned).digest();
    const actual = Buffer.from(signaturePart, "base64url");
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;

    const claims = JSON.parse(Buffer.from(payloadPart, "base64url").toString("utf8")) as Partial<SessionClaims>;
    const now = Math.floor(Date.now() / 1000);
    if (
      typeof claims.sub !== "string" ||
      typeof claims.jti !== "string" ||
      typeof claims.iat !== "number" ||
      typeof claims.exp !== "number" ||
      claims.iss !== JWT_ISSUER ||
      claims.aud !== JWT_AUDIENCE ||
      claims.iat > now + 60 ||
      claims.exp <= now ||
      claims.exp <= claims.iat
    ) return null;

    return claims as SessionClaims;
  } catch {
    return null;
  }
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return salt + ":" + hash;
}

export function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  try {
    const actual = scryptSync(password, salt, 64);
    const expected = Buffer.from(hash, "hex");
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export async function createSession(userId: string) {
  const { token, claims } = signJwt(userId);
  const expiresAt = new Date(claims.exp * 1000);

  // Store only a keyed hash so the database never contains a reusable JWT.
  await prisma.userSession.create({
    data: {
      userId,
      tokenHash: tokenHash(token),
      expiresAt
    }
  });

  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt
  });
}

export async function getCurrentUser() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;

  const claims = verifyJwt(token);
  if (!claims) return null;

  const session = await prisma.userSession.findFirst({
    where: {
      userId: claims.sub,
      tokenHash: tokenHash(token),
      revokedAt: null,
      expiresAt: { gt: new Date() }
    },
    include: { user: { include: { profile: true } } }
  });

  return session?.user ?? null;
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;

  if (token) {
    const claims = verifyJwt(token);
    if (claims) {
      await prisma.userSession.updateMany({
        where: {
          userId: claims.sub,
          tokenHash: tokenHash(token),
          revokedAt: null
        },
        data: { revokedAt: new Date() }
      });
    }
  }

  jar.delete(COOKIE);
}
