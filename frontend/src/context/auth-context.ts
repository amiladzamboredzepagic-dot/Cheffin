import { createContext } from 'react'

export interface AuthResponse {
  access_token: string
  user_id: string
  first_name?: string
  last_name?: string
  profile_image?: string | null
  role: string
}

export type AuthMode = 'login' | 'signup'

export interface AuthContextValue {
  accessToken: string | null
  userId: string | null
  isAuthenticated: boolean
  firstName: string | null
  lastName: string | null
  profileImage: string | null
  role: string | null
  isAdmin: boolean
  login: (email: string, password: string) => Promise<AuthResponse>
  loginWithGoogle: (credential: string) => Promise<AuthResponse>
  register: (
    email: string,
    password: string,
    firstName: string,
    lastName: string,
  ) => Promise<void>
  resendVerificationEmail: (email: string) => Promise<void>
  updateProfileNames: (
    firstName: string,
    lastName: string,
    profileImage: string | null,
  ) => Promise<void>
  loginLoading: boolean
  googleLoading: boolean
  registerLoading: boolean
  logout: () => Promise<void>
  loading: boolean
  authModalOpen: boolean
  authMode: AuthMode
  loginEmail: string
  setAuthMode: (mode: AuthMode) => void
  openLogin: (email?: string) => void
  openSignup: () => void
  closeAuthModal: () => void
  requireAuthentication: () => void
}

export class AuthRequestError extends Error {
  readonly status: number

  constructor(status: number) {
    super(`Authentication request failed with status ${status}`)
    this.status = status
  }
}

export const AuthContext = createContext<AuthContextValue | null>(null)
