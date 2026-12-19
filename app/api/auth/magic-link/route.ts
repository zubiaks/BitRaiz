import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { authEnabled } from "@/lib/auth";
import { clientIp, requestMagicLinkEmail } from "@/lib/auth/email-auth";
import { emailConfig } from "@/lib/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!authEnabled() || !emailConfig()) {
    return NextResponse.json(
      {
        error: "indisponivel",
        message: "O login por e-mail ainda não está disponível.",
      },
      { status: 503 },
    );
  }

  let body: { email?: unknown };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "invalido", message: "Corpo inválido." },
      { status: 400 },
    );
  }

  const email = typeof body.email === "string" ? body.email : "";

  const result = await requestMagicLinkEmail({
    email,
    ip: clientIp(request),
    userAgent: request.headers.get("user-agent") ?? "",
  });

  if (!result.ok) {
    if (result.reason === "invalid_email") {
      return NextResponse.json(
        { error: "invalido", message: "Escreve um endereço de e-mail válido." },
        { status: 400 },
      );
    }

    if (result.reason === "rate_limited") {
      return NextResponse.json(
        {
          error: "muitos_pedidos",
          message: "Muitos pedidos. Tenta novamente em alguns minutos.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(result.retryAfterSeconds ?? 900),
          },
        },
      );
    }

    return NextResponse.json(
      {
        error: "erro",
        message: "Não foi possível processar o pedido. Tenta outra vez.",
      },
      { status: 502 },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      message:
        "Se este endereço puder receber correio, enviámos um link de acesso.",
    },
    { status: 202 },
  );
}
