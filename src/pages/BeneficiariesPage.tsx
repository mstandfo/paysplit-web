import { useDeferredValue, useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { api } from '../api/client'
import type { Beneficiary, Category, Page } from '../api/types'
import { Card, Empty, ErrorBox, SelectField, Spinner } from '../components/common'
import { Modal, Pager, StatusBadge } from '../components/more'
import { Button, Field, FormError } from '../components/ui'
import { qs } from '../lib/format'

const s = (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? String(v) : '')
const nested = (v: unknown) => s((v as { name?: unknown } | null | undefined)?.name)
const bName = (b: Beneficiary) => s(b.accountName) || s(b.name) || s(b.beneficiaryName) || 'Beneficiary'
const bBank = (b: Beneficiary) => s(b.bankName) || nested(b.bank)
const bAcct = (b: Beneficiary) => s(b.maskedAccountNumber) || s(b.accountNumber)

const addSchema = z.object({
  bankCode: z.string().min(1, 'Choose a bank'),
  accountNumber: z.string().regex(/^\d{10}$/, 'Enter the 10-digit account number'),
  categoryId: z.string().min(1, 'Choose a category'),
  narration: z.string().max(100, 'Keep it under 100 characters'),
})
type AddV = z.infer<typeof addSchema>

function AddForm({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient()
  const [err, setErr] = useState('')
  const [resolved, setResolved] = useState('')
  const [resolveErr, setResolveErr] = useState('')
  const banks = useQuery({ queryKey: ['banks'], queryFn: () => api<{ code: string; name: string }[]>('/banks'), staleTime: Infinity })
  const cats = useQuery({ queryKey: ['categories'], queryFn: () => api<Category[]>('/categories'), staleTime: Infinity })
  const { register, handleSubmit, watch, formState: { errors } } = useForm<AddV>({
    resolver: zodResolver(addSchema), defaultValues: { bankCode: '', accountNumber: '', categoryId: '', narration: '' },
  })
  const bankCode = watch('bankCode')
  const acct = watch('accountNumber')

  useEffect(() => {
    setResolved(''); setResolveErr('')
    if (!bankCode || !/^\d{10}$/.test(acct)) return
    let cancelled = false
    api<Record<string, unknown>>('/beneficiaries/resolve', { method: 'POST', body: { bankCode, accountNumber: acct } })
      .then((r) => { if (!cancelled) setResolved(s(r.accountName) || s(r.name) || 'Account found') })
      .catch((e: Error) => { if (!cancelled) setResolveErr(e.message) })
    return () => { cancelled = true }
  }, [bankCode, acct])

  const m = useMutation({
    mutationFn: (v: AddV) => api('/beneficiaries', { method: 'POST', body: { ...v, narration: v.narration || undefined } }),
    onSuccess: () => { qc.invalidateQueries(); onDone() },
    onError: (e: Error) => setErr(e.message),
  })
  if (banks.isLoading || cats.isLoading) return <Spinner />
  if (banks.isError || cats.isError) return <ErrorBox error={banks.error ?? cats.error} onRetry={() => { banks.refetch(); cats.refetch() }} />
  return (
    <form noValidate onSubmit={handleSubmit((v) => { setErr(''); m.mutate(v) })}>
      <SelectField label="Bank" error={errors.bankCode?.message} {...register('bankCode')}>
        <option value="">Select a bank…</option>
        {banks.data?.map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}
      </SelectField>
      <Field label="Account number" inputMode="numeric" maxLength={10} error={errors.accountNumber?.message} {...register('accountNumber')} />
      {resolved && <p role="status" className="pos" style={{ margin: '-8px 0 16px', fontWeight: 600 }}>{resolved}</p>}
      {resolveErr && <p role="alert" className="error" style={{ margin: '-8px 0 16px' }}>{resolveErr}</p>}
      <SelectField label="Category" error={errors.categoryId?.message} {...register('categoryId')}>
        <option value="">Select…</option>
        {cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </SelectField>
      <Field label="Narration (optional)" error={errors.narration?.message} {...register('narration')} />
      <FormError msg={err} />
      <Button type="submit" loading={m.isPending}>Add beneficiary</Button>
    </form>
  )
}

function EditForm({ b, onDone }: { b: Beneficiary; onDone: () => void }) {
  const qc = useQueryClient()
  const [err, setErr] = useState('')
  const [categoryId, setCategoryId] = useState((b.category as { id?: string } | null | undefined)?.id ?? '')
  const [narration, setNarration] = useState(s(b.narration))
  const cats = useQuery({ queryKey: ['categories'], queryFn: () => api<Category[]>('/categories'), staleTime: Infinity })
  const m = useMutation({
    mutationFn: () => api(`/beneficiaries/${b.id}`, { method: 'PATCH', body: { categoryId: categoryId || undefined, narration: narration || null } }),
    onSuccess: () => { qc.invalidateQueries(); onDone() },
    onError: (e: Error) => setErr(e.message),
  })
  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); setErr(''); m.mutate() }}>
      <p className="muted">{bName(b)} · {bBank(b)} {bAcct(b)}</p>
      <SelectField label="Category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
        <option value="">Select…</option>
        {cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </SelectField>
      <Field label="Narration" value={narration} onChange={(e) => setNarration(e.target.value)} />
      <FormError msg={err} />
      <Button type="submit" loading={m.isPending}>Save changes</Button>
    </form>
  )
}

export default function BeneficiariesPage() {
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const deferred = useDeferredValue(search)
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<Beneficiary | null>(null)
  const [err, setErr] = useState('')
  const q = useQuery({
    queryKey: ['beneficiaries', page, deferred, status],
    queryFn: () => api<Page<Beneficiary>>('/beneficiaries?' + qs({ page, limit: 10, search: deferred, status })),
    placeholderData: keepPreviousData,
  })
  const toggle = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => api(`/beneficiaries/${id}`, { method: 'PATCH', body: { status } }),
    onSuccess: () => qc.invalidateQueries(), onError: (e: Error) => setErr(e.message),
  })
  const del = useMutation({
    mutationFn: (id: string) => api(`/beneficiaries/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries(), onError: (e: Error) => setErr(e.message),
  })

  return (
    <>
      <div className="head">
        <h1>Beneficiaries</h1>
        <button type="button" className="btn small" onClick={() => setAdding(true)}>Add beneficiary</button>
      </div>
      {err && <div className="errbox" role="alert" style={{ marginBottom: 16 }}>{err}</div>}
      <Card className="mb">
        <div className="filters">
          <div className="field"><label htmlFor="b-search">Search</label>
            <input id="b-search" type="search" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} placeholder="Name or account" /></div>
          <div className="field"><label htmlFor="b-status">Status</label>
            <select id="b-status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }}>
              <option value="">All</option><option value="active">Active</option><option value="paused">Paused</option>
            </select></div>
        </div>
      </Card>
      <Card>
        {q.isLoading ? <Spinner /> : q.isError ? <ErrorBox error={q.error} onRetry={() => q.refetch()} /> :
          !q.data?.data.length ? <Empty title="No beneficiaries yet">Add the people you send money to every month.</Empty> : (
            <>
              <ul className="list">
                {q.data.data.map((b) => (
                  <li key={b.id} style={{ alignItems: 'flex-start' }}>
                    <div>
                      <strong>{bName(b)}</strong>
                      <div className="muted">{bBank(b)} {bAcct(b)}</div>
                      {nested(b.category) && <span className="badge">{nested(b.category)}</span>}
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      {b.status && <StatusBadge status={b.status} />}
                      <div className="actions" style={{ justifyContent: 'flex-end' }}>
                        <button type="button" className="btn small ghost" onClick={() => setEditing(b)}>Edit</button>
                        <button type="button" className="btn small ghost" onClick={() => { setErr(''); toggle.mutate({ id: b.id, status: b.status === 'paused' ? 'active' : 'paused' }) }}>
                          {b.status === 'paused' ? 'Resume' : 'Pause'}
                        </button>
                        <button type="button" className="btn small danger" onClick={() => { if (confirm(`Remove ${bName(b)}?`)) { setErr(''); del.mutate(b.id) } }}>Remove</button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              <Pager page={q.data.pagination.page} pages={q.data.pagination.pages} onPage={setPage} />
            </>
          )}
      </Card>
      <Modal open={adding} title="Add beneficiary" onClose={() => setAdding(false)}><AddForm onDone={() => setAdding(false)} /></Modal>
      <Modal open={editing !== null} title="Edit beneficiary" onClose={() => setEditing(null)}>
        {editing && <EditForm b={editing} onDone={() => setEditing(null)} />}
      </Modal>
    </>
  )
}
