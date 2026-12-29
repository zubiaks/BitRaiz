import process from "node:process";
import readline from "node:readline/promises";

// Seed dos 5 tópicos iniciais do fórum BitRaiz (a correr como admin).
//
// Pré-requisitos:
//  1. A app a correr (ex.: http://localhost:3000 ou a URL de preview).
//  2. Uma sessão de ADMIN autenticada (OAuth GitHub). Esta script NÃO faz login:
//     inicia sessão de admin no navegador, copia o cookie de sessão e colá-o
//     na variável FORUM_ADMIN_COOKIE (ou responde ao prompt).
//
// Uso:
//   $env:FORUM_ADMIN_COOKIE="authjs.session-token=..."; node scripts/seed-forum-topics.mjs
//
// Tópicos 1 e 2 são fixados (pinned). O prefixo "Anúncio" (anuncio) é
// staff-only, pelo que exige sessão de admin/moderador.

const BASE = (process.env.FORUM_BASE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
const COOKIE_NAME = "FORUM_ADMIN_COOKIE";

const FENCE = "```";

const TOPICS = [
  {
    categoryId: "meta-bitraiz",
    prefixId: "anuncio",
    pinned: true,
    title: "Bem-vindos ao Fórum BitRaiz — Regras rápidas e como tirar o máximo proveito",
    body:
      "## Olá a todos! 👋\n\n" +
      "Este é o espaço de discussão da **BitRaiz**, criado para complementar a [Wiki](https://camada-zero-one.vercel.app/wiki) e os [Laboratórios](https://camada-zero-one.vercel.app/labs) com **ajuda técnica direta**, partilha de projetos e debate sem ruído.\n\n" +
      "Aqui podes tirar dúvidas, partilhar o que estás a construir, dar feedback aos conteúdos e conhecer outros membros da comunidade.\n\n" +
      "---\n\n" +
      "## Como funciona o fórum\n\n" +
      "### 1. Escolhe a área e o prefixo certos\n\n" +
      "Cada tópico pertence a uma **área** (categoria) e tem um **prefixo** que descreve o tipo de publicação:\n\n" +
      "| Prefixo | Quando usar |\n" +
      "|---|---|\n" +
      "| `[Dúvida]` | Precisas de ajuda com um problema técnico |\n" +
      "| `[Guia / Tutorial]` | Queres partilhar conhecimento ou um passo-a-passo |\n" +
      "| `[Projeto]` | Estás a mostrar algo que estás a construir |\n" +
      "| `[Discussão]` | Queres debater uma ideia ou ferramenta |\n" +
      "| `[Anúncio]` | Comunicações oficiais da equipa *(staff only)* |\n\n" +
      "> **Dica:** Usar o prefixo correto ajuda outros membros a filtrar rapidamente o que procuram.\n\n" +
      "### 2. Formata o teu código e logs\n\n" +
      "Usa três acentos graves para blocos de código com **destaque de sintaxe**:\n\n" +
      FENCE + "bash\n" +
      "# Exemplo: diagnóstico de rede\n" +
      "ping -c 4 8.8.8.8\n" +
      "traceroute -n 1.1.1.1\n" +
      "dig +short example.com\n" +
      FENCE + "\n\n" +
      "Ou em Python:\n\n" +
      FENCE + "python\n" +
      "import socket\n" +
      "print(socket.gethostbyname('example.com'))\n" +
      FENCE + "\n\n" +
      "Também podes colar **capturas de ecrã** diretamente no editor com `Ctrl+V` — o upload é automático.\n\n" +
      "### 3. Marca a Solução\n\n" +
      "Quando alguém resolver a tua dúvida, clica em **Marcar como solução** na respetiva resposta. Isto:\n\n" +
      "- Ajuda futuros leitores a encontrar a resposta rapidamente\n" +
      "- Dá **+karma** ao autor da resposta\n" +
      "- Fecha visualmente o tópico como resolvido\n\n" +
      "---\n\n" +
      "## Regras essenciais\n\n" +
      "1. **Dá contexto nas dúvidas:** Indica o sistema operativo/versão, o comando ou configuração que tentaste e a mensagem de erro **exata**.\n" +
      "2. **Respeito e objetividade:** Critica ideias ou configurações, nunca pessoas. Estamos aqui para aprender em conjunto.\n" +
      "3. **Um tópico por assunto:** Evita misturar várias questões no mesmo tópico — cria tópicos separados para facilitar a pesquisa.\n" +
      "4. **Pesquisa antes de perguntar:** É provável que a tua dúvida já tenha sido respondida. Usa a barra de pesquisa no topo.\n\n" +
      "<details>\n<summary>Ver regras detalhadas de conduta</summary>\n\n" +
      "- **Não faças spam** nem autopromoção excessiva.\n" +
      "- **Não partilhes dados sensíveis** (passwords, tokens, IPs privados) em público.\n" +
      "- **Mantém o tom profissional** — esta é uma comunidade de aprendizagem.\n" +
      "- **Reporta conteúdos inadequados** usando o botão de reportar no post.\n\n" +
      "A equipa de moderação reserva-se o direito de editar, mover ou remover conteúdos que não cumpram estas regras.\n" +
      "</details>\n\n" +
      "---\n\n" +
      "## Sistema de karma e ranks\n\n" +
      "A comunidade BitRaiz usa um sistema de **karma** para reconhecer contribuições:\n\n" +
      "| Ação | Karma |\n" +
      "|---|---|\n" +
      "| Criar um tópico | +1 |\n" +
      "| Responder a um tópico | +1 |\n" +
      "| Resposta marcada como solução | +5 |\n\n" +
      "Os ranks evoluem com o karma:\n\n" +
      "- 🟢 **Membro** — 0 a 9 karma\n" +
      "- 🟡 **Colaborador** — 10 a 49 karma\n" +
      "- 🟢 **Contribuidor** — 50 a 99 karma\n" +
      "- 🟣 **Veterano** — 100+ karma\n\n" +
      "> Os ranks são visíveis nas molduras de avatar em cada post. Contribui regularmente para subir de rank!\n\n" +
      "---\n\n" +
      "## Recursos úteis\n\n" +
      "- 📖 [Wiki BitRaiz](https://camada-zero-one.vercel.app/wiki) — artigos técnicos e guias\n" +
      "- 🧪 [Laboratórios (Lab Zero)](https://camada-zero-one.vercel.app/labs) — exercícios práticos\n" +
      "- 💬 [Perfil](https://camada-zero-one.vercel.app/personal) — gere o teu nick, assinatura e preferências\n\n" +
      "---\n\n" +
      "Se encontrares algum **bug** na plataforma ou tiveres **sugestões de melhoria**, responde aqui ou abre um tópico nesta área!\n\n" +
      "**Bem-vindo(a) à comunidade BitRaiz!** 🚀",
    },
  {
    categoryId: "carreira-offtopic",
    prefixId: "discussao",
    pinned: true,
    title: "Apresenta-te à comunidade! O que estás a estudar ou a construir?",
    body:
      "Para inaugurarmos o espaço, deixem aqui uma breve apresentação:\n\n" +
      "• Área de interesse: (Redes, Linux, Programação, Cibersegurança, DevOps...)\n" +
      "• O que estás a estudar ou a desenvolver neste momento:\n" +
      "• Uma ferramenta ou comando que não dispensas no dia a dia:\n\n" +
      "Começo eu nos comentários!",
  },
  {
    categoryId: "redes-seguranca",
    prefixId: "discussao",
    pinned: false,
    title: "Que ferramentas usam para diagnóstico de rede no dia a dia?",
    body:
      "Quando algo falha na rede (latência anormal, pacotes perdidos, DNS a falhar ou uma porta bloqueada), cada pessoa tem o seu conjunto habitual de ferramentas de diagnóstico.\n\n" +
      "Entre utilitários clássicos de terminal (ping, traceroute/mtr, dig, ss/netstat, tcpdump) e ferramentas gráficas como o Wireshark:\n\n" +
      "• Qual é a vossa sequência habitual de despiste (troubleshooting)?\n" +
      "• Que comandos ou flags usam com mais frequência para isolar problemas rapidamente?",
  },
  {
    categoryId: "linux-servidores",
    prefixId: "discussao",
    pinned: false,
    title: "Qual é a vossa distribuição Linux principal e setup de terminal?",
    body:
      "Seja num portátil principal, numa máquina virtual para laboratórios ou num servidor/homelab:\n\n" +
      "• Que distribuição escolhem por defeito (Debian, Ubuntu, Fedora, Arch, Alpine...) e porquê?\n" +
      "• Usam alguma personalização específica no terminal (tmux, zsh, aliases úteis, vim/neovim) que acelere o vosso trabalho?",
  },
  {
    categoryId: "labs-wiki",
    prefixId: "discussao",
    pinned: false,
    title: "Feedback e sugestões sobre os Laboratórios (Lab Zero) e artigos da Wiki",
    body:
      "Este tópico serve como ponto central para recolher melhorias sobre os conteúdos educativos da BitRaiz:\n\n" +
      "• Encravaste nalgum passo de um laboratório?\n" +
      "• Há algum tema de Redes, Linux ou Git que gostavas de ver explicado num novo laboratório prático?\n\n" +
      "Deixem as vossas sugestões abaixo!",
  },
];

async function getCookie() {
  const fromEnv = process.env[COOKIE_NAME];
  if (fromEnv) return fromEnv.trim();
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const value = (await rl.question("Cookie de sessão de admin (ex.: authjs.session-token=...): ")).trim();
  rl.close();
  return value;
}

const cookie = await getCookie();
if (!cookie) {
  console.error("Sem cookie de sessão. Abortando.");
  process.exit(1);
}

const headers = {
  "content-type": "application/json",
  cookie,
};

let ok = 0;
let failed = 0;

for (const [i, t] of TOPICS.entries()) {
  const res = await fetch(`${BASE}/api/forum`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      title: t.title,
      body: t.body,
      categoryId: t.categoryId,
      prefixId: t.prefixId,
      pinned: t.pinned,
    }),
  });
  const text = await res.text();
  let json = {};
  try {
    json = JSON.parse(text);
  } catch {
    /* não é json */
  }
  if (res.ok) {
    ok++;
    console.log(`[${i + 1}/${TOPICS.length}] OK   "${t.title}" -> ${json.thread?.slug ?? json.slug ?? "criado"}`);
  } else {
    failed++;
    console.error(`[${i + 1}/${TOPICS.length}] FAIL (${res.status}) "${t.title}" -> ${json.error ?? text}`);
  }
}

console.log(`\nResumo: ${ok} criados, ${failed} falhados.`);
if (failed > 0) process.exitCode = 1;