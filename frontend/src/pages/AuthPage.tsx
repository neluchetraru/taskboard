import { type FormEvent, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { KanbanSquare, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { api, setToken } from '@/lib/api'
import type { AuthResponse } from '@/types/api'

const COPY = {
  login: {
    title: 'Welcome back',
    subtitle: 'Log in to your board',
    cta: 'Log in',
    switchText: "Don't have an account?",
    switchLabel: 'Sign up',
    switchHref: '/register'
  },
  register: {
    title: 'Create your board',
    subtitle: 'Sign up and start organizing',
    cta: 'Create account',
    switchText: 'Already have an account?',
    switchLabel: 'Log in',
    switchHref: '/login'
  }
} as const

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const copy = COPY[mode]

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const payload = {
      name: (formData.get('name') as string) || undefined,
      email: formData.get('email') as string,
      password: formData.get('password') as string
    }

    setError('')
    setSubmitting(true)
    try {
      const path = mode === 'login' ? '/api/users/login' : '/api/users'
      const { token } = await api<AuthResponse>(path, { method: 'POST', body: payload })
      setToken(token)
      navigate('/', { replace: true })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-zinc-100 px-4">
      <div className="flex items-center gap-2 text-zinc-900">
        <KanbanSquare className="size-7" />
        <span className="text-2xl font-semibold tracking-tight">taskboard</span>
      </div>
      <div className="w-full max-w-sm rounded-xl border border-zinc-200 bg-white p-8 shadow-sm">
        <h1 className="text-xl font-bold text-zinc-900">{copy.title}</h1>
        <p className="mt-1 text-sm text-zinc-500">{copy.subtitle}</p>

        <form className="mt-6 flex flex-col gap-4" onSubmit={onSubmit}>
          {mode === 'register' && (
            <label className="flex flex-col gap-1.5 text-sm font-medium text-zinc-700">
              Name
              <Input name="name" required minLength={2} autoComplete="name" />
            </label>
          )}
          <label className="flex flex-col gap-1.5 text-sm font-medium text-zinc-700">
            Email
            <Input name="email" type="email" required autoComplete="email" />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-zinc-700">
            Password
            <Input
              name="password"
              type="password"
              required
              minLength={7}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </label>
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <Button type="submit" disabled={submitting} className="mt-1">
            {submitting ? <Loader2 className="size-4 animate-spin" /> : copy.cta}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-zinc-500">
          {copy.switchText}{' '}
          <Link to={copy.switchHref} className="font-medium text-zinc-900 underline underline-offset-4">
            {copy.switchLabel}
          </Link>
        </p>
      </div>
    </main>
  )
}
