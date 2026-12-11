import { useDeferredValue, useState } from 'react'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { api, apiBlob } from '../api/client'
import type { Page, Tx } from '../api/types'
import { Card, Empty, ErrorBox, Spinner } from '../components/common'
import { Modal, Pager, StatusBadge } from '../components/more'
import { TxList } from '../components/TxList'
import { dateTime, naira, qs } from '../lib/format'

function TxDetail({ id }: { id: string }) {
  const q = useQuery({ queryKey: ['tx', id], queryFn: () => api<Tx>(`/transactions/${id}`) })
  if (q.isLoading) return <Spinner />
  if (q.isError || !q.data) return <ErrorBox error={q.error} onRetry={() => q.refetch()} />
  const t = q.data
  const rows: [string, React.ReactNode][] = [
    ['Reference', t.reference], ['Type', t.type.replace(/_/g, ' ')], ['Status', <StatusBadge status={t.status} />],
    ['Amount', naira(t.amount)], ['Fee', naira(t.fee)], ['Direction', t.direction === 'in' ? 'Money in' : 'Money out'],
    ['To / from', t.recipient?.name ?? t.destination.name],
    ...(t.recipient?.bankName ? [['Bank', `${t.recipient.bankName} ${t.recipient.maskedAccountNumber ?? ''}`] as [string, string]] : []),
    ['Narration', t.narration ?? '—'], ['Date', dateTime(t.createdAt)], ['Completed', dateTime(t.completedAt)],
  ]
  return (
    <>
      <div className="receipt">
        <h3 style={{ margin: '0 0 12px' }}>PaySplit receipt</h3>
        <dl className="dl">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </div>
      <button type="button" className="btn small" style={{ marginTop: 16 }} onClick={() => window.print()}>Print receipt</button>
    </>
  )
}

export default function TransactionsPage() {
  const [search, setSearch] = useState('')
  const deferred = useDeferredValue(search)
  const [direction, setDirection] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [sel, setSel] = useState<Tx | null>(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const filters = { search: deferred, direction, from, to }
  const q = useQuery({
    queryKey: ['transactions', page, filters],
    queryFn: () => api<Page<Tx>>('/transactions?' + qs({ page, limit: 10, ...filters })),
    placeholderData: keepPreviousData,
  })
  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1) }

  const exportCsv = async () => {
    setErr(''); setBusy(true)
    try {
      const blob = await apiBlob('/transactions/export?' + qs(filters))
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = 'paysplit-statement.csv'; a.click()
      URL.revokeObjectURL(url)
    } catch (e) { setErr(e instanceof Error ? e.message : 'Export failed') } finally { setBusy(false) }
  }

  return (
    <>
      <div className="head">
        <h1>Transactions</h1>
        <button type="button" className="btn small" onClick={exportCsv} disabled={busy}>{busy ? 'Exporting…' : 'Export statement (CSV)'}</button>
      </div>
      {err && <div className="errbox" role="alert" style={{ marginBottom: 16 }}>{err}</div>}
      <Card className="mb">
        <div className="filters">
          <div className="field"><label htmlFor="f-search">Search</label>
            <input id="f-search" type="search" value={search} onChange={(e) => reset(setSearch)(e.target.value)} placeholder="Title or narration" /></div>
          <div className="field"><label htmlFor="f-dir">Direction</label>
            <select id="f-dir" value={direction} onChange={(e) => reset(setDirection)(e.target.value)}>
              <option value="">All</option><option value="in">Money in</option><option value="out">Money out</option>
            </select></div>
          <div className="field"><label htmlFor="f-from">From</label>
            <input id="f-from" type="date" value={from} onChange={(e) => reset(setFrom)(e.target.value)} /></div>
          <div className="field"><label htmlFor="f-to">To</label>
            <input id="f-to" type="date" value={to} onChange={(e) => reset(setTo)(e.target.value)} /></div>
        </div>
      </Card>
      <Card>
        {q.isLoading ? <Spinner /> : q.isError ? <ErrorBox error={q.error} onRetry={() => q.refetch()} /> :
          !q.data?.data.length ? <Empty title="No transactions found">Try changing your filters.</Empty> : (
            <>
              <TxList items={q.data.data} onSelect={setSel} />
              <Pager page={q.data.pagination.page} pages={q.data.pagination.pages} onPage={setPage} />
            </>
          )}
      </Card>
      <Modal open={sel !== null} title={sel?.title ?? 'Transaction'} onClose={() => setSel(null)}>
        {sel && <TxDetail id={sel.id} />}
      </Modal>
    </>
  )
}
