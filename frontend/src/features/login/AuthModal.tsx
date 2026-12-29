import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SubmitButton } from '../../components/ui/actions/SubmitButton'
import { GenericModal } from '../../components/ui/modals/GenericModal'
import { useAuth } from '../../context/useAuth'
import { AUTH_MODE, type AuthMode } from './loginForm.utils'
import { LoginForm } from './LoginForm'

interface AuthModalProps {
  open: boolean
  authMode: AuthMode
  initialEmail: string
  onClose: () => void
  onAuthModeChange: (mode: AuthMode) => void
  onSubmit: () => void
}

export function AuthModal({
  open,
  authMode,
  initialEmail,
  onClose,
  onAuthModeChange,
  onSubmit,
}: AuthModalProps) {
  const { t } = useTranslation()
  const { loginLoading, googleLoading, registerLoading } = useAuth()
  const [verificationEmailSent, setVerificationEmailSent] = useState(false)
  const isLogin = authMode === AUTH_MODE.LOGIN
  const handleClose = () => {
    setVerificationEmailSent(false)
    onClose()
  }
  const handleAuthModeChange = (mode: AuthMode) => {
    setVerificationEmailSent(false)
    onAuthModeChange(mode)
  }

  return (
    <GenericModal
      open={open}
      onClose={handleClose}
      eyebrow={t(isLogin ? 'auth.loginEyebrow' : 'auth.createAccountEyebrow')}
      title={t(isLogin ? 'auth.login' : 'auth.createAccount')}
      description={t(
        isLogin ? 'auth.loginDescription' : 'auth.createAccountDescription',
      )}
      closeLabel={t('common.close')}
      footerSx={{ borderTop: 'none' }}
      content={
        <LoginForm
          authMode={authMode}
          initialEmail={initialEmail}
          onAuthModeChange={handleAuthModeChange}
          onSubmit={onSubmit}
          onGoogleSuccess={onSubmit}
          onRegistrationEmailSent={() => setVerificationEmailSent(true)}
        />
      }
      footer={
        <SubmitButton
          form="login-form"
          disabled={verificationEmailSent}
          loading={loginLoading || googleLoading || registerLoading}
        >
          {isLogin ? t('auth.login') : t('auth.createAccount')}
        </SubmitButton>
      }
    />
  )
}
