/**
 * BitRaiz
 *
 * Seed idempotente da taxonomia do fórum (blocos, áreas e prefixos).
 * Usável na migração 0027 e em testes de integração.
 */

import type { Dialect } from "@/lib/db/dialect";

export async function seedForumTaxonomy(db: Dialect): Promise<void> {
  const sections = [
    [
      "sec-infra",
      "infra-estrutura",
      "Infraestrutura, Redes & Sistemas",
      "Redes, routing, servidores Linux, cloud, hardware e self-hosting.",
      1,
    ],
    [
      "sec-dev",
      "programacao",
      "Programação & Ferramentas",
      "Desenvolvimento, scripting, Git, DevOps e fluxo de trabalho.",
      2,
    ],
    [
      "sec-academia",
      "academia",
      "Aprendizagem & Academia BitRaiz",
      "Laboratórios, wiki, dúvidas de aula e formação CET.",
      3,
    ],
    [
      "sec-comunidade",
      "comunidade",
      "Comunidade & Plataforma",
      "Projetos, carreira em TI, off-topic, meta e anúncios.",
      4,
    ],
  ];

  for (const [id, slug, title, description, order] of sections) {
    await db.query(
      `insert into forum_sections (id, slug, title, description, display_order)
       values ($1, $2, $3, $4, $5)
       on conflict (id) do nothing`,
      [id, slug, title, description, order],
    );
  }

  // Categorias principais (slugs que o fórum expõe em /forum/c/<slug>).
  const categories = [
    [
      "ajuda",
      "sec-academia",
      "ajuda",
      "Ajuda & Dúvidas",
      "Dúvidas gerais de Linux, redes, programação e resolução de problemas.",
      "question",
      1,
      false,
    ],
    [
      "laboratorios",
      "sec-academia",
      "laboratorios",
      "Laboratórios Práticos",
      "Exercícios do Lab Zero, sugestões para a Wiki e dúvidas sobre as bancadas.",
      "flask",
      2,
      false,
    ],
    [
      "projetos",
      "sec-comunidade",
      "projetos",
      "Projetos",
      "Partilha o que estás a construir, pede feedback ou procura colaboradores.",
      "rocket",
      3,
      false,
    ],
    [
      "carreira",
      "sec-comunidade",
      "carreira",
      "Carreira",
      "Mercado de TI em Portugal, recomendações de software open-source e hardware.",
      "briefcase",
      4,
      false,
    ],
    [
      "meta",
      "sec-comunidade",
      "meta",
      "Meta",
      "Sugestões para a plataforma, reporte de bugs e anúncios oficiais da BitRaiz.",
      "megaphone",
      5,
      false,
    ],
    [
      "redes-seguranca",
      "sec-infra",
      "redes-seguranca",
      "Redes, Routing & Segurança",
      "TCP/IP, subnetting, VLANs, firewalls, VPNs e administração de rede.",
      "network",
      6,
      false,
    ],
    [
      "linux-servidores",
      "sec-infra",
      "linux-servidores",
      "Linux, Servidores & Cloud",
      "Administração de sistemas, Bash, Docker, virtualização e self-hosting.",
      "server",
      7,
      false,
    ],
    [
      "hardware",
      "sec-infra",
      "hardware",
      "Hardware & Equipamento",
      "Diagnóstico de avarias, montagem de servidores/PCs, switches e routers.",
      "cpu",
      8,
      false,
    ],
    [
      "desenvolvimento",
      "sec-dev",
      "desenvolvimento",
      "Desenvolvimento & Scripting",
      "Python, JavaScript/TypeScript, C/C++, SQL e automação.",
      "code",
      9,
      false,
    ],
    [
      "git-devops",
      "sec-dev",
      "git-devops",
      "Git, DevOps & Fluxo de Trabalho",
      "Controlo de versões, CI/CD, terminais e ferramentas open-source.",
      "git-branch",
      10,
      false,
    ],
    [
      "labs-wiki",
      "sec-academia",
      "labs-wiki",
      "Laboratórios & Wiki (Suporte)",
      "Dúvidas nos exercícios do Lab Zero e sugestões para artigos da Wiki.",
      "flask",
      11,
      false,
    ],
    [
      "duvidas-aula",
      "sec-academia",
      "duvidas-aula",
      "Dúvidas de Aula & Formação",
      "Apoio ao estudo, preparação para exames, projetos de curso e apontamentos.",
      "graduation-cap",
      12,
      false,
    ],
    [
      "projetos-showcase",
      "sec-comunidade",
      "projetos-showcase",
      "Projetos & Showcase",
      "Partilha de homelabs, scripts, sites ou ferramentas criadas pelos membros.",
      "rocket",
      13,
      false,
    ],
    [
      "carreira-offtopic",
      "sec-comunidade",
      "carreira-offtopic",
      "Carreira em TI & Off-Topic",
      "Mercado de trabalho em Portugal, estágios, certificações e conversa geral.",
      "briefcase",
      14,
      false,
    ],
    [
      "meta-bitraiz",
      "sec-comunidade",
      "meta-bitraiz",
      "Meta, Sugestões & Bugs",
      "Reporte de erros na BitRaiz, sugestões de funcionalidades e anúncios.",
      "megaphone",
      15,
      false,
    ],
  ];

  for (const [
    id,
    sectionId,
    slug,
    name,
    description,
    icon,
    order,
    staff,
  ] of categories) {
    await db.query(
      `insert into forum_categories (id, section_id, slug, name, description, icon, display_order, is_staff_only)
       values ($1, $2, $3, $4, $5, $6, $7, $8)
       on conflict (id) do nothing`,
      [id, sectionId, slug, name, description, icon, order, staff],
    );
  }

  // [slug, label, color_token, order, staff]
  const prefixes = [
    ["duvida", "Dúvida", "amber", 1, false],
    ["discussao", "Discussão", "sky", 2, false],
    ["guia", "Guia / Tutorial", "violet", 3, false],
    ["recurso", "Recurso / Ferramenta", "teal", 4, false],
    ["projeto", "Projeto", "indigo", 5, false],
    ["bug", "Bug", "rose", 6, false],
    ["anuncio", "Anúncio", "slate", 7, true],
  ];

  for (const [slug, label, color, order, staff] of prefixes) {
    await db.query(
      `insert into forum_prefixes (id, slug, label, color_token, display_order, is_staff_only)
       values ($1, $2, $3, $4, $5, $6)
       on conflict (slug) do nothing`,
      [slug, slug, label, color, order, staff],
    );
  }
}
