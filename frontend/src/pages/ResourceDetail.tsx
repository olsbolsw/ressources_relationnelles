import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { apiGet, apiSend } from '../api'
import { useAuth } from '../auth'
import type { Comment, Resource } from '../types'

export function ResourceDetail() {
  const { slug } = useParams<{ slug: string }>()
  const { token, user } = useAuth()
  const [r, setR] = useState<Resource | null>(null)
  const [comments, setComments] = useState<Comment[]>([])
  const [body, setBody] = useState('')
  const [err, setErr] = useState<string | null>(null)

  const load = async () => {
    if (!slug) return
    setErr(null)
    try {
      const res = await fetch(`/api/resources/by-slug/${encodeURIComponent(slug)}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      if (!res.ok) throw new Error('Introuvable')
      const data = (await res.json()) as Resource
      setR(data)
      const cc = await apiGet<Comment[]>(`/api/comments/resource/${data.id}`)
      setComments(cc)
    } catch (e) {
      setErr((e as Error).message)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, token])

  const sendComment = async (e: FormEvent) => {
    e.preventDefault()
    if (!r || !token || !body.trim()) return
    await apiSend(`/api/comments/resource/${r.id}`, 'POST', { body: body.trim() }, token)
    setBody('')
    load()
  }

  const patchProgress = async (patch: { is_favourite?: boolean; exploited?: boolean; bookmarked?: boolean }) => {
    if (!r || !token) return
    await apiSend(`/api/progress/resource/${r.id}`, 'PATCH', patch, token)
  }

  if (err) {
    return (
      <div className="page">
        <p className="error">{err}</p>
        <Link to="/ressources">Retour au catalogue</Link>
      </div>
    )
  }
  if (!r) return <div className="page muted">Chargement…</div>

  return (
    <article className="page prose">
      <p className="eyebrow">{r.resource_type}</p>
      <h1>{r.title}</h1>
      <p className="lead">{r.summary}</p>
      {user && (
        <div className="toolbar">
          <button type="button" className="btn ghost" onClick={() => patchProgress({ is_favourite: true })}>
            Favori
          </button>
          <button type="button" className="btn ghost" onClick={() => patchProgress({ exploited: true })}>
            Marquer exploité
          </button>
          <button type="button" className="btn ghost" onClick={() => patchProgress({ bookmarked: true })}>
            Mettre de côté
          </button>
        </div>
      )}
      <div className="markdown-body">{r.body}</div>
      <section className="comments">
        <h2>Échanges</h2>
        <ul>
          {comments.map((c) => (
            <li key={c.id} className="card">
              <strong>{c.author_name || 'Utilisateur'}</strong>
              <span className="muted small"> · {new Date(c.created_at).toLocaleString()}</span>
              <p>{c.body}</p>
            </li>
          ))}
        </ul>
        {token ? (
          <form onSubmit={sendComment} className="stack">
            <textarea
              className="input"
              rows={3}
              placeholder="Votre commentaire…"
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
            <button type="submit" className="btn">
              Publier
            </button>
          </form>
        ) : (
          <p className="muted">
            <Link to="/connexion">Connectez-vous</Link> pour commenter.
          </p>
        )}
      </section>
    </article>
  )
}
