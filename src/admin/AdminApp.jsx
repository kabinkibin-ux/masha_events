import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, Navigate, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  ChartNoAxesCombined,
  CalendarDays,
  ClipboardList,
  Images,
  House,
  LogOut,
  Menu,
  MessageSquareText,
  SlidersHorizontal,
  Utensils,
  WalletCards,
  X,
} from 'lucide-react'
import { apiRequest, clearCsrfToken } from '../services/api.js'
import logo from '../assets/masha-logo.png'
import {
  AdminCustomization,
  AdminDashboard,
  AdminEnquiries,
  AdminEvents,
  AdminMedia,
  AdminMenu,
  AdminReviews,
  AdminServices,
} from './AdminPages.jsx'
import './admin.css'

const navigation = [
  { to: '/admin', label: 'Dashboard', icon: ChartNoAxesCombined, end: true },
  { to: '/admin/enquiries', label: 'Event Enquiries', icon: ClipboardList },
  { to: '/admin/events', label: 'Events & Categories', icon: CalendarDays },
  { to: '/admin/menu', label: 'Menu Management', icon: Utensils },
  { to: '/admin/services', label: 'Services & Pricing', icon: WalletCards },
  { to: '/admin/customization', label: 'Customization', icon: SlidersHorizontal },
  { to: '/admin/media', label: 'Gallery & Media', icon: Images },
  { to: '/admin/reviews', label: 'Customer Reviews', icon: MessageSquareText },
]

function getAdminFromResponse(data) {
  return data?.admin || data?.user || data || null
}

function AdminLogin({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: { email: email.trim(), password },
      })
      clearCsrfToken()
      onLogin(getAdminFromResponse(data))
      await apiRequest('/auth/csrf')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="admin-login-page">
      <section className="admin-login-panel" aria-labelledby="admin-login-heading">
        <img className="admin-login-logo" src={logo} alt="Masha Catering & Events" />
        <p className="admin-eyebrow">ADMINISTRATION</p>
        <h1 id="admin-login-heading">Admin <em>Login</em></h1>
        <p className="admin-login-intro">Sign in to manage enquiries and website content.</p>
        <form className="admin-form" onSubmit={submit}>
          <label className="admin-field">
            <span>Email address</span>
            <input
              autoComplete="username"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              maxLength={254}
              required
            />
          </label>
          <label className="admin-field">
            <span>Password</span>
            <span className="admin-password-control">
              <input
                autoComplete="current-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                maxLength={128}
                required
              />
              <button type="button" onClick={() => setShowPassword((value) => !value)}>
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </span>
          </label>
          {error && <p className="admin-alert" role="alert">{error}</p>}
          <button className="admin-primary-button" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <Link className="admin-back-link" to="/">Return to website</Link>
      </section>
    </main>
  )
}

function AdminShell({ admin, onLogout, children }) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const navigate = useNavigate()
  const location = useLocation()
  const title = useMemo(() => {
    const item = navigation.find(({ to, end }) => (
      end ? location.pathname === to : location.pathname.startsWith(to)
    ))
    return item?.label || 'Dashboard'
  }, [location.pathname])

  useEffect(() => setDrawerOpen(false), [location.pathname])

  const logout = async () => {
    setLogoutError('')
    try {
      await apiRequest('/auth/logout', { method: 'POST' })
      clearCsrfToken()
      onLogout()
      navigate('/admin/login', { replace: true })
    } catch (error) {
      setLogoutError(error.message)
    }
  }

  return (
    <div className="admin-root">
      {drawerOpen && (
        <button
          type="button"
          className="admin-drawer-scrim"
          aria-label="Close admin navigation"
          onClick={() => setDrawerOpen(false)}
        />
      )}
      <aside className={`admin-sidebar${drawerOpen ? ' is-open' : ''}`}>
        <div className="admin-brand">
          <div className="admin-brand-identity">
            <img className="admin-brand-logo" src={logo} alt="Masha Catering & Events" />
            <small>ADMINISTRATION</small>
          </div>
          <button
            type="button"
            className="admin-icon-button admin-sidebar-close"
            aria-label="Close navigation"
            onClick={() => setDrawerOpen(false)}
          >
            <X size={20} />
          </button>
        </div>
        <nav className="admin-navigation" aria-label="Admin navigation">
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `admin-nav-link${isActive ? ' is-active' : ''}`}
            >
              <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="admin-sidebar-actions">
          <Link className="admin-nav-link admin-back-to-website" to="/">
            <House size={18} strokeWidth={1.8} aria-hidden="true" />
            <span>Back to Website</span>
          </Link>
          <button className="admin-nav-link admin-logout" type="button" onClick={logout}>
            <LogOut size={18} strokeWidth={1.8} aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="admin-workspace">
        <header className="admin-topbar">
          <button
            type="button"
            className="admin-icon-button admin-menu-toggle"
            aria-label="Open admin navigation"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          >
            <Menu size={21} />
          </button>
          <div className="admin-topbar-title">
            <span className="admin-eyebrow">ADMINISTRATION</span>
            <h1>{title}</h1>
          </div>
          <div className="admin-user">
            <span className="admin-user-avatar">{(admin?.name || admin?.email || 'A').slice(0, 1).toUpperCase()}</span>
            <span className="admin-user-name">{admin?.name || admin?.email || 'Administrator'}</span>
          </div>
        </header>
        {logoutError && <p className="admin-alert admin-alert--workspace" role="alert">{logoutError}</p>}
        <main className="admin-content">{children}</main>
      </div>
    </div>
  )
}

function LoadingAdmin({ unavailable = false, onRetry }) {
  return (
    <main className="admin-loading" role="status">
      <span>{unavailable ? 'Unable to verify administrator access.' : 'Checking administrator access…'}</span>
      {unavailable && onRetry && (
        <button type="button" className="admin-secondary-button" onClick={onRetry}>Retry</button>
      )}
    </main>
  )
}

export default function AdminApp() {
  const location = useLocation()
  const [admin, setAdmin] = useState(null)
  const [isChecking, setIsChecking] = useState(true)
  const [authUnavailable, setAuthUnavailable] = useState(false)
  const isLoginRoute = location.pathname === '/admin/login'
  const subPath = location.pathname.replace(/^\/admin\/?/, '').replace(/\/$/, '')

  const checkSession = useCallback(() => {
    setIsChecking(true)
    setAuthUnavailable(false)
    let active = true
    apiRequest('/auth/me')
      .then((data) => {
        if (active) {
          setAdmin(getAdminFromResponse(data))
          setAuthUnavailable(false)
        }
      })
      .catch((error) => {
        if (!active) return
        if (error.status === 401) {
          setAdmin(null)
          setAuthUnavailable(false)
        } else {
          setAuthUnavailable(true)
        }
      })
      .finally(() => {
        if (active) setIsChecking(false)
      })
    return () => { active = false }
  }, [])

  useEffect(() => checkSession(), [checkSession])

  useEffect(() => {
    const handleUnauthorized = () => {
      setAdmin(null)
      setAuthUnavailable(false)
    }
    window.addEventListener('admin:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('admin:unauthorized', handleUnauthorized)
  }, [])

  if (isChecking) return <LoadingAdmin />
  if (authUnavailable) return <LoadingAdmin unavailable onRetry={checkSession} />
  if (isLoginRoute) {
    return admin ? <Navigate to="/admin" replace /> : <AdminLogin onLogin={setAdmin} />
  }
  if (!admin) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />

  let page
  switch (subPath) {
    case '':
      page = <AdminDashboard />
      break
    case 'enquiries':
      page = <AdminEnquiries />
      break
    case 'events':
      page = <AdminEvents />
      break
    case 'menu':
      page = <AdminMenu />
      break
    case 'services':
      page = <AdminServices />
      break
    case 'customization':
      page = <AdminCustomization />
      break
    case 'media':
      page = <AdminMedia />
      break
    case 'reviews':
      page = <AdminReviews />
      break
    default:
      return <Navigate to="/admin" replace />
  }

  return <AdminShell admin={admin} onLogout={() => setAdmin(null)}>{page}</AdminShell>
}
