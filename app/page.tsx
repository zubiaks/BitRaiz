/**
 * Camada Zero — Homepage temática v0.5.0.
 *
 * Responsabilidade:
 * Apresentar os módulos ativos, métricas reais e um percurso inicial.
 *
 * Dependências:
 * - lib/wiki
 * - lib/resources
 * - lib/labs
 * - app/page.module.css
 */

import Link from 'next/link';
import { getWikiArticles } from '@/lib/wiki';
import { getResources } from '@/lib/resources';
import { getLabs } from '@/lib/labs';
import styles from './page.module.css';

function formatDate(value: string) {
  return new Intl.DateTimeFormat('pt-PT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(`${value}T00:00:00`));
}

export default async function HomePage() {
  const [articles, resources, labs] = await Promise.all([
    getWikiArticles(),
    getResources(),
    getLabs(),
  ]);

  const recentArticles = [...articles]
    .sort((first, second) =>
      Date.parse(second.updatedAt) - Date.parse(first.updatedAt),
    )
    .slice(0, 3);

  const featuredResources = resources
    .filter((resource) => resource.featured)
    .slice(0, 3);

  const publishedLabs = labs
    .filter((lab) => lab.status === 'Publicado')
    .sort((first, second) =>
      Date.parse(second.updatedAt) - Date.parse(first.updatedAt),
    );

  const featuredLab =
    publishedLabs.find((lab) => lab.featured) ?? publishedLabs[0] ?? null;

  const totalContent = articles.length + resources.length + publishedLabs.length;

  return (
    <>
      <section className={styles.hero}>
        <div className={`container ${styles.heroInner}`}>
          <div className={styles.heroCopy}>
            <div className={styles.statusLine}>
              <span className={styles.statusPulse} aria-hidden="true" />
              Plataforma em expansão · v0.5.0
            </div>

            <p className="eyebrow">Conhecimento técnico sem ruído</p>

            <h1>
              Aprende a base.
              <span>Constrói o resto.</span>
            </h1>

            <p className="lead">
              Wiki, ferramentas verificadas e laboratórios guiados para transformar
              conceitos de informática em competências reais.
            </p>

            <div className={styles.actions}>
              <Link className={styles.primaryAction} href="/wiki">
                Começar pela Wiki
                <span aria-hidden="true">→</span>
              </Link>

              <Link className={styles.secondaryAction} href="/laboratorios">
                Abrir Laboratórios
              </Link>
            </div>

            <ul className={styles.heroFacts} aria-label="Características da plataforma">
              <li>Português europeu</li>
              <li>Conteúdo aberto</li>
              <li>Aprendizagem prática</li>
            </ul>
          </div>

          <aside className={styles.commandPanel} aria-label="Resumo da plataforma">
            <div className={styles.commandBar}>
              <span />
              <span />
              <span />
              <code>camada-zero://status</code>
            </div>

            <div className={styles.commandBody}>
              <p><span>$</span> status --resumo</p>
              <dl>
                <div><dt>artigos</dt><dd>{articles.length}</dd></div>
                <div><dt>recursos</dt><dd>{resources.length}</dd></div>
                <div><dt>laboratórios</dt><dd>{publishedLabs.length}</dd></div>
                <div><dt>total</dt><dd>{totalContent}</dd></div>
              </dl>
              <p className={styles.commandReady}>
                <span>✓</span> base operacional
              </p>
            </div>
          </aside>
        </div>
      </section>

      <section className={`container ${styles.moduleSection}`} aria-labelledby="modules-title">
        <header className={styles.sectionHeading}>
          <div>
            <p className="eyebrow">Explorar por objetivo</p>
            <h2 id="modules-title">Escolhe a tua próxima camada</h2>
          </div>
          <p>Aprende, equipa-te, pratica e constrói.</p>
        </header>

        <div className={styles.moduleGrid}>
          <Link className={`${styles.moduleCard} ${styles.wikiCard}`} href="/wiki">
            <span className={styles.moduleIndex}>01</span>
            <div className={styles.moduleIcon} aria-hidden="true">N</div>
            <p>Núcleo</p>
            <h3>Wiki</h3>
            <span className={styles.moduleDescription}>
              Conceitos, explicações e guias técnicos organizados por área.
            </span>
            <strong>{articles.length} artigos</strong>
            <span className={styles.moduleArrow} aria-hidden="true">→</span>
          </Link>

          <Link className={`${styles.moduleCard} ${styles.resourceCard}`} href="/recursos">
            <span className={styles.moduleIndex}>02</span>
            <div className={styles.moduleIcon} aria-hidden="true">A</div>
            <p>Arquivo</p>
            <h3>Recursos</h3>
            <span className={styles.moduleDescription}>
              Software e serviços com licença, plataformas e fontes oficiais.
            </span>
            <strong>{resources.length} recursos</strong>
            <span className={styles.moduleArrow} aria-hidden="true">→</span>
          </Link>

          <Link className={`${styles.moduleCard} ${styles.labCard}`} href="/laboratorios">
            <span className={styles.moduleIndex}>03</span>
            <div className={styles.moduleIcon} aria-hidden="true">L</div>
            <p>Lab Zero</p>
            <h3>Laboratórios</h3>
            <span className={styles.moduleDescription}>
              Exercícios guiados com validação, segurança e resultado esperado.
            </span>
            <strong>{publishedLabs.length} laboratórios</strong>
            <span className={styles.moduleArrow} aria-hidden="true">→</span>
          </Link>

          <Link className={`${styles.moduleCard} ${styles.projectCard}`} href="/projetos">
            <span className={styles.moduleIndex}>04</span>
            <div className={styles.moduleIcon} aria-hidden="true">O</div>
            <p>Oficina</p>
            <h3>Projetos</h3>
            <span className={styles.moduleDescription}>
              O espaço futuro para aplicar competências e construir portefólio.
            </span>
            <strong>Em preparação</strong>
            <span className={styles.moduleArrow} aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <section className={`container ${styles.learningPath}`} aria-labelledby="path-title">
        <div className={styles.pathIntro}>
          <p className="eyebrow">Primeiro percurso</p>
          <h2 id="path-title">Linux desde a camada zero</h2>
          <p>
            Um caminho curto entre teoria, ferramenta e prática. Sem conta, sem
            bloqueios e ao teu ritmo.
          </p>
          <Link href="/laboratorios/linux/laboratorio-001-vm-linux">
            Iniciar percurso →
          </Link>
        </div>

        <ol className={styles.pathSteps}>
          <li>
            <span>01</span>
            <div><small>Wiki</small><strong>Introdução ao Linux</strong></div>
          </li>
          <li>
            <span>02</span>
            <div><small>Recurso</small><strong>Ubuntu e VirtualBox</strong></div>
          </li>
          <li>
            <span>03</span>
            <div><small>Laboratório</small><strong>Criar uma máquina virtual</strong></div>
          </li>
          <li>
            <span>04</span>
            <div><small>Laboratório</small><strong>Primeiros comandos</strong></div>
          </li>
        </ol>
      </section>

      <section className={`container ${styles.contentSection}`} aria-labelledby="recent-title">
        <header className={styles.sectionHeading}>
          <div>
            <p className="eyebrow">Núcleo atualizado</p>
            <h2 id="recent-title">Artigos recentes</h2>
          </div>
          <Link href="/wiki">Ver todos →</Link>
        </header>

        <div className={styles.articleGrid}>
          {recentArticles.map((article, index) => (
            <article className={styles.articleCard} key={article.slug.join('/')}>
              <div>
                <span>{article.category}</span>
                <time dateTime={article.updatedAt}>{formatDate(article.updatedAt)}</time>
              </div>
              <small>0{index + 1}</small>
              <h3>
                <Link href={`/wiki/${article.slug.join('/')}`}>{article.title}</Link>
              </h3>
              <p>{article.description}</p>
              <Link className={styles.inlineLink} href={`/wiki/${article.slug.join('/')}`}>
                Ler artigo →
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className={`container ${styles.splitSection}`}>
        <div className={styles.featuredResources}>
          <header className={styles.compactHeading}>
            <p className="eyebrow">Arquivo recomendado</p>
            <h2>Ferramentas em destaque</h2>
          </header>

          <div className={styles.resourceList}>
            {featuredResources.map((resource) => (
              <Link href={`/recursos/${resource.slug.join('/')}`} key={resource.slug.join('/')}>
                <span>{resource.title.slice(0, 1)}</span>
                <div><strong>{resource.title}</strong><small>{resource.category}</small></div>
                <i aria-hidden="true">→</i>
              </Link>
            ))}
          </div>
        </div>

        <div className={styles.featuredLab}>
          <p className="eyebrow">Prática recomendada</p>
          {featuredLab ? (
            <>
              <span className={styles.labMeta}>
                {featuredLab.difficulty} · {featuredLab.estimatedTime} min
              </span>
              <h2>{featuredLab.title}</h2>
              <p>{featuredLab.description}</p>
              <Link href={`/laboratorios/${featuredLab.slug.join('/')}`}>
                Abrir laboratório →
              </Link>
            </>
          ) : (
            <>
              <h2>Laboratórios em preparação</h2>
              <p>A área prática será disponibilizada quando os conteúdos estiverem validados.</p>
            </>
          )}
        </div>
      </section>

      <section className={styles.futureSection} aria-labelledby="future-title">
        <div className={`container ${styles.futureInner}`}>
          <div>
            <p className="eyebrow">A seguir</p>
            <h2 id="future-title">Uma comunidade construída por camadas</h2>
            <p>
              Projetos, fórum técnico, perfis e espaços privados chegarão depois da
              base de conhecimento e prática estar consolidada.
            </p>
          </div>

          <div className={styles.futureRail} aria-label="Roadmap público">
            <span className={styles.done}>Wiki</span>
            <span className={styles.done}>Recursos</span>
            <span className={styles.active}>Laboratórios</span>
            <span>Projetos</span>
            <span>Fórum</span>
            <span>Espaços</span>
          </div>
        </div>
      </section>
    </>
  );
}
