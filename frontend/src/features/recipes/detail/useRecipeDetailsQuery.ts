import { gql, type TypedDocumentNode } from '@apollo/client'
import { useQuery } from '@apollo/client/react'
import type { RecipeDifficulty, RecipeMealType } from '../recipeMetadata'

export interface RecipeDetailsQueryRecipe {
  id: string
  title: string
  description: string
  ingredients: string[]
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
  isPrivate: boolean
  isMine: boolean
}

interface RecipeDetailsQueryData {
  recipeDetails: RecipeDetailsQueryRecipe | null
}

const RECIPE_DETAILS = gql`
  query RecipeDetails($recipeId: String!) {
    recipeDetails(recipeId: $recipeId) {
      id
      title
      description
      ingredients
      steps
      prepTimeMinutes
      servings
      mealType
      dietaryPreferences
      cuisine
      difficulty
      imageUrl
      photoContentType
      photoBase64
      isPrivate
      isMine
    }
  }
` as TypedDocumentNode<RecipeDetailsQueryData, { recipeId: string }>

export function useRecipeDetailsQuery(
  recipeId: string | undefined,
  skip = false,
) {
  return useQuery(RECIPE_DETAILS, {
    variables: { recipeId: recipeId ?? '' },
    fetchPolicy: 'network-only',
    skip: skip || !recipeId,
  })
}
