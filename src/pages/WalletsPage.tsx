import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { api } from '../api/client'
import type { Category, Page, Tx, Wallet } from '../api/types'
import { Card, Empty, ErrorBox, SelectField, Spinner } from '../components/common'
import { Modal, Pager } from '../components/more'
import { TxList } from '../components/TxList'
import { Button, Field, FormError } from '../components/ui'
import { naira, toKobo } from '../lib/format'

const schema = z.object({
  name: z.string().min(1, 'Enter a wallet name'),
  categoryId: z.string().min(1, 'Choose a category'),
  accentColor: z.string().min(1, 'Choose a colour'),
  targetAmount: z.string().refine((v) => v === '' || Number(v) > 0, 'Enter a valid amount or leave empty'),
})
type V = z.infer<typeof schema>

function walletTone(category: string) {
  const name = category.toLowerCase()
  if (/emergency|buffer|health/.test(name)) return 'blue'
  if (/vacation|travel|trip/.test(name)) return 'dark'
  return 'light'
}

function WalletIcon({ category }: { category: string }) {
  const name = category.toLowerCase()
  if (/vacation|travel|trip/.test(name)) return (
    <svg viewBox="0 0 32 32" aria-hidden="true"><path d="m16 3 3 2v8l7 4v3l-7-2v7l3 2v2l-6-1-6 1v-2l3-2v-7l-7 2v-3l7-4V5l3-2Z" /></svg>
  )
  if (/emergency|buffer|health/.test(name)) return (
    <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 17h5l3-7 5 13 3-7h6" /><rect x="3" y="4" width="26" height="24" rx="6" /></svg>
  )
  if (/investment|wealth/.test(name)) return (
    <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 11V8a7 7 0 0 1 14 0v3M5 12h22l2 15H3l2-15Z" /><path d="m16 12 4 4-4 4-4-4 4-4Z" /></svg>
  )
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true"><rect x="4" y="7" width="24" height="19" rx="4" /><path d="M4 12h24M20 18h4" /></svg>
  )
}

function WalletForm({ wallet, onDone }: { wallet: Wallet | null; onDone: () => void }) {
  const qc = useQueryClient()
  const [err, setErr] = useState('')
  const cats = useQuery({ queryKey: ['categories'], queryFn: () => api<Category[]>('/categories'), staleTime: Infinity })
  const colors = useQuery({ queryKey: ['colors'], queryFn: () => api<{ key: string; hex: string }[]>('/wallets/accent-colors'), staleTime: Infinity })
  const { register, handleSubmit, formState: { errors } } = useForm<V>({
    resolver: zodResolver(schema),
    defaultValues: { name: wallet?.name ?? '', categoryId: wallet?.category.id ?? '', accentColor: wallet?.accentColor ?? 'green', targetAmount: wallet?.targetAmount ? String(wallet.targetAmount / 100) : '' },
  })
  const m = useMutation({
    mutationFn: (v: V) => api(wallet ? `/wallets/${wallet.id}` : '/wallets', {
      method: wallet ? 'PATCH' : 'POST',
      body: { name: v.name, categoryId: v.categoryId, accentColor: v.accentColor, targetAmount: v.targetAmount === '' ? null : toKobo(v.targetAmount) },
    }),
    onSuccess: () => { qc.invalidateQueries(); onDone() },
    onError: (e: Error) => setErr(e.message),
  })
  if (cats.isLoading || colors.isLoading) return <Spinner />
  if (cats.isError || colors.isError) return <ErrorBox error={cats.error ?? colors.error} onRetry={() => { cats.refetch(); colors.refetch() }} />
  return (
    <form noValidate onSubmit={handleSubmit((v) => { setErr(''); m.mutate(v) })}>
      <Field label="Wallet name" error={errors.name?.message} {...register('name')} />
      <SelectField label="Category" error={errors.categoryId?.message} {...register('categoryId')}>
        <option value="">Select…</option>
        {cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </SelectField>
      <fieldset className="swatches">
        <legend>Colour</legend>
        {colors.data?.map((c) => (
          <label key={c.key} className="swatch">
            <input type="radio" value={c.key} {...register('accentColor')} />
            <span style={{ background: c.hex }} aria-hidden="true" /> <span className="sr-only">{c.key}</span>
          </label>
        ))}
      </fieldset>
      <Field label="Target amount (₦, optional)" inputMode="decimal" error={errors.targetAmount?.message} {...register('targetAmount')} />
      <FormError msg={err} />
      <Button type="submit" loading={m.isPending}>{wallet ? 'Save changes' : 'Create wallet'}</Button>
    </form>
  )
}

function MoveForm({ wallet, onDone }: { wallet: Wallet; onDone: () => void }) {
  const qc = useQueryClient()
  const [amount, setAmount] = useState('')
  const [err, setErr] = useState('')
  const m = useMutation({
    mutationFn: () => api(`/wallets/${wallet.id}/move`, { method: 'POST', body: { amount: toKobo(amount) } }),
    onSuccess: () => { qc.invalidateQueries(); onDone() },
    onError: (e: Error) => setErr(e.message),
  })
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    if (!(Number(amount) > 0)) return setErr('Enter an amount greater than 0')
    if (toKobo(amount) > wallet.balance) return setErr(`You can move up to ${naira(wallet.balance)}`)
    m.mutate()
  }
  return (
    <form noValidate onSubmit={submit}>
      <p className="muted">Move money from <strong>{wallet.name}</strong> back to your salary account. Available: {naira(wallet.balance)}</p>
      <Field label="Amount (₦)" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
      <FormError msg={err} />
      <Button type="submit" loading={m.isPending}>Move money</Button>
    </form>
  )
}

export default function WalletsPage() {
  const qc = useQueryClient()
  const wallets = useQuery({ queryKey: ['wallets'], queryFn: () => api<Wallet[]>('/wallets') })
  const [page, setPage] = useState(1)
  const act = useQuery({ queryKey: ['wallet-activity', page], queryFn: () => api<Page<Tx>>(`/wallets/activity?page=${page}&limit=5`), placeholderData: keepPreviousData })
  const [editing, setEditing] = useState<Wallet | 'new' | null>(null)
  const [moving, setMoving] = useState<Wallet | null>(null)
  const [err, setErr] = useState('')
  const del = useMutation({
    mutationFn: (id: string) => api(`/wallets/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries(), onError: (e: Error) => setErr(e.message),
  })

  if (wallets.isLoading) return <Spinner />
  if (wallets.isError || !wallets.data) return <ErrorBox error={wallets.error} onRetry={() => wallets.refetch()} />

  return (
    <>
      <div className="head">
        <h1>Wallets</h1>
        <button type="button" className="btn small" onClick={() => setEditing('new')}>Create wallet</button>
      </div>
      {err && <div className="errbox" role="alert" style={{ marginBottom: 16 }}>{err}</div>}
      {!wallets.data.length ? <Card><Empty title="No wallets yet">Create a wallet to save part of your salary automatically.</Empty></Card> : (
        <div className="wallet-list">
          {wallets.data.map((w) => (
            <article key={w.id} className="wallet-row" data-tone={walletTone(w.category.name)}>
              <span className="wallet-icon"><WalletIcon category={w.category.name} /></span>
              <div className="wallet-label">
                <h2>{w.name}</h2>
                <span>{w.category.name}</span>
              </div>
              <strong className="wallet-balance">{naira(w.balance)}</strong>
              <details className="wallet-options">
                <summary aria-label={`Options for ${w.name}`}>⋯</summary>
                <div className="wallet-options-menu">
                  {w.targetAmount ? <div className="wallet-goal"><span>{w.progressPercent}% of {naira(w.targetAmount)}</span><progress value={w.progressPercent} max={100} aria-label={`${w.name} goal progress`} /></div> : null}
                  <button type="button" onClick={() => setMoving(w)}>Move back</button>
                  <button type="button" onClick={() => setEditing(w)}>Edit</button>
                  <button type="button" className="wallet-delete" onClick={() => { if (confirm(`Delete wallet "${w.name}"?`)) { setErr(''); del.mutate(w.id) } }}>Delete</button>
                </div>
              </details>
            </article>
          ))}
        </div>
      )}

      <Card title="Wallet activity">
        {act.isLoading ? <Spinner /> : act.isError ? <ErrorBox error={act.error} onRetry={() => act.refetch()} /> :
          !act.data?.data.length ? <Empty title="No wallet activity yet" /> : (
            <>
              <TxList items={act.data.data} />
              <Pager page={act.data.pagination.page} pages={act.data.pagination.pages} onPage={setPage} />
            </>
          )}
      </Card>

      <Modal open={editing !== null} title={editing === 'new' ? 'Create wallet' : 'Edit wallet'} onClose={() => setEditing(null)}>
        <WalletForm wallet={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />
      </Modal>
      <Modal open={moving !== null} title="Move money back" onClose={() => setMoving(null)}>
        {moving && <MoveForm wallet={moving} onDone={() => setMoving(null)} />}
      </Modal>
    </>
  )
}
