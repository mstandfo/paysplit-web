import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import type { Income } from '../api/types'
import { toKobo } from '../lib/format'
import { Button, Field, FormError } from './ui'

const schema = z.object({
  employerName: z.string().min(1, 'Enter your employer name'),
  monthlyAmount: z.string().refine((v) => Number(v) > 0, 'Enter a valid monthly salary'),
  paydayDay: z.string().refine((v) => Number.isInteger(Number(v)) && Number(v) >= 1 && Number(v) <= 31, 'Enter a day from 1 to 31'),
})
type V = z.infer<typeof schema>

export function IncomeForm({ income, onDone }: { income: Income | null; onDone?: () => void }) {
  const qc = useQueryClient()
  const [err, setErr] = useState('')
  const { register, handleSubmit, formState: { errors } } = useForm<V>({
    resolver: zodResolver(schema),
    defaultValues: {
      employerName: income?.employerName ?? '',
      monthlyAmount: income ? String(income.monthlyAmount / 100) : '',
      paydayDay: income ? String(income.paydayDay) : '',
    },
  })
  const m = useMutation({
    mutationFn: (v: V) => api('/setup/income', { method: 'PUT', body: { employerName: v.employerName, monthlyAmount: toKobo(v.monthlyAmount), paydayDay: Number(v.paydayDay) } }),
    onSuccess: () => { qc.invalidateQueries(); onDone?.() },
    onError: (e: Error) => setErr(e.message),
  })
  return (
    <form noValidate onSubmit={handleSubmit((v) => { setErr(''); m.mutate(v) })}>
      <Field label="Employer name" error={errors.employerName?.message} {...register('employerName')} />
      <Field label="Monthly salary (₦)" inputMode="decimal" error={errors.monthlyAmount?.message} {...register('monthlyAmount')} />
      <Field label="Payday (day of month, 1-31)" inputMode="numeric" error={errors.paydayDay?.message} {...register('paydayDay')} />
      <FormError msg={err} />
      <Button type="submit" loading={m.isPending}>Save salary details</Button>
    </form>
  )
}
