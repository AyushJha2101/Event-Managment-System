import { COLLEGE_EMAIL_DOMAIN } from '../config.js'

// Loads Google Identity Services and the Facebook SDK, and reads the provider responses.
// Credentials come from Vite env variables (see .env.example).
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID
const FACEBOOK_APP_ID = import.meta.env.VITE_FACEBOOK_APP_ID
const FACEBOOK_API_VERSION = 'v21.0' // check the current version in Facebook's docs

function loadScript(src, id) {
  return new Promise((resolve, reject) => {
    if (document.getElementById(id)) return resolve()
    const script = document.createElement('script')
    script.id = id
    script.src = src
    script.async = true
    script.onload = resolve
    script.onerror = () => reject(new Error(`Could not load ${src}`))
    document.head.appendChild(script)
  })
}

// Reads the claims in a JWT. This does NOT verify the signature.
// The backend must verify the token before trusting it.
export function decodeJwtPayload(token) {
  const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
  const json = decodeURIComponent(
    atob(base64)
      .split('')
      .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
      .join('')
  )
  return JSON.parse(json)
}

/* ---------- Google ---------- */

let googleReady
function loadGoogle() {
  if (!googleReady) {
    googleReady = loadScript('https://accounts.google.com/gsi/client', 'google-gsi')
  }
  return googleReady
}

// Draws Google's sign-in button in `container`. onIdToken receives Google's ID token.
// `hd` limits Google's account picker to the college domain. It is a UI hint only,
// so the domain is also checked after sign-in.
export async function renderGoogleButton(container, onIdToken) {
  if (!GOOGLE_CLIENT_ID) throw new Error('Google sign-in is not configured (VITE_GOOGLE_CLIENT_ID).')
  await loadGoogle()
  window.google.accounts.id.initialize({
    client_id: GOOGLE_CLIENT_ID,
    hd: COLLEGE_EMAIL_DOMAIN,
    callback: (response) => onIdToken(response.credential),
  })
  window.google.accounts.id.renderButton(container, {
    theme: 'outline',
    size: 'large',
    text: 'continue_with',
    width: 320,
  })
}

/* ---------- Facebook ---------- */

let facebookReady
function loadFacebook() {
  if (!facebookReady) {
    facebookReady = new Promise((resolve, reject) => {
      window.fbAsyncInit = () => {
        window.FB.init({ appId: FACEBOOK_APP_ID, cookie: false, xfbml: false, version: FACEBOOK_API_VERSION })
        resolve()
      }
      loadScript('https://connect.facebook.net/en_US/sdk.js', 'facebook-jssdk').catch(reject)
    })
  }
  return facebookReady
}

// Must be called from a click handler so the browser allows the popup.
// Returns { accessToken, profile }. Facebook only returns an email if the user grants it.
export async function loginWithFacebook() {
  if (!FACEBOOK_APP_ID) throw new Error('Facebook sign-in is not configured (VITE_FACEBOOK_APP_ID).')
  await loadFacebook()

  const authResponse = await new Promise((resolve, reject) => {
    window.FB.login(
      (res) => (res.authResponse ? resolve(res.authResponse) : reject(new Error('Facebook sign-in was cancelled.'))),
      { scope: 'email,public_profile' }
    )
  })

  const profile = await new Promise((resolve, reject) => {
    window.FB.api('/me', { fields: 'id,name,email' }, (me) =>
      me && !me.error ? resolve(me) : reject(new Error('Could not read your Facebook profile.'))
    )
  })

  return { accessToken: authResponse.accessToken, profile }
}
