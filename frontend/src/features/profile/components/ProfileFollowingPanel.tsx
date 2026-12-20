import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { Loading } from '../../../components/ui/feedback/Loading'
import { StatusAlert } from '../../../components/ui/feedback/StatusAlert'
import { SectionIntroduction } from '../../../components/ui/layout/SectionIntroduction'
import { Description } from '../../../components/ui/typography/Description'
import { ProfileFollowingList } from './ProfileFollowingList'
import { profileTabPath } from '../profilePaths'
import { PROFILE_TABS } from '../profileTabs'
import { useMyFollowingQuery } from '../useMyFollowingQuery'

export function ProfileFollowingPanel() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { data, loading, error } = useMyFollowingQuery()
  const followedUsers = data?.myFollowing ?? []

  return (
    <>
      <SectionIntroduction
        eyebrow={t('profile.eyebrow')}
        title={t('profile.followingTitle')}
        variant="compact"
      />
      {loading ? (
        <Loading label={t('profile.loading')} sx={{ mt: 2 }} />
      ) : error ? (
        <StatusAlert severity="error" sx={{ mt: 2 }}>
          {t('profile.followingError')}
        </StatusAlert>
      ) : followedUsers.length === 0 ? (
        <Description>{t('profile.noFollowing')}</Description>
      ) : (
        <ProfileFollowingList
          users={followedUsers}
          onSelectUser={(userId) =>
            navigate(profileTabPath(userId, PROFILE_TABS.recipes))
          }
        />
      )}
    </>
  )
}
