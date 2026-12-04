import type { ReactNode } from 'react';

function inline(text: string): ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g);
  return parts.map((part, index) => {
    if (part.startsWith('`') && part.endsWith('`')) return <code key={index}>{part.slice(1, -1)}</code>;
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>;
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) {
      const external = /^https?:\/\//.test(link[2]);
      return <a key={index} href={link[2]} {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}>{link[1]}</a>;
    }
    return part;
  });
}

function isSeparatorRow(cells: string[]) {
  return cells.every((cell) => /^:?-{3,}:?$/.test(cell.trim()));
}

function tableCells(line: string) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());
}

export default function MarkdownContent({ source }: { source: string }) {
  const lines = source.split(/\r?\n/);
  const nodes: ReactNode[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (!line.trim()) { index += 1; continue; }

    const image = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (image) {
      nodes.push(<figure className="wiki-figure" key={index}><img src={image[2]} alt={image[1]} loading="lazy" /><figcaption>{image[1]}</figcaption></figure>);
      index += 1; continue;
    }

    if (line.startsWith('```')) {
      const language = line.slice(3).trim(); const code: string[] = []; index += 1;
      while (index < lines.length && !lines[index].startsWith('```')) { code.push(lines[index]); index += 1; }
      nodes.push(<pre key={index}><code data-language={language || undefined}>{code.join('\n')}</code></pre>); index += 1; continue;
    }

    if (line.includes('|') && index + 1 < lines.length) {
      const header = tableCells(line); const separator = tableCells(lines[index + 1]);
      if (header.length > 1 && header.length === separator.length && isSeparatorRow(separator)) {
        index += 2; const rows: string[][] = [];
        while (index < lines.length && lines[index].includes('|') && lines[index].trim()) { rows.push(tableCells(lines[index])); index += 1; }
        nodes.push(<div className="wiki-table-wrap" tabIndex={0} role="region" aria-label={`Tabela: ${header.join(', ')}`} key={index}><table><thead><tr>{header.map((cell) => <th key={cell} scope="col">{inline(cell)}</th>)}</tr></thead><tbody>{rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{inline(cell)}</td>)}</tr>)}</tbody></table></div>); continue;
      }
    }

    const heading = line.match(/^(#{2,4})\s+(.+)$/);
    if (heading) {
      const level = heading[1].length; const text = heading[2];
      const id = text.toLocaleLowerCase('pt-PT').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const Heading = `h${level}` as 'h2' | 'h3' | 'h4'; nodes.push(<Heading id={id} key={index}>{inline(text)}</Heading>); index += 1; continue;
    }
    if (line.startsWith('- ')) { const items:string[]=[]; while(index<lines.length&&lines[index].startsWith('- ')){items.push(lines[index].slice(2));index+=1;} nodes.push(<ul key={index}>{items.map((item,i)=><li key={i}>{inline(item)}</li>)}</ul>); continue; }
    if (/^\d+\.\s/.test(line)) { const items:string[]=[]; while(index<lines.length&&/^\d+\.\s/.test(lines[index])){items.push(lines[index].replace(/^\d+\.\s/,''));index+=1;} nodes.push(<ol key={index}>{items.map((item,i)=><li key={i}>{inline(item)}</li>)}</ol>); continue; }
    if (line.startsWith('> ')) { const quote:string[]=[]; while(index<lines.length&&lines[index].startsWith('> ')){quote.push(lines[index].slice(2));index+=1;} nodes.push(<blockquote key={index}>{inline(quote.join(' '))}</blockquote>); continue; }
    const paragraph:string[]=[line]; index+=1;
    while(index<lines.length&&lines[index].trim()&&!/^(#{2,4})\s|^- |^\d+\.\s|^> |^```|^!\[/.test(lines[index])&&!(lines[index].includes('|')&&index+1<lines.length&&lines[index+1].includes('|'))){paragraph.push(lines[index]);index+=1;}
    nodes.push(<p key={index}>{inline(paragraph.join(' '))}</p>);
  }
  return <div className="wiki-markdown">{nodes}</div>;
}
