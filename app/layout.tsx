import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./temas.css";
import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";
import AnalyticsConsentProvider from "@/components/analytics/AnalyticsConsentProvider";
import PersonalProvider from "@/components/personal/PersonalProvider";
import { getSiteUrl } from "@/lib/site-url";
import { THEME_SCRIPT } from "@/lib/personal/theme";

const siteUrl = new URL(getSiteUrl());

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: {
    default: "BitRaiz",
    template: "%s · BitRaiz",
  },
  description:
    "Plataforma comunitária de informática com artigos, recursos e laboratórios práticos em português europeu.",
  applicationName: "BitRaiz",
  authors: [{ name: "Zubiaks", url: siteUrl.toString() }],
  creator: "Zubiaks",
  publisher: "Zubiaks",
  keywords: [
    "informática",
    "Linux",
    "redes",
    "Git",
    "laboratórios",
    "recursos técnicos",
    "português europeu",
  ],
  alternates: {
    canonical: "/",
  },
  formatDetection: {
    telephone: false,
    email: false,
    address: false,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  verification: {
    google: "or7PQRVUcAORlQCp56eUHGAlI8q9NjtiEdkV1QT8WbM",
  },
  openGraph: {
    type: "website",
    locale: "pt_PT",
    siteName: "BitRaiz",
    url: "/",
    title: "BitRaiz",
    description:
      "Conhecimento técnico, ferramentas verificadas e laboratórios práticos.",
    images: [
      {
        url: "/og/bitraiz.png",
        width: 1200,
        height: 630,
        alt: "BitRaiz — conhecimento técnico sem ruído",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    // Sem conta no X: omitir `site`/`creator` evita declarar um handle que não
    // existe (o cartão continua a funcionar, sem atribuição).
    title: "BitRaiz",
    description:
      "Conhecimento técnico, ferramentas verificadas e laboratórios práticos.",
    images: ["/og/bitraiz.png"],
  },
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "dark light",
  themeColor: "#0a0e1a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-PT" suppressHydrationWarning>
      <head>
        {/* Aplica o tema antes do primeiro pintar. Sem isto, quem escolheu o
            tema claro vê um flash escuro em cada navegação. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <a className="skip-link" href="#conteudo">
          Saltar para o conteúdo principal
        </a>
        {/* O estado pessoal envolve tudo: cabeçalho, conteúdo e rodapé.
            Fica fora do <main> para não alterar a estrutura semântica. */}
        <PersonalProvider>
          <SiteHeader />
          <main id="conteudo">{children}</main>
          <SiteFooter />
        </PersonalProvider>
        <AnalyticsConsentProvider />
      </body>
    </html>
  );
}
