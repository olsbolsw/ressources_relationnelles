import type { ReactNode } from 'react'
import { useEffect, useId, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './auth'

function NavItem({
  to,
  children,
  onNavigate,
}: {
  to: string
  children: ReactNode
  onNavigate?: () => void
}) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
      end={to === '/'}
      onClick={onNavigate}
    >
      {children}
    </NavLink>
  )
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const { user } = useAuth()
  return (
    <>
      <NavItem to="/" onNavigate={onNavigate}>
        Accueil
      </NavItem>
      <NavItem to="/ressources" onNavigate={onNavigate}>
        Ressources
      </NavItem>
      <NavItem to="/aide" onNavigate={onNavigate}>
        Aide
      </NavItem>
      {user && (
        <NavItem to="/mon-espace" onNavigate={onNavigate}>
          Mon espace
        </NavItem>
      )}
      {user && (
        <NavItem to="/mes-ressources" onNavigate={onNavigate}>
          Mes ressources
        </NavItem>
      )}
      {(user?.role === 'moderator' || user?.role === 'admin' || user?.role === 'super_admin') && (
        <NavItem to="/moderation" onNavigate={onNavigate}>
          Modération
        </NavItem>
      )}
      {(user?.role === 'admin' || user?.role === 'super_admin') && (
        <NavItem to="/admin" onNavigate={onNavigate}>
          Administration
        </NavItem>
      )}
    </>
  )
}

export function Layout() {
  const { user, logout, loading } = useAuth()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const panelId = useId()

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  const closeMenu = () => setMenuOpen(false)
  const toggleMenu = () => setMenuOpen((o) => !o)

  return (
    <div className={`shell${menuOpen ? ' shell--menu-open' : ''}`}>
      <a href="#contenu-principal" className="skip-link">
        Aller au contenu
      </a>

      <header className="topbar">
        <div className="topbar__head">
          <Link to="/" className="brand" onClick={closeMenu}>
            (RE)Sources <span>Relationnelles</span>
          </Link>
          <button
            type="button"
            className="nav-toggle"
            aria-label={menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={menuOpen}
            aria-controls={panelId}
            onClick={toggleMenu}
          >
            <span className="nav-toggle__bars" aria-hidden>
              <span />
              <span />
              <span />
            </span>
          </button>
        </div>

        <nav className="nav nav--desktop" aria-label="Navigation principale">
          <NavLinks />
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
              <Link className="btn ghost" to="/connexion" onClick={closeMenu}>
                Connexion
              </Link>
              <Link className="btn" to="/inscription" onClick={closeMenu}>
                Inscription
              </Link>
            </>
          )}
        </div>
      </header>

      <div className="nav-scrim" aria-hidden={!menuOpen} onClick={closeMenu} />

      <aside id={panelId} className="nav-drawer" aria-hidden={!menuOpen}>
        <div className="nav-drawer__inner">
          <p className="nav-drawer__title">Menu</p>
          <nav className="nav nav--drawer" aria-label="Navigation (mobile)">
            <NavLinks onNavigate={closeMenu} />
          </nav>
        </div>
      </aside>

      <main id="contenu-principal" className="main" tabIndex={-1}>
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
