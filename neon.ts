/**
 * BitRaiz
 *
 * Responsabilidade:
 * Declara o que cada branch Neon deve ter — a infraestrutura como código
 * deste projeto. O Neon lê este ficheiro em `neon deploy` / `neon config
 * plan` e reconcilia a branch com ele.
 *
 * O que está declarado, e porquê:
 * - `auth: true` — o projeto já tem Auth ativo no Neon (desde 2026-12). É a
 *   autenticação do Anel 3 (espaços fechados), separada do OAuth GitHub do
 *   BitRaiz, que continua a ser o login do site.
 * - `dataApi: true` — o projeto já tem a Data API ativa. Fica declarada para
 *   o estado real e o ficheiro não divergirem; não é usada pelo site.
 * - `branch` — as branches de trabalho (`dev-*`) nascem com TTL de 7 dias e
 *   computa até zero, para não ficarem a arder créditos por esquecimento.
 *   As branches que já existem não são tocadas: `production` mantém-se como
 *   está, e uma branch antiga não muda de comportamento por causa deste
 *   ficheiro.
 *
 * O que NÃO está declarado, de propósito:
 * - `functions`, `buckets`, `aiGateway` — o BitRaiz não os usa. Declarar
 *   vazios é um slot de configuração, mas não acrescenta nada.
 * - `DATABASE_URL` — o projeto lê `COMMUNITY_DATABASE_URL`, e a variável é
 *   gerida pelo Neon (`neon env pull`), não por este ficheiro.
 *
 * Dependências:
 * - @neon/config
 *
 * Documentação: https://neon.com/docs/reference/neon-ts.md
 */

import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  auth: true,
  dataApi: true,
  buckets: {
    media: { access: "public_read" },
  },

  branch: (branch) => {
    // Branches que já existem ficam como estão: este ficheiro decide o que
    // uma branch nova recebe, não o que uma branch antiga passa a ser.
    if (branch.exists) return {};

    if (branch.name.startsWith("dev-")) {
      return {
        // ··· Uma branch de trabalho esquecida é uma branch a pagar. Sete
        // dias chegam para uma feature; se precisar de mais, renova-se.
        ttl: "7d",
        postgres: {
          computeSettings: {
            autoscalingLimitMinCu: 0.25,
            autoscalingLimitMaxCu: 1,
            suspendTimeout: "5m",
          },
        },
      };
    }

    return {};
  },
});
