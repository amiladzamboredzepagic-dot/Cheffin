import type { RecipeDifficulty, RecipeMealType } from '../../../recipeMetadata'
import { RECIPE_MEAL_TYPES } from '../../../recipeMetadata'
import type { RecipeIngredientDraft } from '../../../recipeIngredients'

export type { RecipeMealType } from '../../../recipeMetadata'

export interface ManualRecipeDraft {
  title: string
  description: string
  ingredients: RecipeIngredientDraft[]
  steps: string[]
  prepTimeMinutes: string
  servings: string
  mealType: RecipeMealType | null
  dietaryPreferences: string[]
  cuisine: string | null
  difficulty: RecipeDifficulty | null
  photo: File | null
}

export function isManualRecipeComplete({
  title,
  ingredients,
  prepTimeMinutes,
  servings,
  mealType,
}: Pick<
  ManualRecipeDraft,
  'title' | 'ingredients' | 'prepTimeMinutes' | 'servings' | 'mealType'
>): boolean {
  const isPositiveInteger = (value: string) => {
    const number = Number(value)
    return value.trim() !== '' && Number.isSafeInteger(number) && number > 0
  }

  return (
    title.trim() !== '' &&
    ingredients.some((ingredient) => ingredient.name.trim() !== '') &&
    ingredients.every((ingredient) => {
      const hasAnyValue =
        ingredient.name.trim() !== '' ||
        ingredient.amount.trim() !== '' ||
        ingredient.unit.trim() !== ''
      const amount = Number(ingredient.amount)
      return (
        !hasAnyValue ||
        (ingredient.name.trim() !== '' &&
          (ingredient.amount.trim() === '' ||
            (Number.isFinite(amount) && amount > 0)))
      )
    }) &&
    isPositiveInteger(prepTimeMinutes) &&
    isPositiveInteger(servings) &&
    mealType !== null &&
    RECIPE_MEAL_TYPES.includes(mealType)
  )
}
