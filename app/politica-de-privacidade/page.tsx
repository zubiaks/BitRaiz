import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'Política de Privacidade' };
export default function Page() { return <article className="doc container"><p className="eyebrow">Documento público</p><h1>Política de Privacidade</h1><p>A versão integral encontra-se em <code>docs/legal/</code>. Esta rota está preparada para receber a renderização automática do ficheiro Markdown sem duplicar o conteúdo.</p><p><strong>Versão:</strong> 1.0<br/><strong>Entrada em vigor:</strong> 01/12/2026<br/><strong>Responsável:</strong> Zubiaks</p></article>; }
