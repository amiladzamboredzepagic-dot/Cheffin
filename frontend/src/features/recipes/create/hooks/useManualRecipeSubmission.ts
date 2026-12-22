import { useState, type SubmitEvent } from 'react'
import {
  RECIPE_ACTION,
  RECIPE_FEEDBACK,
  type RecipeAction,
  type RecipeFeedback,
} from '../components/recipeSubmission.types'
import type { RecipeToEdit } from '../components/writeYourOwnRecipe.types'
import {
  formatRecipeIngredient,
  toRecipeIngredientInputs,
} from '../../recipeIngredients'
import { useCreateRecipeMutation } from './useCreateRecipeMutation'
import { useUpdateRecipeMutation } from './useUpdateRecipeMutation'
import { encodePhoto } from '../utils/encodePhoto'
import type { ManualRecipeFormValues } from './useManualRecipeDraft'

interface UseManualRecipeSubmissionOptions {
  values: ManualRecipeFormValues
  canSubmitRecipe: boolean
  initialRecipe?: RecipeToEdit
  selectedCollectionId: string
  onEditComplete?: () => void
  resetForm: () => void
}

export function useManualRecipeSubmission({
  values,
  canSubmitRecipe,
  initialRecipe,
  selectedCollectionId,
  onEditComplete,
  resetForm,
}: UseManualRecipeSubmissionOptions) {
  const { createRecipe, loading } = useCreateRecipeMutation()
  const { updateRecipe, loading: updating } = useUpdateRecipeMutation()
  const [feedback, setFeedback] = useState<RecipeFeedback | null>(null)
  const [submitting, setSubmitting] = useState<RecipeAction | null>(null)
  const isEditing = initialRecipe !== undefined

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!canSubmitRecipe || values.mealType === null || values.croppingPhoto) {
      return
    }

    const publish =
      event.nativeEvent.submitter instanceof HTMLButtonElement &&
      event.nativeEvent.submitter.value === RECIPE_ACTION.PUBLISH
    setSubmitting(publish ? RECIPE_ACTION.PUBLISH : RECIPE_ACTION.SAVE)
    try {
      const ingredientDetails = toRecipeIngredientInputs(values.ingredients)
      const recipeInput = {
        title: values.title,
        description: values.description,
        ingredients: ingredientDetails.map(formatRecipeIngredient),
        ingredientDetails,
        steps: values.steps,
        prepTimeMinutes: Number(values.prepTime),
        servings: Number(values.servings),
        nutrition: values.nutrition,
        mealType: values.mealType,
        dietaryPreferences: values.dietaryPreferences,
        cuisine: values.cuisine,
        difficulty: values.difficulty,
        imageUrl: initialRecipe?.imageUrl ?? null,
        photoBase64: values.photo ? await encodePhoto(values.photo) : null,
        photoContentType: values.photo?.type ?? null,
        collectionId: selectedCollectionId || null,
      }

      if (initialRecipe) {
        await updateRecipe(initialRecipe.id, recipeInput)
        onEditComplete?.()
      } else {
        await createRecipe({ ...recipeInput, publish })
        resetForm()
        setFeedback(publish ? RECIPE_FEEDBACK.PUBLISHED : RECIPE_FEEDBACK.SAVED)
      }
    } catch (error) {
      console.error(
        isEditing ? 'Failed to update recipe:' : 'Failed to save recipe:',
        error,
      )
      setFeedback(RECIPE_FEEDBACK.ERROR)
    } finally {
      setSubmitting(null)
    }
  }

  return {
    handleSubmit,
    isEditing,
    loading,
    updating,
    submitting,
    feedback,
    clearFeedback: () => setFeedback(null),
  }
}
