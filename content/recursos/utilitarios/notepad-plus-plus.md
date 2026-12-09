---
title: Notepad++
description: Editor de texto e código leve para Windows, com pesquisa avançada, separadores e plugins.
category: Utilitários
license: GPL-3.0 com clarificações
platforms: Windows
website: https://notepad-plus-plus.org/
difficulty: Iniciação
tags: editor, texto, código, windows
publishedAt: 2026-12-03
updatedAt: 2026-12-09
featured: false
---

## O que é?

Um **editor de texto** para Windows com o que falta ao Notepad: separadores,
destaque de sintaxe para dezenas de linguagens, pesquisa com expressões
regulares, comparação de ficheiros e macros.

É a ferramenta certa quando não se quer abrir um IDE para editar um `.conf`, e é
a mais usada por administradores de sistemas Windows para editar ficheiros de
configuração sem alterar codificação nem fins de linha.

| Característica        | Valor                                     |
| --------------------- | ----------------------------------------- |
| Licença               | GPL-3.0                                   |
| Sistemas              | Windows                                   |
| Linguagens destacadas | Mais de 80, configuráveis                 |
| Codificações          | UTF-8, UTF-16, ANSI, conversão entre elas |
| Fins de linha         | CRLF, LF, CR — conversão e visualização   |
| Extras                | Comparação de ficheiros, macros, plugins  | Útil para logs, configuração, pesquisa e pequenas edições de código. |

## Para quem é útil?

- **Quem edita ficheiros de configuração** (`.ini`, `.conf`, `.xml`, `.json`);
- **Quem trabalha com logs** grandes e precisa de filtrar linhas;
- **Quem escreve scripts** pequenos sem abrir um IDE;
- **Quem compara duas versões** de um ficheiro de texto;
- **Quem lida com codificações e fins de linha** que o Notepad altera.

Para programar a sério, um IDE (VS Code) é melhor. Para abrir e corrigir um
ficheiro, o Notepad++ é mais rápido e mais previsível.- Pessoas que estão a aprender e precisam de uma ferramenta bem documentada;

- Técnicos que procuram uma solução prática para tarefas recorrentes;
- Equipas que queiram avaliar a ferramenta antes de a adotar.

## Pontos fortes

| Ponto                   | Consequência prática                                 |
| ----------------------- | ---------------------------------------------------- |
| Destaque de sintaxe     | Erros de aspas e parênteses vêem-se à primeira       |
| Codificação explícita   | Converte entre UTF-8 e ANSI sem corromper acentos    |
| Fins de linha visíveis  | Resolve o `^M` que quebra scripts em Linux           |
| Pesquisa com regex      | Substituições em massa com pré-visualização          |
| Comparação de ficheiros | Plugin Compare: diferenças lado a lado               |
| Macros                  | Gravar uma sequência e repeti-la em muitos ficheiros |
| Leve                    | Abre instantaneamente, mesmo em ficheiros grandes    | - Disponibilidade e documentação no website oficial; |

- Integração com fluxos de trabalho comuns da área **Utilitários**;
- Comunidade, atualizações ou suporte adequados ao seu público.

## Cuidados e limitações

| Limitação                    | O que acontece                                 | Como mitigar                                 |
| ---------------------------- | ---------------------------------------------- | -------------------------------------------- |
| Só Windows                   | Não corre em Linux nem macOS                   | Notepadqq, Kate, ou VS Code                  |
| Ficheiros muito grandes      | Acima de ~2 GB torna-se lento                  | `less`, `glogg` ou `ripgrep` para leitura    |
| Plugins de terceiros         | Instalam-se a partir de um repositório externo | Instalar só o necessário; verificar a origem |
| Atualização manual           | A versão portátil não se atualiza sozinha      | Ativar a verificação de atualizações         |
| Sem Git integrado            | Comparação manual                              | Usar `git diff` ou o plugin Compare          |
| Fins de linha inconsistentes | Um ficheiro pode ter CRLF e LF misturados      | **View → Show Symbol → Show End of Line**    |

O detalhe que já quebrou muitos scripts: um `.sh` editado no Windows e enviado
para Linux com CRLF falha com `bad interpreter: /bin/bash^M`. O Notepad++ mostra
e converte — **Edit → EOL Conversion → Unix (LF)**.Instala plugins apenas de fontes confiáveis e confirma codificação e fins de linha.

## Alternativas

| Alternativa            | Quando faz sentido                          |
| ---------------------- | ------------------------------------------- |
| **VS Code**            | Precisas de programar, não só editar        |
| **Sublime Text**       | Queres velocidade e multiplataforma         |
| **Notepadqq**          | Linux, com interface semelhante             |
| **Kate**               | Linux/KDE com destaque e terminal integrado |
| **`vim` / `nano`**     | Edição em servidores, sem interface gráfica |
| **Notepad** do Windows | Só para texto simples                       |

Para editar ficheiros em servidores remotos, `nano` e `vim` são o que está lá;
o Notepad++ serve para o que está no teu computador.Visual Studio Code, Notepad, Kate. A melhor escolha depende do sistema, política da organização, licença, requisitos e experiência da equipa.

## Instalação segura

**Instalação:** `notepad-plus-plus.org/downloads` — escolhe o instalador
assinado, ou a versão portátil (`.zip`) se não puderes instalar.

Configuração inicial que vale a pena:

1. **Settings → Preferences → New Document**:
   - Encoding: **UTF-8**;
   - Format: **Unix (LF)** se os ficheiros forem para Linux, senão Windows (CRLF);
2. **Settings → Preferences → Backup**: ativa a sessão de backup para não perder
   trabalho por falha de energia;
3. **View → Show Symbol → Show End of Line** para ver os fins de linha;
4. **Plugins → Plugins Admin** → instala apenas o **Compare**.

Verificar a codificação de um ficheiro suspeito: **Encoding** no menu mostra a
real. Se um ficheiro com acentos aparecer com caracteres estranhos, converter
de ANSI para UTF-8 (**Encoding → Convert to UTF-8**) resolve — desde que se faça
antes de guardar.

Verificação por linha de comandos, para confirmar fins de linha:

```powershell
Format-Hex -Path ficheiro.conf -Count 64
```

Se aparecer `0D 0A`, o ficheiro tem CRLF. Em ficheiros de configuração de
serviços Linux, isso pode impedir o arranque.1. Abre o website oficial através da ligação apresentada nesta página; 2. Confirma o sistema operativo e arquitetura; 3. Lê requisitos, licença e notas da versão; 4. Verifica assinatura ou checksum quando disponibilizado; 5. Mantém o instalador e a aplicação atualizados; 6. Em organizações, valida a instalação com a equipa responsável.

## Website oficial

[https://notepad-plus-plus.org/](https://notepad-plus-plus.org/)
