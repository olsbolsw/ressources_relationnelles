import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { apiGet, apiSend } from '../api'
import { useAuth } from '../auth'
import type { Category, Resource } from '../types'

export function MyResources() {
  const { token, user, loading } = useAuth()
  const [mine, setMine] = useState<Resource[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [title, setTitle] = useState('')
  const [summary, setSummary] = useState('')
  const [body, setBody] = useState('')
  const [visibility, setVisibility] = useState<'private' | 'shared' | 'public'>('public')
  const [categoryId, setCategoryId] = useState<number | ''>('')
  const [err, setErr] = useState<string | null>(null)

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
        resource_type: 'article',
      },
      token,
    )
    setTitle('')
    setSummary('')
    setBody('')
    load()
  }

  if (!loading && !user) return <Navigate to="/connexion" replace />

  return (
    <div className="page">
      <h1>Mes ressources</h1>
      {err && <p className="error">{err}</p>}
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
            <span>Visibilité</span>
            <select
              className="input"
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as typeof visibility)}
            >
              <option value="public">Publique (soumis à validation)</option>
              <option value="shared">Partagée (brouillon)</option>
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
            Enregistrer
          </button>
        </form>
      </section>
      <h2 className="mt">Mes brouillons et publications</h2>
      <ul className="resource-list">
        {mine.map((r) => (
          <li key={r.id} className="card">
            <Link to={`/r/${r.slug}`}>
              <h3>{r.title}</h3>
            </Link>
            <div className="tags">
              <span className="pill">{r.status}</span>
              <span className="pill">{r.visibility}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
