import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, tokenStore } from '../api/client'
import type { KycStatus } from '../api/types'
import { AuthShell, Button, Field, FormError } from '../components/ui'
import { ErrorBox, FileField, SelectField, Spinner } from '../components/common'

type Country = { code: string; name: string; dialCode: string; region: string; methods: string[] }
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong')
const names: Record<string, string> = { passport: 'Passport', drivers_license: "Driver's license", bvn: 'BVN', nin: 'NIN' }
const checkImg = (f: File | null, required = true) => {
  if (!f) return required ? 'Choose an image' : ''
  if (!/^image\/(png|jpe?g)$/.test(f.type)) return 'Use a PNG or JPG image'
  if (f.size > 2 * 1024 * 1024) return 'Image must be 2MB or smaller'
  return ''
}

const profileSchema = z.object({
  countryCode: z.string().min(1, 'Select your country'),
  phoneNumber: z.string().min(7, 'Enter a valid phone number'),
})
function ProfileStep({ countries, onDone }: { countries: Country[]; onDone: () => void }) {
  const [err, setErr] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema), defaultValues: { countryCode: 'NG' },
  })
  return (
    <form noValidate onSubmit={handleSubmit(async (v) => {
      setErr('')
      try { await api('/kyc/profile', { method: 'PUT', body: v }); onDone() } catch (e) { setErr(msg(e)) }
    })}>
      <SelectField label="Country" error={errors.countryCode?.message} {...register('countryCode')}>
        {countries.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
      </SelectField>
      <Field label="Mobile number" type="tel" autoComplete="tel" error={errors.phoneNumber?.message} {...register('phoneNumber')} />
      <FormError msg={err} />
      <Button type="submit" loading={isSubmitting}>Continue</Button>
    </form>
  )
}

const ngSchema = z.object({ method: z.enum(['bvn', 'nin']), idNumber: z.string().regex(/^\d{11}$/, 'Enter the 11-digit number') })
function IdentityNigeria({ onDone }: { onDone: () => void }) {
  const [err, setErr] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof ngSchema>>({
    resolver: zodResolver(ngSchema), defaultValues: { method: 'bvn' },
  })
  return (
    <form noValidate onSubmit={handleSubmit(async (v) => {
      setErr('')
      try { await api('/kyc/identity/nigeria', { method: 'POST', body: v }); onDone() } catch (e) { setErr(msg(e)) }
    })}>
      <SelectField label="ID type" {...register('method')}>
        <option value="bvn">BVN</option><option value="nin">NIN</option>
      </SelectField>
      <Field label="ID number" inputMode="numeric" maxLength={11} error={errors.idNumber?.message} {...register('idNumber')} />
      <FormError msg={err} />
      <Button type="submit" loading={isSubmitting}>Verify identity</Button>
    </form>
  )
}

function IdentityInternational({ methods, onDone }: { methods: string[]; onDone: () => void }) {
  const [type, setType] = useState(methods[0] ?? 'passport')
  const [front, setFront] = useState<File | null>(null)
  const [back, setBack] = useState<File | null>(null)
  const [errs, setErrs] = useState({ front: '', back: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    const next = { front: checkImg(front), back: checkImg(back, false) }
    setErrs(next)
    if (next.front || next.back) return
    const fd = new FormData()
    fd.append('documentType', type); fd.append('front', front as File)
    if (back) fd.append('back', back)
    setBusy(true)
    try { await api('/kyc/identity/international', { method: 'POST', body: fd }); onDone() } catch (x) { setErr(msg(x)) } finally { setBusy(false) }
  }
  return (
    <form noValidate onSubmit={submit}>
      <SelectField label="Document type" value={type} onChange={(e) => setType(e.target.value)}>
        {methods.map((m) => <option key={m} value={m}>{names[m] ?? m}</option>)}
      </SelectField>
      <FileField label="Front of document" onFile={setFront} error={errs.front} hint="PNG or JPG, max 2MB" />
      <FileField label="Back of document (if any)" onFile={setBack} error={errs.back} />
      <FormError msg={err} />
      <Button type="submit" loading={busy}>Upload & verify</Button>
    </form>
  )
}

function LivenessStep({ onDone }: { onDone: () => void }) {
  const [file, setFile] = useState<File | null>(null)
  const [fileErr, setFileErr] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    const bad = checkImg(file); setFileErr(bad)
    if (bad) return
    const fd = new FormData(); fd.append('selfie', file as File)
    setBusy(true)
    try { await api('/kyc/liveness', { method: 'POST', body: fd }); onDone() } catch (x) { setErr(msg(x)) } finally { setBusy(false) }
  }
  return (
    <form noValidate onSubmit={submit}>
      <FileField label="Selfie" capture="user" onFile={setFile} error={fileErr} hint="Take a clear photo of your face. PNG or JPG, max 2MB." />
      <FormError msg={err} />
      <Button type="submit" loading={busy}>Take shot & verify</Button>
    </form>
  )
}

export default function KycPage() {
  const nav = useNavigate()
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['kyc'], queryFn: () => api<KycStatus>('/kyc/status') })
  const c = useQuery({ queryKey: ['countries'], queryFn: () => api<Country[]>('/kyc/countries'), staleTime: Infinity })
  const refresh = () => { qc.invalidateQueries({ queryKey: ['kyc'] }); qc.invalidateQueries({ queryKey: ['me'] }) }
  const logout = () => { tokenStore.clear(); qc.clear(); nav('/login') }

  if (q.isLoading || c.isLoading) return <AuthShell title="Verify your identity"><Spinner /></AuthShell>
  if (q.isError || c.isError || !q.data || !c.data)
    return <AuthShell title="Verify your identity"><ErrorBox error={q.error ?? c.error} onRetry={() => { q.refetch(); c.refetch() }} /></AuthShell>

  const s = q.data
  if (s.onboarding.progress.kycCompleted)
    return (
      <AuthShell title="Identity approved" sub="Your account is verified and ready.">
        <Button onClick={async () => { await qc.refetchQueries({ queryKey: ['me'] }); nav('/dashboard') }}>Go to dashboard</Button>
      </AuthShell>
    )

  const step = ['identity', 'liveness'].includes(s.currentStep) ? s.currentStep : 'profile'
  const country = c.data.find((x) => x.code === s.steps.profile.countryCode)
  const info = step === 'identity' ? s.steps.identity : step === 'liveness' ? s.steps.liveness : null
  const title = { profile: 'Profile basics', identity: 'Verify your identity', liveness: 'Liveness check' }[step]

  return (
    <AuthShell title={title!} sub={`Step ${['profile', 'identity', 'liveness'].indexOf(step) + 1} of 3`}>
      {info?.failureReason && (
        <p className="error" role="alert" style={{ marginBottom: 12 }}>
          {info.failureReason} ({info.attemptsRemaining} attempts left)
        </p>
      )}
      {step === 'profile' && <ProfileStep countries={c.data} onDone={refresh} />}
      {step === 'identity' && (country
        ? country.region === 'nigeria' ? <IdentityNigeria onDone={refresh} /> : <IdentityInternational methods={country.methods} onDone={refresh} />
        : <ErrorBox error="Country not found. Please sign out and try again." />)}
      {step === 'liveness' && <LivenessStep onDone={refresh} />}
      <p className="foot"><button type="button" className="btn link" onClick={logout}>Sign out</button></p>
    </AuthShell>
  )
}
