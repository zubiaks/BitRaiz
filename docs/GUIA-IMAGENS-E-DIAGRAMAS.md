# Guia de Gestão de Imagens e Diagramas — BitRaiz

**Versão:** 2.2
**Responsável:** Zubiaks
**Última atualização:** 2026-12-16
**Estado do módulo:** ver [`ESTADO-ATUAL.md`](./ESTADO-ATUAL.md) — não fixar aqui.

---

## 1. Princípios

1. **Nunca** colocar imagens diretamente em `content/`.
2. Cada imagem pertence a **um domínio** (`wiki`, `recursos`, `laboratorios`, `projetos`).
3. O nome do ficheiro descreve o **conteúdo** (minúsculas, hífenes).
4. **Resolução natural mínima:** 1200 px de largura na origem (para nitidez em ecrãs retina). A largura **apresentada** adapta-se ao contentor via `max-width: 100%` — não é a largura natural.
5. **Peso por ficheiro:** ≤ 500 KB.
6. **Orçamento por artigo:** ≤ 2 MB total de imagens (ideal: ≤ 1 MB).
7. **Toda a imagem tem `alt`** — descritivo (≤ 125 caracteres) ou vazio (`alt=""`) para imagens puramente decorativas.
8. **`width` e `height` recomendados** em cada referência — reduzem CLS no primeiro render. **Não são obrigatórios**: o CSS `aspect-ratio` mitiga o CLS quando faltam. Ver `DECISOES-TECNICAS.md` §6.

---

## 2. Estrutura de pastas

As imagens vivem em `public/assets/<domínio>/<categoria>/` — **não** em `public/<domínio>/`.
O prefixo `/assets/` evita colisão de _namespace_ com as rotas `app/wiki/`, `app/recursos/`, etc.

```text
public/
└── assets/
    ├── wiki/
    │   ├── git/  hardware/  linux/  redes/
    │   └── (preparadas: seguranca/  programacao/  virtualizacao/)
    ├── recursos/
    │   ├── desenvolvimento/  redes/  sistemas-operativos/  utilitarios/  virtualizacao/
    │   └── (preparadas: linux/  seguranca/)
    ├── laboratorios/
    │   ├── git/  linux/  redes/
    │   └── (preparadas: hardware/  seguranca/  virtualizacao/)
    └── projetos/
        └── (preparadas: pessoais/  comunitarios/  demonstracao/)

3. Três origens de imagem — não confundirO projeto tem três pipelines distintos, cada um com a sua ferramenta e destino.OrigemFerramentaOutputOnde viveDiagramas técnicosscripts/gen-diagrams.mjs + generate-assets.mjsSVG + PNGpublic/assets/**Ícones, OG, faviconscripts/generate-assets.mjs (sharp + png-to-ico)PNG / ICOpublic/og/, public/Imagens de conteúdo legado(sem pipeline — commitadas)PNGpublic/assets/**npm run diagrams gera/atualiza os SVG dos diagramas e npm run assets (generate-assets.mjs) converte public/assets/**/*.svg para os PNG correspondentes. Depois de gerar ou atualizar diagramas, convém confirmar ambos os ficheiros e commitar os que mudaram.4. Diagramas gerados (gen-diagrams.mjs)Os diagramas técnicos não são desenhados à mão: são gerados a partir descripts/gen-diagrams.mjs, que escreve o .svg em public/assets/, sendodepois convertido para .png por npm run assets (generate-assets.mjs).

npm run diagrams
npm run assets

Vantagens: os diagramas ficam na paleta do site, são reproduzíveis e corrigem-secom um git diff em vez de uma nova exportação.DiagramaDimensões (W×H)Onde é usadowiki/git/fluxo-git1200×520Introdução ao Git, Conflitos Gitwiki/git/merge-commit1200×520Git Merge, Branches Gitwiki/redes/dns-resolucao1200×600DNS explicadowiki/redes/dhcp-dora1200×620DHCPwiki/redes/sub-redes-261200×480Sub-redes IPv4wiki/linux/permissoes-octal1200×480Permissões Linuxwiki/hardware/gargalo1200×540Como funciona um computadorlaboratorios/git/estado-antes-depois1200×440Laboratório Git 003A fonte de verdade das dimensões é o frame(height, …) em gen-diagrams.mjs;a coluna acima é o retrato à data desta versão.Regras para novos diagramas:Escrever o diagrama em scripts/gen-diagrams.mjs (funções box, arrow,frame) e não num editor gráfico;Manter o texto do diagrama em pt-PT e a paleta em BG, SURFACE, CYAN;Correr npm run diagrams e confirmar o SVG em public/assets/**;Correr npm run assets para gerar/atualizar o PNG correspondente e confirmar ambos;A legenda do Markdown descreve o diagrama em português, não o repete.5. Imagens de conteúdo não geradasHá duas imagens PNG em public/assets/wiki/ que não vêm degen-diagrams.mjs nem de generate-assets.mjs — foram desenhadas/exportadasà mão e commitadas.FicheiroDimensõesEstadoReferenciada porwiki/computador-componentes.png1200×800ativacontent/wiki/hardware/*.mdwiki/rede-pequeno-escritorio.png1200×800ativacontent/wiki/redes/*.mdHavia uma terceira imagem em public/assets/wiki/dns-resolucao.png(1200×800), órfã — colidia em nome com a versão gerada emwiki/redes/dns-resolucao.png (1200×600, essa é que é referenciada). Foiapagada em v0.17.2. O git log do ficheiro guarda o histórico se um diafor preciso recuperá-lo.6. scripts/check-images.mjs — o que valida (e o que não)npm run check:images percorre todos os .md em content/ e verifica que cadareferência ![](/assets/...) resolve a um ficheiro real em public/.Valida:existência do ficheiro referenciado.Não valida:width/height (o script ignora o sufixo {width="..." height="..."} —o regex para antes de ), \t ou espaço);alt (verificado indiretamente por check:a11y, que corre sobre o HTMLconstruído);dimensões da imagem vs. dimensões declaradas;formato (PNG, SVG, WebP — qualquer um serve).7. Adicionar imagem a um artigoGuardar o ficheiro em public/assets/<domínio>/<categoria>/<nome>.png(ou .svg, .webp). Nome em minúsculas, hífenes, descritivo.Referenciar em content/**/*.md:

![Descrição em pt-PT](/assets/<domínio>/<categoria>/<nome>.png){width="1200" height="520"}

O {width="..." height="..."} é recomendado, não obrigatório.

Correr npm run check:images (valida existência) e, para peças que
substituem diagramas, npm run diagrams e npm run assets.

Commitar o ficheiro + a referência Markdown + o MANIFESTO-DE-FICHEIROS.txt
atualizado (npm run manifest).

8. Adicionar diagrama novo
Editar scripts/gen-diagrams.mjs: acrescentar entrada no objeto diagrams,
com a chave "<domínio>/<categoria>/<nome>.svg" e o corpo desenhado com
box, arrow, frame.

Correr npm run diagrams → gera/atualiza o .svg em public/assets/**.

Correr npm run assets → converte public/assets/**/*.svg em .png via generate-assets.mjs.

Confirmar que o .png está na paleta certa e legível a 1200 px.

Referenciar em content/**/*.md com o .png (ou o formato adequado ao conteúdo).

Correr npm run manifest para atualizar MANIFESTO-DE-FICHEIROS.txt.

9. alt — regras
Descritivo, ≤ 125 caracteres.

Descreve o conteúdo, não a imagem: "Diagrama do fluxo de um commit" e não
"Imagem do diagrama".

Não começar por "Imagem de…" ou "Figura de…".

Decorativa → alt="" (raro neste projeto; os diagramas são conteúdo).

Ver docs/tecnico/ACESSIBILIDADE.md para o contexto mais amplo.
```
