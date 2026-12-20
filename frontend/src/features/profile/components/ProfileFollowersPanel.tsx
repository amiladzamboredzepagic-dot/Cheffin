import { useTranslation } from 'react-i18next'
import { ProfileConnectionsPanel } from './ProfileConnectionsPanel'
import { useMyFollowersQuery } from '../useMyFollowersQuery'

export function ProfileFollowersPanel() {
  const { t } = useTranslation()
  const { data, loading, error } = useMyFollowersQuery()

  return (
    <ProfileConnectionsPanel
      users={data?.myFollowers ?? []}
      loading={loading}
      error={Boolean(error)}
      title={t('profile.followersTitle')}
      emptyMessage={t('profile.noFollowers')}
      errorMessage={t('profile.followersError')}
    />
  )
}
