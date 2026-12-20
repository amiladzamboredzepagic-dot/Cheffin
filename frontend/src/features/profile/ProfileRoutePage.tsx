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
import { ProfileRecipesPanel } from './components/ProfileRecipesPanel'
import { ProfilePage } from './ProfilePage'
import { ProfileLayout, ProfileTabPanel } from './ProfilePage.styles'
import { profileTabPath } from './profilePaths'
import type { ProfileTab } from './profile.types'
import { useUserProfileQuery } from './useUserProfileQuery'

function isProfileTab(tab: string | undefined): tab is ProfileTab {
  return tab === 'recipes' || tab === 'collections' || tab === 'settings'
}

export function OwnProfileRedirect({ tab = 'recipes' }: { tab?: ProfileTab }) {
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
  return <Navigate to={profileTabPath(userId, 'recipes')} replace />
}

export function ProfileRoutePage() {
  const { userId, tab } = useParams()
  const { userId: viewerId } = useAuth()
  if (!userId) return <Navigate to="/profile" replace />
  if (!isProfileTab(tab)) {
    return <Navigate to={profileTabPath(userId, 'recipes')} replace />
  }
  if (viewerId?.toLowerCase() === userId.toLowerCase()) {
    return <ProfilePage userId={userId} activeTab={tab} />
  }
  if (tab !== 'recipes') {
    return <Navigate to={profileTabPath(userId, 'recipes')} replace />
  }
  return <CreatorProfile userId={userId} />
}

function CreatorProfile({ userId }: { userId: string }) {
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
            value="recipes"
            options={[
              {
                value: 'recipes',
                label: `${t('profile.recipes')} ${profile.recipes.length}`,
              },
            ]}
            onChange={() => navigate(profileTabPath(profile.id, 'recipes'))}
            ariaLabel={t('profile.contentTabs')}
            idPrefix="profile-tab"
            panelId="profile-content"
          />
          <section
            id="profile-content"
            role="tabpanel"
            aria-labelledby="profile-tab-recipes"
          >
            <ProfileRecipesPanel
              recipes={profile.recipes}
              loading={false}
              isOwnProfile={false}
            />
          </section>
        </ProfileTabPanel>
      </ProfileLayout>
    </PageContainer>
  )
}
