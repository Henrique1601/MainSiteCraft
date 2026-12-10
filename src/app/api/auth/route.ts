import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createSessionToken,
  isAuthorizedSession,
  isPinEnabled,
  SESSION_COOKIE_NAME,
  verifyPin,
} from "@/lib/auth";

const AuthRequestSchema = z.object({
  pin: z.string().optional(),
  action: z.enum(["login", "logout"]).default("login"),
});

export async function GET() {
  const authenticated = await isAuthorizedSession();
  return NextResponse.json({
    pinEnabled: isPinEnabled(),
    authenticated,
  });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = AuthRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Requisição inválida" }, { status: 400 });
  }

  if (parsed.data.action === "logout") {
    const res = NextResponse.json({ authenticated: false });
    res.cookies.delete(SESSION_COOKIE_NAME);
    return res;
  }

  if (!verifyPin(parsed.data.pin ?? "")) {
    return NextResponse.json({ error: "PIN incorreto" }, { status: 401 });
  }

  const res = NextResponse.json({ authenticated: true });
  if (isPinEnabled()) {
    res.cookies.set(SESSION_COOKIE_NAME, createSessionToken(), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
  }
  return res;
}
