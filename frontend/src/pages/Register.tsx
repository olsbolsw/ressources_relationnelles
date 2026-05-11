import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'

export function Register() {
  const { register } = useAuth()
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [err, setErr] = useState<string | null>(null)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErr(null)
    try {
      await register(email, password, fullName)
      nav('/mon-espace')
    } catch (ex) {
      setErr((ex as Error).message)
    }
  }

  return (
    <div className="page narrow">
      <h1>Inscription</h1>
      <form className="stack" onSubmit={onSubmit}>
        {err && <p className="error">{err}</p>}
        <label className="field">
          <span>Nom affiché</span>
          <input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </label>
        <label className="field">
          <span>Email</span>
          <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="field">
          <span>Mot de passe (6 caractères min.)</span>
          <input
            className="input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
          />
        </label>
        <button type="submit" className="btn">
          Créer mon compte
        </button>
      </form>
      <p className="muted">
        Déjà inscrit ? <Link to="/connexion">Connexion</Link>
      </p>
    </div>
  )
}
