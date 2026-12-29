import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  apolloClient,
  setAccessTokenGetter,
  setAccessTokenRefresher,
} from '../apolloClient'
import { API_ENDPOINTS } from '../constants/apiEndpoints'
import { USER_ROLES } from '../constants/roles'
import { Loading } from '../components/ui/feedback/Loading'
import { useTranslation } from 'react-i18next'
import {
  AuthContext,
  AuthRequestError,
  type AuthMode,
  type AuthResponse,
} from './auth-context'

const ACCESS_TOKEN_REFRESH_INTERVAL_MS = 12 * 60 * 1000

function isAuthResponse(data: unknown): data is AuthResponse {
  return (
    typeof data === 'object' &&
    data !== null &&
    'access_token' in data &&
    typeof data.access_token === 'string' &&
    'user_id' in data &&
    typeof data.user_id === 'string' &&
    data.user_id.length > 0 &&
    (!('first_name' in data) || typeof data.first_name === 'string') &&
    (!('last_name' in data) || typeof data.last_name === 'string') &&
    (!('profile_image' in data) ||
      data.profile_image === null ||
      typeof data.profile_image === 'string') &&
    'role' in data &&
    typeof data.role === 'string'
  )
}

async function readAuthResponse(response: Response): Promise<AuthResponse> {
  const data: unknown = await response.json()
  if (!isAuthResponse(data)) {
    throw new Error('Invalid authentication response')
  }
  return data
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const { t } = useTranslation()

  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [userId, setUserId] = useState<string | null>(null)
  const [firstName, setFirstName] = useState<string | null>(null)
  const [lastName, setLastName] = useState<string | null>(null)
  const [profileImage, setProfileImage] = useState<string | null>(null)
  const [role, setRole] = useState<string | null>(null)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authMode, setAuthMode] = useState<AuthMode>('login')
  const [loginEmail, setLoginEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [loginLoading, setLoginLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [registerLoading, setRegisterLoading] = useState(false)

  const updateAccessToken = useCallback((token: string | null) => {
    setAccessTokenGetter(() => token)
    setAccessToken(token)
  }, [])

  const setAuthenticatedUser = useCallback(
    (data: AuthResponse) => {
      updateAccessToken(data.access_token)
      setUserId(data.user_id)
      setFirstName(data.first_name || null)
      setLastName(data.last_name || null)
      setProfileImage(data.profile_image ?? null)
      setRole(data.role)
    },
    [updateAccessToken],
  )

  const clearAuthenticatedUser = useCallback(() => {
    updateAccessToken(null)
    setUserId(null)
    setFirstName(null)
    setLastName(null)
    setProfileImage(null)
    setRole(null)
  }, [updateAccessToken])

  const refreshAccessToken = useCallback(async () => {
    const response = await fetch(API_ENDPOINTS.auth.refresh, {
      method: 'POST',
      credentials: 'include',
    })

    if (response.status === 401) {
      await apolloClient.clearStore()
      clearAuthenticatedUser()
      return null
    }
    if (!response.ok) {
      throw new AuthRequestError(response.status)
    }

    const data = await readAuthResponse(response)
    setAuthenticatedUser(data)
    return data.access_token
  }, [clearAuthenticatedUser, setAuthenticatedUser])

  useEffect(() => {
    setAccessTokenRefresher(refreshAccessToken)
    return () => setAccessTokenRefresher(null)
  }, [refreshAccessToken])

  useEffect(() => {
    if (!accessToken) return

    const timer = window.setTimeout(() => {
      void refreshAccessToken().catch((error) =>
        console.error('Failed to refresh auth session:', error),
      )
    }, ACCESS_TOKEN_REFRESH_INTERVAL_MS)

    return () => window.clearTimeout(timer)
  }, [accessToken, refreshAccessToken])

  useEffect(() => {
    void refreshAccessToken()
      .catch((error) => console.error('Failed to restore auth session:', error))
      .finally(() => setLoading(false))
  }, [refreshAccessToken])

  const authenticate = async (
    endpoint: string,
    email: string,
    password: string,
  ): Promise<AuthResponse> => {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password }),
    })

    if (!response.ok) {
      throw new AuthRequestError(response.status)
    }

    const data = await readAuthResponse(response)
    setAuthenticatedUser(data)
    return data
  }

  const login = async (email: string, password: string) => {
    setLoginLoading(true)
    try {
      return await authenticate(API_ENDPOINTS.auth.login, email, password)
    } finally {
      setLoginLoading(false)
    }
  }

  const loginWithGoogle = useCallback(
    async (credential: string) => {
      setGoogleLoading(true)
      try {
        const response = await fetch(API_ENDPOINTS.auth.google, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ credential }),
        })

        if (!response.ok) {
          throw new AuthRequestError(response.status)
        }

        const data = await readAuthResponse(response)
        setAuthenticatedUser(data)
        return data
      } finally {
        setGoogleLoading(false)
      }
    },
    [setAuthenticatedUser],
  )

  const register = async (
    email: string,
    password: string,
    firstName: string,
    lastName: string,
  ): Promise<void> => {
    setRegisterLoading(true)
    try {
      const response = await fetch(API_ENDPOINTS.auth.register, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          first_name: firstName,
          last_name: lastName,
        }),
      })
      if (!response.ok) {
        throw new AuthRequestError(response.status)
      }
    } finally {
      setRegisterLoading(false)
    }
  }

  const resendVerificationEmail = async (email: string) => {
    const response = await fetch(API_ENDPOINTS.auth.resendVerification, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    if (!response.ok) {
      throw new AuthRequestError(response.status)
    }
  }

  const updateProfileNames = async (
    firstName: string,
    lastName: string,
    profileImage: string | null,
  ) => {
    if (!accessToken) {
      throw new Error('Cannot update profile names without authentication')
    }

    const response = await fetch(API_ENDPOINTS.auth.profile, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      credentials: 'include',
      body: JSON.stringify({
        first_name: firstName,
        last_name: lastName,
        profile_image: profileImage,
      }),
    })

    if (!response.ok) {
      throw new AuthRequestError(response.status)
    }

    const data = await readAuthResponse(response)
    updateAccessToken(data.access_token)
    setUserId(data.user_id)
    setFirstName(data.first_name || null)
    setLastName(data.last_name || null)
    setProfileImage(data.profile_image ?? null)
    setRole(data.role)
  }

  const logout = async () => {
    const response = await fetch(API_ENDPOINTS.auth.logout, {
      method: 'POST',
      credentials: 'include',
    })

    if (!response.ok) {
      throw new AuthRequestError(response.status)
    }

    await apolloClient.clearStore()
    clearAuthenticatedUser()
  }

  const openLogin = (email = '') => {
    setLoginEmail(email)
    setAuthMode('login')
    setAuthModalOpen(true)
  }

  const openSignup = () => {
    setAuthMode('signup')
    setAuthModalOpen(true)
  }

  const closeAuthModal = () => setAuthModalOpen(false)

  const requireAuthentication = useCallback(() => {
    setAuthMode('login')
    setAuthModalOpen(true)
    navigate('/', { replace: true })
  }, [navigate])

  return (
    <AuthContext.Provider
      value={{
        accessToken,
        userId,
        isAuthenticated: Boolean(accessToken),
        firstName,
        lastName,
        profileImage,
        role,
        isAdmin: role === USER_ROLES.ADMIN,
        login,
        loginWithGoogle,
        register,
        resendVerificationEmail,
        updateProfileNames,
        loginLoading,
        googleLoading,
        registerLoading,
        logout,
        loading,
        authModalOpen,
        authMode,
        loginEmail,
        setAuthMode,
        openLogin,
        openSignup,
        closeAuthModal,
        requireAuthentication,
      }}
    >
      {loading ? (
        <Loading label={t('common.loading')} sx={{ minHeight: '100vh' }} />
      ) : (
        children
      )}
    </AuthContext.Provider>
  )
}
