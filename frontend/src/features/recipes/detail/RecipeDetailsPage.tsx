import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { FeedbackSnackbar } from '../../../components/ui/feedback/FeedbackSnackbar'
import { Loading } from '../../../components/ui/feedback/Loading'
import { readSavedProfile } from '../../profile/profileStorage'
import {
  getSavedRecipeNavigationState,
  toOwnedDetails,
  toPublishedDetails,
} from './recipeDetails.utils'
import { RecipeDetailsContent } from './RecipeDetailsContent'
import { useRecipeDetailsQuery } from './useRecipeDetailsQuery'

export function RecipeDetailsPage() {
  const { t } = useTranslation()
  const { recipeId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const savedRecipeNavigationState = getSavedRecipeNavigationState(
    location.state,
  )
  const { data, loading, error } = useRecipeDetailsQuery(recipeId)
  const queriedRecipe = data?.recipeDetails
  const recipe = queriedRecipe
    ? queriedRecipe.isMine
      ? toOwnedDetails(queriedRecipe, (key) => t(key), readSavedProfile().image)
      : toPublishedDetails(
          queriedRecipe,
          (key) => t(key),
          savedRecipeNavigationState?.isSaved,
          savedRecipeNavigationState?.collectionName,
        )
    : null

  if (loading) {
    return <Loading label={t('recipeDetails.loading')} sx={{ flex: 1 }} />
  }

  if (!recipe) {
    return (
      <FeedbackSnackbar
        open
        severity={error ? 'error' : 'info'}
        message={
          error ? t('recipeDetails.loadError') : t('recipeDetails.notAvailable')
        }
        onClose={() => navigate('/explore', { replace: true })}
      />
    )
  }

  return <RecipeDetailsContent key={recipe.id} recipe={recipe} />
}
