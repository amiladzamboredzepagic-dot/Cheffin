import { Button, Stack } from '@mui/material'
import { ArrowRight, Bookmark } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { ActionButton } from '../../../../components/ui/actions/ActionButton'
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
  const saveSource =
    recipe.source === RECIPE_DETAILS_SOURCE.PUBLISHED
      ? recipe.saveSource
      : undefined

  if (!saveSource && recipe.source !== RECIPE_DETAILS_SOURCE.MINE) return null

  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={1.25}
      sx={{ mt: 2 }}
    >
      {saveSource && (
        <ActionButton
          kind="primary"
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
          sx={{ alignSelf: 'flex-start', maxWidth: '100%', px: 2.5, py: 1.25 }}
        />
      )}
      {recipe.source === RECIPE_DETAILS_SOURCE.MINE && (
        <Button
          variant="outlined"
          startIcon={<ArrowRight size={17} />}
          onClick={() => navigate(getRecipeEditPath(recipe.id))}
          sx={{
            flex: 1,
            py: 1.25,
            borderColor: 'divider',
            color: 'text.label',
          }}
        >
          {t('recipeDetails.editRecipe')}
        </Button>
      )}
    </Stack>
  )
}
