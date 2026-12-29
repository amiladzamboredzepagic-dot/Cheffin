import { getRecipeAttributeTags } from '../../discovery/recipeTags'
import {
  DISCOVERY_RECIPE_SOURCE,
  DISCOVERY_RECIPE_SOURCE_KEY,
  type DiscoveryRecipe,
  type PublishedDiscoveryRecipe,
} from '../../discovery/discovery.data'
import type { RecipeMealType } from '../recipeMetadata'
import { RECIPE_DETAILS_SOURCE } from './recipeDetails.constants'
import type { RecipeDetailsData } from './recipeDetails.types'
import type { RecipeDetailsQueryRecipe } from './useRecipeDetailsQuery'

function getDiscoveryMeal(mealType: RecipeMealType): DiscoveryRecipe['meal'] {
  switch (mealType) {
    case 'snack':
      return 'snacks'
    case 'dessert':
      return 'desserts'
    case 'drink':
      return 'drinks'
    default:
      return mealType
  }
}

function toImageUrl(recipe: {
  photoBase64?: string | null
  photoContentType?: string | null
  imageUrl?: string | null
}): string {
  if (recipe.photoBase64 && recipe.photoContentType) {
    return `data:${recipe.photoContentType};base64,${recipe.photoBase64}`
  }
  return recipe.imageUrl ?? ''
}

export function toPublishedDetails(
  queryRecipe: RecipeDetailsQueryRecipe,
  translate: (key: string) => string,
  initialSavedStatus?: boolean,
  initialSavedCollectionName?: string | null,
): RecipeDetailsData {
  const recipe: PublishedDiscoveryRecipe = {
    [DISCOVERY_RECIPE_SOURCE_KEY]: DISCOVERY_RECIPE_SOURCE.PUBLISHED,
    id: queryRecipe.id,
    isMine: queryRecipe.isMine,
    isLiked: queryRecipe.isLiked,
    likesCount: queryRecipe.likesCount,
    title: queryRecipe.title,
    description: queryRecipe.description,
    ingredients: queryRecipe.ingredients,
    steps: queryRecipe.steps,
    servings: queryRecipe.servings,
    imageUrl: toImageUrl(queryRecipe),
    meal: getDiscoveryMeal(queryRecipe.mealType),
    diets: queryRecipe.dietaryPreferences,
    minutes: queryRecipe.prepTimeMinutes,
    cuisine: queryRecipe.cuisine ?? undefined,
    difficulty: queryRecipe.difficulty ?? undefined,
  }

  return {
    id: recipe.id,
    source: RECIPE_DETAILS_SOURCE.PUBLISHED,
    title: recipe.title,
    description: recipe.description,
    imageUrl: recipe.imageUrl,
    sourceUrl: queryRecipe.sourceUrl,
    minutes: recipe.minutes,
    servings: recipe.servings,
    difficulty: recipe.difficulty ?? null,
    tags: [
      translate(`discovery.meals.${recipe.meal}`),
      ...getRecipeAttributeTags(
        {
          dietaryPreferences: recipe.diets,
          cuisine: recipe.cuisine,
          difficulty: null,
        },
        translate,
      ),
    ],
    ingredients: recipe.ingredients.map((name, index) => ({
      id: `${recipe.id}-ingredient-${index}`,
      name,
    })),
    steps: recipe.steps.map((description) => ({ description })),
    isLiked: recipe.isLiked,
    likesCount: recipe.likesCount,
    creatorLabel:
      [queryRecipe.creator?.firstName, queryRecipe.creator?.lastName]
        .filter(Boolean)
        .join(' ') || translate('recipeDetails.communityKitchen'),
    creator: queryRecipe.creator
      ? {
          id: queryRecipe.creator.id,
          firstName: queryRecipe.creator.firstName,
          lastName: queryRecipe.creator.lastName,
          image: queryRecipe.creator.profileImage,
        }
      : undefined,
    initialSavedStatus,
    initialSavedCollectionName,
    saveSource: recipe,
    nutrition: queryRecipe.nutrition,
  }
}

export function getSavedRecipeNavigationState(
  state: unknown,
): { isSaved: boolean; collectionName: string | null } | undefined {
  if (
    typeof state !== 'object' ||
    state === null ||
    !('isSaved' in state) ||
    typeof state.isSaved !== 'boolean'
  ) {
    return undefined
  }

  const collectionName = 'collectionName' in state ? state.collectionName : null
  return {
    isSaved: state.isSaved,
    collectionName: typeof collectionName === 'string' ? collectionName : null,
  }
}

export function toOwnedDetails(
  recipe: RecipeDetailsQueryRecipe,
  translate: (key: string) => string,
  localProfileImage: string | null,
): RecipeDetailsData {
  return {
    id: recipe.id,
    source: RECIPE_DETAILS_SOURCE.MINE,
    title: recipe.title,
    description: recipe.description,
    imageUrl: toImageUrl(recipe),
    sourceUrl: recipe.sourceUrl,
    minutes: recipe.prepTimeMinutes,
    servings: recipe.servings,
    difficulty: recipe.difficulty,
    tags: [
      translate(`discovery.meals.${getDiscoveryMeal(recipe.mealType)}`),
      ...getRecipeAttributeTags(
        {
          dietaryPreferences: recipe.dietaryPreferences,
          cuisine: recipe.cuisine,
          difficulty: null,
        },
        translate,
      ),
    ],
    ingredients: recipe.ingredients.map((name, index) => ({
      id: `${recipe.id}-ingredient-${index}`,
      name,
    })),
    steps: recipe.steps.map((description) => ({ description })),
    isLiked: recipe.isLiked,
    likesCount: recipe.likesCount,
    creatorLabel: translate('recipeDetails.yourKitchen'),
    creator:
      recipe.creator || localProfileImage
        ? {
            id: recipe.creator?.id,
            firstName: recipe.creator?.firstName ?? null,
            lastName: recipe.creator?.lastName ?? null,
            image: recipe.creator?.profileImage ?? localProfileImage,
          }
        : undefined,
    isDraft: recipe.isPrivate,
    nutrition: recipe.nutrition,
  }
}
