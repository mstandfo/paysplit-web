import type { Tx } from '../api/types'
import { dateTime, naira } from '../lib/format'
import { StatusBadge } from './more'

export function TxList({ items, onSelect }: { items: Tx[]; onSelect?: (t: Tx) => void }) {
  return (
    <ul className="list">
      {items.map((t) => (
        <li key={t.id}>
          <div style={{ minWidth: 0 }}>
            <strong>{t.title}</strong>
            <div className="muted">{dateTime(t.createdAt)}{t.narration ? ` · ${t.narration}` : ''}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <strong className={t.signedAmount < 0 ? 'neg' : 'pos'}>{t.signedAmount < 0 ? '−' : '+'}{naira(Math.abs(t.signedAmount))}</strong>
            <div><StatusBadge status={t.status} /></div>
          </div>
          {onSelect && <button type="button" className="btn small ghost" aria-label={`View details for ${t.title}`} onClick={() => onSelect(t)}>Details</button>}
        </li>
      ))}
    </ul>
  )
}
