import { Alert } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { ActionButton } from '../../../components/ui/actions/ActionButton'
import { Loading } from '../../../components/ui/feedback/Loading'
import { Flex } from '../../../components/ui/layout/Flex'
import { GenericModal } from '../../../components/ui/modals/GenericModal'
import { readSavedProfile } from '../../profile/profileStorage'
import { getRecipeDetailsPath } from '../../recipes/detail/RecipeDetailsRoutes'
import { RecipeDetailsContent } from '../../recipes/detail/RecipeDetailsContent'
import {
  toOwnedDetails,
  toPublishedDetails,
} from '../../recipes/detail/recipeDetails.utils'
import { useRecipeDetailsQuery } from '../../recipes/detail/useRecipeDetailsQuery'

interface MealPlannerRecipeDetailsDialogProps {
  recipeId: string
  onClose: () => void
}

export function MealPlannerRecipeDetailsDialog({
  recipeId,
  onClose,
}: MealPlannerRecipeDetailsDialogProps) {
  const { t } = useTranslation()
  const { data, loading, error } = useRecipeDetailsQuery(recipeId)
  const queriedRecipe = data?.recipeDetails
  const recipe = queriedRecipe
    ? queriedRecipe.isMine
      ? toOwnedDetails(queriedRecipe, (key) => t(key), readSavedProfile().image)
      : toPublishedDetails(queriedRecipe, (key) => t(key))
    : null

  const content = loading ? (
    <Loading label={t('recipeDetails.loading')} sx={{ minHeight: '100%' }} />
  ) : recipe ? (
    <RecipeDetailsContent
      key={recipe.id}
      recipe={recipe}
      embedded
      shareUrl={getRecipeDetailsPath(recipe.id)}
    />
  ) : (
    <Alert severity={error ? 'error' : 'info'}>
      {error ? t('recipeDetails.loadError') : t('recipeDetails.notAvailable')}
    </Alert>
  )

  return (
    <GenericModal
      open
      onClose={onClose}
      title={t('recipeDetails.pageLabel')}
      closeLabel={t('common.close')}
      panelSx={{
        width: 'min(96vw, 1240px)',
        maxWidth: 'none',
        height: 'min(92dvh, 960px)',
      }}
      content={content}
      footer={
        <Flex justify="flex-end">
          <ActionButton
            kind="secondary"
            text={t('common.close')}
            onClick={onClose}
            sx={{ borderColor: 'primary.main' }}
          />
        </Flex>
      }
    />
  )
}
