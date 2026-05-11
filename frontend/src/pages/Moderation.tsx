import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { apiGet, apiSend } from '../api'
import { useAuth } from '../auth'
import type { Resource } from '../types'

export function Moderation() {
  const { token, user, loading } = useAuth()
  const [pending, setPending] = useState<Resource[]>([])
  const [err, setErr] = useState<string | null>(null)

  const load = () => {
    if (!token) return
    apiGet<Resource[]>('/api/resources/pending', token).then(setPending).catch((e: Error) => setErr(e.message))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const validate = async (id: number) => {
    if (!token) return
    await apiSend(`/api/resources/id/${id}/validate`, 'POST', {}, token)
    load()
  }

  if (!loading && !user) return <Navigate to="/connexion" replace />
  if (
    !loading &&
    user &&
    user.role !== 'moderator' &&
    user.role !== 'admin' &&
    user.role !== 'super_admin'
  ) {
    return <Navigate to="/" replace />
  }

  return (
    <div className="page">
      <h1>Modération</h1>
      <p className="muted">Ressources en attente de publication.</p>
      {err && <p className="error">{err}</p>}
      <ul className="resource-list">
        {pending.map((r) => (
          <li key={r.id} className="card">
            <Link to={`/r/${r.slug}`}>
              <h2>{r.title}</h2>
            </Link>
            <p>{r.summary}</p>
            <button type="button" className="btn" onClick={() => validate(r.id)}>
              Valider la publication
            </button>
          </li>
        ))}
      </ul>
      {!pending.length && !err && <p className="muted">Aucune ressource en attente.</p>}
    </div>
  )
}
