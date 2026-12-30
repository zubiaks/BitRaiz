#!/usr/bin/env node
/**
 * BitRaiz — seed de recompensas trocáveis por pontos.
 *
 *   node scripts/seed-rewards.mjs
 *
 * Insere (ou atualiza, idempotente) o catálogo inicial de recompensas na
 * tabela `rewards`. Lê `COMMUNITY_DATABASE_URL` (ou `DATABASE_URL`).
 */

import { register, registerHooks } from "node:module";
import { pathToFileURL } from "node:url";

if (typeof registerHooks === "function") {
  const { resolve } = await import("./ts-alias-loader.mjs");
  registerHooks({ resolve });
} else {
  register(
    pathToFileURL("./scripts/ts-alias-loader.mjs").href,
    import.meta.url,
  );
}

const connectionString =
  process.env.COMMUNITY_DATABASE_URL || process.env.DATABASE_URL;

if (!connectionString) {
  console.error(
    "COMMUNITY_DATABASE_URL não está definida. Copia .env.example para .env.local\n" +
      "e cola lá a ligação do Neon. Sem ela, não há onde inserir recompensas.",
  );
  process.exit(1);
}

process.env.COMMUNITY_DATABASE_URL = connectionString;

const { getPostgresDialect } = await import("../lib/db/postgres.ts");
const db = await getPostgresDialect();

const REWARDS = [
  {
    id: "tema_ambar",
    name: "Tema: Ambar",
    description: "Desbloqueia o tema Âmbar (noite quente) no seletor de tema da plataforma.",
    cost: 500,
    type: "theme",
    config: { theme: "ambar" },
  },
  {
    id: "pack_camada_zero",
    name: "Pack de Smiles: Camada Zero",
    description: "Desbloqueia os smiles temáticos da Camada Zero (🧬 ⚡) no seletor de emojis.",
    cost: 300,
    type: "smiley_pack",
    config: { packId: "pack_camada_zero" },
  },
  {
    id: "rank_colaborador",
    name: "Título: Colaborador",
    description: "Exibe o título «Colaborador» no teu perfil e avatar no fórum.",
    cost: 100,
    type: "custom_rank",
    config: { rank: "colaborador", badgeColor: "#a68555" },
  },
  {
    id: "rank_contribuidor",
    name: "Título: Contribuidor",
    description: "Exibe o título «Contribuidor» no teu perfil e avatar no fórum.",
    cost: 250,
    type: "custom_rank",
    config: { rank: "contribuidor", badgeColor: "#e8b95c" },
  },
  {
    id: "rank_veterano",
    name: "Título: Veterano",
    description: "Exibe o título «Veterano» no teu perfil e avatar no fórum.",
    cost: 500,
    type: "custom_rank",
    config: { rank: "veterano", badgeColor: "#f0c87c" },
  },
  {
    id: "badge_ajudante",
    name: "Distintivo: Ajudante",
    description: "Distintivo de «Ajudante» exibido ao lado do teu nick.",
    cost: 150,
    type: "badge",
    config: { badge: "ajudante", icon: "★" },
  },
  {
    id: "badge_experto",
    name: "Distintivo: Experto",
    description: "Distintivo de «Experto» exibido ao lado do teu nick.",
    cost: 300,
    type: "badge",
    config: { badge: "experto", icon: "✦" },
  },
  {
    id: "bio_estendida",
    name: "Bio estendida",
    description: "Aumenta o limite da bio pública de 280 para 500 caracteres.",
    cost: 200,
    type: "feature_access",
    config: { feature: "bio_extended", limit: 500 },
  },
  {
    id: "assinatura_estendida",
    name: "Assinatura estendida",
    description: "Aumenta o limite da assinatura de 180 para 300 caracteres.",
    cost: 200,
    type: "feature_access",
    config: { feature: "signature_extended", limit: 300 },
  },
];

try {
  for (const reward of REWARDS) {
    await db.query(
      `
      insert into rewards (id, name, description, cost, type, config, active, created_at)
      values ($1, $2, $3, $4, $5, $6, true, now())
      on conflict (id) do update set
        name = excluded.name,
        description = excluded.description,
        cost = excluded.cost,
        type = excluded.type,
        config = excluded.config,
        active = true
      `,
      [
        reward.id,
        reward.name,
        reward.description,
        reward.cost,
        reward.type,
        JSON.stringify(reward.config),
      ],
    );
    console.log(`recompensa: ${reward.id} (${reward.cost} pts)`);
  }
  console.log(`${REWARDS.length} recompensa(s) inserida(s) com sucesso.`);
} catch (error) {
  console.error(`Falhou: ${error?.message ?? error}`);
  process.exitCode = 1;
} finally {
  await db.close();
}
