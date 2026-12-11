import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import type { Dashboard, Page, Tx, Wallet } from '../api/types'
import { Card, Empty, ErrorBox, Spinner } from '../components/common'
import { IncomeForm } from '../components/IncomeForm'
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
  const [editIncome, setEditIncome] = useState(false)
  const [range, setRange] = useState<Range>('30')

  if (q.isLoading) return <Spinner />
  if (q.isError || !q.data) return <ErrorBox error={q.error} onRetry={() => q.refetch()} />

  const data = q.data
  const cl = data.onboarding.setupChecklist

  return <div className="dashboard-view">
    <div className="dashboard-panels">
      <CashFlowPanel baseline={data.partition.baselineSalary} transactions={tx.data?.data ?? []} range={range} onRangeChange={setRange} />
      <PartitionPanel data={data} />
      <ActivityPanel transactions={tx.data?.data ?? []} loading={tx.isLoading} error={tx.error} onRetry={() => tx.refetch()} total={tx.data?.pagination.total ?? 0} />
      <WalletsPanel wallets={wallets.data ?? []} loading={wallets.isLoading} error={wallets.error} onRetry={() => wallets.refetch()} />
    </div>

    {(!data.income || editIncome) ? <Card title="Salary income" className="mb"><IncomeForm income={data.income} onDone={() => setEditIncome(false)} /></Card> : <Card title="Salary income" className="mb"><p><strong>{data.income.employerName}</strong> · {naira(data.income.monthlyAmount)} · payday on day {data.income.paydayDay}</p><button type="button" className="btn small" onClick={() => setEditIncome(true)}>Edit</button></Card>}
    {!cl.completed && <Card title={`Finish setting up (${data.onboarding.progress.percent}%)`} className="mb"><progress value={data.onboarding.progress.percent} max={100} aria-label="Setup progress" style={{ width: '100%' }} /><ul className="list"><li><span>Salary &amp; payday</span>{cl.salaryDateSet ? <span className="badge ok">Done</span> : <button type="button" className="btn small" onClick={() => setEditIncome(true)}>Set up</button>}</li><li><span>Create a wallet</span>{cl.hasWallet ? <span className="badge ok">Done</span> : <Link to="/wallets">Go</Link>}</li><li><span>Add a beneficiary</span>{cl.hasBeneficiary ? <span className="badge ok">Done</span> : <Link to="/beneficiaries">Go</Link>}</li><li><span>Create a split rule</span>{cl.hasSplitRule ? <span className="badge ok">Done</span> : <Link to="/split-rules">Go</Link>}</li></ul></Card>}
    <SandboxTools />
  </div>
}
