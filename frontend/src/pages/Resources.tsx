import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { apiGet } from '../api'
import type { Category, Resource } from '../types'

export function Resources() {
  const [items, setItems] = useState<Resource[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [q, setQ] = useState('')
  const [categoryId, setCategoryId] = useState<number | ''>('')
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    apiGet<Category[]>('/api/categories')
      .then(setCategories)
      .catch(() => setCategories([]))
  }, [])

  const load = () => {
    setErr(null)
    const params = new URLSearchParams()
    if (q.trim()) params.set('q', q.trim())
    if (categoryId !== '') params.set('category_id', String(categoryId))
    const qs = params.toString()
    apiGet<Resource[]>(`/api/resources${qs ? `?${qs}` : ''}`)
      .then(setItems)
      .catch((e: Error) => setErr(e.message))
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const onSearch = async (e: FormEvent) => {
    e.preventDefault()
    if (q.trim()) {
      try {
        await fetch(`/api/stats/log-search?q=${encodeURIComponent(q)}`, { method: 'POST' })
      } catch {
        /* ignore analytics */
      }
    }
    load()
  }

  return (
    <div className="page">
      <h1>Ressources</h1>
      <p className="muted">Catalogue public (ressources publiées et visibles par tous).</p>
      <form className="filters" onSubmit={onSearch}>
        <input
          className="input"
          placeholder="Rechercher…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select
          className="input"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value === '' ? '' : Number(e.target.value))}
        >
          <option value="">Toutes les catégories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <button type="submit" className="btn">
          Filtrer
        </button>
      </form>
      {err && <p className="error">{err}</p>}
      <ul className="resource-list">
        {items.map((r) => (
          <li key={r.id} className="card">
            <Link to={`/r/${r.slug}`}>
              <h2>{r.title}</h2>
            </Link>
            <p className="muted">{r.summary}</p>
            <div className="tags">
              <span className="pill">{r.resource_type}</span>
              <span className="pill">{r.visibility}</span>
            </div>
          </li>
        ))}
      </ul>
      {!items.length && !err && <p className="muted">Aucune ressource pour ces critères.</p>}
    </div>
  )
}
