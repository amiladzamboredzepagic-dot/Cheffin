import { Stack } from '@mui/material'
import { Bookmark } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router-dom'
import { ActionButton } from '../../../../components/ui/actions/ActionButton'
import { RecipeLikeButton } from '../../../../components/RecipeLikeButton'
import { getRecipeEditPath } from '../../edit/RecipeEditRoutes'
import { RECIPE_DETAILS_SOURCE } from '../recipeDetails.constants'
import type { RecipeDetailsData } from '../recipeDetails.types'

interface RecipeOverviewActionsProps {
  recipe: RecipeDetailsData
  isSaved: boolean
  savedCollectionName: string | null | undefined
  saving: boolean
  removing: boolean
  onSave: () => void
}

export function RecipeOverviewActions({
  recipe,
  isSaved,
  savedCollectionName,
  saving,
  removing,
  onSave,
}: RecipeOverviewActionsProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { state } = useLocation()
  const saveSource =
    recipe.source === RECIPE_DETAILS_SOURCE.PUBLISHED
      ? recipe.saveSource
      : undefined

  if (!saveSource && recipe.source !== RECIPE_DETAILS_SOURCE.MINE) return null

  return (
    <Stack direction="row" spacing={1.25} sx={{ flexWrap: 'wrap' }}>
      {saveSource && !saveSource.isMine && (
        <RecipeLikeButton
          recipeId={recipe.id}
          title={recipe.title}
          liked={recipe.isLiked}
          likesCount={recipe.likesCount}
          display="action"
        />
      )}
      {saveSource && (
        <ActionButton
          kind="secondary"
          startIcon={
            <Bookmark size={17} fill={isSaved ? 'currentColor' : 'none'} />
          }
          onClick={() => onSave()}
          disabled={saving || removing}
          aria-pressed={isSaved}
          text={
            isSaved
              ? savedCollectionName
                ? t('recipeDetails.savedButton', {
                    collectionName: savedCollectionName,
                  })
                : t('recipeDetails.savedButtonWithoutCollection')
              : t('recipeDetails.saveButton')
          }
          sx={{
            maxWidth: '100%',
            height: 42,
            px: 2.25,
            borderRadius: 999,
            border: 'none',
            backgroundColor: 'background.paper',
            color: isSaved ? 'primary.main' : 'text.primary',
            '&:hover': {
              backgroundColor: 'background.paper',
            },
          }}
        />
      )}
      {recipe.source === RECIPE_DETAILS_SOURCE.MINE && (
        <ActionButton
          text={t('recipeDetails.editRecipe')}
          onClick={() =>
            navigate(getRecipeEditPath(recipe.id), {
              state: { fromRecipeDetails: true, recipeDetailsState: state },
            })
          }
          sx={{ maxWidth: '100%', px: 2.5, borderRadius: 5 }}
        />
      )}
    </Stack>
  )
}
