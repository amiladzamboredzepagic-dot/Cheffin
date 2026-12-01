import { Alert } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router-dom'
import { RecipeCard } from '../../../components/RecipeCard'
import { SectionIntroduction } from '../../../components/ui/layout/SectionIntroduction'
import { Description } from '../../../components/ui/typography/Description'
import { Loading } from '../../../components/ui/feedback/Loading'
import { getRecipeAttributeTags } from '../../discovery/recipeTags'
import type { MyRecipe } from '../../library/hooks/useMyRecipesQuery'
import { RecipeGrid } from '../../library/LibraryPage.styles'
import { getRecipeDetailsPath } from '../../recipes/detail/RecipeDetailsRoutes'

export type ProfileRecipe = Pick<
  MyRecipe,
  | 'id'
  | 'title'
  | 'description'
  | 'prepTimeMinutes'
  | 'servings'
  | 'dietaryPreferences'
  | 'cuisine'
  | 'difficulty'
  | 'imageUrl'
  | 'photoContentType'
  | 'photoBase64'
>

interface ProfileRecipesPanelProps {
  recipes: ProfileRecipe[]
  loading: boolean
  error?: Error
  isOwnProfile?: boolean
}

export function ProfileRecipesPanel({
  recipes,
  loading,
  error,
  isOwnProfile = true,
}: ProfileRecipesPanelProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  return (
    <>
      <SectionIntroduction
        eyebrow={t(isOwnProfile ? 'profile.eyebrow' : 'profile.creatorEyebrow')}
        title={t(
          isOwnProfile ? 'profile.publishedRecipes' : 'profile.creatorRecipes',
        )}
        variant="compact"
      />
      {loading ? (
        <Loading label={t('library.loadingRecipes')} sx={{ mt: 2 }} />
      ) : error ? (
        <Alert severity="error" sx={{ mt: 2 }}>
          {t('library.recipesError')}
        </Alert>
      ) : recipes.length === 0 ? (
        <Description>
          {t(
            isOwnProfile
              ? 'profile.noPublishedRecipes'
              : 'profile.noCreatorRecipes',
          )}
        </Description>
      ) : (
        <RecipeGrid sx={{ mt: 2 }}>
          {recipes.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              title={recipe.title}
              imageUrl={
                recipe.photoBase64 && recipe.photoContentType
                  ? `data:${recipe.photoContentType};base64,${recipe.photoBase64}`
                  : (recipe.imageUrl ?? '')
              }
              imageAlt={recipe.title}
              tag={
                getRecipeAttributeTags(recipe, (key) => t(key)).join(' · ') ||
                undefined
              }
              metadata={t('library.recipeMetadata', {
                minutes: recipe.prepTimeMinutes,
                count: recipe.servings,
              })}
              context={recipe.description}
              showSaveButton={false}
              onOpen={() =>
                navigate(getRecipeDetailsPath(recipe.id), {
                  state: { returnTo: pathname },
                })
              }
              openLabel={t('discovery.viewRecipeTitle', {
                title: recipe.title,
              })}
              openTarget="page"
            />
          ))}
        </RecipeGrid>
      )}
    </>
  )
}
