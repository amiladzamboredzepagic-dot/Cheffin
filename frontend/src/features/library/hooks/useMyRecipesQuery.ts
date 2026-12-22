import { gql, type TypedDocumentNode } from '@apollo/client'
import { useQuery } from '@apollo/client/react'
import type {
  RecipeDifficulty,
  RecipeMealType,
} from '../../recipes/recipeMetadata'
import type { RecipeNutrition } from '../../recipes/recipes.graphql'
import type { RecipeIngredient } from '../../recipes/recipeIngredients'

export interface MyRecipe {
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
  isPrivate: boolean
  collectionId: string | null
  nutrition: RecipeNutrition | null
}

const MY_RECIPES = gql`
  query MyRecipes {
    myRecipes {
      id
      title
      description
      ingredients
      ingredientDetails {
        name
        amount
        unit
      }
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
      collectionId
      nutrition {
        caloriesKcal
        proteinG
        carbohydratesG
        fiberG
        fatG
        sodiumMg
        source
      }
    }
  }
` as TypedDocumentNode<{ myRecipes: MyRecipe[] }>

export function useMyRecipesQuery(skip = false) {
  const { data, loading, error, refetch } = useQuery(MY_RECIPES, {
    fetchPolicy: 'network-only',
    skip,
  })

  return {
    recipes: data?.myRecipes,
    loading,
    error,
    refetch,
  }
}
