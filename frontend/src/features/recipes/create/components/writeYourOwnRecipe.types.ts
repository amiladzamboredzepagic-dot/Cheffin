import type { RecipeDifficulty, RecipeMealType } from '../../recipeMetadata'
import type { RecipeNutrition } from '../../recipes.graphql'
import type { RecipeIngredient } from '../../recipeIngredients'

export interface RecipeToEdit {
  id: string
  title: string
  description: string
  ingredients: string[]
  ingredientDetails: RecipeIngredient[]
  steps: string[]
  prepTimeMinutes: number
  servings: number
  mealType: RecipeMealType
  dietaryPreferences: string[]
  cuisine: string | null
  difficulty: RecipeDifficulty | null
  imageUrl: string | null
  photoContentType: string | null
  photoBase64: string | null
  nutrition: RecipeNutrition | null
}

export interface WriteYourOwnRecipeProps {
  selectedCollectionId: string
  onCollectionChange: (collectionId: string) => void
  initialRecipe?: RecipeToEdit
  onEditComplete?: () => void
}
