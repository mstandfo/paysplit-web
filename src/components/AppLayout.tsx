import { useState } from 'react'
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, tokenStore } from '../api/client'
import type { Dashboard, Me } from '../api/types'
import { ErrorBox, Spinner } from './common'
import { Modal } from './more'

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
  const [profileOpen, setProfileOpen] = useState(false)
  const [confirmSignOut, setConfirmSignOut] = useState(false)
  const [copiedAccount, setCopiedAccount] = useState(false)
  const me = useQuery({ queryKey: ['me'], queryFn: () => api<Me>('/auth/me') })
  const account = useQuery({ queryKey: ['dashboard'], queryFn: () => api<Dashboard>('/dashboard/summary'), enabled: profileOpen })

  if (me.isLoading) return <div className="content"><Spinner /></div>
  if (me.isError || !me.data) return <div className="content"><ErrorBox error={me.error} onRetry={() => me.refetch()} /></div>
  if (!me.data.onboarding.progress.kycCompleted) return <Navigate to="/kyc" replace />

  const logout = async () => {
    try { await api('/auth/logout', { method: 'POST' }) } catch { /* ignore */ }
    tokenStore.clear(); qc.clear(); nav('/login')
  }
  const user = me.data.user
  const initials = `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase()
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
          <NavLink className="app-icon-link" to="/transactions" aria-label="Search transactions" title="Search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></svg></NavLink>
          <NavLink className="app-icon-link" to="/notifications" aria-label="Notifications" title="Notifications"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" /></svg></NavLink>
          <button type="button" className="app-profile-button" aria-haspopup="dialog" aria-expanded={profileOpen} onClick={() => setProfileOpen(!profileOpen)}>
            {user.profileImageUrl ? <img src={user.profileImageUrl} alt="" /> : <span className="app-profile-avatar">{initials}</span>}
            <span>{user.firstName}</span>
          </button>
        </div>
      </header>
      {profileOpen && <div className="app-profile-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setProfileOpen(false) }}>
        <section className="app-profile-popover" role="dialog" aria-label="Account profile">
          <header><div>{user.profileImageUrl ? <img src={user.profileImageUrl} alt="" /> : <span className="app-profile-avatar">{initials}</span>}<span><strong>{user.firstName} {user.lastName}</strong><small>{user.kycStatus.replace(/_/g, ' ')}</small></span></div><button type="button" aria-label="Close profile" onClick={() => setProfileOpen(false)}>×</button></header>
          {account.isLoading ? <div className="app-profile-loading">Loading account details…</div> : account.isError ? <div className="app-profile-loading">Account details are unavailable.</div> : account.data && <dl>
            <div><dt>Account Number</dt><dd><span>{account.data.salaryAccount.accountNumber ?? account.data.salaryAccount.maskedAccountNumber ?? 'Not issued'}</span>{account.data.salaryAccount.accountNumber && <button type="button" aria-label="Copy account number" onClick={async () => { try { await navigator.clipboard.writeText(account.data.salaryAccount.accountNumber!); setCopiedAccount(true); window.setTimeout(() => setCopiedAccount(false), 1600) } catch { setCopiedAccount(false) } }}>{copiedAccount ? 'Copied' : '▣'}</button>}</dd></div>
            <div><dt>Account Name</dt><dd>{account.data.salaryAccount.accountName || `${user.firstName} ${user.lastName}`}</dd></div>
            <div><dt>Bank Name</dt><dd>{account.data.salaryAccount.bankName || 'Not issued'}</dd></div>
          </dl>}
          <footer><button type="button" className="app-profile-signout" onClick={() => { setProfileOpen(false); setConfirmSignOut(true) }}>Log Out</button><NavLink to="/settings" onClick={() => setProfileOpen(false)}>View Profile</NavLink></footer>
        </section>
      </div>}
      <nav className="app-mobile-nav" aria-label="Main mobile navigation">
        <NavLink to="/dashboard"><TabIcon name="Dashboard" /><span>Home</span></NavLink>
        <NavLink to="/transactions"><TabIcon name="Transactions" /><span>History</span></NavLink>
        {destinations}
        <NavLink to="/split-rules"><TabIcon name="Split Rules" /><span>Split Rules</span></NavLink>
      </nav>
      <main id="main" className="content"><Outlet /></main>
      <Modal open={confirmSignOut} title="Sign out of PaySplit?" onClose={() => setConfirmSignOut(false)}>
        <p className="muted">If you sign out, you’ll need to sign in again to access your account.</p>
        <div className="app-signout-actions"><button type="button" className="btn small ghost" onClick={() => setConfirmSignOut(false)}>Cancel</button><button type="button" className="btn small" onClick={logout}>Sign out</button></div>
      </Modal>
    </div>
  )
}
