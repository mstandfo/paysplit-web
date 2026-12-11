import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import type { Beneficiary, Page, Rule, RuleSummary, Wallet } from '../api/types'
import { Card, Empty, ErrorBox, SelectField, Spinner } from '../components/common'
import { Modal, StatusBadge } from '../components/more'
import { Button, Field, FormError } from '../components/ui'
import { naira, toKobo } from '../lib/format'

const schema = z.object({
  name: z.string().min(1, 'Enter a rule name'),
  destinationType: z.enum(['wallet', 'beneficiary']),
  destinationId: z.string().min(1, 'Choose a destination'),
  method: z.enum(['fixed', 'percentage']),
  value: z.string().refine((v) => Number(v) > 0, 'Enter a number greater than 0'),
  priority: z.string().refine((v) => Number.isInteger(Number(v)) && Number(v) >= 1, 'Enter a whole number, 1 or more'),
})
type V = z.infer<typeof schema>
const benName = (b: Beneficiary) => String(b.accountName ?? b.name ?? b.id)

function RuleForm({ rule, rules, summary, wallets, bens, onDone }: {
  rule: Rule | null; rules: Rule[]; summary: RuleSummary; wallets: Wallet[]; bens: Beneficiary[]; onDone: () => void
}) {
  const qc = useQueryClient()
  const [err, setErr] = useState('')
  const { register, handleSubmit, watch, setValue, setError, formState: { errors } } = useForm<V>({
    resolver: zodResolver(schema),
    defaultValues: rule
      ? { name: rule.name, destinationType: rule.destinationType, destinationId: rule.destination.id, method: rule.method, value: String(rule.method === 'fixed' ? rule.value / 100 : rule.value), priority: String(rule.priority) }
      : { name: '', destinationType: 'wallet', destinationId: '', method: 'fixed', value: '', priority: String(rules.length + 1) },
  })
  const type = watch('destinationType')
  const method = watch('method')
  const m = useMutation({
    mutationFn: (body: object) => api(rule ? `/split-rules/${rule.id}` : '/split-rules', { method: rule ? 'PATCH' : 'POST', body }),
    onSuccess: () => { qc.invalidateQueries(); onDone() },
    onError: (e: Error) => setErr(e.message),
  })
  const submit = (v: V) => {
    setErr('')
    const base = summary.baselineSalary
    if (!base) { setErr('Set your monthly salary on the dashboard first.'); return }
    const val = Number(v.value)
    if (v.method === 'percentage' && val > 100) { setError('value', { message: 'Percentage cannot be more than 100' }); return }
    const planned = v.method === 'fixed' ? toKobo(val) : Math.round((base * val) / 100)
    const others = rules.filter((r) => r.status === 'active' && r.id !== rule?.id).reduce((s, r) => s + r.plannedAmount, 0)
    if (others + planned > base) {
      setError('value', { message: `This would over-allocate your salary by ${naira(others + planned - base)}. You have ${naira(Math.max(0, base - others))} left.` })
      return
    }
    m.mutate({
      name: v.name, priority: Number(v.priority), destinationType: v.destinationType,
      ...(v.destinationType === 'wallet' ? { walletId: v.destinationId } : { beneficiaryId: v.destinationId }),
      method: v.method, value: v.method === 'fixed' ? toKobo(val) : val,
    })
  }
  return (
    <form noValidate onSubmit={handleSubmit(submit)}>
      <Field label="Rule name" error={errors.name?.message} {...register('name')} />
      <SelectField label="Send to" {...register('destinationType', { onChange: () => setValue('destinationId', '') })}>
        <option value="wallet">A wallet (savings)</option><option value="beneficiary">A beneficiary (transfer)</option>
      </SelectField>
      <SelectField label="Destination" error={errors.destinationId?.message} {...register('destinationId')}>
        <option value="">Select…</option>
        {type === 'wallet' ? wallets.map((w) => <option key={w.id} value={w.id}>{w.name}</option>) : bens.map((b) => <option key={b.id} value={b.id}>{benName(b)}</option>)}
      </SelectField>
      <SelectField label="Method" {...register('method')}>
        <option value="fixed">Fixed amount (₦)</option><option value="percentage">Percentage of salary (%)</option>
      </SelectField>
      <Field label={method === 'fixed' ? 'Amount (₦)' : 'Percentage (%)'} inputMode="decimal" error={errors.value?.message} {...register('value')} />
      <Field label="Priority (1 runs first)" inputMode="numeric" error={errors.priority?.message} {...register('priority')} />
      <FormError msg={err} />
      <Button type="submit" loading={m.isPending}>{rule ? 'Save changes' : 'Add rule'}</Button>
    </form>
  )
}

export default function SplitRulesPage() {
  const qc = useQueryClient()
  const summary = useQuery({ queryKey: ['rule-summary'], queryFn: () => api<RuleSummary>('/split-rules/summary') })
  const rules = useQuery({ queryKey: ['rules'], queryFn: () => api<Page<Rule>>('/split-rules?limit=100') })
  const wallets = useQuery({ queryKey: ['wallets'], queryFn: () => api<Wallet[]>('/wallets') })
  const bens = useQuery({ queryKey: ['beneficiaries', 'all'], queryFn: () => api<Page<Beneficiary>>('/beneficiaries?limit=100') })
  const [editing, setEditing] = useState<Rule | 'new' | null>(null)
  const [err, setErr] = useState('')
  const patch = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => api(`/split-rules/${id}`, { method: 'PATCH', body: { status } }),
    onSuccess: () => qc.invalidateQueries(), onError: (e: Error) => setErr(e.message),
  })
  const del = useMutation({
    mutationFn: (id: string) => api(`/split-rules/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries(), onError: (e: Error) => setErr(e.message),
  })

  if (summary.isLoading || rules.isLoading || wallets.isLoading || bens.isLoading) return <Spinner />
  const failed = summary.error ?? rules.error ?? wallets.error ?? bens.error
  if (failed || !summary.data || !rules.data || !wallets.data || !bens.data)
    return <ErrorBox error={failed} onRetry={() => { summary.refetch(); rules.refetch(); wallets.refetch(); bens.refetch() }} />

  const s = summary.data
  const list = rules.data.data
  return (
    <>
      <div className="head">
        <h1>Split rules</h1>
        <button type="button" className="btn small" onClick={() => setEditing('new')}>Add rule</button>
      </div>
      {err && <div className="errbox" role="alert" style={{ marginBottom: 16 }}>{err}</div>}

      <Card title="Salary allocation" className="mb">
        {!s.baselineSalary ? <Empty title="No salary set">Set your monthly salary on the dashboard to build rules.</Empty> : (
          <>
            <div className="bar" role="img" aria-label={`${s.allocatedPercent}% of your salary is allocated`}>
              {s.segments.map((g) => <span key={g.ruleId} title={g.name} style={{ width: `${g.percent}%`, background: g.color }} />)}
            </div>
            <p className="muted">
              Allocated {naira(s.totalAllocated)} ({s.allocatedPercent}%) of {naira(s.baselineSalary)} · Remaining {naira(s.remainder)} ({s.remainderPercent}%)
            </p>
            {s.overAllocated && <p className="error" role="alert">Your active rules allocate more than your salary. Reduce or pause a rule.</p>}
          </>
        )}
      </Card>

      <Card className="mb">
        {!list.length ? <Empty title="No split rules yet">Create a rule to start splitting your salary automatically.</Empty> : (
          <div className="tbl-wrap">
            <table className="tbl">
              <caption className="sr-only">Your split rules</caption>
              <thead><tr><th>#</th><th>Name</th><th>Destination</th><th>Rule</th><th>Per month</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.id}>
                    <td>{r.priority}</td><td>{r.name}</td><td>{r.destination.label}</td>
                    <td>{r.method === 'percentage' ? `${r.value}%` : r.displayValue}</td>
                    <td>{naira(r.plannedAmount)}</td><td><StatusBadge status={r.status} /></td>
                    <td>
                      <div className="actions">
                        <button type="button" className="btn small ghost" onClick={() => setEditing(r)}>Edit</button>
                        <button type="button" className="btn small ghost" onClick={() => { setErr(''); patch.mutate({ id: r.id, status: r.status === 'active' ? 'paused' : 'active' }) }}>
                          {r.status === 'active' ? 'Pause' : 'Resume'}
                        </button>
                        <button type="button" className="btn small danger" onClick={() => { if (confirm(`Delete rule "${r.name}"?`)) { setErr(''); del.mutate(r.id) } }}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={editing !== null} title={editing === 'new' ? 'Add split rule' : 'Edit split rule'} onClose={() => setEditing(null)}>
        <RuleForm rule={editing === 'new' ? null : editing} rules={list} summary={s} wallets={wallets.data} bens={bens.data.data} onDone={() => setEditing(null)} />
      </Modal>
    </>
  )
}
