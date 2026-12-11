export const naira = (kobo: number | null | undefined) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format((kobo ?? 0) / 100)
export const dateTime = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '—'
export const dateOnly = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { dateStyle: 'medium' }) : '—'
export const toKobo = (naira: string | number) => Math.round(Number(naira) * 100)
export const qs = (p: Record<string, string | number | undefined>) => {
  const u = new URLSearchParams()
  Object.entries(p).forEach(([k, v]) => { if (v !== undefined && v !== '') u.set(k, String(v)) })
  return u.toString()
}
