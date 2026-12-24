import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// Neon Object Storage (avatares/assinaturas): o endpoint S3 da Neon serve
// as imagens dos buckets públicos. Adicionado dinamicamente via env ao CSP.
const neonStorageHost = (() => {
  const raw = process.env.AWS_ENDPOINT_URL_S3?.trim();
  if (!raw) return "";
  try {
    return new URL(raw).origin;
  } catch {
    return raw.replace(/\/+$/, "");
  }
})();

// Avatares OAuth vêm de provedores externos. Sem isto o CSP bloqueia as
// imagens em produção, mesmo que funcionem localmente.
const avatarHosts = [
  "https://avatars.githubusercontent.com",
  "https://lh3.googleusercontent.com",
];

const CSP_HEADER = "Content-Security-Policy";

const csp = [
  "default-src 'self'",

  // 'unsafe-inline': obrigatório para os inline scripts de hidratação do
  // Next (App Router) sem nonce middleware.
  // 'unsafe-eval': necessário em dev (Turbopack). Removido em produção.
  // googletagmanager/google-analytics: GA4 (carregado só após consentimento).
  isDev
    ? "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com"
    : "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com",

  // 'unsafe-inline': o Next injeta CSS crítico inline (e CSS Modules
  // usa style attributes em casos edge).
  "style-src 'self' 'unsafe-inline'",

  // data: para eventuais SVG inline em data-URI (ex.: ícones). GA4 pixel.
  // Avatares OAuth (GitHub/Google) e Neon Object Storage via AWS_ENDPOINT_URL_S3.
  `img-src 'self' data: https://www.google-analytics.com ${avatarHosts.join(" ")}${neonStorageHost ? ` ${neonStorageHost}` : ""}`,

  // next/font self-hospeda as fontes em /_next/static/media — não há
  // pedido a fonts.googleapis.com em runtime.
  "font-src 'self'",

  // GA4 endpoint de recolha. region1 é o endpoint europeu.
  "connect-src 'self' https://www.google-analytics.com https://region1.google-analytics.com",

  // O projeto não tem iframes (confirmar com grep antes de publicar).
  "frame-src 'none'",

  "object-src 'none'",
  "base-uri 'self'",
  // 'self' cobre o formulário de terminar sessão (POST /api/auth/sair). O
  // login não é um formulário: é um redirect do servidor para o GitHub, por
  // isso não precisa de form-action.
  "form-action 'self'",
  "frame-ancestors 'none'",
  "manifest-src 'self'",
  "worker-src 'self'",

  // Só em produção. Em dev, http://localhost não deve ser "upgraded".
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: CSP_HEADER, value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Redundante com frame-ancestors 'none' da CSP, mas defesa em profundidade
  // para browsers antigos que não suportam CSP frame-ancestors.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },

  // HSTS: só em produção. Requer HTTPS à frente (Vercel/Netlify/Cloudflare).
  // NÃO incluir "preload" até teres a certeza que todos os subdomínios são
  // HTTPS — é praticamente irreversível.
  ...(isDev
    ? []
    : [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains",
        },
      ]),

  // Isola o contexto de browsing. Se um dia houver popup de OAuth, mudar
  // para 'same-origin-allow-popups'.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },

  // Bloqueia carregamento cross-origin deste site por outros sites (anti-hotlink
  // e anti-leak). Se um dia precisares de servir assets a outro domínio teu,
  // tens de baixar para 'cross-origin'.
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async rewrites() {
    return [
      {
        source: "/forum/lab/:path*",
        destination: "/api/forum/lab/:path*",
      },
    ];
  },
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      {
        source: "/entrar",
        headers: [
          { key: "Cache-Control", value: "no-store, private" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
      {
        source: "/api/auth/magic-link",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
      {
        source: "/api/auth/magic-link/verify",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
      {
        source: "/api/auth/otp",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
      {
        source: "/api/auth/otp/verify",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
    ];
  },
};

export default nextConfig;
