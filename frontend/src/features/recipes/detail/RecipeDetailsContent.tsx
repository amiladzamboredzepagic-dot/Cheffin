import { useState } from 'react'
import { Box, Snackbar } from '@mui/material'
import { useTranslation } from 'react-i18next'
import { FeedbackSnackbar } from '../../../components/ui/feedback/FeedbackSnackbar'
import { PageContainer } from '../../../components/ui/layout/PageContainer'
import { useDiscoveryRecipeSaving } from '../../discovery/hooks/useDiscoveryRecipeSaving'
import { SavePublicRecipeDialog } from '../../discovery/components/SavePublicRecipeDialog'
import { RecipeDetailsOverview } from './components/RecipeDetailsOverview'
import { RecipeIngredients } from './components/RecipeIngredients'
import { RecipeInstructions } from './components/RecipeInstructions'
import { RECIPE_DETAILS_SOURCE } from './recipeDetails.constants'
import type { RecipeDetailsData } from './recipeDetails.types'
import { shareRecipe } from './shareRecipe.utils'

export type {
  RecipeDetailIngredient,
  RecipeDetailStep,
  RecipeDetailsData,
} from './recipeDetails.types'

export function RecipeDetailsContent({
  recipe,
}: {
  recipe: RecipeDetailsData
}) {
  const { t } = useTranslation()
  const [multiplier, setMultiplier] = useState(1)
  const servings = (recipe.servings ?? 1) * multiplier
  const [notice, setNotice] = useState('')

  const {
    savedRecipeIds,
    savedRecipeCollectionNames,
    saving,
    removing,
    saveErrorOpen,
    saveDialogError,
    recipeToSave,
    handleSaveChange,
    handleSaveRecipe,
    closeSaveDialog,
    closeSaveError,
  } = useDiscoveryRecipeSaving({
    initialSavedRecipes:
      recipe.source !== RECIPE_DETAILS_SOURCE.PUBLISHED
        ? []
        : recipe.initialSavedStatus === undefined
          ? undefined
          : recipe.initialSavedStatus
            ? [
                {
                  recipeId: recipe.id,
                  collectionName: recipe.initialSavedCollectionName ?? null,
                },
              ]
            : [],
  })

  const saveSource =
    recipe.source === RECIPE_DETAILS_SOURCE.PUBLISHED
      ? recipe.saveSource
      : undefined
  const isSaved =
    recipe.source === RECIPE_DETAILS_SOURCE.PUBLISHED &&
    savedRecipeIds.has(recipe.id)
  const savedCollectionName = savedRecipeCollectionNames.get(recipe.id)

  const handleShare = async () => {
    const result = await shareRecipe(recipe.title, window.location.href)
    if (result === 'copied') {
      setNotice(t('recipeDetails.linkCopied'))
    } else if (result === 'unavailable') {
      setNotice(t('recipeDetails.shareUnavailable'))
    }
  }

  return (
    <PageContainer
      aria-label={t('recipeDetails.pageLabel')}
      sx={{
        color: 'text.primary',
        backgroundColor: 'background.default',
        p: { xs: 0, sm: 0, md: 0 },
        mt: -2,
      }}
    >
      <RecipeDetailsOverview
        recipe={recipe}
        servings={servings}
        isSaved={isSaved}
        savedCollectionName={savedCollectionName}
        saving={saving}
        removing={removing}
        onShare={handleShare}
        onSave={() => {
          if (saveSource) handleSaveChange(saveSource)
        }}
      />
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 0.72fr) 1fr' },
          gap: { xs: 4, md: 5 },
          alignItems: 'start',
          maxWidth: 1120,
          mx: 'auto',
          px: { xs: 2, sm: 3, md: 4 },
          pt: { xs: 4, md: 5 },
          pb: { xs: 6, md: 10 },
        }}
      >
        <RecipeIngredients
          recipe={recipe}
          multiplier={multiplier}
          setMultiplier={setMultiplier}
        />
        <RecipeInstructions recipe={recipe} />
      </Box>

      <Snackbar
        open={Boolean(notice)}
        autoHideDuration={3500}
        onClose={() => setNotice('')}
        message={notice}
      />
      {recipe.source === RECIPE_DETAILS_SOURCE.PUBLISHED && (
        <SavePublicRecipeDialog
          key={recipeToSave?.id ?? 'closed'}
          recipe={recipeToSave}
          loading={saving}
          errorMessage={saveDialogError}
          onClose={closeSaveDialog}
          onSave={handleSaveRecipe}
        />
      )}
      <FeedbackSnackbar
        open={saveErrorOpen}
        severity="error"
        message={t('discovery.saveRecipeFailed')}
        onClose={closeSaveError}
      />
    </PageContainer>
  )
}
