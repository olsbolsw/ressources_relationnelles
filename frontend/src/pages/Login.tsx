import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'

export function Login() {
  const { login } = useAuth()
  const nav = useNavigate()
  const [email, setEmail] = useState('citoyen@demo.fr')
  const [password, setPassword] = useState('demo1234')
  const [err, setErr] = useState<string | null>(null)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErr(null)
    try {
      await login(email, password)
      nav('/mon-espace')
    } catch (ex) {
      setErr((ex as Error).message)
    }
  }

  return (
    <div className="page narrow">
      <h1>Connexion</h1>
      <form className="stack" onSubmit={onSubmit}>
        {err && <p className="error">{err}</p>}
        <label className="field">
          <span>Email</span>
          <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="field">
          <span>Mot de passe</span>
          <input
            className="input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        <button type="submit" className="btn">
          Se connecter
        </button>
      </form>
      <p className="muted">
        Pas encore de compte ? <Link to="/inscription">Inscription</Link>
      </p>
    </div>
  )
}
