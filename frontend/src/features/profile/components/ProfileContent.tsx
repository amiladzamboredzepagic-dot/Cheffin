import { useTranslation } from 'react-i18next'
import { Tabs } from '../../../components/ui/tabs/Tabs'
import { ProfileTabPanel } from '../ProfilePage.styles'
import { PROFILE_TABS, type ProfileTab } from '../profileTabs'
import { ProfileCollectionsPanel } from './ProfileCollectionsPanel'
import { ProfileFollowersPanel } from './ProfileFollowersPanel'
import { ProfileFollowingPanel } from './ProfileFollowingPanel'
import { ProfileRecipesPanel } from './ProfileRecipesPanel'
import { ProfileSettingsPanel } from './ProfileSettingsPanel'
import type { MyRecipe } from '../../library/hooks/useMyRecipesQuery'
import type { CollectionRecipeImage } from '../../library/hooks/useCollectionRecipeImagesQuery'
import type { RecipeCollection } from '../../recipes/create/hooks/useMyCollectionsQuery'

interface ProfileContentProps {
  activeTab: ProfileTab
  isOwnProfile: boolean
  onTabChange: (tab: ProfileTab) => void
  publishedRecipes: MyRecipe[]
  recipesLoading: boolean
  recipesError?: Error
  collections: RecipeCollection[]
  collectionsLoading: boolean
  collectionsError?: Error
  collectionRecipes: CollectionRecipeImage[]
  collectionRecipesError?: Error
  onCollectionSelect: (collection: RecipeCollection) => void
}

export function ProfileContent({
  activeTab,
  isOwnProfile,
  onTabChange,
  publishedRecipes,
  recipesLoading,
  recipesError,
  collections,
  collectionsLoading,
  collectionsError,
  collectionRecipes,
  collectionRecipesError,
  onCollectionSelect,
}: ProfileContentProps) {
  const { t } = useTranslation()
  const tabs = [
    {
      value: PROFILE_TABS.recipes,
      label: `${t('profile.recipes')} ${publishedRecipes.length}`,
    },
    {
      value: PROFILE_TABS.collections,
      label: `${t('profile.collections')} ${collections.length}`,
    },
    ...(isOwnProfile
      ? [
          {
            value: PROFILE_TABS.following,
            label: t('profile.followingTab'),
          },
          {
            value: PROFILE_TABS.followers,
            label: t('profile.followers'),
          },
          {
            value: PROFILE_TABS.settings,
            label: t('profile.settingsTitle'),
          },
        ]
      : []),
  ]

  return (
    <ProfileTabPanel>
      <Tabs
        value={activeTab}
        options={tabs}
        onChange={onTabChange}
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
            recipes={publishedRecipes}
            loading={recipesLoading}
            error={recipesError}
          />
        ) : activeTab === PROFILE_TABS.collections ? (
          <ProfileCollectionsPanel
            collections={collections}
            loading={collectionsLoading}
            error={collectionsError}
            recipes={collectionRecipes}
            recipesError={collectionRecipesError}
            onCollectionSelect={onCollectionSelect}
          />
        ) : activeTab === PROFILE_TABS.following ? (
          <ProfileFollowingPanel />
        ) : activeTab === PROFILE_TABS.followers ? (
          <ProfileFollowersPanel />
        ) : (
          <ProfileSettingsPanel />
        )}
      </section>
    </ProfileTabPanel>
  )
}
