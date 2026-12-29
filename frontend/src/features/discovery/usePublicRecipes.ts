import { gql, type TypedDocumentNode } from '@apollo/client'
import { useQuery } from '@apollo/client/react'
import { useAuth } from '../../context/useAuth'
import type {
  RecipeDifficulty,
  RecipeMealType,
} from '../recipes/recipeMetadata'
import { RECIPE_MEAL_TYPE } from '../recipes/recipeMetadata'
import {
  DISCOVERY_RECIPE_SOURCE,
  DISCOVERY_RECIPE_SOURCE_KEY,
  type PublishedDiscoveryRecipe,
} from './discovery.data'

interface PublicRecipe {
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
  isMine?: boolean
  isFollowed: boolean
  isLiked: boolean
  likesCount: number
}

const PUBLIC_RECIPES = gql`
  query PublicRecipes($includeOwnership: Boolean!) {
    publicRecipes {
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
      isMine @include(if: $includeOwnership)
      isFollowed
      isLiked
      likesCount
    }
  }
` as TypedDocumentNode<
  { publicRecipes: PublicRecipe[] },
  { includeOwnership: boolean }
>

export function usePublicRecipes(skip = false) {
  const { isAuthenticated } = useAuth()
  const { data, loading, error } = useQuery(PUBLIC_RECIPES, {
    variables: { includeOwnership: isAuthenticated },
    fetchPolicy: 'network-only',
    skip,
  })

  const recipes: PublishedDiscoveryRecipe[] = (data?.publicRecipes ?? []).map(
    (recipe) => ({
      [DISCOVERY_RECIPE_SOURCE_KEY]: DISCOVERY_RECIPE_SOURCE.PUBLISHED,
      id: recipe.id,
      isMine: recipe.isMine === true,
      isFromFollowedUser: recipe.isFollowed,
      isLiked: recipe.isLiked,
      likesCount: recipe.likesCount,
      title: recipe.title,
      description: recipe.description,
      ingredients: recipe.ingredients,
      steps: recipe.steps,
      servings: recipe.servings,
      imageUrl:
        recipe.photoBase64 && recipe.photoContentType
          ? `data:${recipe.photoContentType};base64,${recipe.photoBase64}`
          : (recipe.imageUrl ?? ''),
      meal:
        recipe.mealType === RECIPE_MEAL_TYPE.SNACK
          ? 'snacks'
          : recipe.mealType === RECIPE_MEAL_TYPE.DESSERT
            ? 'desserts'
            : recipe.mealType === RECIPE_MEAL_TYPE.DRINK
              ? 'drinks'
              : recipe.mealType,
      diets: recipe.dietaryPreferences,
      minutes: recipe.prepTimeMinutes,
      cuisine: recipe.cuisine ?? undefined,
      difficulty: recipe.difficulty ?? undefined,
    }),
  )

  return { recipes, loading, error }
}
