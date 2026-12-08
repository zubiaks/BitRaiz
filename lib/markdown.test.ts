import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, extname, relative } from 'node:path';

interface MdFile {
  rel: string;
  content: string;
  hasFrontmatter: boolean;
}

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      out.push(...walk(full));
    } else if (extname(entry) === '.md') {
      out.push(full);
    }
  }
  return out;
}

function load(full: string): MdFile {
  const content = readFileSync(full, 'utf8');
  return {
    rel: relative(process.cwd(), full),
    content,
    hasFrontmatter: /^---\r?\n[\s\S]*?\r?\n---\r?\n/.test(content),
  };
}

function stripFrontmatter(text: string): string {
  return text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
}

// Substitui linhas dentro de code fences por linhas em branco,
// preservando o número de linhas para diagnóstico.
function maskCodeFences(body: string): string {
  const lines = body.split(/\r?\n/);
  let inFence = false;
  return lines
    .map((line) => {
      if (/^```/.test(line)) {
        inFence = !inFence;
        return '';
      }
      return inFence ? '' : line;
    })
    .join('\n');
}

describe('content/ — integridade markdown', () => {
  const root = join(process.cwd(), 'content');
  const files = walk(root).map(load);

  it('encontra ficheiros markdown em content/', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  // Fences: aplica-se a TODOS os .md (READMEs incluídos).
  it.each(files.map((f) => [f.rel, f] as const))(
    '%s tem fences ``` balanceados',
    (_name, f) => {
      const body = stripFrontmatter(f.content);
      const fences = body.split(/\r?\n/).filter((l) => /^```/.test(l)).length;
      expect(fences % 2, `fences desbalanceados (${fences})`).toBe(0);
    },
  );

  // H1: só em ficheiros COM frontmatter (conteúdo editorial).
  // READMEs de pasta não têm frontmatter e ficam fora.
  describe('H1 no corpo (só ficheiros com frontmatter)', () => {
    const withFm = files.filter((f) => f.hasFrontmatter);

    it.each(withFm.map((f) => [f.rel, f] as const))(
      '%s não tem H1 duplicado no corpo',
      (_name, f) => {
        const body = maskCodeFences(stripFrontmatter(f.content));
        const h1 = body
          .split(/\r?\n/)
          .filter((l) => /^#\s+\S/.test(l));
        expect(
          h1,
          h1.length > 0
            ? `H1 encontrado no corpo: "${h1[0]}". O título vem do frontmatter — remove.`
            : 'ok',
        ).toEqual([]);
      },
    );
  });
});