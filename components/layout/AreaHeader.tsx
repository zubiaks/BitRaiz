/**
 * BitRaiz — Cabeçalho de área.
 *
 * Cada área da plataforma tem o seu próprio cabeçalho com a cor de marca
 * da área como destaque visual esquerdo e um ícone SVG próprio, para que
 * quem navega sinta que entrou numa zona distinta, não numa cópia da
 * mesma página.
 *
 * Usado pelas páginas de entrada de cada área (/wiki, /recursos, etc.).
 */
import Link from "next/link";
import { areaTheme, type AreaId } from "@/lib/area";
import { AREA_ICONS } from "./areaIcons";
import styles from "./AreaHeader.module.css";

type AreaHeaderProps = {
  area: AreaId;
  title: string;
  description: string;
  breadcrumbs?: { label: string; href: string }[];
};

export default function AreaHeader({
  area,
  title,
  description,
  breadcrumbs,
}: AreaHeaderProps) {
  const theme = areaTheme(area === "account" ? "personal" : area);
  const Icon = AREA_ICONS[area];

  return (
    <header
      className={styles.root}
      style={
        {
          "--area-brand": theme.brand,
          "--area-header-bg": theme.headerBg,
          "--area-ink": theme.ink,
        } as React.CSSProperties & Record<string, string>
      }
    >
      <div className={styles.inner}>
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav aria-label="Caminho" className={styles.breadcrumb}>
            <ol>
              {breadcrumbs.map((cr, i) => (
                <li
                  key={cr.href}
                  aria-current={
                    i === breadcrumbs.length - 1 ? "page" : undefined
                  }
                >
                  {i === breadcrumbs.length - 1 ? (
                    <span>{cr.label}</span>
                  ) : (
                    <Link href={cr.href}>{cr.label}</Link>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}

        <div className={styles.row}>
          <div className={styles.icon}>
            <Icon className={styles.iconSvg} />
          </div>

          <div className={styles.content}>
            <p className={styles.eyebrow}>{theme.label}</p>
            <h1 className={styles.title}>{title}</h1>
            {description && <p className={styles.description}>{description}</p>}
          </div>
        </div>
      </div>
    </header>
  );
}
