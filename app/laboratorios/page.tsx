import type { Metadata } from 'next';
import Link from 'next/link';

import { getLabs } from '@/lib/labs';

export const metadata: Metadata = {
  title: 'Laboratórios',
  description: 'Laboratórios práticos da Camada Zero.',
};

export default async function Page() {
  const labs = await getLabs();

  return (
    <div className="container">
      <h1>Laboratórios</h1>

      {labs.length === 0 ? (
        <p>Ainda não existem laboratórios publicados.</p>
      ) : (
        <ul>
          {labs.map((lab) => (
            <li key={lab.id}>
              <Link href={`/laboratorios/${lab.slug.join('/')}`}>
                {lab.title}
              </Link>
              <p>{lab.description}</p>
              <p>
                <small>
                  {lab.category} · {lab.difficulty} · {lab.estimatedTime} min · {lab.status}
                </small>
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}