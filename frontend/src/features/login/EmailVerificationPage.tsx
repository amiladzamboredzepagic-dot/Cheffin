import { Button, Typography } from '@mui/material'
import { CheckCircle2 } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { StatusAlert } from '../../components/ui/feedback/StatusAlert'
import { Flex } from '../../components/ui/layout/Flex'
import { PageContainer } from '../../components/ui/layout/PageContainer'
import { useAuth } from '../../context/useAuth'

export function EmailVerificationPage() {
  const { t } = useTranslation()
  const { openLogin } = useAuth()
  const [searchParams] = useSearchParams()
  const status = searchParams.get('status')
  const email = searchParams.get('email') ?? ''
  const success = status === 'success'
  const message =
    status === 'success'
      ? 'auth.verificationSuccess'
      : status === 'expired'
        ? 'auth.verificationExpired'
        : 'auth.verificationInvalid'

  return (
    <PageContainer
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: 0,
      }}
    >
      <Flex
        direction="column"
        align="center"
        sx={{
          width: '100%',
          maxWidth: 560,
          p: { xs: 3, sm: 5 },
          textAlign: 'center',
          bgcolor: 'background.paper',
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 4,
          boxShadow: 4,
        }}
      >
        {success ? (
          <>
            <Flex
              align="center"
              justify="center"
              sx={{
                width: 76,
                height: 76,
                mx: 'auto',
                mb: 2.5,
                borderRadius: '50%',
                bgcolor: 'success.light',
                color: 'success.dark',
              }}
            >
              <CheckCircle2 size={38} aria-hidden="true" />
            </Flex>
            <Typography component="h1" variant="h4" sx={{ mb: 1.5 }}>
              {t('auth.verificationSuccessTitle')}
            </Typography>
            <Typography color="text.secondary">
              {t('auth.verificationSuccess')}
            </Typography>
            {email && (
              <Typography sx={{ mt: 1, fontWeight: 600, overflowWrap: 'anywhere' }}>
                {email}
              </Typography>
            )}
            <Button
              variant="contained"
              onClick={() => openLogin(email)}
              sx={{ mt: 4, minHeight: 48, px: 3, textTransform: 'none' }}
            >
              {t('auth.continueToSignIn')}
            </Button>
          </>
        ) : (
          <>
            <StatusAlert severity="error" sx={{ width: '100%', textAlign: 'center' }}>
              {t(message)}
            </StatusAlert>
            <Button
              component={Link}
              to="/"
              sx={{ mt: 2, textTransform: 'none' }}
            >
              {t('auth.backToApp')}
            </Button>
          </>
        )}
      </Flex>
    </PageContainer>
  )
}
