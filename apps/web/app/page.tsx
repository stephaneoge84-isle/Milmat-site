const modules = [
  {
    number: "01",
    name: "Accompagnement",
    description: "Suivi des besoins, diagnostic et plans d'action.",
    status: "Module pilote",
  },
  {
    number: "02",
    name: "Formation",
    description: "Parcours, sessions et suivi des compétences.",
    status: "À construire",
  },
  {
    number: "03",
    name: "Gestion & pilotage",
    description: "Indicateurs, trésorerie et tableaux de bord.",
    status: "À construire",
  },
  {
    number: "04",
    name: "Services juridiques",
    description: "Outils spécialisés et analyse documentaire.",
    status: "Module indépendant",
  },
];

export default function Home() {
  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="MILMAT OS accueil">
          <span className="brand-mark">M</span>
          <span>MILMAT <small>OS</small></span>
        </a>
        <span className="environment">ENVIRONNEMENT DE DÉVELOPPEMENT</span>
      </header>

      <section className="hero">
        <p className="eyebrow">FORMATION · CONSEIL · ACCOMPAGNEMENT</p>
        <h1>Un environnement commun.<br /><em>Des métiers connectés.</em></h1>
        <p className="intro">
          MILMAT OS rassemble progressivement les outils et les services de
          MILMAT dans un espace de travail cohérent, sécurisé et évolutif.
        </p>
        <div className="hero-meta">
          <span className="status-dot" />
          Fondation technique initialisée
        </div>
      </section>

      <section className="modules" aria-labelledby="modules-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">ARCHITECTURE MODULAIRE</p>
            <h2 id="modules-title">Les espaces de travail</h2>
          </div>
          <span className="count">04 MODULES PRÉVUS</span>
        </div>
        <div className="module-grid">
          {modules.map((module) => (
            <article className="module-card" key={module.number}>
              <span className="module-number">{module.number}</span>
              <h3>{module.name}</h3>
              <p>{module.description}</p>
              <span className="module-status">{module.status}</span>
            </article>
          ))}
        </div>
      </section>

      <footer>
        <span>MILMAT Formation & Conseil</span>
        <span>Socle applicatif — version 0.1.0</span>
      </footer>
    </main>
  );
}
