# Guia de Gestão de Imagens e Diagramas — Camada Zero

**Versão:** 1.0
**Responsável:** Zubiaks
**Última atualização:** 2026-12-05

---

## 1. Princípios

1. **Nunca** colocar imagens diretamente em `content/`.
2. Cada imagem pertence a **um domínio** (`wiki`, `recursos`, `laboratorios`, `projetos`).
3. O nome do ficheiro descreve o **conteúdo**, não a data nem o autor.
4. Formatos permitidos: **`.png`, `.webp`, `.svg`, `.jpg`** (evitar `.gif` animado).
5. Tamanho máximo recomendado: **500 KB** por imagem.
6. Resolução mínima: **1200 px** de largura para diagramas.
7. Toda a imagem **precisa de alt text** em Markdown.

---

## 2. Estrutura de Pastas

```text
public/
├── wiki/
│   ├── linux/
│   ├── redes/
│   ├── git/
│   ├── hardware/
│   ├── seguranca/
│   ├── virtualizacao/
│   └── programacao/
│
├── recursos/
│   ├── desenvolvimento/
│   ├── linux/
│   ├── redes/
│   ├── sistemas-operativos/
│   ├── seguranca/
│   ├── utilitarios/
│   └── virtualizacao/
│
├── laboratorios/
│   ├── linux/
│   ├── redes/
│   ├── git/
│   ├── hardware/
│   ├── seguranca/
│   └── virtualizacao/
│
└── projetos/
    ├── pessoais/
    ├── comunitarios/
    └── demonstracao/
```

> A subpasta da imagem deve **corresponder** à subpasta do conteúdo que a referencia.

---

## 3. Convenção de Nomes

```text
<assunto>-<detalhe>[-<variante>].<ext>          (minúsculas, hífenes)

✅ dns-resolucao.png
✅ ipv4-mascara-sub-rede.svg
✅ ubuntu-vs-fedora-comparacao.svg
✅ git-fluxo-branches.png
✅ lab-linux-001-topologia.png

❌ Imagem1.png
❌ DNS_RESOLUCAO.PNG
❌ captura 2024-11-30.png
❌ fotoFinal.gif
```

---

## 4. Diagramas — Secção Obrigatória

Sempre que um artigo/laboratório tiver diagrama, incluir:

```markdown
## Diagrama sugerido

**Imagem:** `Fluxo DNS`
**Ficheiro:** `/wiki/redes/dns-resolucao.png`
**Descrição:** Mostra o percurso de uma consulta DNS desde o browser até ao servidor autoritativo.
**Elementos:** Cliente → Resolver → Root → TLD → Autoritativo
```

Os diagramas devem ser **simples, educativos e legíveis** por iniciantes.

---

## 5. Referência em Markdown

```markdown
![Fluxo de resolução DNS](/wiki/redes/dns-resolucao.png)
```

- Caminho **absoluto** a partir de `/` (raiz de `public/`).
- Sempre com **alt text** descritivo.
- ❌ Nunca usar caminhos relativos (`../../public/...`).

---

## 6. Validação Automática

`lib/images.ts`:

```ts
/**
 * Camada Zero
 *
 * Responsabilidade: Validar e resolver caminhos de imagens.
 *
 * Dependências: node:fs, node:path
 *
 * Utilizado por: lib/wiki.ts, lib/resources.ts, lib/labs.ts, lib/projects.ts
 */

import { existsSync } from "node:fs";
import { join } from "node:path";

const PUBLIC_DIR = join(process.cwd(), "public");

export function resolveImagePath(src: string): string | null {
  if (!src.startsWith("/")) return null;
  return existsSync(join(PUBLIC_DIR, src)) ? src : null;
}

export function assertImageExists(src: string, context: string): void {
  if (!resolveImagePath(src)) {
    throw new Error(`[imagem em falta] ${src} (referenciada em ${context})`);
  }
}
```

Extensão do `npm run check`:

```json
{
  "scripts": {
    "check": "next lint && tsc --noEmit && npm run check:images",
    "check:images": "node scripts/check-images.mjs"
  }
}
```

---

## 7. Checklist por Imagem

- [ ] Está em `public/<domínio>/<categoria>/`
- [ ] Nome em minúsculas e com hífenes
- [ ] Formato `.png` / `.webp` / `.svg` / `.jpg`
- [ ] Peso ≤ 500 KB
- [ ] Largura ≥ 1200 px (diagramas)
- [ ] Referenciada com `/caminho/absoluto`
- [ ] Tem **alt text** descritivo
- [ ] Documentada na secção *Diagrama sugerido* (se aplicável)

---

**Fim do documento.**