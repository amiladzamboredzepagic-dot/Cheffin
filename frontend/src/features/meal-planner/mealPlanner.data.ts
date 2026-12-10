import type { MyRecipe } from '../library/hooks/useMyRecipesQuery'
import type { SavedPublicRecipe } from '../recipes/hooks/useMySavedRecipesQuery'
import { matchesSearch } from '../../utils/search'

export const meals = ['breakfast', 'lunch', 'dinner', 'dessert'] as const
export type Meal = (typeof meals)[number]
export type PlannerView = 'week' | 'month'
export type MealPlannerRecipe = MyRecipe | SavedPublicRecipe

export interface PlannedMealRecipe {
  id: string
  title: string
  prepTimeMinutes: number
  servings: number
  imageUrl: string | null
  photoContentType: string | null
  photoBase64: string | null
}

export type PlannedMeals = Record<
  string,
  Partial<Record<Meal, PlannedMealRecipe>>
>

export interface PlannedMealEntry {
  date: string
  meal: Meal
  recipe: PlannedMealRecipe
}

export function filterMealPlannerRecipes(
  recipes: MealPlannerRecipe[],
  collectionId: string | null,
  query: string,
  language?: string,
  mealType: Meal | null = null,
): MealPlannerRecipe[] {
  return recipes.filter((recipe) => {
    const matchesCollection =
      collectionId === null || recipe.collectionId === collectionId
    const matchesMealType = mealType === null || recipe.mealType === mealType
    const collectionName =
      'collectionName' in recipe ? (recipe.collectionName ?? '') : ''
    const searchableText = [
      recipe.title,
      recipe.description,
      collectionName,
      ...recipe.ingredients,
      ...recipe.steps,
    ].join(' ')

    return (
      matchesCollection &&
      matchesMealType &&
      matchesSearch(searchableText, query, language)
    )
  })
}
