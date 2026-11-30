import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { COLLEGE_EMAIL_DOMAIN, ROLES } from '../config.js'
import { isCollegeEmail } from '../utils/emailDomain.js'
import { decodeJwtPayload } from '../services/socialAuth.js'

const AuthContext = createContext(null)
const DOMAIN_ERROR = `Please sign in with your @${COLLEGE_EMAIL_DOMAIN} account.`

// TODO: replace with your backend's email/password login. Must return { id, email, name, role }.
async function requestLogin(email, password) {
  // Development stub. Remove before deploying.
  return { id: email, email, name: email.split('@')[0], role: ROLES.STUDENT, emailVerified: true }
}

// TODO: send the provider token to your backend. The backend must verify it with the
// provider (Google: signature, audience, hd; Facebook: debug_token) before returning the user.
async function exchangeSocialToken(provider, payload) {
  // Development stub: reads the claims without verifying them. Replace before deploying.
  if (provider === 'google') {
    const claims = decodeJwtPayload(payload.idToken)
    if (claims.hd !== COLLEGE_EMAIL_DOMAIN) throw new Error(DOMAIN_ERROR)
    return {
      id: claims.sub,
      email: claims.email,
      name: claims.name,
      role: ROLES.STUDENT,
      emailVerified: claims.email_verified,
    }
  }
  // Facebook
  return {
    id: payload.profile.id,
    email: payload.profile.email,
    name: payload.profile.name,
    role: ROLES.STUDENT,
    emailVerified: true,
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)

  // Every sign-in method ends here, so the domain check cannot be skipped.
  const startSession = useCallback((account) => {
    if (!isCollegeEmail(account.email) || account.emailVerified === false) {
      throw new Error(DOMAIN_ERROR)
    }
    setUser({
      id: account.id,
      email: account.email,
      name: account.name,
      role: account.role ?? ROLES.STUDENT,
    })
  }, [])

  const signIn = useCallback(
    async (email, password) => {
      if (!isCollegeEmail(email)) throw new Error(DOMAIN_ERROR)
      startSession(await requestLogin(email.trim(), password))
    },
    [startSession]
  )

  const signInWithGoogle = useCallback(
    async (idToken) => startSession(await exchangeSocialToken('google', { idToken })),
    [startSession]
  )

  const signInWithFacebook = useCallback(
    async (payload) => startSession(await exchangeSocialToken('facebook', payload)),
    [startSession]
  )

  const signOut = useCallback(() => setUser(null), [])

  const value = useMemo(
    () => ({ user, loading: false, signIn, signInWithGoogle, signInWithFacebook, signOut }),
    [user, signIn, signInWithGoogle, signInWithFacebook, signOut]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
