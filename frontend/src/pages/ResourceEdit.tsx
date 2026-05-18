import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { apiGet, apiSend } from '../api'
import { useAuth } from '../auth'
import type { Category, Resource } from '../types'

export function ResourceEdit() {
  const { id } = useParams<{ id: string }>()
  const resourceId = Number(id)
  const { token, user, loading } = useAuth()
  const nav = useNavigate()
  const [categories, setCategories] = useState<Category[]>([])
  const [title, setTitle] = useState('')
  const [summary, setSummary] = useState('')
  const [body, setBody] = useState('')
  const [visibility, setVisibility] = useState<Resource['visibility']>('public')
  const [resourceType, setResourceType] = useState('article')
  const [categoryId, setCategoryId] = useState<number | ''>('')
  const [slug, setSlug] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    apiGet<Category[]>('/api/categories').then(setCategories)
  }, [])

  useEffect(() => {
    if (!token || !resourceId) return
    apiGet<Resource>(`/api/resources/id/${resourceId}`, token)
      .then((r) => {
        if (r.author_id !== user?.id && user?.role === 'citizen') {
          setErr('Vous ne pouvez modifier que vos propres ressources.')
          return
        }
        setTitle(r.title)
        setSummary(r.summary)
        setBody(r.body)
        setVisibility(r.visibility)
        setResourceType(r.resource_type)
        setCategoryId(r.category_id ?? '')
        setSlug(r.slug)
        setReady(true)
      })
      .catch((e: Error) => setErr(e.message))
  }, [token, resourceId, user])

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!token) return
    setErr(null)
    try {
      const updated = await apiSend<Resource>(
        `/api/resources/id/${resourceId}`,
        'PATCH',
        {
          title,
          summary,
          body,
          visibility,
          resource_type: resourceType,
          category_id: categoryId === '' ? null : categoryId,
        },
        token,
      )
      nav(`/r/${updated.slug}`)
    } catch (ex) {
      setErr((ex as Error).message)
    }
  }

  if (!loading && !user) return <Navigate to="/connexion" replace />
  if (!ready && !err) return <div className="page muted">Chargement…</div>
  if (err && !ready) {
    return (
      <div className="page">
        <p className="error">{err}</p>
        <Link to="/mes-ressources">Retour</Link>
      </div>
    )
  }

  return (
    <div className="page narrow">
      <h1>Modifier la ressource</h1>
      <p className="muted small">/{slug}</p>
      {err && <p className="error">{err}</p>}
      <form className="stack card" onSubmit={save}>
        <label className="field">
          <span>Titre</span>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
        </label>
        <label className="field">
          <span>Résumé</span>
          <input className="input" value={summary} onChange={(e) => setSummary(e.target.value)} />
        </label>
        <label className="field">
          <span>Contenu</span>
          <textarea className="input" rows={6} value={body} onChange={(e) => setBody(e.target.value)} />
        </label>
        <label className="field">
          <span>Type</span>
          <select className="input" value={resourceType} onChange={(e) => setResourceType(e.target.value)}>
            <option value="article">Article</option>
            <option value="fiche">Fiche</option>
            <option value="activite">Activité (invitations + messages)</option>
            <option value="jeu">Jeu</option>
          </select>
        </label>
        <label className="field">
          <span>Visibilité</span>
          <select
            className="input"
            value={visibility}
            onChange={(e) => setVisibility(e.target.value as Resource['visibility'])}
          >
            <option value="public">Publique</option>
            <option value="shared">Partagée</option>
            <option value="private">Privée</option>
          </select>
        </label>
        <label className="field">
          <span>Catégorie</span>
          <select
            className="input"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value === '' ? '' : Number(e.target.value))}
          >
            <option value="">—</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <div className="cta-row">
          <button type="submit" className="btn">
            Enregistrer
          </button>
          <Link className="btn ghost" to={`/r/${slug}`}>
            Annuler
          </Link>
        </div>
      </form>
    </div>
  )
}
