import { forwardRef, useId, type ReactNode, type SelectHTMLAttributes } from 'react'

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & { label: string; error?: string }
export const SelectField = forwardRef<HTMLSelectElement, SelectProps>(({ label, error, children, ...p }, ref) => {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} ref={ref} aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} {...p}>{children}</select>
      {error && <p id={`${id}-e`} className="error" role="alert">{error}</p>}
    </div>
  )
})

export function FileField({ label, onFile, error, hint, accept = 'image/png,image/jpeg', capture }: {
  label: string; onFile: (f: File | null) => void; error?: string; hint?: string; accept?: string; capture?: 'user' | 'environment'
}) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} type="file" accept={accept} capture={capture} aria-invalid={!!error}
        aria-describedby={error ? `${id}-e` : undefined} onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
      {hint && <p className="hint">{hint}</p>}
      {error && <p id={`${id}-e`} className="error" role="alert">{error}</p>}
    </div>
  )
}

export const Spinner = ({ label = 'Loading' }: { label?: string }) => (
  <div className="spinner" role="status" aria-live="polite">{label}…</div>
)

export function ErrorBox({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const text = typeof error === 'string' ? error : error instanceof Error ? error.message : 'Something went wrong.'
  return (
    <div className="errbox" role="alert">
      <p style={{ margin: 0 }}>{text}</p>
      {onRetry && <button type="button" className="btn small" onClick={onRetry}>Try again</button>}
    </div>
  )
}

export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="empty"><h3 style={{ margin: '0 0 6px' }}>{title}</h3>{children}</div>
)

export const Card = ({ title, children, className = '' }: { title?: string; children: ReactNode; className?: string }) => (
  <section className={`panel ${className}`}>{title && <h2>{title}</h2>}{children}</section>
)
