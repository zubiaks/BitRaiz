/**
 * Camada Zero
 *
 * Página Inicial v0.5.0
 *
 * Responsabilidade:
 * Apresentar o ecossistema completo da plataforma
 * e indicar um percurso claro para novos utilizadores.
 */

import Link from "next/link";

import { getWikiArticles } from "@/lib/wiki";
import { getResources } from "@/lib/resources";
import styles from "./page.module.css";

export default async function HomePage() {
  const [articles, resources] = await Promise.all([
    getWikiArticles(),
    getResources(),
  ]);

  const recentArticles = [...articles]
    .sort(
      (a, b) =>
        Date.parse(b.updatedAt) -
        Date.parse(a.updatedAt),
    )
    .slice(0, 4);

  const featuredResources =
    resources
      .filter(
        (resource) => resource.featured,
      )
      .slice(0, 4);

  return (
    <>
      <section
        className={`container ${styles.hero}`}
      >
        <div>
          <p className="eyebrow">
            Plataforma comunitária de informática
          </p>

          <h1>
            Aprende.
            <br />
            Experimenta.
            <br />
            Constrói.
          </h1>

          <p className="lead">
            O Camada Zero reúne conhecimento,
            ferramentas e laboratórios de
            informática num único local.
          </p>

          <div className={styles.actions}>
            <Link
              href="/wiki"
              className={styles.primary}
            >
              Explorar a Wiki
            </Link>

            <Link
              href="/recursos"
              className={styles.secondary}
            >
              Explorar Recursos
            </Link>
          </div>
        </div>

        <aside
          className={styles.heroPanel}
        >
          <span>Estado atual</span>

          <strong>
            {articles.length +
              resources.length}
          </strong>

          <p>
            conteúdos publicados.
          </p>

          <div className={styles.progress}>
            <div>
              <strong>
                {articles.length}
              </strong>
              <span>Artigos</span>
            </div>

            <div>
              <strong>
                {resources.length}
              </strong>
              <span>Recursos</span>
            </div>

            <div>
              <strong>11</strong>
              <span>
                Laboratórios criados
              </span>
            </div>
          </div>
        </aside>
      </section>

      <section
        className={`container ${styles.section}`}
      >
        <div
          className={styles.sectionHeader}
        >
          <div>
            <p className="eyebrow">
              Começar aqui
            </p>

            <h2>
              Percurso recomendado
            </h2>
          </div>
        </div>

        <div className={styles.path}>
          <article>
            <span>1</span>
            <h3>
              Introdução ao Linux
            </h3>
            <p>
              Conceitos fundamentais
              do sistema operativo.
            </p>
          </article>

          <article>
            <span>2</span>
            <h3>Ubuntu</h3>
            <p>
              Sistema recomendado
              para começar.
            </p>
          </article>

          <article>
            <span>3</span>
            <h3>
              Máquina Virtual Linux
            </h3>
            <p>
              Primeiro laboratório
              prático.
            </p>
          </article>

          <article>
            <span>4</span>
            <h3>
              Comandos Essenciais
            </h3>
            <p>
              Primeiras tarefas no
              terminal.
            </p>
          </article>
        </div>
      </section>

      <section
        className={`container ${styles.section}`}
      >
        <div
          className={styles.sectionHeader}
        >
          <div>
            <p className="eyebrow">
              Módulos
            </p>

            <h2>
              O que já existe?
            </h2>
          </div>
        </div>

        <div
          className={styles.moduleGrid}
        >
          <article>
            <small>Núcleo</small>

            <h3>Wiki</h3>

            <p>
              Conhecimento técnico
              organizado.
            </p>

            <Link href="/wiki">
              Abrir Wiki →
            </Link>
          </article>

          <article>
            <small>Arquivo</small>

            <h3>Recursos</h3>

            <p>
              Ferramentas verificadas
              e documentadas.
            </p>

            <Link href="/recursos">
              Abrir Recursos →
            </Link>
          </article>

          <article>
            <small>Lab Zero</small>

            <h3>Laboratórios</h3>

            <p>
              Aprendizagem prática e
              guiada.
            </p>
          </article>
        </div>
      </section>

      <section
        className={`container ${styles.section}`}
      >
        <div
          className={styles.sectionHeader}
        >
          <div>
            <p className="eyebrow">
              Atualizações
            </p>

            <h2>
              Artigos recentes
            </h2>
          </div>

          <Link href="/wiki">
            Ver todos
          </Link>
        </div>

        <div
          className={styles.contentGrid}
        >
          {recentArticles.map(
            (article) => (
              <article
                key={article.slug.join(
                  "/",
                )}
              >
                <small>
                  {article.category}
                </small>

                <h3>
                  <Link
                    href={`/wiki/${article.slug.join(
                      "/",
                    )}`}
                  >
                    {article.title}
                  </Link>
                </h3>

                <p>
                  {
                    article.description
                  }
                </p>
              </article>
            ),
          )}
        </div>
      </section>

      <section
        className={`container ${styles.section}`}
      >
        <div
          className={styles.sectionHeader}
        >
          <div>
            <p className="eyebrow">
              Ferramentas
            </p>

            <h2>
              Recursos em destaque
            </h2>
          </div>

          <Link href="/recursos">
            Ver catálogo
          </Link>
        </div>

        <div
          className={styles.contentGrid}
        >
          {featuredResources.map(
            (resource) => (
              <article
                key={resource.slug.join(
                  "/",
                )}
              >
                <small>
                  {
                    resource.category
                  }
                </small>

                <h3>
                  <Link
                    href={`/recursos/${resource.slug.join(
                      "/",
                    )}`}
                  >
                    {resource.title}
                  </Link>
                </h3>

                <p>
                  {
                    resource.description
                  }
                </p>
              </article>
            ),
          )}
        </div>
      </section>

      <section
        className={`container ${styles.section}`}
      >
        <div
          className={styles.roadmap}
        >
          <p className="eyebrow">
            Próximo passo
          </p>

          <h2>
            Laboratórios e
            Projetos
          </h2>

          <p>
            A próxima fase foca-se
            em atividades práticas,
            validação de competências
            e projetos reais.
          </p>
        </div>
      </section>
    </>
  );
}