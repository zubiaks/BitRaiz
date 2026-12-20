import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { recordAuditSafely } from "@/lib/admin/audit";
import { authEnabled, startSession } from "@/lib/auth";
import { pruneExpiredData } from "@/lib/auth/prune";
import { clientIp, signInWithOtp } from "@/lib/auth/email-auth";
import {
  SESSION_COOKIE,
  SESSION_DAYS,
  cookieOptions,
  safeReturnTo,
} from "@/lib/auth/tokens";
import { hashSecret } from "@/lib/auth/email-challenges";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!authEnabled()) {
    return NextResponse.json(
      { ok: false, error: "indisponivel" },
      { status: 503 },
    );
  }

  let body: { email?: unknown; code?: unknown; returnTo?: unknown };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalido" }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email : "";
  const code = typeof body.code === "string" ? body.code : "";
  const returnTo = safeReturnTo(
    typeof body.returnTo === "string" ? body.returnTo : null,
  );
  const ipHash = hashSecret(clientIp(request));

  if (!email || !/^\d{6}$/.test(code)) {
    return NextResponse.json({ ok: false, error: "invalido" }, { status: 400 });
  }

  try {
    const result = await signInWithOtp(email, code);

    if (result.kind === "invalid") {
      await recordAuditSafely({
        action: "email.challenge_rejected",
        actorId: "anonymous",
        targetType: "email_challenge",
        targetId: hashSecret(`${email}:${code}`),
        metadata: { reason: result.reason, channel: "otp" },
        ipHash,
      });

      return NextResponse.json(
        { ok: false, error: "invalido" },
        { status: 400 },
      );
    }

    if (result.kind === "conflict") {
      await recordAuditSafely({
        action: "email.challenge_rejected",
        actorId: "anonymous",
        targetType: "email_challenge",
        targetId: result.challengeId,
        metadata: { reason: "email_in_use", channel: "otp" },
        ipHash,
      });

      return NextResponse.json(
        { ok: false, error: "email_em_uso" },
        { status: 409 },
      );
    }

    const session = await startSession(result.user, result.identityId);
    const response = NextResponse.json({ ok: true, redirect: returnTo });
    response.cookies.set(
      SESSION_COOKIE,
      session,
      cookieOptions(SESSION_DAYS * 24 * 60 * 60),
    );

    await recordAuditSafely({
      action: "email.challenge_verified",
      actorId: result.user.id,
      targetType: "email_challenge",
      targetId: result.challengeId,
      metadata: { channel: "otp" },
      ipHash,
    });

    void pruneExpiredData();

    return response;
  } catch {
    return NextResponse.json({ ok: false, error: "erro" }, { status: 502 });
  }
}
