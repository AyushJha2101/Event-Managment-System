import { COLLEGE_EMAIL_DOMAIN } from '../config.js'

// Exact match on the part after the last "@". Subdomains such as
// "x.vitbhopal.ac.in" are rejected on purpose.
export function isCollegeEmail(email) {
  if (typeof email !== 'string') return false
  const at = email.lastIndexOf('@')
  if (at === -1) return false
  const domain = email.slice(at + 1).trim().toLowerCase()
  return domain === COLLEGE_EMAIL_DOMAIN
}
