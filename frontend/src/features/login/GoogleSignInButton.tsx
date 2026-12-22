import { useEffect, useRef, useState } from 'react'
import { Box } from '@mui/material'
import { StatusAlert } from '../../components/ui/feedback/StatusAlert'
import { useTranslation } from 'react-i18next'
import type { AuthMode } from './loginForm.utils'

interface GoogleCredentialResponse {
  credential?: string
}

interface GoogleButtonOptions {
  type: 'icon'
  theme: 'outline'
  size: 'large'
  text: 'signup_with' | 'continue_with'
  shape: 'square'
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: {
            client_id: string
            callback: (response: GoogleCredentialResponse) => void
          }) => void
          renderButton: (
            parent: HTMLElement,
            options: GoogleButtonOptions,
          ) => void
        }
      }
    }
  }
}

interface GoogleSignInButtonProps {
  mode: AuthMode
  onCredential: (credential: string) => void
  onError: () => void
}

export function GoogleSignInButton({
  mode,
  onCredential,
  onError,
}: GoogleSignInButtonProps) {
  const { t } = useTranslation()
  const buttonContainer = useRef<HTMLDivElement>(null)
  const handlers = useRef({ onCredential, onError })
  const [loadFailed, setLoadFailed] = useState(false)
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID

  useEffect(() => {
    handlers.current = { onCredential, onError }
  }, [onCredential, onError])

  useEffect(() => {
    const container = buttonContainer.current
    if (!container || !clientId || loadFailed) {
      return
    }

    const reportError = () => {
      setLoadFailed(true)
      handlers.current.onError()
    }

    const renderGoogleButton = () => {
      if (!window.google || !buttonContainer.current) {
        reportError()
        return
      }

      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (response) => {
          if (!response.credential) {
            reportError()
            return
          }
          handlers.current.onCredential(response.credential)
        },
      })
      buttonContainer.current.replaceChildren()
      window.google.accounts.id.renderButton(buttonContainer.current, {
        type: 'icon',
        theme: 'outline',
        size: 'large',
        text: mode === 'signup' ? 'signup_with' : 'continue_with',
        shape: 'square',
      })
      const googleButton =
        buttonContainer.current.querySelector<HTMLElement>(
          '[role="button"]',
        )
      const googleLogo = googleButton?.querySelector<SVGElement>('svg')
      if (googleButton && googleLogo) {
        googleButton.style.position = 'relative'
        googleButton.style.display = 'flex'
        googleButton.style.alignItems = 'center'
        googleButton.style.justifyContent = 'center'
        googleLogo.style.position = 'absolute'
        googleLogo.style.left = '50%'
        googleLogo.style.top = '50%'
        googleLogo.style.transform = 'translate(-50%, -50%)'
        googleLogo.style.width = '24px'
        googleLogo.style.height = '24px'
      }
    }

    let script = document.querySelector<HTMLScriptElement>(
      '#google-identity-services',
    )
    if (!script) {
      script = document.createElement('script')
      script.id = 'google-identity-services'
      script.src = 'https://accounts.google.com/gsi/client'
      script.async = true
      script.defer = true
    }
    if (window.google) {
      renderGoogleButton()
      return
    }

    script.addEventListener('load', renderGoogleButton)
    script.addEventListener('error', reportError)
    if (!script.isConnected) {
      document.head.appendChild(script)
    }
    return () => {
      script.removeEventListener('load', renderGoogleButton)
      script.removeEventListener('error', reportError)
    }
  }, [clientId, loadFailed, mode])

  if (!clientId) {
    return (
      <StatusAlert severity="info">{t('auth.googleNotConfigured')}</StatusAlert>
    )
  }

  if (loadFailed) {
    return null
  }

  return (
    <Box
      ref={buttonContainer}
      sx={{
        boxSizing: 'border-box',
        display: 'flex',
        width: '100%',
        maxWidth: 496,
        minHeight: 56,
        alignSelf: 'center',
        alignItems: 'center',
        justifyContent: 'center',
        '& > div': {
          transform: 'scale(1.4)',
          transformOrigin: 'center',
        },
        '& > div [role="button"]:hover': {
          backgroundColor: (theme) => theme.palette.highlight,
        },
        '& > div [role="button"]:hover > div:first-of-type': {
          backgroundColor: (theme) => theme.palette.highlight,
        },
        '& > div [role="button"]:focus': {
          outline: 'none',
        },
        '& > div [role="button"]:focus-visible': {
          outline: (theme) => `2px solid ${theme.palette.highlight}`,
          outlineOffset: '2px',
        },
      }}
    />
  )
}
