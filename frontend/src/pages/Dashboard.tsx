import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { apiGet } from '../api'
import { useAuth } from '../auth'
import type { ProgressRow } from '../types'

export function Dashboard() {
  const { token, user, loading } = useAuth()
  const [rows, setRows] = useState<ProgressRow[]>([])
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    if (!token) return
    apiGet<ProgressRow[]>('/api/progress/dashboard', token)
      .then(setRows)
      .catch((e: Error) => setErr(e.message))
  }, [token])

  if (!loading && !user) return <Navigate to="/connexion" replace />

  return (
    <div className="page">
      <h1>Mon espace</h1>
      <p className="muted">Progression : favoris, ressources exploitées, mises de côté.</p>
      {err && <p className="error">{err}</p>}
      <ul className="resource-list">
        {rows.map((row) => (
          <li key={row.resource_id} className="card">
            <Link to={`/r/${row.slug}`}>
              <h2>{row.title}</h2>
            </Link>
            <div className="tags">
              {row.is_favourite && <span className="pill">Favori</span>}
              {row.exploited && <span className="pill">Exploité</span>}
              {row.bookmarked && <span className="pill">De côté</span>}
            </div>
          </li>
        ))}
      </ul>
      {!rows.length && !err && <p className="muted">Aucune ressource suivie pour le moment.</p>}
    </div>
  )
}
