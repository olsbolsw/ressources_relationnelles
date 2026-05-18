import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { apiGet } from '../api'
import { useAuth } from '../auth'
import type { Participation, ProgressDashboard, ProgressRow } from '../types'

function Section({
  title,
  empty,
  rows,
  highlight,
}: {
  title: string
  empty: string
  rows: ProgressRow[]
  highlight?: boolean
}) {
  return (
    <section className={`card dashboard-section${highlight ? ' dashboard-section--highlight' : ''}`}>
      <h2>{title}</h2>
      {rows.length ? (
        <ul className="resource-list">
          {rows.map((row) => (
            <li key={`${title}-${row.resource_id}`}>
              <Link to={`/r/${row.slug}`}>
                <strong>{row.title}</strong>
              </Link>
              <span className="muted small"> · {row.resource_type}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">{empty}</p>
      )}
    </section>
  )
}

function ParticipationSection({ items }: { items: Participation[] }) {
  return (
    <section className="card dashboard-section dashboard-section--highlight">
      <h2>Invitations reçues (activités)</h2>
      {items.length ? (
        <ul className="resource-list">
          {items.map((p) => (
            <li key={p.resource_id}>
              <Link to={`/r/${p.slug}`}>
                <strong>{p.title}</strong>
              </Link>
              <span className="muted small">
                {' '}
                · par {p.author_name} · {new Date(p.invited_at).toLocaleDateString()}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">Aucune invitation pour le moment.</p>
      )}
    </section>
  )
}

export function Dashboard() {
  const { token, user, loading } = useAuth()
  const [dash, setDash] = useState<ProgressDashboard | null>(null)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    if (!token) return
    apiGet<ProgressDashboard>('/api/progress/dashboard', token)
      .then(setDash)
      .catch((e: Error) => setErr(e.message))
  }, [token])

  if (!loading && !user) return <Navigate to="/connexion" replace />

  const total =
    (dash?.favourites.length ?? 0) +
    (dash?.exploited.length ?? 0) +
    (dash?.not_exploited.length ?? 0) +
    (dash?.bookmarked.length ?? 0)

  return (
    <div className="page">
      <h1>Tableau de bord</h1>
      <p className="muted">Votre progression et les activités auxquelles vous avez été invité.</p>
      {err && <p className="error">{err}</p>}
      {!dash && !err && <p className="muted">Chargement…</p>}
      {dash && (
        <>
          {dash.participations.length > 0 && <ParticipationSection items={dash.participations} />}
          <p className="muted small">{total} ressource(s) suivie(s) dans votre parcours</p>
          <div className="dashboard-grid">
            <Section
              title="Favoris"
              empty="Aucun favori — utilisez ☆ sur une fiche ressource."
              rows={dash.favourites}
            />
            <Section
              title="Exploitées"
              empty="Aucune ressource marquée comme exploitée."
              rows={dash.exploited}
            />
            <Section
              title="Non exploitées"
              empty="Aucune ressource marquée comme non exploitée."
              rows={dash.not_exploited}
            />
            <Section
              title="Mises de côté"
              empty="Aucune ressource mise de côté."
              rows={dash.bookmarked}
            />
          </div>
        </>
      )}
      <p className="mt">
        <Link to="/ressources">Parcourir le catalogue</Link>
        {' · '}
        <Link to="/mes-ressources">Mes ressources</Link>
      </p>
    </div>
  )
}
