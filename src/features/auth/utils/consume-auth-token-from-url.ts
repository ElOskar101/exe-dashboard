import { _base64Decode } from '@/utils/common'
import { clearAuthToken, clearStoredUser, consumeStoredAuthReturnUrl, saveAuthToken } from '../lib/auth-session'

const getSafeReturnUrl = (returnUrlCandidate: string | null, fallbackUrl: string) => {
  try {
    const returnUrl = new URL(returnUrlCandidate ?? fallbackUrl, window.location.origin)

    if (returnUrl.origin !== window.location.origin) {
      return '/'
    }

    return `${returnUrl.pathname}${returnUrl.search}${returnUrl.hash}`
  } catch {
    return '/'
  }
}

export const consumeAuthTokenFromUrl = () => {
  const url = new URL(window.location.href)
  const token = url.searchParams.get('key')

  if (!token) {
    return false
  }

  url.searchParams.delete('key')

  // A deep link that carries its own token keeps its path and query after the reload.
  // Otherwise the token came from the login redirect, so return to where the user was before logging in.
  const currentUrl = `${url.pathname}${url.search}${url.hash}`
  const isDeepLink = url.pathname !== '/' || url.search !== ''
  const storedReturnUrl = consumeStoredAuthReturnUrl()
  const returnUrl = getSafeReturnUrl(isDeepLink ? currentUrl : storedReturnUrl, currentUrl)

  window.history.replaceState({}, '', url.toString())

  try {
    saveAuthToken(_base64Decode(token))
    clearStoredUser()
    window.location.replace(returnUrl)
    return true
  } catch {
    clearAuthToken()
    window.location.replace('/')
    return false
  }
}
