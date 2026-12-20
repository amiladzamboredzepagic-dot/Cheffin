import { Alert } from '@mui/material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Loading } from '../../components/ui/feedback/Loading'
import { PageContainer } from '../../components/ui/layout/PageContainer'
import { Tabs } from '../../components/ui/tabs/Tabs'
import { useAuth } from '../../context/useAuth'
import { ProfileHeroSection } from './components/ProfileHeroSection'
import { ProfileIdentityCard } from './components/ProfileIdentityCard'
import { ProfileConnectionsPanel } from './components/ProfileConnectionsPanel'
import { ProfileRecipesPanel } from './components/ProfileRecipesPanel'
import { ProfilePage } from './ProfilePage'
import { ProfileLayout, ProfileTabPanel } from './ProfilePage.styles'
import { profileTabPath } from './profilePaths'
import { isProfileTab, PROFILE_TABS, type ProfileTab } from './profileTabs'
import { useUserProfileQuery } from './useUserProfileQuery'

export function OwnProfileRedirect({
  tab = PROFILE_TABS.recipes,
}: {
  tab?: ProfileTab
}) {
  const { t } = useTranslation()
  const { userId } = useAuth()
  if (!userId) {
    return (
      <PageContainer>
        <Alert severity="error">{t('profile.loadError')}</Alert>
      </PageContainer>
    )
  }
  return <Navigate to={profileTabPath(userId, tab)} replace />
}

export function ProfileBaseRedirect() {
  const { userId } = useParams()
  if (!userId) return <Navigate to="/profile" replace />
  return <Navigate to={profileTabPath(userId, PROFILE_TABS.recipes)} replace />
}

export function ProfileRoutePage() {
  const { userId, tab } = useParams()
  const { userId: viewerId } = useAuth()
  if (!userId) return <Navigate to="/profile" replace />
  if (!isProfileTab(tab)) {
    return (
      <Navigate to={profileTabPath(userId, PROFILE_TABS.recipes)} replace />
    )
  }
  if (viewerId?.toLowerCase() === userId.toLowerCase()) {
    return <ProfilePage userId={userId} activeTab={tab} />
  }
  if (
    tab !== PROFILE_TABS.recipes &&
    tab !== PROFILE_TABS.following &&
    tab !== PROFILE_TABS.followers
  ) {
    return (
      <Navigate to={profileTabPath(userId, PROFILE_TABS.recipes)} replace />
    )
  }
  return <CreatorProfile userId={userId} activeTab={tab} />
}

function CreatorProfile({
  userId,
  activeTab,
}: {
  userId: string
  activeTab:
    | typeof PROFILE_TABS.recipes
    | typeof PROFILE_TABS.following
    | typeof PROFILE_TABS.followers
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { data, loading, error } = useUserProfileQuery(userId)
  const [followOverride, setFollowOverride] = useState<{
    profileId: string
    isFollowing: boolean
    followersCount: number
  } | null>(null)
  if (loading) return <Loading label={t('profile.loading')} sx={{ flex: 1 }} />
  if (error || !data?.userProfile) {
    return (
      <PageContainer>
        <Alert severity={error ? 'error' : 'info'}>
          {t(error ? 'profile.loadError' : 'profile.notFound')}
        </Alert>
      </PageContainer>
    )
  }

  const profile = data.userProfile
  const displayName =
    [profile.firstName, profile.lastName].filter(Boolean).join(' ') ||
    t('profile.defaultName')
  const isFollowing =
    followOverride?.profileId === profile.id
      ? followOverride.isFollowing
      : profile.isFollowing
  const followersCount =
    followOverride?.profileId === profile.id
      ? followOverride.followersCount
      : profile.followersCount

  return (
    <PageContainer aria-labelledby="profile-page-title">
      <ProfileHeroSection isOwnProfile={false} />
      <ProfileLayout>
        <ProfileIdentityCard
          displayName={displayName}
          firstName={profile.firstName}
          lastName={profile.lastName}
          profile={{ image: profile.profileImage, description: '' }}
          recipeCount={profile.recipes.length}
          collectionCount={0}
          isOwnProfile={false}
          userId={profile.id}
          isFollowing={isFollowing}
          followersCount={followersCount}
          onFollowChange={(nextIsFollowing) =>
            setFollowOverride({
              profileId: profile.id,
              isFollowing: nextIsFollowing,
              followersCount: Math.max(
                0,
                followersCount + (nextIsFollowing ? 1 : -1),
              ),
            })
          }
        />
        <ProfileTabPanel>
          <Tabs
            value={activeTab}
            options={[
              {
                value: PROFILE_TABS.recipes,
                label: `${t('profile.recipes')} ${profile.recipes.length}`,
              },
              {
                value: PROFILE_TABS.following,
                label: t('profile.followingTab'),
              },
              {
                value: PROFILE_TABS.followers,
                label: t('profile.followers'),
              },
            ]}
            onChange={(tab) => navigate(profileTabPath(profile.id, tab))}
            ariaLabel={t('profile.contentTabs')}
            idPrefix="profile-tab"
            panelId="profile-content"
          />
          <section
            id="profile-content"
            role="tabpanel"
            aria-labelledby={`profile-tab-${activeTab}`}
          >
            {activeTab === PROFILE_TABS.recipes ? (
              <ProfileRecipesPanel
                recipes={profile.recipes}
                loading={false}
                isOwnProfile={false}
              />
            ) : activeTab === PROFILE_TABS.following ? (
              <ProfileConnectionsPanel
                users={profile.following}
                loading={false}
                error={false}
                title={t('profile.creatorFollowingTitle', {
                  name: displayName,
                })}
                emptyMessage={t('profile.creatorNoFollowing')}
                errorMessage={t('profile.loadError')}
                eyebrow={t('profile.creatorEyebrow')}
              />
            ) : (
              <ProfileConnectionsPanel
                users={profile.followers}
                loading={false}
                error={false}
                title={t('profile.creatorFollowersTitle', {
                  name: displayName,
                })}
                emptyMessage={t('profile.creatorNoFollowers')}
                errorMessage={t('profile.loadError')}
                eyebrow={t('profile.creatorEyebrow')}
              />
            )}
          </section>
        </ProfileTabPanel>
      </ProfileLayout>
    </PageContainer>
  )
}
