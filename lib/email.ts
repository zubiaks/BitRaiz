import "server-only";

export type EmailConfig = {
  apiKey: string;
  from: string;
};

export type SendEmailResult =
  { ok: true; id: string } | { ok: false; error: string };

export function emailConfig(): EmailConfig | null {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();

  if (!apiKey || !from) return null;

  return { apiKey, from };
}

export function emailAuthEnabled(): boolean {
  return (
    Boolean(process.env.COMMUNITY_DATABASE_URL?.trim()) &&
    emailConfig() !== null
  );
}

async function sendResendEmail(input: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<SendEmailResult> {
  const config = emailConfig();

  if (!config) return { ok: false, error: "nao-configurada" };

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: config.from,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) return { ok: false, error: `resend-${response.status}` };

    const payload = (await response.json()) as { id?: string };
    return { ok: true, id: payload.id ?? "" };
  } catch {
    return { ok: false, error: "envio-falhou" };
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function magicLinkEmail(input: {
  url: string;
  expiresInMinutes: number;
}): { subject: string; html: string; text: string } {
  const url = escapeHtml(input.url);
  const minutes = Math.max(1, Math.round(input.expiresInMinutes));

  return {
    subject: "BitRaiz — entra com um link",
    html: `<div style="font-family:system-ui,-apple-system,'Segoe UI',sans-serif;background:#f4f6f8;padding:24px;color:#111">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;padding:28px">
    <p style="margin:0 0 8px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#555">BitRaiz</p>
    <h1 style="margin:0 0 12px;font-size:22px;line-height:1.25;color:#111">Entra no BitRaiz</h1>
    <p style="margin:0 0 20px;font-size:15px;line-height:1.5;color:#333">Confirma o teu endereço de e-mail para abrir uma sessão. Este link só pode ser usado uma vez.</p>
    <p style="margin:0 0 24px"><a href="${url}" style="display:inline-block;background:#111;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600">Abrir sessão</a></p>
    <p style="margin:0 0 16px;font-size:13px;line-height:1.5;color:#555">O link vale ${minutes} minutos. Se não podes clicar, copia este endereço:<br><a href="${url}" style="color:#111;word-break:break-all">${url}</a></p>
    <p style="margin:0;font-size:12px;line-height:1.5;color:#777">Se não pediste este e-mail, ignora-a. Não partilhas este link.</p>
  </div>
</div>`,
    text: `Entra no BitRaiz: ${input.url}\n\nEste link vale ${minutes} minutos e só pode ser usado uma vez. Se não pediste este e-mail, ignora-o.`,
  };
}

export async function sendMagicLinkEmail(input: {
  to: string;
  url: string;
  expiresAt: string;
}): Promise<SendEmailResult> {
  const minutes = Math.max(
    1,
    Math.round((Date.parse(input.expiresAt) - Date.now()) / 60_000),
  );
  const { subject, html, text } = magicLinkEmail({
    url: input.url,
    expiresInMinutes: minutes,
  });

  return sendResendEmail({ to: input.to, subject, html, text });
}

export function otpEmail(input: { code: string; expiresInMinutes: number }): {
  subject: string;
  html: string;
  text: string;
} {
  const code = escapeHtml(input.code);
  const minutes = Math.max(1, Math.round(input.expiresInMinutes));

  return {
    subject: "BitRaiz — o teu código de acesso",
    html: `<div style="font-family:system-ui,-apple-system,'Segoe UI',sans-serif;background:#f4f6f8;padding:24px;color:#111">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;padding:28px">
    <p style="margin:0 0 8px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#555">BitRaiz</p>
    <h1 style="margin:0 0 12px;font-size:22px;line-height:1.25;color:#111">O teu código de acesso</h1>
    <p style="margin:0 0 20px;font-size:15px;line-height:1.5;color:#333">Usa este código de 6 dígitos para entrar na BitRaiz. O código só pode ser usado uma vez.</p>
    <p style="margin:0 0 24px;font-size:30px;letter-spacing:.22em;color:#111">${code}</p>
    <p style="margin:0 0 16px;font-size:13px;line-height:1.5;color:#555">O código vale ${minutes} minutos. Se não podes introduzi-lo, pede outro na página de entrada.</p>
    <p style="margin:0;font-size:12px;line-height:1.5;color:#777">Se não pediste este e-mail, ignora-a. Não partilhes este código.</p>
  </div>
</div>`,
    text: `O teu código de acesso ao BitRaiz é ${input.code}.\n\nVale ${minutes} minutos e só pode ser usado uma vez. Se não pediste este e-mail, ignora-o.`,
  };
}

export async function sendOtpEmail(input: {
  to: string;
  code: string;
  expiresAt: string;
}): Promise<SendEmailResult> {
  const minutes = Math.max(
    1,
    Math.round((Date.parse(input.expiresAt) - Date.now()) / 60_000),
  );
  const { subject, html, text } = otpEmail({
    code: input.code,
    expiresInMinutes: minutes,
  });

  return sendResendEmail({ to: input.to, subject, html, text });
}

/** Conteúdo do e-mail de alerta de segurança. */
export function securityAlertEmail(input: {
  to: string;
  event:
    "nova_identidade" | "sessoes_revogadas" | "codigos_recuperacao_regenerados";
  handle: string;
  detail?: string;
}): { subject: string; html: string; text: string } {
  const handle = escapeHtml(input.handle);
  const detail = input.detail ? `<p>${escapeHtml(input.detail)}</p>` : "";
  const detailText = input.detail ? `\n${input.detail}` : "";

  const configs: Record<
    string,
    { subject: string; body: string; bodyText: string }
  > = {
    nova_identidade: {
      subject: "BitRaiz — novo método de entrada associado",
      body: `
        <p>Olá, <strong>${handle}</strong>.</p>
        <p>Foi associado um novo método de entrada à tua conta do BitRaiz.</p>
        ${detail}
        <p>Se não foste tu, acede às tuas definições de conta e revoga sessões ou identidades suspeitas o quanto antes.</p>
      `,
      bodyText: `
        Olá, ${handle}.
        Foi associado um novo método de entrada à tua conta do BitRaiz.
        ${detailText}
        Se não foste tu, acede às tuas definições de conta e revoga sessões ou identidades suspeitas o quanto antes.
      `,
    },
    sessoes_revogadas: {
      subject: "BitRaiz — todas as sessões foram revogadas",
      body: `
        <p>Olá, <strong>${handle}</strong>.</p>
        <p>Todas as sessões da tua conta do BitRaiz foram revogadas (logout em todo o lado).</p>
        ${detail}
        <p>Se não foste tu, alguém pode ter acedido à tua conta. Altera a palavra-passe do teu provedor de entrada e revisa as identidades associadas.</p>
      `,
      bodyText: `
        Olá, ${handle}.
        Todas as sessões da tua conta do BitRaiz foram revogadas (logout em todo o lado).
        ${detailText}
        Se não foste tu, alguém pode ter acedido à tua conta. Altera a palavra-passe do teu provedor de entrada e revisa as identidades associadas.
      `,
    },
    codigos_recuperacao_regenerados: {
      subject: "BitRaiz — códigos de recuperação regenerados",
      body: `
        <p>Olá, <strong>${handle}</strong>.</p>
        <p>Os teus códigos de recuperação do BitRaiz foram regenerados. Os códigos anteriores deixaram de ser válidos.</p>
        ${detail}
        <p>Se não foste tu, alguém pode ter acedido à tua conta. Revoga todas as sessões nas tuas definições de conta.</p>
      `,
      bodyText: `
        Olá, ${handle}.
        Os teus códigos de recuperação do BitRaiz foram regenerados. Os códigos anteriores deixaram de ser válidos.
        ${detailText}
        Se não foste tu, alguém pode ter acedido à tua conta. Revoga todas as sessões nas tuas definições de conta.
      `,
    },
  };

  const config = configs[input.event];
  if (!config) throw new Error(`Evento de alerta desconhecido: ${input.event}`);

  return {
    subject: config.subject,
    html: `<div style="font-family:system-ui,-apple-system,'Segoe UI',sans-serif;background:#f4f6f8;padding:24px;color:#111">
  <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:12px;padding:28px">
    <p style="margin:0 0 8px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#555">BitRaiz</p>
    <h1 style="margin:0 0 12px;font-size:22px;line-height:1.25;color:#111">${escapeHtml(config.subject)}</h1>
    ${config.body}
    <p style="margin:0;font-size:12px;line-height:1.5;color:#777">Se não reconheceste esta ação, contacta o suporte do BitRaiz.</p>
  </div>
</div>`,
    text: `BitRaiz — ${config.subject}\n\n${config.bodyText}\n\nSe não reconheceste esta ação, contacta o suporte do BitRaiz.`,
  };
}

/** Envia um e-mail de alerta de segurança (falha silenciosamente se não configurado). */
export async function sendSecurityAlertEmail(input: {
  to: string;
  event:
    "nova_identidade" | "sessoes_revogadas" | "codigos_recuperacao_regenerados";
  handle: string;
  detail?: string;
}): Promise<SendEmailResult> {
  const config = emailConfig();
  if (!config) return { ok: false, error: "nao-configurada" };

  const { subject, html, text } = securityAlertEmail(input);
  return sendResendEmail({ to: input.to, subject, html, text });
}
