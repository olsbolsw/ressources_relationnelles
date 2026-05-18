export function Help() {
  return (
    <article className="page prose">
      <h1>Aide</h1>
      <p className="lead">
        Cette application est un prototype : les comptes de démonstration permettent de tester les rôles.
      </p>
      <ul className="list">
        <li>
          <strong>Citoyen</strong> — citoyen@demo.fr / demo1234 : création et édition, partage, favoris,
          progression, activités avec invitations.
        </li>
        <li>
          <strong>Citoyen 2</strong> — citoyen2@demo.fr / demo1234 : après invitation, ouvrir{' '}
          <strong>Mon espace</strong> → section « Invitations reçues », puis cliquer sur l&apos;activité.
        </li>
        <li>
          L&apos;invité doit avoir un <strong>compte déjà créé</strong> (même email que celui saisi). Les brouillons
          et ressources en attente se suppriment depuis <strong>Mes ressources</strong>.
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
