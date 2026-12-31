import type { Metadata } from "next";
import Link from "next/link";
import AreaHeader from "@/components/layout/AreaHeader";
import { currentUser } from "@/lib/auth";
import {
  resolveDisplayRank,
  resolveRoleFromEnv,
} from "@/lib/auth/permissions";
import { getPostgresDialect } from "@/lib/db/postgres";
import styles from "./Loja.module.css";

export const metadata: Metadata = {
  title: "Loja — BitRaiz",
  description:
    "Troca os teus pontos por recompensas: títulos, distintivos e temas para a plataforma.",
  robots: { index: false, follow: false },
};

type Reward = {
  id: string;
  name: string;
  description: string;
  cost: number;
  type: string;
  config: unknown;
  active: boolean;
  created_at: string;
};

declare global {
  interface Window {
    redeemReward: (
      id: string,
      cost: number,
      type: string,
      packId?: string,
    ) => void;
  }
}

type UserRow = {
  id: string;
  points: number;
  karma: number;
};

export default async function LojaPage() {
  const user = await currentUser();

  if (!user) {
    return (
      <div className={`${styles.page} page`} style={{ minHeight: "100vh" }}>
        <AreaHeader
          area="loja"
          title="Loja"
          description="Troca pontos por recompensas na plataforma BitRaiz."
          breadcrumbs={[
            { label: "Início", href: "/" },
            { label: "Loja", href: "/loja" },
          ]}
        />
        <div className={styles.stack}>
          <p>Precisas de iniciar sessão para aceder à loja.</p>
          <p>
            <Link href="/entrar">Entrar</Link>
          </p>
        </div>
      </div>
    );
  }

  let db;
  let rewards: Reward[] = [];
  let userRow: UserRow | null = null;

  try {
    db = await getPostgresDialect();
    const [rewardsResult, userResult] = await Promise.all([
      db.query(
        `select id, name, description, cost, type, config, active, created_at
         from rewards
         where active = true
         order by cost asc, name asc`,
      ),
      db.query(`select id, points, karma from users where id = $1`, [user.id]),
    ]);
    rewards = rewardsResult.rows as Reward[];
    userRow = (userResult.rows[0] ?? null) as UserRow | null;
  } catch {
    // Ignora erro de lista; exibe estado vazio.
  } finally {
    await db?.close();
  }

  const karma = userRow?.karma ?? user.karma ?? 0;
  const points = userRow?.points ?? user.points ?? 0;
  const rank = resolveDisplayRank(user.role, null, karma);
  const MIN_RANK_KARMA = 10; // colaborador
  const isAdmin =
    user.role === "admin" ||
    resolveRoleFromEnv(user.handle, "member") === "admin";
  const podeAceder = isAdmin || karma >= MIN_RANK_KARMA;

  return (
    <div className={`${styles.page} page`} style={{ minHeight: "100vh" }}>
      <AreaHeader
        area="loja"
        title="Loja"
        description={
          podeAceder
            ? `Troca os teus ${points} pontos por recompensas. Teu rank atual: ${rank}.`
            : `A loja está disponível a partir do rank «Colaborador» (10+ karma). Teu rank atual: ${rank} (${karma} karma).`
        }
        breadcrumbs={[
          { label: "Início", href: "/" },
          { label: "Loja", href: "/loja" },
        ]}
      />
      <div className={styles.stack}>
        {!podeAceder ? (
          <section className={styles.card}>
            <h2>Loja bloqueada</h2>
            <p>
              A loja só está acessível a partir do rank{" "}
              <strong>Colaborador</strong>, que requer{" "}
              <strong>10 ou mais karma</strong>. Ganha karma criando tópicos,
              respondendo e tendo respostas marcadas como solução.
            </p>
            <p>
              Teu karma atual: <strong>{karma}</strong> · Rank:{" "}
              <strong>{rank}</strong>.
            </p>
            <p>
              <Link href="/forum">Ir para o Fórum</Link>
            </p>
          </section>
        ) : (
          <>
            <section className={styles.shopHeader}>
              <div className={styles.userStats}>
                <span className={styles.label}>Teus pontos</span>
                <span className={styles.value}>{points}</span>
              </div>
              <div className={styles.userRank}>
                <span className={styles.label}>Rank</span>
                <span className={styles.value}>{rank}</span>
              </div>
            </section>

            <section aria-labelledby="loja-catalogo">
              <h2 id="loja-catalogo" className={styles.rewardTitle}>
                Catálogo de recompensas
              </h2>
              <p>Escolhe o que queres resgatar com os teus pontos.</p>

              {rewards.length === 0 ? (
                <p className={styles.emptyState}>
                  A loja está vazia neste momento.
                </p>
              ) : (
                <div className={styles.rewardsGrid}>
                  {rewards.map((reward) => (
                    <article
                      key={reward.id}
                      className={`${styles.rewardCard}${
                        points < reward.cost
                          ? ` ${styles["rewardCard--insuficiente"]}`
                          : ""
                      }`}
                    >
                      <div className={styles.rewardCardHead}>
                        <span className={styles.cost}>{reward.cost} pts</span>
                        <span className={styles.type}>{reward.type}</span>
                      </div>
                      <h3 className={styles.rewardTitle}>{reward.name}</h3>
                      <p className={styles.rewardDesc}>{reward.description}</p>
                      <button
                        className={styles.redeemBtn}
                        disabled={points < reward.cost}
                        onClick={() =>
                          window.redeemReward(
                            reward.id,
                            reward.cost,
                            reward.type,
                            reward.type === "smiley_pack"
                              ? (reward.config as { packId?: string })?.packId
                              : undefined,
                          )
                        }
                      >
                        {points < reward.cost
                          ? "Pontos insuficientes"
                          : "Resgatar"}
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section aria-labelledby="loja-como-ganhar">
              <h2 id="loja-como-ganhar" className={styles.rewardTitle}>
                Como ganhar pontos
              </h2>
              <ul className={styles.earnList}>
                <li>Criar um tópico no fórum: +5 pontos</li>
                <li>Responder a um tópico: +2 pontos</li>
                <li>Ter uma resposta marcada como solução: +10 pontos</li>
              </ul>
            </section>

            <p>
              <Link href="/definicoes">Voltar às definições</Link> ·{" "}
              <Link href="/">Início</Link>
            </p>
          </>
        )}
      </div>

      {podeAceder && (
        <script
          id="loja-redeem-script"
          dangerouslySetInnerHTML={{
            __html: `
              (function(){
                window.__bitraizRedeem = function(rewardId, cost, type, packId){
                  fetch('/api/rewards/redeem', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ rewardId: String(rewardId) }),
                  }).then(async function(res){
                    const data = await res.json();
                    if (!res.ok) {
                      alert(data.error || 'Não foi possível resgatar a recompensa.');
                      return;
                    }
                    if (data.ok && type === 'theme') {
                      try {
                        localStorage.setItem('bitraiz_theme', 'ambar');
                        document.documentElement.setAttribute('data-theme', 'ambar');
                        document.documentElement.style.colorScheme = 'ambar';
                      } catch (e) {}
                    }
                    if (data.ok && type === 'smiley_pack' && packId) {
                      try {
                        var key = 'bitraiz_smiley_packs';
                        var current = JSON.parse(localStorage.getItem(key) || '[]');
                        if (!current.includes(packId)) {
                          current.push(packId);
                          localStorage.setItem(key, JSON.stringify(current));
                        }
                      } catch (e) {}
                    }
                    alert('Recompensa resgatada com sucesso! Gastaste ' + cost + ' pontos.');
                    location.reload();
                  }).catch(function(){
                    alert('Erro de rede ao resgatar a recompensa.');
                  });
                };
              })();
            `,
          }}
        />
      )}

      <script
        id="loja-redeem-caller"
        dangerouslySetInnerHTML={{
          __html: `
            window.redeemReward = function(id, cost, type, packId){
              if (typeof window.__bitraizRedeem === 'function') {
                window.__bitraizRedeem(id, cost, type, packId);
              }
            };
          `,
        }}
      />
    </div>
  );
}
