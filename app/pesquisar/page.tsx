import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import GlobalSearch from "@/components/search/GlobalSearch";
import { buildSearchIndex } from "@/lib/search-index";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Pesquisar",
  description:
    "Pesquisa global automática na wiki, recursos, laboratórios e projetos da BitRaiz.",
};

type Props = {
  searchParams: Promise<{ q?: string }>;
};

export default async function PesquisarPage({ searchParams }: Props) {
  const { q = "" } = await searchParams;
  const items = await buildSearchIndex();

  return (
    <div className="container">
      <div className="stack">
        <p className="eyebrow">Pesquisa global</p>
        <h1>O que procuras na BitRaiz?</h1>
        <p className="lead">
          Índice gerado automaticamente a partir da wiki, recursos, laboratórios
          e projetos — pronto para integrar o fórum no futuro.
        </p>

        <Suspense fallback={<p className="muted">A carregar pesquisa…</p>}>
          <GlobalSearch items={items} initialQuery={q} />
        </Suspense>

        <p>
          <Link href="/">{SITE.name}</Link>
        </p>
      </div>
    </div>
  );
}
