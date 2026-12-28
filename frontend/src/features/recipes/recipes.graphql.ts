import { gql } from '@apollo/client'
import type { RecipeDifficulty, RecipeMealType } from './recipeMetadata'
import type { RecipeIngredientDraft } from './recipeIngredients'

export interface RecipeNutritionInput {
  caloriesKcal: number | null
  proteinG: number | null
  carbohydratesG: number | null
  fiberG: number | null
  fatG: number | null
  sodiumMg: number | null
  source?: 'creator_entered' | 'usda_food_data_central'
}

export interface RecipeNutrition extends RecipeNutritionInput {
  source: 'creator_entered' | 'usda_food_data_central'
}

export const EMPTY_RECIPE_NUTRITION: RecipeNutritionInput = {
  caloriesKcal: null,
  proteinG: null,
  carbohydratesG: null,
  fiberG: null,
  fatG: null,
  sodiumMg: null,
}

export interface EstimateRecipeNutritionData {
  estimateRecipeNutrition: RecipeNutrition
}

export interface EstimateRecipeNutritionVariables {
  ingredients: {
    name: string
    amount: number | null
    unit: string | null
  }[]
  servings: number
}

export const ESTIMATE_RECIPE_NUTRITION = gql`
  query EstimateRecipeNutrition(
    $ingredients: [RecipeIngredientInput!]!
    $servings: Int!
  ) {
    estimateRecipeNutrition(ingredients: $ingredients, servings: $servings) {
      caloriesKcal
      proteinG
      carbohydratesG
      fiberG
      fatG
      sodiumMg
      source
    }
  }
`

export interface RecipeDraft {
  title: string
  description: string
  sourceUrl: string
  imageUrl: string
  ingredients: string[]
  ingredientDetails?: RecipeIngredientDraft[]
  instructions: string[]
  prepTimeMinutes: number | null
  servings: number | null
  calories: number | null
  mealType: RecipeMealType
  dietaryPreferences: string[]
  cuisine: string | null
  difficulty: RecipeDifficulty | null
  tags: string[]
  nutrition?: RecipeNutritionInput | null
}

export interface SavedRecipe extends RecipeDraft {
  id: string
  collection: string
  createdAt: string
}

export interface ExtractYoutubeRecipeData {
  extractYoutubeRecipe: RecipeDraft
}

export interface ExtractYoutubeRecipeVariables {
  url: string
}

export interface AddRecipeInput {
  title: string
  description: string
  sourceUrl: string
  ingredients: string[]
  instructions: string[]
  prepTimeMinutes: number | null
  calories: number | null
  tags: string[]
  collection: string
}

export interface AddRecipeData {
  addRecipe: Pick<SavedRecipe, 'id' | 'title'>
}

export interface AddRecipeVariables {
  recipe: AddRecipeInput
}

export interface MyRecipesData {
  myRecipes: SavedRecipe[]
}

export const EXTRACT_YOUTUBE_RECIPE = gql`
  mutation ExtractYoutubeRecipe($url: String!) {
    extractYoutubeRecipe(url: $url) {
      title
      description
      sourceUrl
      imageUrl
      ingredients
      instructions
      prepTimeMinutes
      servings
      calories
      mealType
      dietaryPreferences
      cuisine
      difficulty
      tags
    }
  }
`

export const ADD_RECIPE = gql`
  mutation AddRecipe($recipe: AddRecipeInput!) {
    addRecipe(recipe: $recipe) {
      id
      title
    }
  }
`

export const MY_RECIPES = gql`
  query MyRecipes {
    myRecipes {
      id
      title
      description
      sourceUrl
      imageUrl
      ingredients
      instructions
      prepTimeMinutes
      calories
      tags
      collection
      createdAt
    }
  }
`
