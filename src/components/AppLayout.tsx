import { NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, tokenStore } from '../api/client'
import type { Me } from '../api/types'
import { ErrorBox, Spinner } from './common'

const links = [
  ['/dashboard', 'Dashboard'], ['/split-rules', 'Split rules'], ['/wallets', 'Wallets'],
  ['/beneficiaries', 'Beneficiaries'], ['/transactions', 'Transactions'],
  ['/notifications', 'Notifications'], ['/settings', 'Settings'],
]

export function AppLayout() {
  const nav = useNavigate()
  const qc = useQueryClient()
  const me = useQuery({ queryKey: ['me'], queryFn: () => api<Me>('/auth/me') })

  if (me.isLoading) return <div className="content"><Spinner /></div>
  if (me.isError || !me.data) return <div className="content"><ErrorBox error={me.error} onRetry={() => me.refetch()} /></div>
  if (!me.data.onboarding.progress.kycCompleted) return <Navigate to="/kyc" replace />

  const logout = async () => {
    try { await api('/auth/logout', { method: 'POST' }) } catch { /* ignore */ }
    tokenStore.clear(); qc.clear(); nav('/login')
  }
  return (
    <div className="app">
      <a className="skip" href="#main">Skip to content</a>
      <aside className="side">
        <div className="brand">PaySplit</div>
        <nav aria-label="Main">
          {links.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
        </nav>
        <div className="spacer" />
        <p className="muted" style={{ color: '#cbd5e1', margin: '0 12px 8px' }}>{me.data.user.firstName} {me.data.user.lastName}</p>
        <button type="button" className="out" onClick={logout}>Sign out</button>
      </aside>
      <main id="main" className="content"><Outlet /></main>
    </div>
  )
}
