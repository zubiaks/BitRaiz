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
      "Olá a todos!\n\n" +
      "Este é o espaço de discussão da BitRaiz, criado para complementar a Wiki e os Laboratórios com ajuda técnica direta, partilha de projetos e debate sem ruído.\n\n" +
      "Como funciona o fórum\n\n" +
      "• Escolhe a área e o prefixo certos: Usa [Dúvida] quando precisares de ajuda, [Guia / Tutorial] para partilhar conhecimento ou [Projeto] para mostrar o que estás a construir.\n" +
      "• Formata o teu código e logs: Usa três acentos graves (" + FENCE + "bash ou " + FENCE + "python) para blocos de código com destaque de sintaxe. Podes também colar capturas de ecrã diretamente no editor (Ctrl+V).\n" +
      "• Marca a Solução: Quando alguém resolver a tua dúvida, clica em Marcar como solução na respetiva resposta para ajudar futuros leitores.\n\n" +
      "Regras essenciais\n\n" +
      "1. Dá contexto nas dúvidas: Indica o sistema operativo/versão, o comando ou configuração que tentaste e a mensagem de erro exata.\n" +
      "2. Respeito e objetividade: Critica ideias ou configurações, nunca pessoas. Estamos aqui para aprender em conjunto.\n\n" +
      "Se encontrares algum bug na plataforma ou tiveres sugestões de melhoria, responde aqui ou abre um tópico nesta área!",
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