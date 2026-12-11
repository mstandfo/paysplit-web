import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, tokenStore } from '../api/client'
import type { Income, User } from '../api/types'
import { Card, ErrorBox, Spinner } from '../components/common'
import { IncomeForm } from '../components/IncomeForm'
import { Button, Field, FormError } from '../components/ui'

type Channel = 'push' | 'sms' | 'email'
type Prefs = Record<Channel, Record<string, boolean>>
type Profile = {
  user: User; accountId: string; namesLocked: boolean; income: Income | null
  notificationPreferences: { preferences: Prefs; topics: Record<string, string>; deliveredChannels: string[] }
}

const profileSchema = z.object({
  firstName: z.string().min(1, 'Enter your first name'),
  lastName: z.string().min(1, 'Enter your last name'),
  phoneNumber: z.string().min(7, 'Enter a valid phone number'),
})
function ProfileForm({ p }: { p: Profile }) {
  const qc = useQueryClient()
  const [err, setErr] = useState('')
  const [ok, setOk] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: { firstName: p.user.firstName, lastName: p.user.lastName, phoneNumber: p.user.phoneNumber ?? '' },
  })
  const m = useMutation({
    mutationFn: (v: z.infer<typeof profileSchema>) => api('/users/me', { method: 'PATCH', body: p.namesLocked ? { phoneNumber: v.phoneNumber } : v }),
    onSuccess: () => { setOk(true); qc.invalidateQueries() },
    onError: (e: Error) => setErr(e.message),
  })
  return (
    <form noValidate onSubmit={handleSubmit((v) => { setErr(''); setOk(false); m.mutate(v) })}>
      <div className="row">
        <Field label="First name" disabled={p.namesLocked} error={errors.firstName?.message} {...register('firstName')} />
        <Field label="Last name" disabled={p.namesLocked} error={errors.lastName?.message} {...register('lastName')} />
      </div>
      {p.namesLocked && <p className="hint" style={{ marginBottom: 12 }}>Your name is locked after identity verification.</p>}
      <Field label="Email" value={p.user.email} readOnly />
      <Field label="Phone number" type="tel" error={errors.phoneNumber?.message} {...register('phoneNumber')} />
      <FormError msg={err} />
      {ok && <p role="status" className="pos">Profile saved.</p>}
      <Button type="submit" loading={m.isPending}>Save profile</Button>
    </form>
  )
}

function PrefsForm({ p }: { p: Profile['notificationPreferences'] }) {
  const qc = useQueryClient()
  const [prefs, setPrefs] = useState<Prefs>(p.preferences)
  const [err, setErr] = useState('')
  const [ok, setOk] = useState(false)
  const m = useMutation({
    mutationFn: () => api('/users/me/notification-preferences', { method: 'PUT', body: prefs }),
    onSuccess: () => { setOk(true); qc.invalidateQueries() },
    onError: (e: Error) => setErr(e.message),
  })
  const channels: Channel[] = ['push', 'sms', 'email']
  return (
    <form onSubmit={(e) => { e.preventDefault(); setErr(''); setOk(false); m.mutate() }}>
      <div className="tbl-wrap">
        <table className="tbl">
          <thead><tr><th>Notify me about</th>{channels.map((c) => <th key={c} style={{ textTransform: 'capitalize' }}>{c}</th>)}</tr></thead>
          <tbody>
            {Object.entries(p.topics).map(([key, label]) => (
              <tr key={key}>
                <td style={{ whiteSpace: 'normal' }}>{label}</td>
                {channels.map((c) => (
                  <td key={c}>
                    <input type="checkbox" aria-label={`${c}: ${label}`} checked={!!prefs[c]?.[key]}
                      onChange={(e) => setPrefs({ ...prefs, [c]: { ...prefs[c], [key]: e.target.checked } })} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="hint" style={{ margin: '10px 0' }}>Currently delivered by: {p.deliveredChannels.join(', ')}</p>
      <FormError msg={err} />
      {ok && <p role="status" className="pos">Preferences saved.</p>}
      <Button type="submit" loading={m.isPending}>Save preferences</Button>
    </form>
  )
}

const pwSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password'),
  newPassword: z.string().min(8, 'At least 8 characters').regex(/[A-Z]/, 'Include an uppercase letter')
    .regex(/[a-z]/, 'Include a lowercase letter').regex(/\d/, 'Include a number').regex(/[^A-Za-z0-9]/, 'Include a special character'),
  confirmPassword: z.string(),
}).refine((v) => v.newPassword === v.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' })
function PasswordForm() {
  const [err, setErr] = useState('')
  const [ok, setOk] = useState(false)
  const { register, handleSubmit, reset, formState: { errors } } = useForm<z.infer<typeof pwSchema>>({ resolver: zodResolver(pwSchema) })
  const m = useMutation({
    mutationFn: (v: z.infer<typeof pwSchema>) => api<{ accessToken?: string }>('/auth/password/change', { method: 'POST', body: v }),
    onSuccess: (r) => {
      if (r?.accessToken) tokenStore.set(r.accessToken, !!localStorage.getItem('paysplit_token'))
      setOk(true); reset()
    },
    onError: (e: Error) => setErr(e.message),
  })
  return (
    <form noValidate onSubmit={handleSubmit((v) => { setErr(''); setOk(false); m.mutate(v) })}>
      <Field label="Current password" type="password" autoComplete="current-password" error={errors.currentPassword?.message} {...register('currentPassword')} />
      <Field label="New password" type="password" autoComplete="new-password" error={errors.newPassword?.message} {...register('newPassword')} />
      <Field label="Confirm new password" type="password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
      <FormError msg={err} />
      {ok && <p role="status" className="pos">Password changed.</p>}
      <Button type="submit" loading={m.isPending}>Change password</Button>
    </form>
  )
}

export default function SettingsPage() {
  const q = useQuery({ queryKey: ['profile'], queryFn: () => api<Profile>('/users/me/profile') })
  const [editIncome, setEditIncome] = useState(false)
  if (q.isLoading) return <Spinner />
  if (q.isError || !q.data) return <ErrorBox error={q.error} onRetry={() => q.refetch()} />
  const p = q.data
  return (
    <>
      <h1>Settings</h1>
      <div className="grid" style={{ alignItems: 'start' }}>
        <Card title="Profile"><ProfileForm p={p} /></Card>
        <Card title="Salary income">
          {p.income && !editIncome ? (
            <>
              <p><strong>{p.income.employerName}</strong></p>
              <p className="muted">Payday: day {p.income.paydayDay} of each month</p>
              <button type="button" className="btn small" onClick={() => setEditIncome(true)}>Edit</button>
            </>
          ) : <IncomeForm income={p.income} onDone={() => setEditIncome(false)} />}
        </Card>
        <Card title="Change password"><PasswordForm /></Card>
      </div>
      <Card title="Notification preferences"><PrefsForm p={p.notificationPreferences} /></Card>
    </>
  )
}
