export function Help() {
  return (
    <article className="page prose">
      <h1>Aide</h1>
      <p className="lead">
        Cette application est un prototype : les comptes de démonstration permettent de tester les rôles.
      </p>
      <ul className="list">
        <li>
          <strong>Citoyen</strong> — citoyen@demo.fr / demo1234 : catalogue, favoris, création de brouillon ou
          soumission publique.
        </li>
        <li>
          <strong>Modérateur</strong> — moderateur@demo.fr / demo1234 : valider les ressources en attente, masquer
          des commentaires.
        </li>
        <li>
          <strong>Administrateur</strong> — admin@demo.fr / demo1234 : catégories, vue globale des ressources,
          statistiques, désactivation de comptes.
        </li>
        <li>
          <strong>Super-admin</strong> — super@demo.fr / demo1234 : création de comptes staff (modérateur,
          administrateur).
        </li>
      </ul>
      <p>
        Les contenus rédigés ici sont fictifs. En production, appliquez le RGPD, le RGAA et une politique de
        modération claire.
      </p>
    </article>
  )
}
