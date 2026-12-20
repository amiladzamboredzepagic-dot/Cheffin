import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { Loading } from '../../../components/ui/feedback/Loading'
import { StatusAlert } from '../../../components/ui/feedback/StatusAlert'
import { SectionIntroduction } from '../../../components/ui/layout/SectionIntroduction'
import { Description } from '../../../components/ui/typography/Description'
import { profileTabPath } from '../profilePaths'
import { PROFILE_TABS } from '../profileTabs'
import type { ProfileConnectionUser } from '../profile.types'
import { ProfileUserList } from './ProfileUserList'

export function ProfileConnectionsPanel({
  users,
  loading,
  error,
  title,
  emptyMessage,
  errorMessage,
  eyebrow,
}: {
  users: ProfileConnectionUser[]
  loading: boolean
  error: boolean
  title: string
  emptyMessage: string
  errorMessage: string
  eyebrow?: string
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <>
      <SectionIntroduction
        eyebrow={eyebrow ?? t('profile.eyebrow')}
        title={title}
        variant="compact"
      />
      {loading ? (
        <Loading label={t('profile.loading')} sx={{ mt: 2 }} />
      ) : error ? (
        <StatusAlert severity="error" sx={{ mt: 2 }}>
          {errorMessage}
        </StatusAlert>
      ) : users.length === 0 ? (
        <Description>{emptyMessage}</Description>
      ) : (
        <ProfileUserList
          users={users}
          onSelectUser={(userId) =>
            navigate(profileTabPath(userId, PROFILE_TABS.recipes))
          }
        />
      )}
    </>
  )
}
