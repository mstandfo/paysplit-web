import { forwardRef, useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react'

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }

export const Field = forwardRef<HTMLInputElement, FieldProps>(({ label, error, ...props }, ref) => {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} ref={ref} aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} {...props} />
      {error && <p id={`${id}-e`} className="error" role="alert">{error}</p>}
    </div>
  )
})

export function Button({ loading, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { loading?: boolean }) {
  return <button className="btn" {...props} disabled={props.disabled || loading}>{loading ? 'Please wait…' : children}</button>
}

export function AuthShell({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <main className="auth-page">
      <section className="card" aria-labelledby="auth-title">
        <h1 id="auth-title">{title}</h1>
        {sub && <p className="sub">{sub}</p>}
        {children}
      </section>
    </main>
  )
}

export const FormError = ({ msg }: { msg: string }) => (msg ? <p className="error" role="alert" style={{ marginBottom: 12 }}>{msg}</p> : null)
