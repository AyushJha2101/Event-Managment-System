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
    ).catch((err) => setError(err.message))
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

  return (
    <div className="max-w-sm mx-auto p-8">
      <h1 className="text-3xl font-bold text-blue-600 mb-6">Login</h1>

      <div className="flex flex-col gap-3 mb-6">
        <div ref={googleRef} className="flex justify-center" />

        <button
          type="button"
          disabled={busy}
          onClick={() => run(async () => signInWithFacebook(await loginWithFacebook()))}
          className="flex items-center justify-center gap-2 bg-[#1877F2] text-white rounded px-3 py-2 disabled:opacity-60"
        >
          Continue with Facebook
        </button>
      </div>

      <div className="flex items-center gap-3 mb-6 text-sm text-gray-400">
        <div className="flex-1 border-t" />
        or
        <div className="flex-1 border-t" />
      </div>

      <form onSubmit={handleEmailSubmit} className="flex flex-col gap-4">
        <input
          type="email"
          placeholder={`name@${COLLEGE_EMAIL_DOMAIN}`}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="border rounded px-3 py-2"
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="border rounded px-3 py-2"
          required
        />

        {error && <p className="text-red-600 text-sm">{error}</p>}

        <button
          type="submit"
          disabled={busy}
          className="bg-blue-600 text-white rounded px-3 py-2 disabled:opacity-60"
        >
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  )
}
