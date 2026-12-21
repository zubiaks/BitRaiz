/**
 * BitRaiz — Homepage.
 *
 * Uma secção principal com a proposta e um CTA, quatro módulos de entrada
 * e um laboratório em destaque. Sem informação extra: quem chega vê o que
 * a plataforma é e para onde ir a seguir.
 */
import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { getWikiArticles } from "@/lib/wiki";
import { getResources } from "@/lib/resources";
import { getLabs } from "@/lib/labs";
import { getProjects } from "@/lib/projects";
import { HeroIllustration } from "@/components/Illustrations";
import styles from "./page.module.css";

export const revalidate = 3600;

const MODULES = [
  {
    href: "/wiki",
    index: "01",
    mark: "N",
    label: "Núcleo",
    title: "Wiki",
    description:
      "Conceitos, explicações e guias técnicos organizados por área.",
  },
  {
    href: "/recursos",
    index: "02",
    mark: "A",
    label: "Arquivo",
    title: "Recursos",
    description: "Software, serviços e fontes oficiais com licença aberta.",
  },
  {
    href: "/laboratorios",
    index: "03",
    mark: "L",
    label: "Lab Zero",
    title: "Laboratórios",
    description: "Exercícios guiados com validação e resultado esperado.",
  },
  {
    href: "/contribuir",
    index: "04",
    mark: "C",
    label: "Mural",
    title: "Contribuir",
    description: "Escreves, é revisto, e o que é aceite fica com o teu nome.",
  },
] as const;

export default async function HomePage() {
  const user = await currentUser();
  const [articles, resources, labs, projects] = await Promise.all([
    getWikiArticles(),
    getResources(),
    getLabs(),
    getProjects(),
  ]);

  const publishedLabs = labs.filter((lab) => lab.status === "Publicado");
  const featuredLab =
    publishedLabs.find((lab) => lab.featured) ?? publishedLabs[0] ?? null;

  return (
    <>
      <section className={styles.hero}>
        <div className={`container ${styles.heroInner}`}>
          <div className={styles.heroCopy}>
            <p className="eyebrow animateIn delay-1">
              Conhecimento técnico sem ruído
            </p>
            <h1 className={`display ${styles.heroTitle}`}>
              Aprende a base.<span>Constrói o resto.</span>
            </h1>
            <p className="lead animateIn delay-2">
              Artigos abertos, laboratórios práticos e uma comunidade que
              partilha o que sabe. Tudo em português europeu.
            </p>
            <div className={styles.actions}>
              {user ? (
                <>
                  <Link
                    className="actionPrimary animateIn delay-3"
                    href="/meu-espaco"
                  >
                    O meu espaço <span aria-hidden="true">→</span>
                  </Link>
                  <Link
                    className="actionSecondary animateIn delay-3"
                    href="/contribuir"
                  >
                    Quero ensinar
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    className="actionPrimary animateIn delay-3"
                    href="/wiki"
                  >
                    Começar a aprender <span aria-hidden="true">→</span>
                  </Link>
                  <Link
                    className="actionSecondary animateIn delay-3"
                    href="/contribuir"
                  >
                    Quero ensinar
                  </Link>
                </>
              )}
            </div>

            <div className={styles.terminalExample}>
              <div className="terminal">
                <pre>
                  <code>
                    $ bitraiz wiki linux-redes
                    <br />
                    $ bitraiz labs introducao-git
                    <br />$ bitraiz contribuir artigo
                  </code>
                </pre>
              </div>
            </div>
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
                  <dt>projetos</dt>
                  <dd>{projects.length}</dd>
                </div>
              </dl>
              <p className={styles.commandReady}>
                <span aria-hidden="true">✓</span> base operacional
              </p>
            </div>
          </aside>

          <div className={styles.heroIllustration}>
            <HeroIllustration size={420} />
          </div>
        </div>
      </section>

      <section
        className={`container ${styles.moduleSection} animateIn delay-1`}
        aria-labelledby="modules-title"
      >
        <header className={styles.sectionHeading}>
          <div>
            <p className="eyebrow">Escolhe a tua próxima camada</p>
            <h2 id="modules-title">Por onde começar</h2>
          </div>
          <p>
            Cada módulo tem um propósito diferente. Não há ordem obrigatória.
          </p>
        </header>
        <div className={styles.moduleGrid}>
          {MODULES.map((module) => (
            <Module key={module.index} {...module} />
          ))}
        </div>
      </section>

      {featuredLab && (
        <section
          className={`container ${styles.labSection} animateIn delay-2`}
          aria-labelledby="lab-title"
        >
          <div className={styles.labInner}>
            <div>
              <p className="eyebrow">Prática recomendada</p>
              <h2 id="lab-title">{featuredLab.title}</h2>
              <p>{featuredLab.description}</p>
              <div className={styles.labMeta}>
                <span>{featuredLab.difficulty}</span>
                <span>·</span>
                <span>{featuredLab.estimatedTime} min</span>
              </div>
            </div>
            <Link
              href={`/laboratorios/${featuredLab.slug.join("/")}`}
              className="actionPrimary"
            >
              Abrir laboratório <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      )}
    </>
  );
}

type ModuleProps = {
  href: string;
  index: string;
  mark: string;
  label: string;
  title: string;
  description: string;
};

function Module({ href, index, mark, label, title, description }: ModuleProps) {
  return (
    <Link className={styles.moduleCard} href={href}>
      <span className={styles.moduleIndex} aria-hidden="true">
        {index}
      </span>
      <div className={styles.moduleIcon} aria-hidden="true">
        {mark}
      </div>
      <p>{label}</p>
      <h3>{title}</h3>
      <span className={styles.moduleDescription}>{description}</span>
      <span className={styles.moduleArrow} aria-hidden="true">
        →
      </span>
    </Link>
  );
}
