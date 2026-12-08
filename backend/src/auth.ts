import type { Request, Response } from "express";
import jwt from "jsonwebtoken";

export const AUTH_COOKIE = "learnloop_token";

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET must be set to at least 32 characters.");
  }
  return secret;
}

function getJwtTtlSeconds(): number {
  const ttlSeconds = Number(process.env.JWT_TTL_SECONDS ?? 604800);
  if (!Number.isSafeInteger(ttlSeconds) || ttlSeconds <= 0) {
    throw new Error("JWT_TTL_SECONDS must be a positive integer.");
  }
  return ttlSeconds;
}

export function assertAuthConfig(): void {
  getJwtSecret();
  getJwtTtlSeconds();
}

export function createAuthToken(userId: string): string {
  return jwt.sign({ sub: userId }, getJwtSecret(), { expiresIn: getJwtTtlSeconds() });
}

export function readAuthToken(token: string): string | null {
  try {
    const payload = jwt.verify(token, getJwtSecret());
    if (typeof payload === "string" || typeof payload.sub !== "string") {
      return null;
    }
    return payload.sub;
  } catch {
    return null;
  }
}

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === "true",
    sameSite: "lax" as const,
    path: "/",
    maxAge: getJwtTtlSeconds() * 1000,
  };
}

export function setAuthCookie(res: Response, userId: string): void {
  res.cookie(AUTH_COOKIE, createAuthToken(userId), cookieOptions());
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(AUTH_COOKIE, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === "true",
    sameSite: "lax",
    path: "/",
  });
}

export function getTokenFromRequest(req: Request): string | undefined {
  const token = req.cookies?.[AUTH_COOKIE];
  return typeof token === "string" ? token : undefined;
}
