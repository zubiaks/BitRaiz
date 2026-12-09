---
title: Everything
description: Pesquisa de ficheiros por nome extremamente rápida para volumes Windows indexados por NTFS.
category: Utilitários
license: Licença permissiva semelhante a MIT
platforms: Windows
website: https://www.voidtools.com/
difficulty: Iniciação
tags: pesquisa, ficheiros, windows, ntfs
publishedAt: 2026-12-03
updatedAt: 2026-12-09
featured: false
---

## O que é?

Um programa de **pesquisa instantânea de ficheiros no Windows**. Em vez de
percorrer o disco a cada pesquisa como a barra do Explorer, o Everything lê a
tabela de ficheiros do sistema de ficheiros NTFS (`USN Journal`) e mantém um
índice em memória. O resultado aparece enquanto escreves.

A diferença de ordem de grandeza: o Explorer pode levar minutos numa pasta de
rede ou num disco com milhões de ficheiros; o Everything responde em
milissegundos, porque não procura — consulta um índice.

| Característica        | Valor                                                  |
| --------------------- | ------------------------------------------------------ |
| Licença               | Freeware (versão Lite); versão com termos próprios     |
| Sistemas              | Windows                                                |
| Sistemas de ficheiros | NTFS (índice completo); FAT e rede em modo limitado    |
| Pesquisa              | Nome, caminho, expressões com `*`, `?`, tamanho e data |
| Índice                | Construído uma vez, atualizado pelo `USN Journal`      |
| Consumo               | Poucos MB de RAM para milhões de ficheiros             | Indexa nomes e caminhos com baixo consumo e filtros avançados. |

## Para quem é útil?

- **Quem tem muitos ficheiros** e precisa de encontrar um pelo nome;
- **Quem administra servidores Windows** e quer localizar um `.config` ou um log;
- **Quem limpa discos** e procura ficheiros grandes com filtros;
- **Quem faz suporte** e precisa de responder «onde está este ficheiro?» em
  segundos.

Não substitui a pesquisa **dentro** dos ficheiros: o Everything indexa nomes e
metadados, não conteúdo. Para conteúdo há o Windows Search ou o `ripgrep`.- Pessoas que estão a aprender e precisam de uma ferramenta bem documentada;

- Técnicos que procuram uma solução prática para tarefas recorrentes;
- Equipas que queiram avaliar a ferramenta antes de a adotar.

## Pontos fortes

| Ponto                | Consequência prática                                   |
| -------------------- | ------------------------------------------------------ |
| Pesquisa instantânea | Resultados enquanto escreves                           |
| Índice por NTFS      | Milhões de ficheiros com pouca memória                 |
| Filtros combináveis  | `*.log tamanho:>100mb data:hoje`                       |
| Exportação           | Lista de resultados para CSV                           |
| Monitorização        | Vê alterações em tempo real numa pasta                 |
| HTTP/FTP opcional    | Pesquisar a partir de outro dispositivo, na rede local | - Disponibilidade e documentação no website oficial; |

- Integração com fluxos de trabalho comuns da área **Utilitários**;
- Comunidade, atualizações ou suporte adequados ao seu público.

## Cuidados e limitações

| Limitação                       | O que acontece                                            | Como mitigar                                                             |
| ------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------ |
| NTFS apenas                     | Pastas de rede e FAT não são indexadas por omissão        | Adicionar pastas em **Tools → Options → Indexes**                        |
| Não vê conteúdo                 | Pesquisar `*erro*` não encontra texto dentro de ficheiros | Usar `ripgrep`, ou o Windows Search                                      |
| Executa como serviço            | A versão de serviço corre com privilégios elevados        | Usar a versão sem serviço se não precisares de indexar discos protegidos |
| Servidor HTTP integrado         | Se ativado, expõe o índice na rede                        | Só ativar em rede confiável, com palavra-passe                           |
| Não é software livre            | Freeware, com código fechado                              | Alternativas: `fd`, `fzf` em Windows                                     |
| Índice pode ficar desatualizado | Alterações feitas com o programa fechado podem faltar     | Reindexar em **Tools → Options**                                         |

A limitação que mais surpreende: em discos **não NTFS** (ou em unidades de rede
mapeadas), o Everything cai para uma pesquisa tradicional — lenta como as
outras. Não é um problema do programa, é uma limitação do sistema de ficheiros.Os resultados podem revelar nomes de ficheiros sensíveis; restringe serviços e acesso em rede.

## Alternativas

| Alternativa        | Quando faz sentido                                   |
| ------------------ | ---------------------------------------------------- |
| **Windows Search** | Já vem instalado; pesquisa conteúdo                  |
| **`fd`**           | Linha de comandos, rápido, multiplataforma           |
| **`ripgrep`**      | Pesquisar dentro dos ficheiros                       |
| **Listary**        | Integração com o Explorador e lançador de aplicações |
| **Agent Ransack**  | Pesquisa de conteúdo em ficheiros de texto           |
| **PowerToys Run**  | Lançador com pesquisa de ficheiros                   |

Para quem trabalha no terminal, `fd` e `ripgrep` fazem o mesmo com uma curva de
aprendizagem maior e sem interface gráfica.Windows Search, Listary, Agent Ransack. A melhor escolha depende do sistema, política da organização, licença, requisitos e experiência da equipa.

## Instalação segura

**Instalação:** `voidtools.com` — o site oficial do autor. A versão
**portátil** (`.zip`) não precisa de instalação.

Configuração recomendada:

1. **Tools → Options → Indexes**: adiciona as pastas de rede que usas;
2. **Tools → Options → General**: desativa «Run as administrator» se não
   precisares de indexar discos protegidos;
3. **Tools → Options → HTTP Server**: **não atives** a menos que precises;
4. Atalho global: **Options → Keyboard** para abrir com `Ctrl+Alt+E`.

Exemplos de pesquisa úteis:

```
*.log tamanho:>50mb
ext:psd data:este-ano
"relatório final" pasta:documentos
```

Verificar o estado do índice: a barra inferior mostra o número de objetos
indexados. Se esse número parar de subir, o `USN Journal` pode ter sido
redefinido — reindexar resolve.1. Abre o website oficial através da ligação apresentada nesta página; 2. Confirma o sistema operativo e arquitetura; 3. Lê requisitos, licença e notas da versão; 4. Verifica assinatura ou checksum quando disponibilizado; 5. Mantém o instalador e a aplicação atualizados; 6. Em organizações, valida a instalação com a equipa responsável.

## Website oficial

[https://www.voidtools.com/](https://www.voidtools.com/)
