import { useTranslation } from 'react-i18next'
import { RecipeNutritionFacts } from '../../detail/components/RecipeNutritionFacts'
import type { RecipeNutritionInput } from '../../recipes.graphql'
import type { RecipeNutritionLookupStatus } from '../hooks/useRecipeNutritionEstimate'
import { ManualSectionHint } from './WriteYourOwnRecipe.styles'

interface RecipePreviewNutritionProps {
  nutrition: RecipeNutritionInput | null | undefined
  status: RecipeNutritionLookupStatus
  errorMessage?: string
  incompleteMessage?: string
}

export function RecipePreviewNutrition({
  nutrition,
  status,
  errorMessage,
  incompleteMessage,
}: RecipePreviewNutritionProps) {
  const { t } = useTranslation()

  if (nutrition?.source === 'usda_food_data_central') {
    return (
      <RecipeNutritionFacts
        nutrition={{ ...nutrition, source: 'usda_food_data_central' }}
      />
    )
  }

  return (
    <ManualSectionHint role="status">
      {errorMessage ??
        incompleteMessage ??
        t(
          status === 'error'
            ? 'recipeCreate.nutritionLookupError'
            : status === 'incomplete'
              ? 'recipeCreate.nutritionLookupInstructions'
              : status === 'loading'
                ? 'recipeCreate.nutritionLookupLoading'
                : 'recipeCreate.nutritionHint',
        )}
    </ManualSectionHint>
  )
}
