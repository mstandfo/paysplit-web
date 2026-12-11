/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { api, tokenStore } from '../api/client'
import { AuthShell, Button, Field, FormError } from '../components/ui'

const msg = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong')
const pick = (r: any, keys: string[]): string | undefined => {
  for (const k of keys) if (r?.[k]) return r[k]
  return r?.data ? pick(r.data, keys) : undefined
}
const TOKEN_KEYS = ['token', 'accessToken', 'access_token', 'setupToken', 'setup_token']
const mustToken = (r: any) => {
  const t = pick(r, TOKEN_KEYS)
  if (!t) throw new Error('Unexpected response: ' + Object.keys(r ?? {}).join(', '))
  return t
}

/* ---------- Login ---------- */
const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
  rememberMe: z.boolean(),
})
type LoginValues = z.infer<typeof loginSchema>

export function LoginPage() {
  const nav = useNavigate()
  const [err, setErr] = useState('')
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { rememberMe: false },
  })
  const onSubmit = async (v: LoginValues) => {
    setErr('')
    try {
      const r = await api<any>('/auth/login', { method: 'POST', body: v, token: '' })
      tokenStore.set(mustToken(r), v.rememberMe)
      nav(r?.onboarding?.nextStep === 'kyc' ? '/kyc' : '/dashboard')
    } catch (e) { setErr(msg(e)) }
  }
  return (
    <AuthShell title="Welcome back" sub="Sign in to your PaySplit account">
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Field label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
        <Field label="Password" type="password" autoComplete="current-password" error={errors.password?.message} {...register('password')} />
        <label className="check"><input type="checkbox" {...register('rememberMe')} /> Remember me for 30 days</label>
        <FormError msg={err} />
        <Button type="submit" loading={isSubmitting}>Sign in</Button>
      </form>
      <p className="foot">New to PaySplit? <Link to="/signup">Create an account</Link></p>
    </AuthShell>
  )
}

/* ---------- Signup (3 steps) ---------- */
const signupSchema = z.object({
  firstName: z.string().min(1, 'Enter your first name'),
  lastName: z.string().min(1, 'Enter your last name'),
  email: z.string().email('Enter a valid email address'),
})
const codeSchema = z.object({ code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code') })
const pwSchema = z.object({
  password: z.string()
    .min(8, 'At least 8 characters')
    .regex(/[A-Z]/, 'Include an uppercase letter')
    .regex(/[a-z]/, 'Include a lowercase letter')
    .regex(/\d/, 'Include a number')
    .regex(/[^A-Za-z0-9]/, 'Include a special character'),
  confirmPassword: z.string(),
}).refine((v) => v.password === v.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' })

export function SignupPage() {
  const nav = useNavigate()
  const [step, setStep] = useState<'details' | 'verify' | 'password'>('details')
  const [email, setEmail] = useState('')
  const [setupToken, setSetupToken] = useState('')
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')

  const f1 = useForm<z.infer<typeof signupSchema>>({ resolver: zodResolver(signupSchema) })
  const f2 = useForm<z.infer<typeof codeSchema>>({ resolver: zodResolver(codeSchema) })
  const f3 = useForm<z.infer<typeof pwSchema>>({ resolver: zodResolver(pwSchema) })

  const run = async (fn: () => Promise<void>) => { setErr(''); setInfo(''); try { await fn() } catch (e) { setErr(msg(e)) } }

  if (step === 'details') return (
    <AuthShell title="Create account" sub="Start splitting your salary automatically">
      <form noValidate onSubmit={f1.handleSubmit((v) => run(async () => {
        await api('/auth/signup', { method: 'POST', body: v, token: '' })
        setEmail(v.email); setStep('verify')
      }))}>
        <div className="row">
          <Field label="First name" autoComplete="given-name" error={f1.formState.errors.firstName?.message} {...f1.register('firstName')} />
          <Field label="Last name" autoComplete="family-name" error={f1.formState.errors.lastName?.message} {...f1.register('lastName')} />
        </div>
        <Field label="Email" type="email" autoComplete="email" error={f1.formState.errors.email?.message} {...f1.register('email')} />
        <FormError msg={err} />
        <Button type="submit" loading={f1.formState.isSubmitting}>Continue</Button>
      </form>
      <p className="foot">Already have an account? <Link to="/login">Sign in</Link></p>
    </AuthShell>
  )

  if (step === 'verify') return (
    <AuthShell title="Check your email" sub={`We sent a 6-digit code to ${email}`}>
      <form noValidate onSubmit={f2.handleSubmit((v) => run(async () => {
        const r = await api<any>('/auth/email/verify', { method: 'POST', body: { email, code: v.code }, token: '' })
        setSetupToken(mustToken(r)); setStep('password')
      }))}>
        <Field label="Verification code" inputMode="numeric" maxLength={6} autoComplete="one-time-code" error={f2.formState.errors.code?.message} {...f2.register('code')} />
        <FormError msg={err} />
        {info && <p role="status" className="sub">{info}</p>}
        <Button type="submit" loading={f2.formState.isSubmitting}>Verify email</Button>
      </form>
      <p className="foot">Didn't get it?{' '}
        <button type="button" className="btn link" onClick={() => run(async () => {
          await api('/auth/email/resend', { method: 'POST', body: { email }, token: '' }); setInfo('A new code has been sent.')
        })}>Resend code</button>
      </p>
    </AuthShell>
  )

  return (
    <AuthShell title="Create your password" sub="Use at least 8 characters with upper & lower case, a number and a symbol">
      <form noValidate onSubmit={f3.handleSubmit((v) => run(async () => {
        const r = await api<any>('/auth/password/set', { method: 'POST', body: v, token: setupToken })
        const t = pick(r, TOKEN_KEYS)
        if (t) tokenStore.set(t)
        nav(t ? '/kyc' : '/login')
      }))}>
        <Field label="Password" type="password" autoComplete="new-password" error={f3.formState.errors.password?.message} {...f3.register('password')} />
        <Field label="Confirm password" type="password" autoComplete="new-password" error={f3.formState.errors.confirmPassword?.message} {...f3.register('confirmPassword')} />
        <FormError msg={err} />
        <Button type="submit" loading={f3.formState.isSubmitting}>Create account</Button>
      </form>
    </AuthShell>
  )
}
