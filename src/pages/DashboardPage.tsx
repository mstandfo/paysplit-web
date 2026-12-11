import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, apiBlob } from '../api/client'
import type { AppNotification, Dashboard, Page, Tx, Wallet } from '../api/types'
import { Card, Empty, ErrorBox, Spinner } from '../components/common'
import { IncomeForm } from '../components/IncomeForm'
import { Modal } from '../components/more'
import { naira, toKobo } from '../lib/format'

type Range = '7' | '30' | '90'
type ActivityFilter = 'all' | 'wallet' | 'beneficiary'

function Arrow({ direction = 'right' }: { direction?: 'right' | 'up' }) {
  return direction === 'up'
    ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg>
    : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
}

function WalletIcon({ category }: { category: string }) {
  const name = category.toLowerCase()
  if (/vacation|travel|trip/.test(name)) return <svg viewBox="0 0 32 32" aria-hidden="true"><path d="m16 3 3 2v8l7 4v3l-7-2v7l3 2v2l-6-1-6 1v-2l3-2v-7l-7 2v-3l7-4V5l3-2Z" /></svg>
  if (/emergency|buffer|health/.test(name)) return <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 17h5l3-7 5 13 3-7h6" /><rect x="3" y="4" width="26" height="24" rx="6" /></svg>
  if (/investment|wealth/.test(name)) return <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 11V8a7 7 0 0 1 14 0v3M5 12h22l2 15H3l2-15Z" /><path d="m16 12 4 4-4 4-4-4 4-4Z" /></svg>
  return <svg viewBox="0 0 32 32" aria-hidden="true"><rect x="4" y="7" width="24" height="19" rx="4" /><path d="M4 12h24M20 18h4" /></svg>
}

function SandboxTools() {
  const qc = useQueryClient()
  const [amount, setAmount] = useState('600000')
  const [msg, setMsg] = useState('')
  const credit = useMutation({
    mutationFn: () => api('/salary-account/simulate-credit', { method: 'POST', body: { amount: toKobo(amount), senderName: 'Employer Ltd', narration: 'Salary' } }),
    onSuccess: () => { setMsg('Salary credit simulated.'); qc.invalidateQueries() },
    onError: (e: Error) => setMsg(e.message),
  })
  const run = useMutation({
    mutationFn: () => api('/split-runs', { method: 'POST' }),
    onSuccess: () => { setMsg('Split run started.'); qc.invalidateQueries() },
    onError: (e: Error) => setMsg(e.message),
  })
  return (
    <Card title="Sandbox tools (dev only)" className="mb">
      <div className="field"><label htmlFor="sim-amt">Fake salary amount (₦)</label><input id="sim-amt" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
      <div className="dash-sandbox-actions">
        <button type="button" className="btn small" disabled={credit.isPending} onClick={() => { setMsg(''); credit.mutate() }}>Simulate salary credit</button>
        <button type="button" className="btn small" disabled={run.isPending} onClick={() => { setMsg(''); run.mutate() }}>Run split now</button>
      </div>
      {msg && <p role="status" className="muted">{msg}</p>}
    </Card>
  )
}

function CashFlowPanel({ baseline, transactions, range, onRangeChange }: {
  baseline: number | null; transactions: Tx[]; range: Range; onRangeChange: (range: Range) => void
}) {
  const [walletsVisible, setWalletsVisible] = useState(true)
  const [beneficiariesVisible, setBeneficiariesVisible] = useState(true)
  const now = new Date()
  const start = new Date(now)
  start.setDate(start.getDate() - Number(range))
  const months = Array.from({ length: 9 }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 8 + i, 1)
    return { key: `${date.getFullYear()}-${date.getMonth()}`, date, wallet: 0, beneficiary: 0 }
  })
  const monthIndex = new Map(months.map((month, index) => [month.key, index]))
  for (const tx of transactions) {
    const date = new Date(tx.createdAt)
    if (!Number.isFinite(date.getTime()) || date < start) continue
    const index = monthIndex.get(`${date.getFullYear()}-${date.getMonth()}`)
    if (index === undefined) continue
    const amount = Math.abs(tx.signedAmount)
    if (tx.destination.type === 'wallet') months[index].wallet += amount
    if (tx.destination.type === 'beneficiary') months[index].beneficiary += amount
  }
  const max = Math.max(1, ...months.flatMap((month) => [month.wallet, month.beneficiary]))
  const chartTop = 22
  const zeroY = 158
  const chartBottom = 285
  const usable = Math.max(zeroY - chartTop, chartBottom - zeroY)
  const monthWidth = 80

  return (
    <section className="dash-panel dash-cashflow" aria-labelledby="cashflow-title">
      <div className="dash-cashflow-heading">
        <div><h2 id="cashflow-title">Salary Allocation &amp; Split Cash Flow</h2><div className="dash-cashflow-total">{baseline ? naira(baseline) : '—'}<span>{baseline ? 'Monthly salary' : 'Set your salary to view allocation'}</span></div></div>
        <div className="dash-cashflow-controls">
          <div className="dash-legend">
            <button type="button" aria-pressed={walletsVisible} onClick={() => setWalletsVisible(!walletsVisible)}><i className="wallet-dot" />Wallets</button>
            <button type="button" aria-pressed={beneficiariesVisible} onClick={() => setBeneficiariesVisible(!beneficiariesVisible)}><i className="beneficiary-dot" />Beneficiaries</button>
          </div>
          <label className="dash-range"><span className="sr-only">Transaction date range</span><select value={range} onChange={(e) => onRangeChange(e.target.value as Range)}><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5" /></svg></label>
        </div>
      </div>
      <div className="dash-chart-scroll">
        <svg className="dash-chart" viewBox="0 0 820 330" role="img" aria-label="Monthly wallet and beneficiary split transactions">
          <g className="dash-chart-grid">
            {[chartTop, zeroY, chartBottom].map((y) => <line key={y} x1="48" x2="805" y1={y} y2={y} />)}
            {months.map((_, i) => <line key={i} x1={58 + i * monthWidth} x2={58 + i * monthWidth} y1={chartTop} y2={chartBottom} className="dash-chart-vgrid" />)}
          </g>
          {[max, max / 2, 0, -max / 2, -max].map((value, i) => <text key={i} className="dash-chart-ylabel" x="5" y={chartTop + i * ((chartBottom - chartTop) / 4) + 4}>{value === 0 ? '₦0' : `₦${Math.round(value / 100000)}`}</text>)}
          <line className="dash-chart-zero" x1="48" x2="805" y1={zeroY} y2={zeroY} />
          {months.map((month, i) => {
            const x = 65 + i * monthWidth
            const barHeight = (value: number) => Math.max(2, value / max * usable)
            return <g key={month.key}>
              {walletsVisible && month.wallet > 0 && <rect className="dash-chart-wallet" x={x} y={zeroY - barHeight(month.wallet)} width="52" height={barHeight(month.wallet)} rx="15" />}
              {beneficiariesVisible && month.beneficiary > 0 && <rect className="dash-chart-beneficiary" x={x} y={zeroY} width="52" height={barHeight(month.beneficiary)} rx="15" />}
              <text className="dash-chart-month" x={x + 26} y="315" textAnchor="middle">{month.date.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' })}</text>
            </g>
          })}
          {months.every((m) => !m.wallet && !m.beneficiary) && <text className="dash-chart-empty" x="426" y="151" textAnchor="middle">No split transactions in this period</text>}
        </svg>
      </div>
    </section>
  )
}

function PartitionPanel({ data }: { data: Dashboard }) {
  const total = data.partition.baselineSalary ?? 0
  const walletPercent = total ? Math.max(0, Math.min(100, data.partition.toWallets / total * 100)) : 0
  const beneficiaryPercent = total ? Math.max(0, Math.min(100 - walletPercent, data.partition.toBeneficiaries / total * 100)) : 0
  const remainingPercent = Math.max(0, 100 - walletPercent - beneficiaryPercent)
  const walletDegrees = walletPercent * 3.6
  const beneficiaryDegrees = beneficiaryPercent * 3.6

  return (
    <section className="dash-panel dash-partition" aria-labelledby="partition-title">
      <div className="dash-panel-heading"><h2 id="partition-title">Salary Partition</h2><Link to="/split-rules">See rules <Arrow /></Link></div>
      <div className="dash-partition-card">
        {total ? <div className="dash-donut" role="img" aria-label={`${naira(data.partition.remaining)} salary remaining`} style={{ background: `conic-gradient(from -90deg, #31a8f5 0deg ${walletDegrees}deg, #141616 ${walletDegrees}deg ${walletDegrees + beneficiaryDegrees}deg, #e5e6e7 ${walletDegrees + beneficiaryDegrees}deg 360deg)` }}>
          <div className="dash-donut-hole"><span>Salary Remaining</span><strong>{naira(data.partition.remaining)}</strong><em>{remainingPercent.toFixed(0)}% Left</em></div>
        </div> : <Empty title="No salary set">Add your salary details to see your partition.</Empty>}
        <div className="dash-partition-totals">
          <Link to="/wallets" className="dash-partition-total wallet-total"><span><strong>{naira(data.partition.toWallets)}</strong><small>Wallets</small></span><Arrow /></Link>
          <Link to="/beneficiaries" className="dash-partition-total beneficiary-total"><span><strong>{naira(data.partition.toBeneficiaries)}</strong><small>Beneficiaries</small></span><Arrow /></Link>
        </div>
      </div>
    </section>
  )
}

function ActivityPanel({ transactions, loading, error, onRetry, total }: {
  transactions: Tx[]; loading: boolean; error: unknown; onRetry: () => void; total: number
}) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<ActivityFilter>('all')
  const [selected, setSelected] = useState<string[]>([])
  const filtered = useMemo(() => transactions.filter((tx) => {
    const matchesType = filter === 'all' || tx.destination.type === filter
    const term = search.trim().toLowerCase()
    const matchesSearch = !term || [tx.title, tx.destination.name, tx.category?.name, tx.status, tx.createdAt, String(tx.signedAmount)].some((part) => part?.toLowerCase().includes(term))
    return matchesType && matchesSearch
  }), [transactions, filter, search])
  const allSelected = filtered.length > 0 && filtered.every((tx) => selected.includes(tx.id))
  const toggleAll = () => setSelected(allSelected ? selected.filter((id) => !filtered.some((tx) => tx.id === id)) : Array.from(new Set([...selected, ...filtered.map((tx) => tx.id)])))
  const toggleOne = (id: string) => setSelected(selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id])

  return (
    <section className="dash-panel dash-activity" aria-labelledby="activity-title">
      <div className="dash-activity-heading"><h2 id="activity-title">Recent Activity &amp; Splits</h2><div className="dash-activity-tools">
        <label className="dash-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 5 5" /></svg><span className="sr-only">Search activity</span><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search" /></label>
        <div className="dash-filter" role="group" aria-label="Filter activity">{(['all', 'wallet', 'beneficiary'] as const).map((item) => <button key={item} type="button" className={filter === item ? 'active' : ''} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item === 'all' ? 'All Transactions' : item === 'wallet' ? 'Wallets' : 'Beneficiaries'}</button>)}</div>
      </div></div>
      <div className="dash-table-wrap">
        {loading ? <Spinner /> : error ? <ErrorBox error={error} onRetry={onRetry} /> : !filtered.length ? <Empty title="No activity found">Try another search or filter.</Empty> : <table className="dash-table"><thead><tr><th className="dash-check-cell"><input type="checkbox" aria-label="Select all visible activity" checked={allSelected} onChange={toggleAll} /></th><th>Destination / Rule</th><th>Category</th><th>Date</th><th>Status</th><th>Amount</th><th><span className="sr-only">Open transaction</span></th></tr></thead><tbody>{filtered.slice(0, 5).map((tx) => <tr key={tx.id}><td className="dash-check-cell"><input type="checkbox" aria-label={`Select ${tx.title}`} checked={selected.includes(tx.id)} onChange={() => toggleOne(tx.id)} /></td><td><span className="dash-tx-icon" aria-hidden="true"><svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="7" /><path d="M6 10h8M10 6l4 4-4 4" /></svg></span><span className="dash-tx-title">{tx.destination.name || tx.title}</span></td><td><span className="dash-category">{tx.category?.name ?? 'Transfer'}</span></td><td>{new Date(tx.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</td><td><span className="dash-status">{tx.status.replace(/_/g, ' ')}</span></td><td className={tx.signedAmount < 0 ? 'dash-amount negative' : 'dash-amount'}>{tx.signedAmount < 0 ? '−' : '+'}{naira(Math.abs(tx.signedAmount))}</td><td><Link className="dash-row-link" to="/transactions" aria-label={`View ${tx.title}`}><Arrow /></Link></td></tr>)}</tbody></table>}
      </div>
      <footer className="dash-activity-footer"><span>Showing {Math.min(5, filtered.length)} of {total} activity entries</span><Link to="/transactions">View Full Ledger <Arrow /></Link></footer>
    </section>
  )
}

function WalletsPanel({ wallets, loading, error, onRetry }: { wallets: Wallet[]; loading: boolean; error: unknown; onRetry: () => void }) {
  return <section className="dash-panel dash-wallets" aria-labelledby="wallets-title">
    <div className="dash-panel-heading"><h2 id="wallets-title">Wallets</h2><Link className="dash-wallets-link" to="/wallets" aria-label="View all wallets"><Arrow /></Link></div>
    {loading ? <Spinner /> : error ? <ErrorBox error={error} onRetry={onRetry} /> : !wallets.length ? <Empty title="No wallets yet">Create a wallet to start saving.</Empty> : <div className="dash-wallet-list">{wallets.slice(0, 4).map((wallet, index) => <Link className={`dash-wallet-card tone-${index % 3}`} key={wallet.id} to="/wallets"><span className="dash-wallet-icon"><WalletIcon category={wallet.category.name} /></span><span className="dash-wallet-name"><strong>{wallet.name}</strong><small>{wallet.category.name}</small></span><strong className="dash-wallet-balance">{naira(wallet.balance)}</strong></Link>)}</div>}
  </section>
}

export default function DashboardPage() {
  const q = useQuery({ queryKey: ['dashboard'], queryFn: () => api<Dashboard>('/dashboard/summary') })
  const tx = useQuery({ queryKey: ['transactions', 'recent'], queryFn: () => api<Page<Tx>>('/transactions?limit=100') })
  const wallets = useQuery({ queryKey: ['wallets'], queryFn: () => api<Wallet[]>('/wallets') })
  const notifications = useQuery({ queryKey: ['notifications', 'dashboard'], queryFn: () => api<Page<AppNotification> & { unreadCount: number }>('/notifications?page=1&limit=3') })
  const [editIncome, setEditIncome] = useState(false)
  const [accountDetailsOpen, setAccountDetailsOpen] = useState(false)
  const [setupOpen, setSetupOpen] = useState(false)
  const [balanceVisible, setBalanceVisible] = useState(true)
  const [notificationIndex, setNotificationIndex] = useState(0)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')
  const [range, setRange] = useState<Range>('30')

  if (q.isLoading) return <Spinner />
  if (q.isError || !q.data) return <ErrorBox error={q.error} onRetry={() => q.refetch()} />

  const data = q.data
  const cl = data.onboarding.setupChecklist
  const firstName = data.firstName
  const now = new Date()
  const greeting = now.getHours() < 12 ? 'Good Morning' : now.getHours() < 17 ? 'Good Afternoon' : 'Good Evening'
  const greetingDate = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const walletTotal = wallets.data?.reduce((sum, wallet) => sum + wallet.balance, 0) ?? 0
  const targetWallets = wallets.data?.filter((wallet) => wallet.targetAmount != null).length ?? 0
  const account = data.salaryAccount
  const dashboardNotifications = notifications.data?.data ?? []
  const activeNotification = dashboardNotifications[notificationIndex] ?? dashboardNotifications[0]
  const exportStatement = async () => {
    setExporting(true); setExportError('')
    try {
      const blob = await apiBlob('/transactions/export')
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url; anchor.download = 'paysplit-statement.csv'; anchor.click()
      URL.revokeObjectURL(url)
    } catch (error) { setExportError(error instanceof Error ? error.message : 'Export failed') }
    finally { setExporting(false) }
  }

  return <div className="dashboard-view">
    <section className="dashboard-intro">
      <div className="dashboard-hero">
        <div className="dashboard-greeting"><h1>{greeting}, {firstName}!</h1><p>{greetingDate}</p></div>
        <article className="dashboard-notification">
          <header><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" /></svg>Notification</span><Link to="/notifications">View <Arrow /></Link></header>
          {notifications.isLoading ? <p>Loading your latest update…</p> : activeNotification ? <p><strong>{activeNotification.title}</strong> {activeNotification.body}</p> : <p>You’re all caught up. Your latest account updates will appear here.</p>}
          {dashboardNotifications.length > 1 && <span className="dashboard-notification-dots" aria-label="Choose notification">{dashboardNotifications.map((notification, index) => <button key={notification.id} type="button" className={index === notificationIndex ? 'active' : ''} aria-label={`Show notification ${index + 1}`} aria-pressed={index === notificationIndex} onClick={() => setNotificationIndex(index)} />)}</span>}
        </article>
        <div className="dashboard-hero-actions">
          <button className="dashboard-export" type="button" disabled={exporting} onClick={exportStatement}>{exporting ? 'Exporting…' : 'Export'}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3m0 0L8 7m4-4 4 4M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></svg></button>
          <Link className="dashboard-create-wallet" to="/wallets"><span aria-hidden="true">＋</span> Create Wallet</Link>
        </div>
      </div>
      {exportError && <div className="dashboard-export-error" role="alert">{exportError}</div>}
      <div className="dashboard-summary">
        <section className="dashboard-balance-summary">
          <span>Salary Account Balance</span>
          <div className="dashboard-balance-line"><strong>{balanceVisible ? naira(account.balance) : '••••••••'}</strong><button type="button" aria-label={balanceVisible ? 'Hide salary account balance' : 'Show salary account balance'} onClick={() => setBalanceVisible(!balanceVisible)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></svg></button></div>
          <div className="dashboard-balance-detail"><span>{account.maskedAccountNumber || 'Salary account details'}</span><button type="button" onClick={() => setAccountDetailsOpen(true)}>View Account Details</button></div>
          {account.status === 'not_issued' && <button type="button" className="dashboard-issue-account" onClick={() => setSetupOpen(true)}>Complete onboarding to get your account</button>}
        </section>
        <Link className="dashboard-stat-card" to="/split-rules"><span>Split Allocation <Arrow /></span><strong>{naira(data.splitAllocation.amount)}</strong><small>{data.splitAllocation.activeRules} Split running <em>↑ {data.splitAllocation.percentOfSalary}% of Salary</em></small></Link>
        <Link className="dashboard-stat-card" to="/wallets"><span>Total in Wallets <Arrow /></span><strong>{naira(walletTotal)}</strong><small>{data.wallets.activeCount} Active wallets <em>{targetWallets} Target wallets</em></small></Link>
        <Link className="dashboard-stat-card" to="/split-rules"><span>Expected Next Split Run <Arrow /></span><strong>{data.nextSplitRun.date ? new Date(data.nextSplitRun.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Not scheduled'}</strong><small>Fund Status: <em className="dashboard-fund-status">{data.nextSplitRun.fundStatus.replace(/_/g, ' ')}</em></small></Link>
      </div>
    </section>

    {!cl.completed && <section className="dashboard-onboarding-banner"><span className="dashboard-onboarding-icon" aria-hidden="true">✓</span><div><strong>Complete Onboarding</strong><p>Verify your account to unlock splitting and get a dedicated account number.</p></div><button type="button" onClick={() => setSetupOpen(true)}>Complete Onboarding <Arrow /></button></section>}

    <div className="dashboard-panels">
      <CashFlowPanel baseline={data.partition.baselineSalary} transactions={tx.data?.data ?? []} range={range} onRangeChange={setRange} />
      <PartitionPanel data={data} />
      <ActivityPanel transactions={tx.data?.data ?? []} loading={tx.isLoading} error={tx.error} onRetry={() => tx.refetch()} total={tx.data?.pagination.total ?? 0} />
      <WalletsPanel wallets={wallets.data ?? []} loading={wallets.isLoading} error={wallets.error} onRetry={() => wallets.refetch()} />
    </div>

    {import.meta.env.DEV && <SandboxTools />}
    <Modal open={editIncome} title="Salary income" onClose={() => setEditIncome(false)}><IncomeForm income={data.income} onDone={() => setEditIncome(false)} /></Modal>
    <Modal open={accountDetailsOpen} title="Salary account details" onClose={() => setAccountDetailsOpen(false)}>
      <dl className="dl"><div><dt>Account Number</dt><dd>{account.accountNumber ?? account.maskedAccountNumber ?? 'Not issued'}</dd></div><div><dt>Account Name</dt><dd>{account.accountName || firstName}</dd></div><div><dt>Bank Name</dt><dd>{account.bankName || 'Not issued'}</dd></div><div><dt>Balance</dt><dd>{naira(account.balance)}</dd></div></dl>
      {data.income && <p className="dashboard-income-summary"><strong>{data.income.employerName}</strong><span>{naira(data.income.monthlyAmount)} monthly · payday on day {data.income.paydayDay}</span><button type="button" className="btn small ghost" onClick={() => { setAccountDetailsOpen(false); setEditIncome(true) }}>Edit salary details</button></p>}
      {!data.income && <button type="button" className="btn small" onClick={() => { setAccountDetailsOpen(false); setEditIncome(true) }}>Set up salary</button>}
    </Modal>
    {setupOpen && <div className="dashboard-setup-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setSetupOpen(false) }}><aside className="dashboard-setup-drawer" role="dialog" aria-modal="true" aria-labelledby="setup-title">
      <header><h2 id="setup-title">Complete Onboarding</h2><button type="button" aria-label="Close onboarding panel" onClick={() => setSetupOpen(false)}>×</button></header>
      <div className="dashboard-setup-progress"><div><strong>Complete your account setup</strong><span>{data.onboarding.progress.percent}%</span></div><p>Verify your account to upgrade to a Tier 2 account and unlock splitting.</p><progress value={data.onboarding.progress.percent} max="100" aria-label="Onboarding completion" /></div>
      <div className="dashboard-setup-steps">
        <article><span className={data.onboarding.emailVerified ? 'done' : ''}>{data.onboarding.emailVerified ? '✓' : '1'}</span><div><strong>Signup Account</strong><small>Create your PaySplit account</small></div>{data.onboarding.emailVerified && <em>Done</em>}</article>
        <article><span className={data.onboarding.progress.kycCompleted ? 'done' : ''}>{data.onboarding.progress.kycCompleted ? '✓' : '2'}</span><div><strong>Complete KYC</strong><small>Verify with a government-issued ID</small></div>{!data.onboarding.progress.kycCompleted && <Link to="/kyc" onClick={() => setSetupOpen(false)}>Start</Link>}</article>
        <article><span className={cl.salaryDateSet ? 'done' : ''}>{cl.salaryDateSet ? '✓' : '3'}</span><div><strong>Setup Checklist</strong><small>Add salary source and set up your first rule.</small></div>{!cl.salaryDateSet && <button type="button" onClick={() => { setSetupOpen(false); setEditIncome(true) }}>Start</button>}</article>
        <article><span className={cl.hasWallet ? 'done' : ''}>{cl.hasWallet ? '✓' : '4'}</span><div><strong>Create a wallet</strong><small>Save a portion of your salary.</small></div>{!cl.hasWallet && <Link to="/wallets" onClick={() => setSetupOpen(false)}>Start</Link>}</article>
      </div>
    </aside></div>}
  </div>
}
