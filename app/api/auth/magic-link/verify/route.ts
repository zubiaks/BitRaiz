import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { recordAuditSafely } from "@/lib/admin/audit";
import { authEnabled, startSession } from "@/lib/auth";
import { pruneExpiredData } from "@/lib/auth/prune";
import { clientIp, signInWithMagicLink } from "@/lib/auth/email-auth";
import { getEmailChallengeStore } from "@/lib/auth/email-store";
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

  let body: { token?: unknown; returnTo?: unknown };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "invalido" }, { status: 400 });
  }

  const token = typeof body.token === "string" ? body.token : "";
  if (!token || token.length > 512) {
    return NextResponse.json({ ok: false, error: "invalido" }, { status: 400 });
  }

  const returnTo = safeReturnTo(
    typeof body.returnTo === "string" ? body.returnTo : null,
  );
  const ipHash = hashSecret(clientIp(request));

  try {
    const store = await getEmailChallengeStore();
    const challenge = await store.consumeBySecret(
      hashSecret(token),
      "magic_link",
    );

    if (!challenge) {
      await recordAuditSafely({
        action: "email.challenge_rejected",
        actorId: "anonymous",
        targetType: "email_challenge",
        targetId: hashSecret(token),
        metadata: { reason: "invalid" },
        ipHash,
      });

      return NextResponse.json(
        { ok: false, error: "invalido" },
        { status: 400 },
      );
    }

    const result = await signInWithMagicLink(challenge.emailNormalized);

    if (result.kind === "conflict") {
      await recordAuditSafely({
        action: "email.challenge_rejected",
        actorId: "anonymous",
        targetType: "email_challenge",
        targetId: challenge.id,
        metadata: { reason: "email_in_use" },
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
      targetId: challenge.id,
      metadata: { channel: "magic_link" },
      ipHash,
    });

    void pruneExpiredData();

    return response;
  } catch {
    return NextResponse.json({ ok: false, error: "erro" }, { status: 502 });
  }
}
