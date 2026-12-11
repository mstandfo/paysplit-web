import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useParams, useSearchParams } from 'react-router-dom'

type DemoUser = {
  id: string
  name: string
  email: string
  country: string
  joined: string
  verified: boolean
  account: string
  paid: number
  payday: string
  salary: number
}

const users: DemoUser[] = [
  { id: 'samuel-osie', name: 'Samuel Osie', email: 'samuelosie@company.com', country: 'Nigeria', joined: 'Nov 21, 2025', verified: true, account: 'Providus Bank / PaySplit', paid: 2_850_000, payday: '28th', salary: 250_000 },
  { id: 'adaeze-okafor', name: 'Adaeze Okafor', email: 'adaeze@company.com', country: 'Nigeria', joined: 'Nov 18, 2025', verified: true, account: 'Providus Bank / PaySplit', paid: 1_700_000, payday: '25th', salary: 450_000 },
  { id: 'tunde-balogun', name: 'Tunde Balogun', email: 'tunde@company.com', country: 'Nigeria', joined: 'Nov 17, 2025', verified: false, account: 'Pending verification', paid: 0, payday: '30th', salary: 380_000 },
  { id: 'funke-adebayo', name: 'Funke Adebayo', email: 'funke@company.com', country: 'Nigeria', joined: 'Nov 15, 2025', verified: true, account: 'Zenith Bank PLC', paid: 2_300_000, payday: '25th', salary: 520_000 },
  { id: 'glory-adebayo', name: 'Glory Adebayo', email: 'glory@company.com', country: 'Nigeria', joined: 'Nov 12, 2025', verified: true, account: 'Access Bank / PaySplit', paid: 980_000, payday: '28th', salary: 310_000 },
  { id: 'paul-clarke', name: 'Paul Clarke', email: 'paul@company.com', country: 'Nigeria', joined: 'Nov 10, 2025', verified: true, account: 'Providus Bank / PaySplit', paid: 1_240_000, payday: '25th', salary: 600_000 },
  { id: 'miriam-john', name: 'Miriam John', email: 'miriam@company.com', country: 'Ghana', joined: 'Nov 08, 2025', verified: true, account: 'Pending verification', paid: 0, payday: '28th', salary: 420_000 },
  { id: 'emeka-nwosu', name: 'Emeka Nwosu', email: 'emeka@company.com', country: 'Nigeria', joined: 'Nov 02, 2025', verified: false, account: 'Pending verification', paid: 0, payday: '30th', salary: 350_000 },
]

const money = (n: number) => `₦${n.toLocaleString('en-NG')}`

function SearchIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></svg> }
function BellIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" /></svg> }
function BrandMark() { return <svg viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="3" width="26" height="26" rx="7" /><path d="M5 25 25 5" /></svg> }

export function AdminLayout() {
  const location = useLocation()
  const selected = location.pathname.startsWith('/admin/users')
  return (
    <div className="admin-app">
      <a className="skip" href="#admin-main">Skip to content</a>
      <header className="app-header admin-header">
        <Link className="admin-brand" to="/admin"><BrandMark /> <span>Paysplit</span><small>DEMO</small></Link>
        <nav className="app-main-nav" aria-label="Admin navigation">
          <NavLink end to="/admin">Overview</NavLink>
          <NavLink to="/admin/users" className={selected ? 'active' : undefined}>Manage Users</NavLink>
          <NavLink to="/admin/settings">Settings</NavLink>
        </nav>
        <div className="app-header-actions admin-header-actions">
          <button className="admin-icon-button" type="button" aria-label="Search is a visual demo"><SearchIcon /></button>
          <button className="admin-icon-button" type="button" aria-label="Notifications are a visual demo"><BellIcon /></button>
          <span className="admin-profile-chip"><span className="admin-avatar admin-avatar-small">M</span> Marcus</span>
        </div>
      </header>
        <main id="admin-main" className="admin-content"><div className="admin-demo-disclaimer">Demo prototype · sample data only · no live account or payment changes</div><Outlet /></main>
    </div>
  )
}

function KpiCard({ title, value, note, to }: { title: string; value: string; note: string; to?: string }) {
  const inner = <><div className="admin-kpi-title">{title}<span aria-hidden="true">›</span></div><strong>{value}</strong><div className="admin-kpi-note">{note}</div></>
  return to ? <Link className="admin-kpi" to={to}>{inner}</Link> : <article className="admin-kpi">{inner}</article>
}

function Panel({ title, action, children, className = '' }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={`admin-panel ${className}`}><div className="admin-panel-heading"><h2>{title}</h2>{action}</div>{children}</section>
}

export function AdminOverview() {
  return (
    <>
      <div className="admin-page-heading"><div><h1>Good Afternoon, Marcus!</h1><p><strong>Friday,</strong> November 21st, 2025</p></div></div>
      <div className="admin-kpis">
        <KpiCard title="Total Users" value="8" note="Enrolled Employees" to="/admin/users" />
        <KpiCard title="Verified Users" value="6" note="75% verification rate" to="/admin/users?verification=verified" />
        <KpiCard title="Pending Verification" value="2" note="Pending compliance ID review" to="/admin/users?verification=pending" />
        <KpiCard title="Total Salary Paid" value={money(9_070_000)} note="Disbursed to 5 employees" />
      </div>
      <div className="admin-overview-grid">
        <Panel title="Recent Users" action={<Link className="admin-text-link" to="/admin/users">Browse/view all</Link>}>
          <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Employee</th><th>Joined</th><th>Verification</th><th>Status</th><th>Action</th></tr></thead><tbody>
            {users.slice(0, 5).map((u) => <tr key={u.id}><td><strong>{u.name}</strong><small>{u.email}</small></td><td>{u.joined}</td><td>{u.verified ? 'Verified' : 'Pending'}</td><td><span className={`admin-status ${u.verified ? 'success' : 'warning'}`}>{u.verified ? 'Active' : 'Review'}</span></td><td><Link className="admin-eye" aria-label={`View ${u.name}`} to={`/admin/users/${u.id}`}>◎</Link></td></tr>)}
          </tbody></table></div>
          <p className="admin-table-footer">Showing 5 of 8 users <Link to="/admin/users">View full list ›</Link></p>
        </Panel>
        <Panel title="Recent Salary Payments" action={<span className="admin-search-label"><SearchIcon /> Search</span>}>
          <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Employee</th><th>Pay ID</th><th>Status</th><th>Amount</th><th>Action</th></tr></thead><tbody>
            {users.filter((u) => u.paid).slice(0, 5).map((u, i) => <tr key={u.id}><td><strong>{u.name}</strong><small>{u.email}</small></td><td>pay-sal-{8374 + i}</td><td><span className="admin-status success">Completed</span></td><td className="admin-amount">-{money(u.salary)}</td><td><span className="admin-eye" aria-label="Payment details">↥</span></td></tr>)}
          </tbody></table></div>
          <p className="admin-table-footer">Showing 5 of 5 sample payments <span>View full ledger ›</span></p>
        </Panel>
      </div>
    </>
  )
}

function DemoToast({ text }: { text: string }) {
  return text ? <p className="admin-demo-toast" role="status">{text}</p> : null
}

export function AdminUsers() {
  const [search, setSearch] = useState('')
  const [searchParams] = useSearchParams()
  const [filter, setFilter] = useState(() => {
    const initial = searchParams.get('verification')
    return initial === 'verified' ? 'verified' : initial === 'pending' ? 'unverified' : 'all'
  })
  const [notice, setNotice] = useState('')
  const shown = users.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(search.toLowerCase()))
    .filter((u) => filter === 'all' || (filter === 'verified' ? u.verified : !u.verified))
  return (
    <>
      <div className="admin-breadcrumb-title"><h1>Users</h1><p><Link to="/admin">Dashboard</Link><span>/</span>Manage Users</p></div>
      <div className="admin-kpis admin-kpis-three">
        <KpiCard title="Total Users" value="8" note="Enrolled Employees" />
        <KpiCard title="Verified Users" value="6" note="75% verification rate" />
        <KpiCard title="Pending Verification" value="2" note="Pending compliance ID review" />
      </div>
      <DemoToast text={notice} />
      <Panel title="All Employees" className="admin-table-panel" action={<div className="admin-table-tools"><label className="admin-search"><SearchIcon /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search employees" aria-label="Search employees" /></label><div className="admin-segmented" aria-label="Verification filter">
        {['all', 'verified', 'unverified'].map((f) => <button key={f} type="button" className={filter === f ? 'active' : ''} onClick={() => setFilter(f)}>{f === 'all' ? 'All' : f === 'verified' ? 'Verified' : 'Unverified'}</button>)}
      </div></div>}>
        <div className="admin-table-wrap"><table className="admin-table admin-wide-table"><thead><tr><th>Employee</th><th>Country</th><th>Date Joined</th><th>KYC Verification</th><th>Salary Account</th><th>Total Amount Paid</th><th>Pay date</th><th>Salary Amount</th><th>Action</th></tr></thead><tbody>
          {shown.map((u) => <tr key={u.id}><td><strong>{u.name}</strong><small>{u.email}</small></td><td>{u.country}</td><td>{u.joined} | 12:00PM</td><td><span className={u.verified ? 'admin-verified' : 'admin-pending'}>{u.verified ? 'Verified' : 'Pending'}</span><small>{u.verified ? 'BVN + Biometrics ID' : 'ID review required'}</small></td><td>{u.account}<small>{u.verified ? '******6373 NGN' : 'Not issued'}</small></td><td><strong>{money(u.paid)}</strong></td><td>{u.payday}</td><td><strong>{money(u.salary)}</strong></td><td><div className="admin-row-actions"><button type="button" className="admin-pay-button" onClick={() => setNotice(`Demo only: no salary payment was sent to ${u.name}.`)}>Pay salary</button><Link to={`/admin/users/${u.id}`} aria-label={`View ${u.name}`} className="admin-eye">◎</Link></div></td></tr>)}
        </tbody></table></div>
        <p className="admin-table-footer">Showing {shown.length} of 8 employees <span className="admin-pagination">‹　<strong>1</strong>　2　3　4　5　…　10　›</span></p>
      </Panel>
    </>
  )
}

const tabs = [
  ['transactions', 'Transactions'], ['split', 'Split'], ['wallets', 'Wallets'], ['beneficiary', 'Beneficiary'], ['profile', 'Profile & Verification'],
]

export function AdminUserDetail() {
  const { userId = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const [notice, setNotice] = useState('')
  const user = users.find((u) => u.id === userId) ?? users[0]
  const tab = params.get('tab') ?? 'transactions'
  return (
    <>
      <div className="admin-breadcrumb-title"><h1>Users</h1><p><Link to="/admin">Dashboard</Link><span>/</span><Link to="/admin/users">Manage Users</Link><span>/</span>{user.name}</p></div>
      <section className="admin-user-banner"><div className="admin-avatar">{user.name.split(' ').map((n) => n[0]).join('')}</div><div><div className="admin-user-title"><h2>{user.name}</h2><span className={`admin-status ${user.verified ? 'success' : 'warning'}`}>{user.verified ? 'Verified' : 'Pending'}</span></div><p>{user.email}<span>Country: {user.country}</span><span>Joined: {user.joined}</span></p></div></section>
      <div className="admin-kpis admin-kpis-four">
        <KpiCard title="Active Wallet" value="3" note="Cumulative balance: ₦2,780,000.00" />
        <KpiCard title="Saved Beneficiaries" value="4" note="Across 3 categories" />
        <KpiCard title="Active Split Rule" value="3" note="" />
        <KpiCard title="Expected Salary Date" value={`${user.payday} of month`} note="" />
      </div>
      <nav className="admin-user-tabs" aria-label={`${user.name} details`}>
        {tabs.map(([key, label]) => <button key={key} type="button" className={tab === key ? 'active' : ''} onClick={() => { setParams({ tab: key }); setNotice('') }}>{label}</button>)}
      </nav>
      <DemoToast text={notice} />
      <div className="admin-panel admin-user-tab-panel">
        {tab === 'transactions' && <UserTransactions />}
        {tab === 'split' && <UserSplitRules />}
        {tab === 'wallets' && <UserWallets />}
        {tab === 'beneficiary' && <UserBeneficiaries />}
    {tab === 'profile' && <UserProfile user={user} />}
      </div>
    </>
  )
}

function UserTransactions() {
  const rows = [
    ['PAY-20261025-9901', 'Dec Trip Fund Wallet', 'Savings', 'Nov 21, 2025 | 12:00PM', 'Success', -850_000],
    ['PAY-20261025-9902', 'Transfer to Funke Adebayo', 'Food & Drinks', 'Nov 21, 2025 | 12:00PM', 'Success', -50_000],
    ['PAY-20261025-9903', 'Transfer to Glory Adebayo', 'Family Support', 'Nov 21, 2025 | 12:00PM', 'Success', -75_000],
    ['PAY-20261025-9904', 'Emergency Buffer Wallet', 'Emergency', 'Nov 20, 2025 | 9:15AM', 'Success', -200_000],
    ['PAY-20261025-9905', 'Transfer from Talent Nation', 'Salary', 'Nov 20, 2025 | 8:00AM', 'Success', 850_000],
  ] as const
  return <Panel title="Financial Activity" className="admin-nested-panel" action={<span className="admin-search-label"><SearchIcon /> Search</span>}><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Reference</th><th>Destination</th><th>Category</th><th>Date</th><th>Status</th><th>Amount</th></tr></thead><tbody>{rows.map((r) => <tr key={r[0]}><td>{r[0]}</td><td>{r[1]}</td><td><span className="admin-category-chip">{r[2]}</span></td><td>{r[3]}</td><td><span className="admin-status success">{r[4]}</span></td><td className={r[5] < 0 ? 'admin-amount' : 'admin-income'}>{r[5] < 0 ? '-' : '+'}{money(Math.abs(r[5]))}</td></tr>)}</tbody></table></div><p className="admin-table-footer">Showing 5 of 7 activity entries <span className="admin-pagination">‹　<strong>1</strong>　2　3　…　›</span></p></Panel>
}

function UserSplitRules() {
  const rows = [["Mother's Monthly Allowance", 'Mrs. Funke Adebayo (GTBank)', '₦50,000', 'Nov 21, 2025', '₦50,000'], ['Freelance Tax Allocation', 'Tax & Compliance Reserve (wallet)', '15%', 'Nov 21, 2025', '₦37,500'], ['Emergency Fund', 'Emergency Fund (wallet)', '10%', 'Nov 21, 2025', '₦45,000']]
  return <Panel title="All Split Rules" className="admin-nested-panel"><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Rule Name</th><th>Destination</th><th>Method</th><th>Date Created</th><th>Allocated This Month</th></tr></thead><tbody>{rows.map((r) => <tr key={r[0]}>{r.map((v) => <td key={v}>{v}</td>)}</tr>)}</tbody></table></div><p className="admin-table-footer">Showing 3 of 7 activity entries</p></Panel>
}

function UserWallets() {
  const wallets = [
    { name: 'Dec Trip Fund', category: 'Vacation', balance: 220_000, target: 1_500_000, progress: 30, tone: 'green', icon: '✈' },
    { name: 'Emergency Buffer', category: 'Emergency', balance: 220_000, target: 1_500_000, progress: 75, tone: 'orange', icon: '⌁' },
    { name: 'Wealth Pocket', category: 'Investment', balance: 220_000, target: 1_500_000, progress: 90, tone: 'purple', icon: '♧' },
  ]
  return <><div className="admin-wallet-cards">{wallets.map((w) => <article className={`admin-wallet-card ${w.tone}`} key={w.name}><div className="admin-wallet-top"><span className="admin-wallet-icon">{w.icon}</span><div className="admin-wallet-label"><strong>{w.name}</strong><span>{w.category}</span></div><strong className="admin-wallet-balance">{money(w.balance)}</strong></div><div className="admin-wallet-target"><span>Target: {money(w.target)}</span><strong>{w.progress}%</strong></div><div className="admin-wallet-progress"><span style={{ width: `${w.progress}%` }} /></div><p>Created: Nov 21, 2025</p></article>)}</div><UserTransactions /></>
}

function UserBeneficiaries() {
  const beneficiaries = [['Funke Adebayo', 'Zenith Bank PLC', '*****4857', 'Food & Drinks', 'Nov 25th'], ['Glory Adebayo', 'GTBank', '*****1034', 'Family Support', 'Nov 28th'], ['Rent Reserve', 'Access Bank', '*****2291', 'Housing', 'Nov 30th'], ['Funke Adebayo', 'Zenith Bank PLC', '*****4857', 'Food & Drinks', 'Nov 25th']]
  return <Panel title="All Beneficiaries" className="admin-nested-panel"><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>Recipient / Entity</th><th>Bank Name</th><th>Account Number</th><th>Category</th><th>Next split</th><th>Action</th></tr></thead><tbody>{beneficiaries.map((r, i) => <tr key={`${r[0]}-${i}`}>{r.map((v) => <td key={v}>{v}</td>)}<td><span className="admin-eye">◎</span></td></tr>)}</tbody></table></div></Panel>
}

function UserProfile({ user }: { user: DemoUser }) {
  return <div className="admin-profile-details"><Panel title="Account Details"><div className="admin-account-number"><span>Account Number</span><strong>1029384756</strong></div><dl><div><dt>Account Name</dt><dd>{user.name}</dd></div><div><dt>Bank Name</dt><dd>{user.account}</dd></div><div><dt>Phone Number</dt><dd>+234 803 ••• 1928</dd></div><div><dt>Government ID / BVN / NIN</dt><dd>******4821</dd></div></dl></Panel><Panel title="KYC Verification Checklist"><div className="admin-kyc-check"><div><strong>Biometric Selfie</strong><span>Submitted: 2025-11-21</span></div><span className={`admin-status ${user.verified ? 'success' : 'warning'}`}>{user.verified ? 'Approved' : 'Pending'}</span></div><div className="admin-kyc-check"><div><strong>BVN</strong><span>Submitted: 2025-11-21</span></div><span className={`admin-status ${user.verified ? 'success' : 'warning'}`}>{user.verified ? 'Approved' : 'Pending'}</span></div></Panel></div>
}

export function AdminSettings() {
  const [saved, setSaved] = useState(false)
  const [notice, setNotice] = useState('')
  const submit = (e: FormEvent<HTMLFormElement>, message: string) => { e.preventDefault(); setSaved(true); setNotice(message) }
  return (
    <>
      <div className="admin-breadcrumb-title"><h1>Setting</h1><p><Link to="/admin">Dashboard</Link><span>/</span>Setting</p></div>
      <DemoToast text={notice || (saved ? 'Demo only: settings were not sent to a server.' : '')} />
      <div className="admin-settings-layout">
        <aside className="admin-settings-profile"><div className="admin-avatar admin-avatar-large">MV</div><h2>Marcus Vance</h2><p>Super Admin</p><hr /><dl><div><dt>Account ID:</dt><dd>marcusvance@paysplit</dd></div><div><dt>Created:</dt><dd>2025-01-15</dd></div></dl><button className="admin-signout-demo" type="button" onClick={() => setNotice('Demo only: sign out is disabled in this prototype.')}>Sign Out</button></aside>
        <div className="admin-settings-forms">
          <Panel title="Personal details"><form className="admin-form-grid" onSubmit={(e) => submit(e, 'Demo only: personal details were not saved.')}><label>First name<input defaultValue="Marcus" /></label><label>Last name<input defaultValue="Vance" /></label><label>Email address<input type="email" defaultValue="marcusvance@paysplit.com" /></label><label>Phone Number<input type="tel" defaultValue="+1 345 567 4567" /></label><button type="submit" className="admin-save-button">Save changes</button></form></Panel>
          <Panel title="Security"><form className="admin-form-grid" onSubmit={(e) => submit(e, 'Demo only: password was not changed.')}><label className="admin-full-field">Current Password<input type="password" placeholder="Enter current password" /></label><label>New Password<input type="password" placeholder="Enter new password" /></label><label>Confirm New Password<input type="password" placeholder="Re-enter new password" /></label><button type="submit" className="admin-outline-button">Change password</button></form></Panel>
        </div>
      </div>
    </>
  )
}
