import { useState } from 'react'
import type { RecipeDifficulty, RecipeMealType } from '../../recipeMetadata'
import {
  EMPTY_RECIPE_NUTRITION,
  type RecipeNutritionInput,
} from '../../recipes.graphql'
import {
  EMPTY_RECIPE_INGREDIENT,
  toRecipeIngredientDraft,
  type RecipeIngredientDraft,
} from '../../recipeIngredients'
import type { RecipeToEdit } from '../components/writeYourOwnRecipe.types'
import { isManualRecipeComplete } from '../components/manual/recipeDraft'

export interface ManualRecipeFormValues {
  title: string
  description: string
  ingredients: RecipeIngredientDraft[]
  steps: string[]
  prepTime: string
  servings: string
  nutrition: RecipeNutritionInput
  mealType: RecipeMealType | null
  dietaryPreferences: string[]
  cuisine: string | null
  difficulty: RecipeDifficulty | null
  photo: File | null
  croppingPhoto: boolean
}

interface UseManualRecipeDraftOptions {
  initialRecipe?: RecipeToEdit
  onCollectionChange: (collectionId: string) => void
}

export function useManualRecipeDraft({
  initialRecipe,
  onCollectionChange,
}: UseManualRecipeDraftOptions) {
  const [title, setTitle] = useState(initialRecipe?.title ?? '')
  const [description, setDescription] = useState(
    initialRecipe?.description ?? '',
  )
  const [ingredients, setIngredients] = useState<RecipeIngredientDraft[]>(
    () => {
      if (initialRecipe?.ingredientDetails.length) {
        return initialRecipe.ingredientDetails.map(toRecipeIngredientDraft)
      }
      return initialRecipe
        ? initialRecipe.ingredients.map((name) => ({
            ...EMPTY_RECIPE_INGREDIENT,
            name,
          }))
        : [{ ...EMPTY_RECIPE_INGREDIENT }]
    },
  )
  const [steps, setSteps] = useState(initialRecipe?.steps ?? [''])
  const [prepTime, setPrepTime] = useState(
    initialRecipe ? String(initialRecipe.prepTimeMinutes) : '',
  )
  const [servings, setServings] = useState(
    initialRecipe ? String(initialRecipe.servings) : '',
  )
  const [nutrition, setNutrition] = useState<RecipeNutritionInput>(() => ({
    caloriesKcal: initialRecipe?.nutrition?.caloriesKcal ?? null,
    proteinG: initialRecipe?.nutrition?.proteinG ?? null,
    carbohydratesG: initialRecipe?.nutrition?.carbohydratesG ?? null,
    fiberG: initialRecipe?.nutrition?.fiberG ?? null,
    fatG: initialRecipe?.nutrition?.fatG ?? null,
    sodiumMg: initialRecipe?.nutrition?.sodiumMg ?? null,
    source: initialRecipe?.nutrition?.source,
  }))
  const [mealType, setMealType] = useState<RecipeMealType | null>(
    initialRecipe?.mealType ?? null,
  )
  const [dietaryPreferences, setDietaryPreferences] = useState(
    initialRecipe?.dietaryPreferences ?? [],
  )
  const [cuisine, setCuisine] = useState<string | null>(
    initialRecipe?.cuisine ?? null,
  )
  const [difficulty, setDifficulty] = useState<RecipeDifficulty | null>(
    initialRecipe?.difficulty ?? null,
  )
  const [photo, setPhoto] = useState<File | null>(null)
  const [croppingPhoto, setCroppingPhoto] = useState(false)
  const [photoResetKey, setPhotoResetKey] = useState(0)

  const canSubmitRecipe = isManualRecipeComplete({
    title,
    ingredients,
    prepTimeMinutes: prepTime,
    servings,
    mealType,
  })

  const resetForm = () => {
    setTitle('')
    setDescription('')
    setIngredients([{ ...EMPTY_RECIPE_INGREDIENT }])
    setSteps([''])
    setPrepTime('')
    setServings('')
    setNutrition({ ...EMPTY_RECIPE_NUTRITION })
    setMealType(null)
    setDietaryPreferences([])
    setCuisine(null)
    setDifficulty(null)
    setPhoto(null)
    setPhotoResetKey((current) => current + 1)
    onCollectionChange('')
  }

  const values: ManualRecipeFormValues = {
    title,
    description,
    ingredients,
    steps,
    prepTime,
    servings,
    nutrition,
    mealType,
    dietaryPreferences,
    cuisine,
    difficulty,
    photo,
    croppingPhoto,
  }

  return {
    values,
    setTitle,
    setDescription,
    setIngredients,
    setSteps,
    setPrepTime,
    setServings,
    setNutrition,
    setMealType,
    setDietaryPreferences,
    setCuisine,
    setDifficulty,
    setPhoto,
    setCroppingPhoto,
    photoResetKey,
    canSubmitRecipe,
    resetForm,
  }
}
