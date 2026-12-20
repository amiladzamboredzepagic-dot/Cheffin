import { useTranslation } from 'react-i18next'
import { ProfileConnectionsPanel } from './ProfileConnectionsPanel'
import { useMyFollowingQuery } from '../useMyFollowingQuery'

export function ProfileFollowingPanel() {
  const { t } = useTranslation()
  const { data, loading, error } = useMyFollowingQuery()

  return (
    <ProfileConnectionsPanel
      users={data?.myFollowing ?? []}
      loading={loading}
      error={Boolean(error)}
      title={t('profile.followingTitle')}
      emptyMessage={t('profile.noFollowing')}
      errorMessage={t('profile.followingError')}
    />
  )
}
