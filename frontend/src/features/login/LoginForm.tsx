import React, { useCallback, useEffect, useState } from 'react'
import { Button, Divider, IconButton } from '@mui/material'
import { CircleUserRound, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react'
import { Flex } from '../../components/ui/layout/Flex'
import { FormTextField } from '../../components/ui/forms/FormTextField'
import { SegmentedToggle } from '../../components/ui/forms/SegmentedToggle'
import { StatusAlert } from '../../components/ui/feedback/StatusAlert'
import { useAuth } from '../../context/useAuth'
import { useTranslation } from 'react-i18next'
import { AUTH_MODE, type AuthMode, submitLoginForm } from './loginForm.utils'
import { GoogleSignInButton } from './GoogleSignInButton'

interface LoginFormProps {
  authMode: AuthMode
  initialEmail?: string
  onAuthModeChange: (mode: AuthMode) => void
  onSubmit?: (values: { email: string; password: string }) => void
  onGoogleSuccess?: () => void
  onRegistrationEmailSent?: () => void
}

export function LoginForm({
  authMode,
  initialEmail = '',
  onAuthModeChange,
  onSubmit,
  onGoogleSuccess,
  onRegistrationEmailSent,
}: LoginFormProps) {
  const { t } = useTranslation()
  const { login, loginWithGoogle, register, resendVerificationEmail } =
    useAuth()

  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [resendingVerification, setResendingVerification] = useState(false)
  useEffect(() => {
    setEmail(initialEmail)
  }, [initialEmail])

  const authModes = [
    { value: AUTH_MODE.LOGIN, label: t('auth.login') },
    { value: AUTH_MODE.SIGNUP, label: t('auth.createAccount') },
  ] as const
  const canResendVerification =
    success === 'auth.verificationEmailSent' ||
    error === 'auth.emailNotVerified' ||
    error === 'auth.verificationEmailFailed' ||
    error === 'auth.verificationResendFailed'

  const handleGoogleCredential = useCallback(
    async (credential: string) => {
      setError(null)
      setSuccess(null)
      try {
        await loginWithGoogle(credential)
        onGoogleSuccess?.()
      } catch (authError) {
        console.error('Google sign-in request failed:', authError)
        setError('auth.googleSignInFailed')
      }
    },
    [loginWithGoogle, onGoogleSuccess],
  )

  const handleGoogleError = useCallback(() => {
    setError('auth.googleSignInFailed')
  }, [])

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault()
    return submitLoginForm({
      form: e.currentTarget,
      email,
      password,
      firstName,
      lastName,
      authMode,
      login,
      register,
      onSubmit,
      onRegistrationEmailSent,
      setError,
      setSuccess,
    })
  }

  const handleResendVerification = async () => {
    if (!email.trim()) {
      setError('auth.missingEmail')
      setSuccess(null)
      return
    }

    setError(null)
    setSuccess(null)
    setResendingVerification(true)
    try {
      await resendVerificationEmail(email)
      setSuccess('auth.verificationEmailSent')
    } catch (resendError) {
      console.error('Verification email resend failed:', resendError)
      setError('auth.verificationResendFailed')
    } finally {
      setResendingVerification(false)
    }
  }

  return (
    <Flex
      id="login-form"
      component="form"
      noValidate
      onSubmit={handleSubmit}
      direction="column"
      align="stretch"
      justify="flex-start"
      gap={3}
      sx={{
        width: '100%',
      }}
    >
      {error && <StatusAlert severity="error">{t(error)}</StatusAlert>}
      {success && <StatusAlert severity="success">{t(success)}</StatusAlert>}
      <SegmentedToggle
        value={authMode}
        options={authModes}
        onChange={(mode) => {
          onAuthModeChange(mode)
          setError(null)
          setSuccess(null)
        }}
        ariaLabel={t('auth.modeLabel')}
      />

      {authMode === AUTH_MODE.SIGNUP && (
        <Flex
          direction={{ xs: 'column', sm: 'row' }}
          align="flex-start"
          gap={2}
          sx={{ width: '100%' }}
        >
          <FormTextField
            id="first-name"
            name="first_name"
            type="text"
            required
            label={t('auth.firstName')}
            placeholder={t('auth.firstNamePlaceholder')}
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            startAdornment={<CircleUserRound aria-hidden="true" />}
            autoComplete="given-name"
            sx={{ flex: 1, minWidth: 0 }}
          />
          <FormTextField
            id="last-name"
            name="last_name"
            type="text"
            required
            label={t('auth.lastName')}
            placeholder={t('auth.lastNamePlaceholder')}
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            startAdornment={<CircleUserRound aria-hidden="true" />}
            autoComplete="family-name"
            sx={{ flex: 1, minWidth: 0 }}
          />
        </Flex>
      )}
      <Flex direction="column" align="stretch" gap={2} sx={{ width: '100%' }}>
        <FormTextField
          id="email"
          name="email"
          type="email"
          required
          label={t('auth.email')}
          placeholder={t('auth.emailPlaceholder')}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            setError(null)
            setSuccess(null)
          }}
          startAdornment={<Mail aria-hidden="true" />}
        />
        <FormTextField
          id="password"
          name="password"
          type={showPassword ? 'text' : 'password'}
          required
          minLength={authMode === AUTH_MODE.SIGNUP ? 8 : undefined}
          helperText={
            authMode === AUTH_MODE.SIGNUP
              ? t('auth.passwordRequirement')
              : undefined
          }
          label={t('auth.password')}
          placeholder={t('auth.passwordPlaceholder')}
          value={password}
          onChange={(e) => {
            setPassword(e.target.value)
            setError(null)
            setSuccess(null)
          }}
          startAdornment={<LockKeyhole aria-hidden="true" />}
          endAdornment={
            <IconButton
              aria-label={
                showPassword ? t('auth.hidePassword') : t('auth.showPassword')
              }
              onClick={() => setShowPassword((prev) => !prev)}
              edge="end"
              disableRipple
            >
              {showPassword ? (
                <EyeOff aria-hidden="true" />
              ) : (
                <Eye aria-hidden="true" />
              )}
            </IconButton>
          }
        />
      </Flex>
      {canResendVerification && (
        <Button
          type="button"
          size="small"
          disabled={resendingVerification || !email.trim()}
          onClick={() => void handleResendVerification()}
          sx={{ alignSelf: 'flex-start', textTransform: 'none' }}
        >
          {t(
            resendingVerification
              ? 'auth.resendingVerification'
              : 'auth.resendVerification',
          )}
        </Button>
      )}
      <Divider
        sx={(theme) => ({
          ...theme.typography.caption,
          color: theme.palette.text.secondary,
        })}
      >
        {t('auth.orContinueWithGoogle')}
      </Divider>
      <GoogleSignInButton
        mode={authMode}
        onCredential={handleGoogleCredential}
        onError={handleGoogleError}
      />
    </Flex>
  )
}
