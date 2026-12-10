import crypto from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "msc_session";

function getAdminPin(): string {
  return process.env.ADMIN_PIN?.trim() ?? "";
}

function getSigningSecret(): string {
  return process.env.SESSION_SECRET?.trim() || getAdminPin() || "mainsitecraft-dev";
}

export function isPinEnabled(): boolean {
  return getAdminPin().length > 0;
}

export function verifyPin(candidate: string): boolean {
  const expected = getAdminPin();
  if (!expected) return true;
  const a = Buffer.from(candidate);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createSessionToken(): string {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 7; // 7 days
  const payload = String(exp);
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("hex");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!isPinEnabled()) return true;
  if (!token) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const exp = Number(payload);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;
  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("hex");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function isAuthorizedSession(): Promise<boolean> {
  if (!isPinEnabled()) return true;
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE_NAME)?.value);
}

export function isAuthorizedWorkerOrSession(
  request: Request,
  cookieToken: string | undefined
): boolean {
  const workerSecret = process.env.WORKER_SECRET?.trim();
  const headerSecret = request.headers.get("x-worker-secret");
  if (workerSecret && headerSecret === workerSecret) {
    return true;
  }
  return verifySessionToken(cookieToken);
}
