import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { apiGet, apiSend } from '../api'
import { useAuth } from '../auth'
import { canCitizenDelete, type Category, type Resource } from '../types'

export function MyResources() {
  const { token, user, loading } = useAuth()
  const [mine, setMine] = useState<Resource[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [title, setTitle] = useState('')
  const [summary, setSummary] = useState('')
  const [body, setBody] = useState('')
  const [visibility, setVisibility] = useState<'private' | 'shared' | 'public'>('public')
  const [resourceType, setResourceType] = useState('article')
  const [categoryId, setCategoryId] = useState<number | ''>('')
  const [err, setErr] = useState<string | null>(null)
  const [msg, setMsg] = useState<string | null>(null)

  const load = () => {
    if (!token) return
    apiGet<Resource[]>('/api/resources/mine', token).then(setMine).catch((e: Error) => setErr(e.message))
  }

  useEffect(() => {
    apiGet<Category[]>('/api/categories').then(setCategories)
  }, [])

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const create = async (e: FormEvent) => {
    e.preventDefault()
    if (!token) return
    setErr(null)
    setMsg(null)
    await apiSend<Resource>(
      '/api/resources',
      'POST',
      {
        title,
        summary,
        body,
        visibility,
        category_id: categoryId === '' ? null : categoryId,
        relation_types: '[]',
        resource_type: resourceType,
      },
      token,
    )
    setTitle('')
    setSummary('')
    setBody('')
    setMsg('Ressource créée.')
    load()
  }

  const share = async (r: Resource) => {
    if (!token) return
    setErr(null)
    setMsg(null)
    try {
      const result = await apiSend<{ message: string; share_url: string }>(
        `/api/resources/id/${r.id}/share`,
        'POST',
        {},
        token,
      )
      const full = `${window.location.origin}${result.share_url}`
      await navigator.clipboard.writeText(full).catch(() => {})
      setMsg(result.message || `Lien copié : ${full}`)
      load()
    } catch (ex) {
      setErr((ex as Error).message)
    }
  }

  const remove = async (r: Resource) => {
    if (!token || !canCitizenDelete(r.status)) return
    const label = r.status === 'draft' ? 'brouillon' : 'ressource en attente'
    if (!window.confirm(`Supprimer ce ${label} « ${r.title} » ?`)) return
    setErr(null)
    setMsg(null)
    try {
      await apiSend(`/api/resources/id/${r.id}`, 'DELETE', undefined, token)
      setMsg('Ressource supprimée.')
      load()
    } catch (ex) {
      setErr((ex as Error).message)
    }
  }

  if (!loading && !user) return <Navigate to="/connexion" replace />

  return (
    <div className="page">
      <h1>Mes ressources</h1>
      <p className="muted">
        Créez, modifiez et supprimez vos brouillons ou ressources en attente. Les activités permettent
        d&apos;inviter des participants (compte déjà inscrit).
      </p>
      {err && <p className="error">{err}</p>}
      {msg && <p className="muted">{msg}</p>}
      <section className="card stack">
        <h2>Nouvelle ressource</h2>
        <form className="stack" onSubmit={create}>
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
            <textarea className="input" rows={5} value={body} onChange={(e) => setBody(e.target.value)} />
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
              onChange={(e) => setVisibility(e.target.value as typeof visibility)}
            >
              <option value="public">Publique (validation modérateur)</option>
              <option value="shared">Partagée (comptes connectés)</option>
              <option value="private">Privée (brouillon)</option>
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
          <button type="submit" className="btn">
            Créer
          </button>
        </form>
      </section>
      <h2 className="mt">Mes publications</h2>
      <ul className="resource-list">
        {mine.map((r) => (
          <li key={r.id} className="card">
            <Link to={`/r/${r.slug}`}>
              <h3>{r.title}</h3>
            </Link>
            <div className="tags">
              <span className="pill">{r.status}</span>
              <span className="pill">{r.visibility}</span>
              <span className="pill">{r.resource_type}</span>
            </div>
            <div className="cta-row">
              <Link className="btn ghost" to={`/mes-ressources/${r.id}/editer`}>
                Modifier
              </Link>
              <Link className="btn ghost" to={`/r/${r.slug}`}>
                Voir
              </Link>
              {['draft', 'pending', 'published'].includes(r.status) && (
                <button type="button" className="btn ghost" onClick={() => share(r)}>
                  Partager
                </button>
              )}
              {canCitizenDelete(r.status) && (
                <button type="button" className="btn ghost danger-text" onClick={() => remove(r)}>
                  Supprimer
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
      {!mine.length && !err && <p className="muted">Vous n&apos;avez pas encore créé de ressource.</p>}
    </div>
  )
}
