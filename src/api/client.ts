const BASE_URL = import.meta.env.VITE_API_URL as string
const KEY = 'paysplit_token'

export const tokenStore = {
  get: () => sessionStorage.getItem(KEY) ?? localStorage.getItem(KEY),
  set: (t: string, remember = false) => {
    tokenStore.clear()
    ;(remember ? localStorage : sessionStorage).setItem(KEY, t)
  },
  clear: () => { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY) },
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

type Options = { method?: string; body?: unknown; token?: string }

async function request(path: string, options: Options): Promise<Response> {
  const token = options.token ?? tokenStore.get()
  const isForm = options.body instanceof FormData
  const hasBody = options.body !== undefined
  let res: Response
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers: {
        ...(hasBody && !isForm ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: !hasBody ? undefined : isForm ? (options.body as FormData) : JSON.stringify(options.body),
    })
  } catch {
    throw new ApiError(0, 'Network error. Check your connection and try again.')
  }
  if (!res.ok) {
    const data = await res.json().catch(() => null)
    const m = data?.message
    const message = Array.isArray(m) ? m.join(', ') : typeof m === 'string' ? m : 'Something went wrong. Please try again.'
    if (res.status === 401 && options.token === undefined && token) {
      tokenStore.clear()
      if (!location.pathname.startsWith('/login')) location.assign('/login')
    }
    throw new ApiError(res.status, message)
  }
  return res
}

export async function api<T = unknown>(path: string, options: Options = {}): Promise<T> {
  const res = await request(path, options)
  if (res.status === 204) return undefined as T
  return (await res.json().catch(() => undefined)) as T
}

export async function apiBlob(path: string): Promise<Blob> {
  return (await request(path, {})).blob()
}
