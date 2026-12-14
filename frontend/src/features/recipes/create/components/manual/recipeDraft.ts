import type { RecipeDifficulty, RecipeMealType } from '../../../recipeMetadata'
import { RECIPE_MEAL_TYPES } from '../../../recipeMetadata'

export type { RecipeMealType } from '../../../recipeMetadata'

export interface ManualRecipeDraft {
  title: string
  description: string
  ingredients: string[]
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
    ingredients.some((ingredient) => ingredient.trim() !== '') &&
    isPositiveInteger(prepTimeMinutes) &&
    isPositiveInteger(servings) &&
    mealType !== null &&
    RECIPE_MEAL_TYPES.includes(mealType)
  )
}
