import { useMemo, type Dispatch, type SetStateAction } from 'react'
import type { RecipeMealType } from '../../recipeMetadata'
import type { RecipeNutritionLookupStatus } from '../hooks/useRecipeNutritionEstimate'
import { EMPTY_RECIPE_NUTRITION, type RecipeDraft } from '../../recipes.graphql'
import {
  formatRecipeIngredientDraft,
  parseRecipeIngredientText,
  type RecipeIngredientDraft,
} from '../../recipeIngredients'
import { StructuredIngredientsSection } from './manual/StructuredIngredientsSection'
import { MethodSection } from './manual/MethodSection'
import { RecipeBasicsSection } from './manual/RecipeBasicsSection'
import { RecipeDetailsSection } from './manual/RecipeDetailsSection'
import { RecipeNutritionSection } from './manual/RecipeNutritionSection'
import { RecipePreferencesSection } from './manual/RecipePreferencesSection'
import {
  ManualRecipeColumn,
  ManualRecipeGrid,
} from './WriteYourOwnRecipe.styles'

interface RecipePreviewMetadata {
  dietaryPreferences: string[]
  customDietaryPreferences: string[]
  cuisines: string[]
  customCuisines: string[]
  difficulties: string[]
  loading: boolean
  error: boolean
}

interface RecipePreviewEditorProps {
  draft: RecipeDraft
  metadata: RecipePreviewMetadata
  onDraftChange: (draft: RecipeDraft) => void
  nutritionStatus: RecipeNutritionLookupStatus
  nutritionErrorMessage?: string
  nutritionIncompleteMessage?: string
}

export function RecipePreviewEditor({
  draft,
  metadata,
  onDraftChange,
  nutritionStatus,
  nutritionErrorMessage,
  nutritionIncompleteMessage,
}: RecipePreviewEditorProps) {
  const updateDraft = (updates: Partial<RecipeDraft>) => {
    onDraftChange({ ...draft, ...updates })
  }

  const ingredientDrafts = useMemo(
    () =>
      draft.ingredientDetails ??
      draft.ingredients.map(parseRecipeIngredientText),
    [draft.ingredientDetails, draft.ingredients],
  )
  const setIngredients: Dispatch<SetStateAction<RecipeIngredientDraft[]>> = (
    next,
  ) => {
    const updated = typeof next === 'function' ? next(ingredientDrafts) : next
    updateDraft({
      ingredientDetails: updated,
      ingredients: updated
        .filter((ingredient) => ingredient.name.trim() !== '')
        .map(formatRecipeIngredientDraft),
    })
  }

  const setInstructions: Dispatch<SetStateAction<string[]>> = (next) => {
    updateDraft({
      instructions:
        typeof next === 'function' ? next(draft.instructions) : next,
    })
  }

  const updateNumber = (
    field: 'prepTimeMinutes' | 'servings',
    value: string,
  ) => {
    const number = value === '' ? null : Number(value)
    if (field === 'prepTimeMinutes') {
      updateDraft({ prepTimeMinutes: number })
    } else {
      updateDraft({ servings: number })
    }
  }

  return (
    <ManualRecipeGrid>
      <ManualRecipeColumn direction="column" align="stretch" gap={2.5}>
        <RecipeBasicsSection
          title={draft.title}
          description={draft.description}
          onTitleChange={(title) => updateDraft({ title })}
          onDescriptionChange={(description) => updateDraft({ description })}
        />
        <StructuredIngredientsSection
          ingredients={ingredientDrafts}
          setIngredients={setIngredients}
        />
        <MethodSection steps={draft.instructions} setSteps={setInstructions} />
      </ManualRecipeColumn>
      <ManualRecipeColumn direction="column" align="stretch" gap={2.5}>
        <RecipeDetailsSection
          prepTime={
            draft.prepTimeMinutes === null ? '' : String(draft.prepTimeMinutes)
          }
          servings={draft.servings === null ? '' : String(draft.servings)}
          mealType={draft.mealType}
          onPrepTimeChange={(value) => updateNumber('prepTimeMinutes', value)}
          onServingsChange={(value) => updateNumber('servings', value)}
          onMealTypeChange={(mealType: RecipeMealType) =>
            updateDraft({ mealType })
          }
        />
        <RecipeNutritionSection
          values={draft.nutrition ?? EMPTY_RECIPE_NUTRITION}
          status={nutritionStatus}
          errorMessage={nutritionErrorMessage}
          incompleteMessage={nutritionIncompleteMessage}
          onChange={(nutrition) => updateDraft({ nutrition })}
        />
        <RecipePreferencesSection
          dietaryPreferences={draft.dietaryPreferences}
          supportedDietaryPreferences={metadata.dietaryPreferences}
          customDietaryPreferences={metadata.customDietaryPreferences}
          supportedCuisines={metadata.cuisines}
          customCuisines={metadata.customCuisines}
          supportedDifficulties={metadata.difficulties}
          metadataLoading={metadata.loading}
          metadataError={metadata.error}
          cuisine={draft.cuisine}
          difficulty={draft.difficulty}
          onDietaryPreferencesChange={(dietaryPreferences) =>
            updateDraft({ dietaryPreferences })
          }
          onCuisineChange={(cuisine) => updateDraft({ cuisine })}
          onDifficultyChange={(difficulty) => updateDraft({ difficulty })}
        />
      </ManualRecipeColumn>
    </ManualRecipeGrid>
  )
}
