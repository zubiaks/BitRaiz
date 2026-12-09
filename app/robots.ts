import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // O Anel 3 não é conteúdo público. As páginas já têm `noindex`, mas
        // `noindex` só funciona depois de o motor as buscar; o `Disallow`
        // evita a busca. Os dois juntos são o que fecha a porta: um motor
        // que não pode entrar também não pode ver o `noindex`.
        disallow: ["/espacos", "/espacos/", "/perfil", "/meu-espaco", "/api/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
