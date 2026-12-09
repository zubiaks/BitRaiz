---
title: Visual Studio Code
description: Editor de código extensível da Microsoft para desenvolvimento, documentação e administração.
category: Desenvolvimento
license: Licença Microsoft; código base Code - OSS sob MIT
platforms: Windows, macOS, Linux, Web
website: https://code.visualstudio.com/
difficulty: Iniciação
tags: editor, código, extensões, programação
publishedAt: 2026-12-03
updatedAt: 2026-12-09
featured: true
---

## O que é?

Um editor de código com suporte nativo a TypeScript e JavaScript, e extensões
para praticamente todas as linguagens. Fica a meio caminho entre um editor de
texto e um IDE completo: arranca depressa, mas tem depurador, terminal
integrado, controlo de versões e servidor de linguagem.

A distinção que confunde: o **VS Code** (este) é o editor leve e gratuito,
construído sobre o Code - OSS. O **Visual Studio** é o IDE da Microsoft para
.NET, pago nas edições completas. São produtos diferentes.

| Característica | Valor                                                     |
| -------------- | --------------------------------------------------------- |
| Licença        | Licença Microsoft para o produto; base Code - OSS sob MIT |
| Sistemas       | Windows, macOS, Linux e web (`vscode.dev`)                |
| Linguagens     | Qualquer, via extensões                                   |
| Terminal       | Integrado                                                 |
| Depurador      | Integrado, com suporte por linguagem                      |
| Telemetria     | Ativa por omissão, desativável                            |

A licença tem uma consequência prática: o binário oficial da Microsoft **não** é
livre, embora o código-fonte base seja. Distribuições como o VSCodium compilam
esse código sem a marca e sem telemetria.
Editor leve com terminal, Git, depuração e extensões.

## Para quem é útil?

- **Quem programa em qualquer linguagem** e quer um editor único;
- **Quem está a aprender**: o destaque de erros e o `IntelliSense` ajudam a ver
  o problema antes de correr o código;
- **Equipas** que precisam de configuração partilhada (`.vscode/settings.json`);
- **Quem edita ficheiros de configuração** (YAML, JSON, Markdown) com validação.

Não é a melhor escolha em máquinas muito limitadas, nem para quem prefere um
editor que não se configure: nesse caso, o Notepad++ ou o Sublime Text dão menos
trabalho.

- Pessoas que estão a aprender e precisam de uma ferramenta bem documentada;
- Técnicos que procuram uma solução prática para tarefas recorrentes;
- Equipas que queiram avaliar a ferramenta antes de a adotar.

## Pontos fortes

| Ponto                     | Consequência prática                                        |
| ------------------------- | ----------------------------------------------------------- |
| Extensões para quase tudo | Uma só ferramenta para Python, Go, Rust, Docker, Markdown   |
| `IntelliSense`            | Autocompletar com tipos, assinaturas e documentação         |
| Terminal integrado        | Correr comandos sem sair do contexto do projeto             |
| Depurador integrado       | Pontos de interrupção e inspeção de variáveis               |
| Configuração versionável  | `.vscode/` partilhado garante regras iguais na equipa       |
| Remoto                    | Editar ficheiros numa VM ou contentor como se fossem locais |

- Disponibilidade e documentação no website oficial;
- Integração com fluxos de trabalho comuns da área **Desenvolvimento**;
- Comunidade, atualizações ou suporte adequados ao seu público.

## Cuidados e limitações

| Limitação                         | O que acontece                                | Como mitigar                                                               |
| --------------------------------- | --------------------------------------------- | -------------------------------------------------------------------------- |
| Extensões são código de terceiros | Uma extensão pode ler todos os teus ficheiros | Instalar só o necessário; verificar autor e número de instalações          |
| Consumo de memória                | Muitas extensões tornam o arranque lento      | Desativar por espaço de trabalho; ver `Developer: Show Running Extensions` |
| Telemetria por omissão            | Envia dados de utilização à Microsoft         | `telemetry.telemetryLevel: "off"`                                          |
| Sincronização de definições       | As configurações vão para a conta Microsoft   | Desativar, ou usar uma conta dedicada                                      |
| Extensões abandonadas             | Continuam instaladas e a correr               | Rever a lista periodicamente                                               |
| Não é software livre no binário   | Restrições de licença para redistribuição     | VSCodium, se a licença for requisito                                       |

A regra de segurança mais útil: **uma extensão instalada tem os mesmos acessos
que tu tens**. Num contexto profissional, a lista de extensões deve ser
justificada, não acumulada.
Excelente opção geral. Revê a telemetria, instala apenas extensões necessárias e confirma a confiança no autor.

## Alternativas

| Alternativa                       | Quando faz sentido                                       |
| --------------------------------- | -------------------------------------------------------- |
| **VSCodium**                      | Queres o mesmo editor sem telemetria e com licença livre |
| **Neovim / Emacs**                | Trabalho no terminal e configuração por texto            |
| **JetBrains (PyCharm, IntelliJ)** | Projetos grandes que beneficiam de refatoração profunda  |
| **Sublime Text**                  | Velocidade em ficheiros grandes                          |
| **Zed**                           | Editor moderno e leve, com colaboração integrada         |

Para quem já usa VS Code, mudar raramente compensa — exceto por requisito de
licença ou de privacidade.
VSCodium, Notepad++, JetBrains IDEs. A melhor escolha depende do sistema, política da organização, licença, requisitos e experiência da equipa.

## Instalação segura

**Instalação:** `code.visualstudio.com` (assinado pela Microsoft). Em Linux,
prefere o repositório oficial da Microsoft a um pacote de terceiros.

**Windows com `winget`:**

```powershell
winget install Microsoft.VisualStudioCode
```

Depois de instalar, três definições que valem a pena:

```json
{
  "telemetry.telemetryLevel": "off",
  "editor.formatOnSave": true,
  "files.eol": "\n"
}
```

A terceira evita o problema de fim de linha quando se trabalha entre Windows e
Linux — o mesmo que esta plataforma documenta em `.gitattributes`.

Instala extensões uma a uma, e só quando sentires falta. Um editor com 40
extensões é mais lento e menos seguro do que um com seis.

1. Abre o website oficial através da ligação apresentada nesta página;
2. Confirma o sistema operativo e arquitetura;
3. Lê requisitos, licença e notas da versão;
4. Verifica assinatura ou checksum quando disponibilizado;
5. Mantém o instalador e a aplicação atualizados;
6. Em organizações, valida a instalação com a equipa responsável.

## Website oficial

[https://code.visualstudio.com/](https://code.visualstudio.com/)
