# Guia — GA4 e Search Console, passo a passo

**Versão:** 1.0
**Última atualização:** 2026-12-09
**Responsável:** Zubiaks
**Tempo estimado:** 20 a 30 minutos, sem escrever código

---

## O que este guia resolve

A plataforma está publicada em `https://camada-zero-one.vercel.app`, mas falta
ligar duas contas externas:

| Serviço                | Para quê                                                       | O que falta                                                             |
| ---------------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------- |
| **Google Analytics 4** | Saber que páginas são lidas                                    | Criar a propriedade e definir `NEXT_PUBLIC_GA_MEASUREMENT_ID` na Vercel |
| **Search Console**     | Saber por que pesquisas as páginas aparecem, e pedir indexação | Confirmar a propriedade (a meta já está no site) e submeter o sitemap   |

O código de ambos já está feito e verificado. Nada neste guia exige alterar
ficheiros: são passos em painéis web.

> **Ordem recomendada:** Search Console primeiro. Demora menos, começa a
> recolher dados de pesquisa mais cedo e não depende do banner de cookies.

---

## Parte 1 — Search Console

### 1.1 Confirmar a propriedade

O site já emite a meta de verificação. Podes confirmá-lo em qualquer altura:

```bash
curl -s https://camada-zero-one.vercel.app/ | grep google-site-verification
```

Deve devolver:

```text
<meta name="google-site-verification" content="or7PQRVUcAORlQCp56eUHGAlI8q9NjtiEdkV1QT8WbM"/>
```

Se devolver isto, o lado do site está pronto.

1. Abrir <https://search.google.com/search-console> com a conta Google do
   projeto.
2. **Adicionar propriedade** → escolher **Prefixo do URL** (não "Domínio").
   - Prefixo: `https://camada-zero-one.vercel.app/`
   - A opção "Domínio" exige um registo DNS, o que só faz sentido quando houver
     domínio próprio (`camada-zero.pt`). Com um URL `*.vercel.app` não há DNS
     para gerir.
3. No método de verificação, escolher **Etiqueta HTML**. O Google mostra uma
   etiqueta com um valor; **tem de coincidir** com o `content=` acima. Como já
   coincide, basta carregar em **Verificar**.

Se o Google recusar:

| Mensagem                                | Causa                             | Correção                                                                   |
| --------------------------------------- | --------------------------------- | -------------------------------------------------------------------------- |
| "Não foi possível encontrar a etiqueta" | O deploy ainda não tinha a meta   | Esperar o deploy, recarregar a página do Google e verificar outra vez      |
| "A etiqueta não corresponde"            | O valor mudou no `app/layout.tsx` | Copiar o valor do Google para `verification.google` e fazer deploy         |
| Verificação falha sempre                | Está a verificar o URL errado     | Confirmar que o prefixo é exatamente `https://camada-zero-one.vercel.app/` |

### 1.2 Submeter o sitemap

1. No menu lateral, **Sitemaps**.
2. Em "Adicionar novo sitemap", escrever `sitemap.xml` (o Google acrescenta o
   prefixo).
3. Submeter. O estado passa a "Em processamento" e, em alguns dias, a
   "Êxito".

O sitemap é gerado no build a partir de `content/` e tem hoje **54 URLs** —
as páginas que não são conteúdo (`/projetos`, que está como _placeholder_ com
`noindex`) ficam de fora, tal como o `robots.txt` já indica.

Para confirmar o que o Google vai ver:

```bash
curl -s https://camada-zero-one.vercel.app/sitemap.xml | grep -c "<loc>"
curl -s https://camada-zero-one.vercel.app/robots.txt
```

### 1.3 Pedir indexação das páginas principais

Não é obrigatório, mas acelera as primeiras semanas.

1. Em cima, na barra "Inspecionar qualquer URL", colar
   `https://camada-zero-one.vercel.app/` e Enter.
2. **Pedir indexação**.
3. Repetir para `/wiki`, `/recursos` e `/laboratorios`.

Limite prático: um punhado de pedidos por dia. Não vale a pena pedir as 54 URLs
uma a uma — o sitemap trata disso.

### 1.4 Ler os resultados (a partir da segunda semana)

| Relatório               | Pergunta a que responde                                                         |
| ----------------------- | ------------------------------------------------------------------------------- |
| **Desempenho**          | Por que pesquisas apareço, e com que posição e cliques                          |
| **Cobertura / Páginas** | Que páginas foram indexadas e quais foram excluídas                             |
| **Aprimoramentos**      | Problemas de dados estruturados (o site emite `TechArticle` e `BreadcrumbList`) |
| **Core Web Vitals**     | Se as páginas reais passam os limiares                                          |

Sinais de alarme: "Excluída por etiqueta `noindex`" em páginas que deviam
aparecer (verificar o frontmatter) e "Erro do servidor (5xx)" — nesse caso ver
o deploy na Vercel.

---

## Parte 2 — Google Analytics 4

### 2.1 Criar a propriedade

1. Abrir <https://analytics.google.com> com a mesma conta Google.
2. **Administrador** (roda dentada, em baixo à esquerda) → **Criar** →
   **Propriedade**.
3. Nome: `Camada Zero`. Fuso horário: `Portugal`. Moeda: `EUR`.
4. Indústria: **Informática / Internet**. Tamanho: o mais pequeno.
5. Objetivos: escolher **Obter uma linha de base do tráfego**. Não ativar
   publicidade nem sinais do Google — o site declara `ad_storage: 'denied'` e
   `allow_google_signals: false`.

### 2.2 Criar o fluxo de dados e copiar o ID

1. Na propriedade, **Fluxos de dados** → **Web**.
2. URL do site: `https://camada-zero-one.vercel.app`. Nome do fluxo:
   `Camada Zero (produção)`.
3. Copiar o **ID de medição**, que começa por `G-`. O desta propriedade é
   **`G-N471K1CJCW`**.
   Este valor é **público** — aparece no HTML de qualquer site com GA4 — mas
   deve ser tratado como configuração, não como segredo partilhado em issues.

### 2.3 Definir a variável na Vercel

No painel da Vercel → projeto **camada-zero** → **Settings** →
**Environment Variables**:

| Campo        | Valor                                          |
| ------------ | ---------------------------------------------- |
| Key          | `NEXT_PUBLIC_GA_MEASUREMENT_ID`                |
| Value        | `G-N471K1CJCW` (ID da propriedade Camada Zero) |
| Environments | Production, Preview e Development (as três)    |

Guardar e **fazer redeploy** — variáveis `NEXT_PUBLIC_*` são lidas no build, por
isso um deploy antigo continua com o valor antigo.

Também é preciso confirmar que `NEXT_PUBLIC_SITE_URL` existe na Vercel com
`https://camada-zero-one.vercel.app`: o `lib/site-url.ts` lança erro de build em
produção se ela faltar.

### 2.4 Verificar que carrega só com consentimento

Este é o teste que interessa — mais do que ver números no painel.

**Teste A — sem consentimento (deve estar vazio):**

1. Abrir uma janela privada.
2. DevTools → **Network**, filtro `gtag` ou `google-analytics`.
3. Carregar `https://camada-zero-one.vercel.app/`.
4. **Não deve haver pedido nenhum** ao `googletagmanager.com`. O banner aparece.

**Teste B — com consentimento (deve carregar):**

1. Na mesma janela, aceitar a categoria **Medição e análise** no banner.
2. O pedido a `googletagmanager.com/gtag/js?id=G-…` aparece de imediato.
3. Em **Application → Cookies** deve surgir `_ga` e `_ga_<ID>`.

**Teste C — retirar o consentimento (deve limpar):**

1. Abrir a página de cookies (`/politica-de-cookies`) e desativar a categoria.
2. O `GoogleAnalytics` corre o `useEffect` e apaga `_ga` e `_ga_<ID>` com
   `Max-Age=0`.
3. Confirmar em **Application → Cookies** que desapareceram.

**Teste D — ver o evento em tempo real:**

1. Em GA4, **Relatórios → Tempo real**.
2. Com consentimento dado, navegar entre `/wiki` e `/recursos`.
3. As páginas devem aparecer em segundos. Se não aparecerem, confirmar que o
   ID é o do fluxo de dados certo e que não há bloqueador de anúncios ativo.

### 2.5 Configurações que vale a pena ajustar

| Onde                      | O quê                                  | Porquê                                                                                                              |
| ------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Admin → Retenção de dados | 14 meses (máximo sem custo)            | A política de cookies promete "até 2 anos, sujeito à configuração final"; 14 meses é o que o plano gratuito permite |
| Admin → Recolha de dados  | Desativar "Sinais do Google"           | O site declara `allow_google_signals: false`                                                                        |
| Admin → Retenção          | Manter "Redefinir em novas atividades" | Coerente com a promessa de retenção                                                                                 |
| Admin → Filtros de dados  | Excluir tráfego interno por IP         | As tuas próprias visitas não contam                                                                                 |

---

## Parte 3 — Fechar o checklist

Depois de tudo funcionar:

1. Em `docs/planeamento/CHECKLIST-DE-LANCAMENTO.md`, marcar:
   - [x] Google Analytics 4 **não** carrega antes do consentimento
   - [x] ID `NEXT_PUBLIC_GA_MEASUREMENT_ID` configurado apenas no ambiente adequado
   - [x] Verificação do Search Console
2. Em `docs/ESTADO-ATUAL.md`, trocar as linhas ⏳ por ✅.
3. Na `docs/legal/politica-de-cookies.md` §"Nota de implementação", substituir
   "devem ser confirmados após a primeira ativação" pela lista real de cookies
   (nomes e durações observados no passo 2.4). É a única alteração de texto
   jurídico que este processo obriga.

---

## Erros comuns

| Sintoma                                                | Causa provável                              | Correção                                                                             |
| ------------------------------------------------------ | ------------------------------------------- | ------------------------------------------------------------------------------------ |
| O pedido a `gtag/js` aparece antes de aceitar          | ID definido sem o gate de consentimento     | Confirmar que `GoogleAnalytics.tsx` continua a devolver `null` sem `analytics: true` |
| Aceitei e não aparece nada                             | Deploy feito antes de definir a variável    | Redeploy na Vercel                                                                   |
| `_ga` aparece mas o Tempo real está vazio              | Bloqueador de anúncios ou ID de outro fluxo | Testar em janela privada sem extensões                                               |
| Build falha com `NEXT_PUBLIC_SITE_URL is required`     | Variável ausente em produção                | Definir na Vercel (ver 2.3)                                                          |
| Search Console diz "URL não permitido pelo robots.txt" | `robots.ts` bloqueia o caminho              | Hoje só `/projetos` está bloqueado; confirmar que é essa a página                    |
| Sitemap "Não foi possível ler"                         | URL errado                                  | Submeter `sitemap.xml`, sem domínio nem barra inicial                                |

---

## Privacidade — o que não fazer

- Não ativar publicidade, remarketing ou sinais do Google. O site pede
  consentimento apenas para **medição e análise**; qualquer outra finalidade
  exige atualizar o banner e a política de cookies primeiro.
- Não ativar "medição melhorada" sem decidir se os dados de formulários e
  vídeos entram na política.
- Não colar o ID de medição em issues ou capturas de ecrã de configuração: não
  é um segredo, mas não tem de andar a circular.

---

## Ver também

- `docs/tecnico/ANALYTICS-SETUP.md` — como o código está montado
- `docs/legal/politica-de-cookies.md` — texto público que este processo altera
- `docs/planeamento/CHECKLIST-DE-LANCAMENTO.md` — itens que este guia fecha
