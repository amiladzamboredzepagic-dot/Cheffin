import { gql, type TypedDocumentNode } from '@apollo/client'
import { useQuery } from '@apollo/client/react'
import type { RecipeDifficulty, RecipeMealType } from '../recipeMetadata'
import type { RecipeNutrition } from '../recipes.graphql'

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
  sourceUrl: string | null
  photoContentType: string | null
  photoBase64: string | null
  isPrivate: boolean
  isMine: boolean
  isLiked: boolean
  likesCount: number
  nutrition: RecipeNutrition | null
  creator: {
    id: string
    firstName: string | null
    lastName: string | null
    profileImage: string | null
  } | null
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
      sourceUrl
      photoContentType
      photoBase64
      isPrivate
      isMine
      isLiked
      likesCount
      nutrition {
        caloriesKcal
        proteinG
        carbohydratesG
        fiberG
        fatG
        sodiumMg
        source
      }
      creator {
        id
        firstName
        lastName
        profileImage
      }
    }
  }
` as TypedDocumentNode<RecipeDetailsQueryData, { recipeId: string }>

export function useRecipeDetailsQuery(recipeId: string | undefined) {
  return useQuery(RECIPE_DETAILS, {
    variables: { recipeId: recipeId ?? '' },
    fetchPolicy: 'network-only',
    skip: !recipeId,
  })
}
