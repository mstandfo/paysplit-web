import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import type { Dashboard, Page, Tx } from '../api/types'
import { Card, Empty, ErrorBox, Spinner } from '../components/common'
import { IncomeForm } from '../components/IncomeForm'
import { dateTime, naira, toKobo } from '../lib/format'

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
    <Card title="Sandbox tools (dev only)">
      <div className="field">
        <label htmlFor="sim-amt">Fake salary amount (₦)</label>
        <input id="sim-amt" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" className="btn small" disabled={credit.isPending} onClick={() => { setMsg(''); credit.mutate() }}>Simulate salary credit</button>
        <button type="button" className="btn small" disabled={run.isPending} onClick={() => { setMsg(''); run.mutate() }}>Run split now</button>
      </div>
      {msg && <p role="status" className="muted" style={{ marginTop: 10 }}>{msg}</p>}
    </Card>
  )
}

export default function DashboardPage() {
  const q = useQuery({ queryKey: ['dashboard'], queryFn: () => api<Dashboard>('/dashboard/summary') })
  const tx = useQuery({ queryKey: ['transactions', 'recent'], queryFn: () => api<Page<Tx>>('/transactions?limit=5') })
  const [editIncome, setEditIncome] = useState(false)

  if (q.isLoading) return <Spinner />
  if (q.isError || !q.data) return <ErrorBox error={q.error} onRetry={() => q.refetch()} />

  const d = q.data
  const base = d.partition.baselineSalary
  const pct = (n: number) => (base ? Math.min(100, (n / base) * 100) : 0)
  const cl = d.onboarding.setupChecklist
  const kycTone = d.onboarding.kycStatus === 'approved' ? 'ok' : /reject|fail/.test(d.onboarding.kycStatus) ? 'bad' : 'warn'
  const sa = d.salaryAccount

  return (
    <>
      <h1>Hello, {d.firstName}</h1>
      <div className="grid">
        <Card title="Salary account balance">
          <p className="big">{naira(sa.balance)}</p>
          <p className="muted">
            {sa.status === 'not_issued' ? 'Your salary account has not been issued yet.' : `${sa.bankName ?? ''} ${sa.maskedAccountNumber ?? ''}`}
          </p>
        </Card>
        <Card title="Next scheduled split">
          <p className="big">{d.nextSplitRun.date ? dateTime(d.nextSplitRun.date) : 'Not scheduled'}</p>
          <p className="muted">Funds: {d.nextSplitRun.fundStatus.replace(/_/g, ' ')}</p>
        </Card>
        <Card title="Verification status">
          <p><span className={`badge ${kycTone}`}>{d.onboarding.kycStatus.replace(/_/g, ' ')}</span></p>
          <p className="muted">{d.splitAllocation.activeRules} active split rule(s)</p>
        </Card>
      </div>

      <Card title="How your salary is split" className="mb">
        {base ? (
          <>
            <div className="bar" role="img" aria-label={`${naira(d.partition.toWallets)} to wallets, ${naira(d.partition.toBeneficiaries)} to beneficiaries, ${naira(d.partition.remaining)} remaining`}>
              <span style={{ width: `${pct(d.partition.toWallets)}%`, background: 'var(--green-accent)' }} />
              <span style={{ width: `${pct(d.partition.toBeneficiaries)}%`, background: 'var(--blue-500)' }} />
            </div>
            <ul className="list">
              <li><span>To wallets</span><strong>{naira(d.partition.toWallets)}</strong></li>
              <li><span>To beneficiaries</span><strong>{naira(d.partition.toBeneficiaries)}</strong></li>
              <li><span>Remaining ({d.partition.remainingPercent}%)</span><strong>{naira(d.partition.remaining)}</strong></li>
            </ul>
          </>
        ) : <Empty title="No salary set yet">Add your salary details below to see how it will be split.</Empty>}
      </Card>

      {(!d.income || editIncome) ? (
        <Card title="Salary income" className="mb"><IncomeForm income={d.income} onDone={() => setEditIncome(false)} /></Card>
      ) : (
        <Card title="Salary income" className="mb">
          <p><strong>{d.income.employerName}</strong> · {naira(d.income.monthlyAmount)} · payday on day {d.income.paydayDay}</p>
          <button type="button" className="btn small" onClick={() => setEditIncome(true)}>Edit</button>
        </Card>
      )}

      {!cl.completed && (
        <Card title={`Finish setting up (${d.onboarding.progress.percent}%)`} className="mb">
          <progress value={d.onboarding.progress.percent} max={100} aria-label="Setup progress" style={{ width: '100%' }} />
          <ul className="list">
            <li><span>Salary & payday</span>{cl.salaryDateSet ? <span className="badge ok">Done</span> : <button type="button" className="btn small" onClick={() => setEditIncome(true)}>Set up</button>}</li>
            <li><span>Create a wallet</span>{cl.hasWallet ? <span className="badge ok">Done</span> : <Link to="/wallets">Go</Link>}</li>
            <li><span>Add a beneficiary</span>{cl.hasBeneficiary ? <span className="badge ok">Done</span> : <Link to="/beneficiaries">Go</Link>}</li>
            <li><span>Create a split rule</span>{cl.hasSplitRule ? <span className="badge ok">Done</span> : <Link to="/split-rules">Go</Link>}</li>
          </ul>
        </Card>
      )}

      <Card title="Recent activity" className="mb">
        {tx.isLoading ? <Spinner /> : tx.isError ? <ErrorBox error={tx.error} onRetry={() => tx.refetch()} /> :
          !tx.data?.data.length ? <Empty title="No activity yet">Transactions will show up here.</Empty> : (
            <ul className="list">
              {tx.data.data.map((t) => (
                <li key={t.id}>
                  <span>{String(t.title ?? 'Transaction')}</span>
                  <strong>{typeof t.signedAmount === 'number' ? naira(t.signedAmount) : ''}</strong>
                </li>
              ))}
            </ul>
          )}
      </Card>
      <SandboxTools />
    </>
  )
}
