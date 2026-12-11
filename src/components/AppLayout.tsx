import { NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, tokenStore } from '../api/client'
import type { Me } from '../api/types'
import { ErrorBox, Spinner } from './common'

const destinationLinks = [['/wallets', 'Wallets'], ['/beneficiaries', 'Beneficiaries']]

function TabIcon({ name }: { name: string }) {
  if (name === 'Dashboard') return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10.5 12 4l8 6.5V20H4v-9.5Z" /><path d="M10 20v-6h4v6" /></svg>
  if (name === 'Transactions') return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.3-5.7L4 8.5" /><path d="M4 4v4.5h4.5M12 7v5l3 2" /></svg>
  if (name === 'Destinations') return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M3 9h18M15 14h3" /></svg>
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6h5l4 6h5M5 18h5l4-6" /><circle cx="5" cy="6" r="2" /><circle cx="5" cy="18" r="2" /><circle cx="19" cy="12" r="2" /></svg>
}

export function AppLayout() {
  const nav = useNavigate()
  const location = useLocation()
  const qc = useQueryClient()
  const me = useQuery({ queryKey: ['me'], queryFn: () => api<Me>('/auth/me') })

  if (me.isLoading) return <div className="content"><Spinner /></div>
  if (me.isError || !me.data) return <div className="content"><ErrorBox error={me.error} onRetry={() => me.refetch()} /></div>
  if (!me.data.onboarding.progress.kycCompleted) return <Navigate to="/kyc" replace />

  const logout = async () => {
    try { await api('/auth/logout', { method: 'POST' }) } catch { /* ignore */ }
    tokenStore.clear(); qc.clear(); nav('/login')
  }
  const destinationsActive = location.pathname === '/wallets' || location.pathname === '/beneficiaries'
  const destinations = (
    <details className="app-destinations">
      <summary className={destinationsActive ? 'active' : undefined}><TabIcon name="Destinations" /><span>Destinations</span></summary>
      <div className="app-destination-menu">
      {destinationLinks.map(([to, label]) => <NavLink key={to} to={to} onClick={(e) => e.currentTarget.closest('details')?.removeAttribute('open')}>{label}</NavLink>)}
      </div>
    </details>
  )
  return (
    <div className="app">
      <a className="skip" href="#main">Skip to content</a>
      <header className="app-header">
        <div className="app-brand"><svg className="app-brand-mark" viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="3" width="26" height="26" rx="7" /><path d="M5 25 25 5" /></svg> Paysplit</div>
        <nav className="app-main-nav" aria-label="Main">
          <NavLink to="/dashboard">Dashboard</NavLink>
          <NavLink to="/transactions">Transactions</NavLink>
          {destinations}
          <NavLink to="/split-rules">Split Rules</NavLink>
        </nav>
        <div className="app-header-actions">
          <NavLink className="app-icon-link" to="/notifications" aria-label="Notifications" title="Notifications"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" /></svg></NavLink>
          <NavLink className="app-user-link" to="/settings">{me.data.user.firstName}</NavLink>
          <button type="button" className="app-signout" onClick={logout}>Sign out</button>
        </div>
      </header>
      <nav className="app-mobile-nav" aria-label="Main mobile navigation">
        <NavLink to="/dashboard"><TabIcon name="Dashboard" /><span>Home</span></NavLink>
        <NavLink to="/transactions"><TabIcon name="Transactions" /><span>History</span></NavLink>
        {destinations}
        <NavLink to="/split-rules"><TabIcon name="Split Rules" /><span>Split Rules</span></NavLink>
      </nav>
      <main id="main" className="content"><Outlet /></main>
    </div>
  )
}
