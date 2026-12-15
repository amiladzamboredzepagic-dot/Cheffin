import { useState, type SubmitEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ManualRecipeLayout,
  ManualSectionHint,
} from './WriteYourOwnRecipe.styles'
import { RecipeSubmissionActions } from './RecipeSubmissionActions'
import { WriteYourOwnRecipeFields } from './WriteYourOwnRecipeFields'
import {
  RECIPE_ACTION,
  RECIPE_FEEDBACK,
  type RecipeAction,
  type RecipeFeedback,
} from './recipeSubmission.types'
import { useRecipeMetadataQuery } from '../../hooks/useRecipeMetadataQuery'
import type { RecipeDifficulty, RecipeMealType } from '../../recipeMetadata'
import {
  EMPTY_RECIPE_NUTRITION,
  type RecipeNutrition,
  type RecipeNutritionInput,
} from '../../recipes.graphql'
import { useCreateRecipeMutation } from '../hooks/useCreateRecipeMutation'
import { useUpdateRecipeMutation } from '../hooks/useUpdateRecipeMutation'
import { encodePhoto } from '../utils/encodePhoto'
import { isManualRecipeComplete } from './manual/recipeDraft'

interface WriteYourOwnRecipeProps {
  selectedCollectionId: string
  onCollectionChange: (collectionId: string) => void
  initialRecipe?: RecipeToEdit
  onEditComplete?: () => void
}

export interface RecipeToEdit {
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
  nutrition: RecipeNutrition | null
}

export function WriteYourOwnRecipe({
  selectedCollectionId,
  onCollectionChange,
  initialRecipe,
  onEditComplete,
}: WriteYourOwnRecipeProps) {
  const { t } = useTranslation()
  const { createRecipe, loading } = useCreateRecipeMutation()
  const { updateRecipe, loading: updating } = useUpdateRecipeMutation()
  const isEditing = initialRecipe !== undefined
  const {
    dietaryPreferences: supportedDietaryPreferences,
    customDietaryPreferences,
    cuisines: supportedCuisines,
    customCuisines,
    difficulties: supportedDifficulties,
    loading: metadataLoading,
    error: metadataError,
  } = useRecipeMetadataQuery()

  const [title, setTitle] = useState<string>(initialRecipe?.title ?? '')
  const [description, setDescription] = useState<string>(
    initialRecipe?.description ?? '',
  )
  const [ingredients, setIngredients] = useState<string[]>(
    initialRecipe?.ingredients ?? [''],
  )
  const [steps, setSteps] = useState<string[]>(initialRecipe?.steps ?? [''])
  const [prepTime, setPrepTime] = useState<string>(
    initialRecipe ? String(initialRecipe.prepTimeMinutes) : '',
  )
  const [servings, setServings] = useState<string>(
    initialRecipe ? String(initialRecipe.servings) : '',
  )
  const [nutrition, setNutrition] = useState<RecipeNutritionInput>(() => ({
    caloriesKcal: initialRecipe?.nutrition?.caloriesKcal ?? null,
    proteinG: initialRecipe?.nutrition?.proteinG ?? null,
    carbohydratesG: initialRecipe?.nutrition?.carbohydratesG ?? null,
    fiberG: initialRecipe?.nutrition?.fiberG ?? null,
    fatG: initialRecipe?.nutrition?.fatG ?? null,
    sodiumMg: initialRecipe?.nutrition?.sodiumMg ?? null,
  }))
  const [mealType, setMealType] = useState<RecipeMealType | null>(
    initialRecipe?.mealType ?? null,
  )
  const [dietaryPreferences, setDietaryPreferences] = useState<string[]>(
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
  const [feedback, setFeedback] = useState<RecipeFeedback | null>(null)
  const [submitting, setSubmitting] = useState<RecipeAction | null>(null)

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
    setIngredients([''])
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

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!canSubmitRecipe || mealType === null || croppingPhoto) return

    const publish =
      event.nativeEvent.submitter instanceof HTMLButtonElement &&
      event.nativeEvent.submitter.value === RECIPE_ACTION.PUBLISH
    setSubmitting(publish ? RECIPE_ACTION.PUBLISH : RECIPE_ACTION.SAVE)
    try {
      const recipeInput = {
        title,
        description,
        ingredients,
        steps,
        prepTimeMinutes: Number(prepTime),
        servings: Number(servings),
        nutrition,
        mealType,
        dietaryPreferences,
        cuisine,
        difficulty,
        imageUrl: initialRecipe?.imageUrl ?? null,
        photoBase64: photo ? await encodePhoto(photo) : null,
        photoContentType: photo?.type ?? null,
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

  return (
    <>
      <ManualRecipeLayout
        component="form"
        direction="column"
        align="stretch"
        gap={2.5}
        onSubmit={handleSubmit}
      >
        <WriteYourOwnRecipeFields
          photoResetKey={photoResetKey}
          basics={{
            title,
            description,
            onTitleChange: setTitle,
            onDescriptionChange: setDescription,
          }}
          ingredients={{ ingredients, setIngredients }}
          method={{ steps, setSteps }}
          photo={{
            photo,
            existingPhotoUrl:
              initialRecipe?.photoBase64 && initialRecipe.photoContentType
                ? `data:${initialRecipe.photoContentType};base64,${initialRecipe.photoBase64}`
                : (initialRecipe?.imageUrl ?? null),
            onPhotoChange: setPhoto,
            cropCopy: {
              apply: t('profile.cropApply'),
              cancel: t('common.cancel'),
              zoom: t('profile.cropZoom'),
              failed: t('profile.cropFailed'),
            },
            cropAspect: 16 / 9,
            cropShape: 'rect',
            onCroppingChange: setCroppingPhoto,
          }}
          details={{
            prepTime,
            servings,
            mealType,
            onPrepTimeChange: setPrepTime,
            onServingsChange: setServings,
            onMealTypeChange: setMealType,
          }}
          nutrition={{ values: nutrition, onChange: setNutrition }}
          preferences={{
            dietaryPreferences,
            supportedDietaryPreferences,
            customDietaryPreferences,
            supportedCuisines,
            customCuisines,
            supportedDifficulties,
            metadataLoading,
            metadataError: Boolean(metadataError),
            cuisine,
            difficulty,
            onDietaryPreferencesChange: setDietaryPreferences,
            onCuisineChange: setCuisine,
            onDifficultyChange: setDifficulty,
          }}
          collection={{
            value: selectedCollectionId,
            onChange: onCollectionChange,
          }}
        />

        {croppingPhoto && (
          <ManualSectionHint role="status">
            {t('recipeCreate.cropPending')}
          </ManualSectionHint>
        )}
        <RecipeSubmissionActions
          isEditing={isEditing}
          canSubmitRecipe={canSubmitRecipe}
          croppingPhoto={croppingPhoto}
          creating={loading}
          updating={updating}
          submitting={submitting}
          feedback={feedback}
          onFeedbackClose={() => setFeedback(null)}
        />
      </ManualRecipeLayout>
    </>
  )
}
