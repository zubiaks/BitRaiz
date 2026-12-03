const modules = [
  ['Núcleo', 'Base de conhecimento organizada por áreas de informática.', 'Preparado'],
  ['Rede', 'Comunidade para perguntas, respostas e colaboração.', 'Planeado'],
  ['Arquivo', 'Recursos, software, documentação e ligações verificadas.', 'Preparado'],
  ['Lab Zero', 'Laboratórios apresentados como missões práticas.', 'Planeado'],
  ['Oficina', 'Projetos, scripts e portefólios da comunidade.', 'Planeado'],
  ['Espaços', 'Grupos privados invisíveis por defeito e acessíveis por convite.', 'Planeado']
] as const;

export default function HomePage() {
  return <>
    <section className="hero container">
      <p className="eyebrow">Plataforma comunitária de informática</p>
      <h1>Camada Zero</h1>
      <p className="lead">Onde começa o conhecimento técnico. Uma plataforma modular para aprender, experimentar, organizar e partilhar informática sem transformar tudo num blogue desorganizado.</p>
    </section>
    <section className="container" aria-labelledby="modulos-title">
      <h2 id="modulos-title">Explorar por módulos</h2>
      <div className="grid">
        {modules.map(([name, description, status]) => <article className="card" key={name}><span className="badge">{status}</span><h2>{name}</h2><p>{description}</p></article>)}
      </div>
    </section>
  </>;
}
