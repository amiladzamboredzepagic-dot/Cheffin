import type { PublishedDiscoveryRecipe } from '../../discovery/discovery.data'
import type { RECIPE_DETAILS_SOURCE } from './recipeDetails.constants'

export interface RecipeDetailIngredient {
  id: string
  name: string
  amount?: number
  unit?: string
}

export interface RecipeDetailStep {
  title?: string
  description: string
}

export interface RecipeDetailsData {
  id: string
  source: (typeof RECIPE_DETAILS_SOURCE)[keyof typeof RECIPE_DETAILS_SOURCE]
  title: string
  description: string
  imageUrl: string
  sourceUrl?: string | null
  minutes: number | null
  servings: number | null
  difficulty: string | null
  tags: string[]
  ingredients: RecipeDetailIngredient[]
  steps: RecipeDetailStep[]
  initialSavedStatus?: boolean
  initialSavedCollectionName?: string | null
  nutrition?: {
    calories: string
    protein: string
    carbs: string
    fat: string
  }
  creatorLabel: string
  creator?: {
    id?: string
    firstName: string | null
    lastName: string | null
    image: string | null
  }
  isDraft?: boolean
  saveSource?: PublishedDiscoveryRecipe
}
