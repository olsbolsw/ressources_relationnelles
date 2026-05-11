import { Link } from 'react-router-dom'

export function Home() {
  return (
    <article className="page prose">
      <p className="eyebrow">Plateforme citoyenne</p>
      <h1>(RE)Sources Relationnelles</h1>
      <p className="lead">
        Des ressources pour nourrir la qualité des liens : famille, couple, amis, travail. Explorez le
        catalogue, enregistrez vos favoris et partagez vos propres contenus lorsque vous êtes connecté.
      </p>
      <div className="cta-row">
        <Link className="btn" to="/ressources">
          Parcourir les ressources
        </Link>
        <Link className="btn ghost" to="/aide">
          Comprendre le service
        </Link>
      </div>
      <section className="grid-2">
        <div className="card">
          <h2>Front-office</h2>
          <p>Consultation publique, compte citoyen, favoris, progression et commentaires modérés.</p>
        </div>
        <div className="card">
          <h2>Back-office</h2>
          <p>Catalogue, statistiques, comptes et file de validation pour les rôles habilités.</p>
        </div>
      </section>
    </article>
  )
}
