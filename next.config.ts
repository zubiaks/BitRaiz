import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// Primeiro rollout: descomenta a linha Report-Only, observa violações na
// consola do browser em todas as páginas, e só depois muda para a versão
// que bloqueia. Se mudares agora sem testar, um inline script do Next que
// eu não previ bloqueia a hidratação e a página fica "morta".
const CSP_HEADER = "Content-Security-Policy";
// const CSP_HEADER = 'Content-Security-Policy-Report-Only';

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
  "img-src 'self' data: https://www.google-analytics.com",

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
