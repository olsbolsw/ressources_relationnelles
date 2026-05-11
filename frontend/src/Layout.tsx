import type { ReactNode } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from './auth'

function NavItem({ to, children }: { to: string; children: ReactNode }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
      end={to === '/'}
    >
      {children}
    </NavLink>
  )
}

export function Layout() {
  const { user, logout, loading } = useAuth()

  return (
    <div className="shell">
      <header className="topbar">
        <Link to="/" className="brand">
          (RE)Sources <span>Relationnelles</span>
        </Link>
        <button type="button" className="nav-toggle" aria-label="Menu" onClick={() => document.body.classList.toggle('nav-open')}>
          ☰
        </button>
        <nav className="nav">
          <NavItem to="/">Accueil</NavItem>
          <NavItem to="/ressources">Ressources</NavItem>
          <NavItem to="/aide">Aide</NavItem>
          {user && <NavItem to="/mon-espace">Mon espace</NavItem>}
          {user && <NavItem to="/mes-ressources">Mes ressources</NavItem>}
          {(user?.role === 'moderator' || user?.role === 'admin' || user?.role === 'super_admin') && (
            <NavItem to="/moderation">Modération</NavItem>
          )}
          {(user?.role === 'admin' || user?.role === 'super_admin') && <NavItem to="/admin">Administration</NavItem>}
        </nav>
        <div className="auth-slot">
          {loading ? (
            <span className="muted">…</span>
          ) : user ? (
            <>
              <span className="user-chip" title={user.email}>
                {user.full_name || user.email}
              </span>
              <button type="button" className="btn ghost" onClick={logout}>
                Déconnexion
              </button>
            </>
          ) : (
            <>
              <Link className="btn ghost" to="/connexion">
                Connexion
              </Link>
              <Link className="btn" to="/inscription">
                Inscription
              </Link>
            </>
          )}
        </div>
      </header>
      <main className="main">
        <Outlet />
      </main>
      <footer className="footer">
        <p>
          Prototype pédagogique — données fictives. Respectez le RGPD et l’accessibilité en production.
        </p>
      </footer>
    </div>
  )
}
