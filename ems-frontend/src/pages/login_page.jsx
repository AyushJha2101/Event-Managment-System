import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { COLLEGE_EMAIL_DOMAIN } from '../config.js'
import { isCollegeEmail } from '../utils/emailDomain.js'
import { useAuth } from '../context/AuthContext.jsx'
import { renderGoogleButton, loginWithFacebook } from '../services/socialAuth.js'

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { signIn, signInWithGoogle, signInWithFacebook } = useAuth()

  const googleRef = useRef(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [googleReady, setGoogleReady] = useState(false)
  const [busy, setBusy] = useState(false)

  async function run(action) {
    setError('')
    setBusy(true)
    try {
      await action()
      navigate(location.state?.from?.pathname ?? '/', { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    renderGoogleButton(googleRef.current, (idToken) =>
      run(() => signInWithGoogle(idToken))
    )
      .then(() => setGoogleReady(true))
      .catch((err) => {
        // Hidden from the page on purpose. Check the console while setting up.
        console.warn('[login] Google sign-in unavailable:', err.message)
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleEmailSubmit(e) {
    e.preventDefault()
    if (!isCollegeEmail(email)) {
      setError(`Please use your @${COLLEGE_EMAIL_DOMAIN} email address.`)
      return
    }
    run(() => signIn(email, password))
  }

  const emailInvalid = email.length > 0 && !isCollegeEmail(email)

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-violet-50 px-4 py-12">
      <div className="w-full max-w-md">
        {/* Brand */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-600/30">
            <svg
              viewBox="0 0 24 24"
              className="h-7 w-7 text-white"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="4.5" width="18" height="16.5" rx="3" />
              <path d="M3 9.5h18" />
              <path d="M8 2.75v3.5M16 2.75v3.5" />
              <path d="m9 14.5 2 2 4-4" />
            </svg>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Welcome back</h1>
          <p className="mt-1 text-sm text-slate-500">
            Sign in with your college account to continue.
          </p>
        </div>

        {/* Card */}
        <div className="rounded-2xl bg-white p-6 shadow-xl shadow-slate-200/60 ring-1 ring-slate-200 sm:p-8">
          {/* Social sign-in */}
          <div className="flex flex-col gap-3">
            <div
              ref={googleRef}
              className={`flex max-w-full justify-center overflow-hidden ${googleReady ? '' : 'hidden'}`}
            />

            <button
              type="button"
              disabled={busy}
              onClick={() => run(async () => signInWithFacebook(await loginWithFacebook()))}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1877F2] px-4 py-2.5 font-medium text-white shadow-md shadow-blue-600/20 transition hover:bg-[#166FE5] focus:outline-none focus:ring-4 focus:ring-blue-200 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Continue with Facebook
            </button>
          </div>

          {/* Divider */}
          <div className="my-6 flex items-center gap-3 text-xs font-medium uppercase tracking-wide text-slate-400">
            <div className="h-px flex-1 bg-slate-200" />
            or sign in with email
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          {/* Email + password */}
          <form onSubmit={handleEmailSubmit} className="space-y-5" noValidate>
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                College email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder={`name@${COLLEGE_EMAIL_DOMAIN}`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={emailInvalid}
                required
                className={`mt-1.5 block w-full rounded-lg border bg-white px-3.5 py-2.5 text-slate-900 placeholder:text-slate-400 shadow-sm outline-none transition focus:ring-4 ${
                  emailInvalid
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-100'
                    : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-100'
                }`}
              />
              <p className={`mt-1.5 text-xs ${emailInvalid ? 'text-red-600' : 'text-slate-500'}`}>
                Only @{COLLEGE_EMAIL_DOMAIN} addresses are allowed.
              </p>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-slate-900 placeholder:text-slate-400 shadow-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 font-medium text-white shadow-md shadow-indigo-600/30 transition hover:bg-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {busy && (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              )}
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          Access is limited to members of {COLLEGE_EMAIL_DOMAIN}.
        </p>
      </div>
    </div>
  )
}
