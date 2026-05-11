import { useEffect, useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { apiGet, apiSend } from '../api'
import { useAuth } from '../auth'
import type { Category, StatsSummary } from '../types'

export function Admin() {
  const { token, user, loading } = useAuth()
  const [stats, setStats] = useState<StatsSummary | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [catName, setCatName] = useState('')
  const [catSlug, setCatSlug] = useState('')
  const [staffEmail, setStaffEmail] = useState('')
  const [staffPass, setStaffPass] = useState('')
  const [staffRole, setStaffRole] = useState<'moderator' | 'admin'>('moderator')
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    if (!token || !user || (user.role !== 'admin' && user.role !== 'super_admin')) return
    apiGet<StatsSummary>('/api/stats/summary', token).then(setStats).catch((e: Error) => setErr(e.message))
    apiGet<Category[]>('/api/categories').then(setCategories)
  }, [token, user])

  const addCategory = async (e: FormEvent) => {
    e.preventDefault()
    if (!token) return
    await apiSend('/api/categories', 'POST', { name: catName, slug: catSlug, description: '' }, token)
    setCatName('')
    setCatSlug('')
    const cats = await apiGet<Category[]>('/api/categories')
    setCategories(cats)
  }

  const addStaff = async (e: FormEvent) => {
    e.preventDefault()
    if (!token || user?.role !== 'super_admin') return
    await apiSend(
      '/api/users/staff',
      'POST',
      { email: staffEmail, password: staffPass, full_name: '', role: staffRole },
      token,
    )
    setStaffEmail('')
    setStaffPass('')
  }

  if (!loading && !user) return <Navigate to="/connexion" replace />
  if (!loading && user && user.role !== 'admin' && user.role !== 'super_admin') {
    return <Navigate to="/" replace />
  }

  return (
    <div className="page">
      <h1>Administration</h1>
      {err && <p className="error">{err}</p>}
      {stats && (
        <section className="grid-2">
          <div className="card">
            <h2>Statistiques</h2>
            <ul className="list flat">
              <li>Ressources : {stats.total_resources}</li>
              <li>Publiques : {stats.published_public}</li>
              <li>Utilisateurs : {stats.total_users}</li>
              <li>Vues : {stats.views}</li>
              <li>Recherches : {stats.searches}</li>
              <li>Créations : {stats.creations}</li>
            </ul>
          </div>
          <div className="card">
            <h2>Catégories</h2>
            <ul className="list flat">
              {categories.map((c) => (
                <li key={c.id}>
                  {c.name} <span className="muted">({c.slug})</span>
                </li>
              ))}
            </ul>
            <form className="stack mt" onSubmit={addCategory}>
              <input
                className="input"
                placeholder="Nom"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                required
              />
              <input
                className="input"
                placeholder="slug-unique"
                value={catSlug}
                onChange={(e) => setCatSlug(e.target.value)}
                required
              />
              <button type="submit" className="btn">
                Ajouter une catégorie
              </button>
            </form>
          </div>
        </section>
      )}
      {user?.role === 'super_admin' && (
        <section className="card stack mt">
          <h2>Créer un compte staff</h2>
          <form className="stack" onSubmit={addStaff}>
            <input
              className="input"
              type="email"
              placeholder="email"
              value={staffEmail}
              onChange={(e) => setStaffEmail(e.target.value)}
              required
            />
            <input
              className="input"
              type="password"
              placeholder="mot de passe"
              value={staffPass}
              onChange={(e) => setStaffPass(e.target.value)}
              minLength={6}
              required
            />
            <select className="input" value={staffRole} onChange={(e) => setStaffRole(e.target.value as typeof staffRole)}>
              <option value="moderator">Modérateur</option>
              <option value="admin">Administrateur</option>
            </select>
            <button type="submit" className="btn">
              Créer
            </button>
          </form>
        </section>
      )}
    </div>
  )
}
