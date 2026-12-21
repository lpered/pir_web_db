import { createClerkClient, verifyToken } from "@clerk/backend";
import type { Request } from "express";

export function assertAuthConfig(): void {
  if (!process.env.CLERK_SECRET_KEY) {
    throw new Error("CLERK_SECRET_KEY must be set.");
  }
}

export async function getClerkUserId(req: Request): Promise<string | null> {
  const authorization = req.header("authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : undefined;
  if (!token) return null;

  try {
    const payload = await verifyToken(token, { secretKey: process.env.CLERK_SECRET_KEY });
    return payload.sub;
  } catch {
    return null;
  }
}

export async function getVerifiedClerkEmail(clerkUserId: string): Promise<string | null> {
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) return null;

  const clerk = createClerkClient({ secretKey });
  const user = await clerk.users.getUser(clerkUserId);
  const primaryEmail = user.emailAddresses.find(
    (emailAddress) => emailAddress.id === user.primaryEmailAddressId,
  );
  const emailAddress = primaryEmail?.verification?.status === "verified"
    ? primaryEmail
    : user.emailAddresses.find((email) => email.verification?.status === "verified");
  return emailAddress?.emailAddress.trim().toLowerCase() ?? null;
}
