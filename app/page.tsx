/**
 * BitRaiz — Homepage temática.
 */
import Link from "next/link";
import pkg from "@/package.json";
import { formatDate } from "@/lib/date";
import { getWikiArticles } from "@/lib/wiki";
import { getResources } from "@/lib/resources";
import { getLabs } from "@/lib/labs";
import { getProjects } from "@/lib/projects";
import LearningSummary from "@/components/personal/LearningSummary";
import styles from "./page.module.css";

export const revalidate = 3600;

const LEARNING_PATH_STEPS = [
  {
    step: "01",
    area: "Wiki",
    title: "Introdução ao Linux",
    href: "/wiki/linux/introducao-ao-linux",
  },
  {
    step: "02",
    area: "Recurso",
    title: "Ubuntu e VirtualBox",
    href: "/recursos/virtualizacao/virtualbox",
  },
  {
    step: "03",
    area: "Laboratório",
    title: "Criar uma máquina virtual",
    href: "/laboratorios/linux/laboratorio-001-vm-linux",
  },
  {
    step: "04",
    area: "Laboratório",
    title: "Primeiros comandos",
    href: "/laboratorios/linux/laboratorio-002-primeiros-comandos",
  },
] as const;

export default async function HomePage() {
  const [articles, resources, labs, projects] = await Promise.all([
    getWikiArticles(),
    getResources(),
    getLabs(),
    getProjects(),
  ]);

  const recentArticles = [...articles]
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .slice(0, 3);

  const featuredResources = resources
    .filter((resource) => resource.featured)
    .slice(0, 3);

  const publishedLabs = labs
    .filter((lab) => lab.status === "Publicado")
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

  const featuredLab =
    publishedLabs.find((lab) => lab.featured) ?? publishedLabs[0] ?? null;
  const projectCount = projects.length;
  const totalContent =
    articles.length + resources.length + publishedLabs.length + projectCount;

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "BitRaiz",
    inLanguage: "pt-PT",
    url: "/",
    potentialAction: {
      "@type": "SearchAction",
      target: "/wiki?q={search_term_string}",
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
      />

      <section className={styles.hero}>
        <div className={`container ${styles.heroInner}`}>
          <div className={styles.heroCopy}>
            <div className={styles.statusLine} suppressHydrationWarning>
              <span className={styles.statusPulse} aria-hidden="true" />
              Plataforma em expansão · v{pkg.version}
            </div>
            <p className="eyebrow">Conhecimento técnico sem ruído</p>
            <h1 className={`display ${styles.heroTitle}`}>
              Aprende a base.<span>Constrói o resto.</span>
            </h1>
            <p className="lead">
              Aprende com artigos e laboratórios práticos, ou partilha o teu
              conhecimento com toda a comunidade.
            </p>
            <div className={styles.actions}>
              <Link className="actionPrimary" href="/wiki">
                Começar a aprender <span aria-hidden="true">→</span>
              </Link>
              <Link className="actionSecondary" href="/contribuir">
                Quero ensinar
              </Link>
            </div>
            <ul
              className={styles.heroFacts}
              aria-label="Características da plataforma"
            >
              <li>Português europeu</li>
              <li>Conteúdo aberto</li>
              <li>Aprendizagem prática</li>
            </ul>
          </div>

          <aside
            className={styles.commandPanel}
            aria-label="Resumo da plataforma"
          >
            <div className={styles.commandBar}>
              <span aria-hidden="true" />
              <span aria-hidden="true" />
              <span aria-hidden="true" />
              <code>bitraiz://status</code>
            </div>
            <div className={styles.commandBody}>
              <p>
                <span aria-hidden="true">$</span> status --resumo
              </p>
              <dl>
                <div>
                  <dt>artigos</dt>
                  <dd>{articles.length}</dd>
                </div>
                <div>
                  <dt>recursos</dt>
                  <dd>{resources.length}</dd>
                </div>
                <div>
                  <dt>laboratórios</dt>
                  <dd>{publishedLabs.length}</dd>
                </div>
                <div>
                  <dt>total</dt>
                  <dd>{totalContent}</dd>
                </div>
              </dl>
              <p className={styles.commandReady}>
                <span aria-hidden="true">✓</span> base operacional
              </p>
            </div>
          </aside>
        </div>
      </section>

      <section
        className={`container ${styles.moduleSection}`}
        aria-labelledby="modules-title"
      >
        <header className={styles.sectionHeading}>
          <div>
            <p className="eyebrow">Explorar por objetivo</p>
            <h2 id="modules-title">Escolhe a tua próxima camada</h2>
          </div>
          <p>Aprende, equipa-te, pratica e constrói.</p>
        </header>
        <div className={styles.moduleGrid}>
          <Module
            href="/wiki"
            className={styles.wikiCard}
            index="01"
            mark="N"
            label="Núcleo"
            title="Wiki"
            description="Conceitos, explicações e guias técnicos organizados por área."
            count={`${articles.length} artigos`}
          />
          <Module
            href="/recursos"
            className={styles.resourceCard}
            index="02"
            mark="A"
            label="Arquivo"
            title="Recursos"
            description="Software e serviços com licença, plataformas e fontes oficiais."
            count={`${resources.length} recursos`}
          />
          <Module
            href="/laboratorios"
            className={styles.labCard}
            index="03"
            mark="L"
            label="Lab Zero"
            title="Laboratórios"
            description="Exercícios guiados com validação, segurança e resultado esperado."
            count={`${publishedLabs.length} laboratórios`}
          />
          <Module
            href="/projetos"
            className={styles.projectCard}
            index="04"
            mark="O"
            label="Oficina"
            title="Projetos"
            description="O problema, as decisões técnicas e o estado real de cada projeto."
            count={`${projectCount} ${projectCount === 1 ? "projeto" : "projetos"}`}
          />
          <Module
            href="/contribuir"
            className={styles.communityCard}
            index="05"
            mark="C"
            label="Mural"
            title="Contribuir"
            description="Escreves, é revisto, e o que é aceite fica no mural com o teu nome."
            count="Aberto a todos"
          />
        </div>
      </section>
      <section
        className={`container ${styles.learningPath}`}
        aria-labelledby="path-title"
      >
        <div className={styles.pathIntro}>
          <p className="eyebrow">Primeiro percurso</p>
          <h2 id="path-title">Linux desde a camada zero</h2>
          <p>
            Um caminho curto entre teoria, ferramenta e prática. Sem conta, sem
            bloqueios e ao teu ritmo.
          </p>
          <Link
            className={styles.pathCta}
            href="/laboratorios/linux/laboratorio-001-vm-linux"
          >
            Iniciar percurso <span aria-hidden="true">→</span>
          </Link>
          <LearningSummary />
        </div>
        <ol className={styles.pathSteps}>
          {LEARNING_PATH_STEPS.map((item) => (
            <li key={item.step}>
              <Link href={item.href} className={styles.pathStepLink}>
                <span className={styles.stepBadge} aria-hidden="true">
                  {item.step}
                </span>
                <div>
                  <small>{item.area}</small>
                  <strong>{item.title}</strong>
                </div>
                <span className={styles.stepArrow} aria-hidden="true">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section
        className={`container ${styles.contentSection}`}
        aria-labelledby="recent-title"
      >
        <header className={styles.sectionHeading}>
          <div>
            <p className="eyebrow">Núcleo atualizado</p>
            <h2 id="recent-title">Artigos recentes</h2>
          </div>
          <Link href="/wiki">Ver todos →</Link>
        </header>
        {recentArticles.length === 0 ? (
          <p className={styles.emptyState}>
            Os primeiros artigos estão a caminho.
          </p>
        ) : (
          <div className={styles.articleGrid}>
            {recentArticles.map((article, index) => (
              <article
                className={styles.articleCard}
                key={article.slug.join("/")}
              >
                <div>
                  <span>{article.category}</span>
                  <time dateTime={article.updatedAt}>
                    {formatDate(article.updatedAt)}
                  </time>
                </div>
                <small aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </small>
                <h3>
                  <Link href={`/wiki/${article.slug.join("/")}`}>
                    {article.title}
                  </Link>
                </h3>
                <p>{article.description}</p>
                <Link
                  className={styles.inlineLink}
                  href={`/wiki/${article.slug.join("/")}`}
                >
                  Ler artigo →
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className={`container ${styles.splitSection}`}>
        <div className={styles.featuredResources}>
          <header className={styles.compactHeading}>
            <p className="eyebrow">Arquivo recomendado</p>
            <h2>Ferramentas em destaque</h2>
          </header>
          {featuredResources.length === 0 ? (
            <p className={styles.emptyState}>
              Sem ferramentas em destaque nesta semana.
            </p>
          ) : (
            <div className={styles.resourceList}>
              {featuredResources.map((resource) => (
                <Link
                  href={`/recursos/${resource.slug.join("/")}`}
                  key={resource.slug.join("/")}
                >
                  <span className={styles.resourceInitial} aria-hidden="true">
                    {resource.title.slice(0, 1)}
                  </span>
                  <div>
                    <strong>{resource.title}</strong>
                    <small>{resource.category}</small>
                  </div>
                  <span className={styles.resourceArrow} aria-hidden="true">
                    →
                  </span>
                </Link>
              ))}
            </div>
          )}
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
              <Link href={`/laboratorios/${featuredLab.slug.join("/")}`}>
                Abrir laboratório →
              </Link>
            </>
          ) : (
            <>
              <h2>Sem laboratório em destaque</h2>
              <p>Escolhe um pela dificuldade ou pelo tema na lista completa.</p>
            </>
          )}
        </div>
      </section>

      <section
        className={styles.closingSection}
        aria-labelledby="closing-title"
      >
        <div className={`container ${styles.closingInner}`}>
          <div>
            <p className="eyebrow">Estado do projeto</p>
            <h2 id="closing-title">
              Construída por camadas, aberta por dentro
            </h2>
            <p>
              Wiki, recursos, laboratórios, projetos e mural estão de pé. As
              contas existem para quem quer guardar o que lê, e os espaços
              fechados servem turmas que precisam de um sítio só delas.
            </p>
            <div className="cluster">
              <Link href="/contribuir" className="actionPrimary">
                Contribuir para a BitRaiz
              </Link>
              <Link href="/espacos" className="actionSecondary">
                Ver os meus espaços
              </Link>
            </div>
          </div>
          <ul className={styles.rail} aria-label="Camadas da plataforma">
            <li className={styles.railDone}>Wiki</li>
            <li className={styles.railDone}>Recursos</li>
            <li className={styles.railDone}>Laboratórios</li>
            <li className={styles.railDone}>Projetos</li>
            <li className={styles.railDone}>Mural</li>
            <li className={styles.railDone}>Contas</li>
            <li className={styles.railActive}>Espaços</li>
          </ul>
        </div>
      </section>
    </>
  );
}

type ModuleProps = {
  href: string;
  className: string;
  index: string;
  mark: string;
  label: string;
  title: string;
  description: string;
  count: string;
};

function Module({
  href,
  className,
  index,
  mark,
  label,
  title,
  description,
  count,
}: ModuleProps) {
  return (
    <Link className={`${styles.moduleCard} ${className}`} href={href}>
      <span className={styles.moduleIndex} aria-hidden="true">
        {index}
      </span>
      <div className={styles.moduleIcon} aria-hidden="true">
        {mark}
      </div>
      <p>{label}</p>
      <h3>{title}</h3>
      <span className={styles.moduleDescription}>{description}</span>
      <strong>{count}</strong>
      <span className={styles.moduleArrow} aria-hidden="true">
        →
      </span>
    </Link>
  );
}
