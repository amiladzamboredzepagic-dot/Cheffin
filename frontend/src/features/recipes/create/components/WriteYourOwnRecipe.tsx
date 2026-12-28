import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ManualRecipeLayout,
  ManualSectionHint,
} from './WriteYourOwnRecipe.styles'
import { RecipeSubmissionActions } from './RecipeSubmissionActions'
import { WriteYourOwnRecipeFields } from './WriteYourOwnRecipeFields'
import { useRecipeMetadataQuery } from '../../hooks/useRecipeMetadataQuery'
import { useManualRecipeDraft } from '../hooks/useManualRecipeDraft'
import { useManualRecipeSubmission } from '../hooks/useManualRecipeSubmission'
import { useRecipeNutritionEstimate } from '../hooks/useRecipeNutritionEstimate'
import type { WriteYourOwnRecipeProps } from './writeYourOwnRecipe.types'
import { toRecipeIngredientInputs } from '../../recipeIngredients'

export type { RecipeToEdit } from './writeYourOwnRecipe.types'

export function WriteYourOwnRecipe({
  selectedCollectionId,
  onCollectionChange,
  initialRecipe,
  onEditComplete,
}: WriteYourOwnRecipeProps) {
  const { t } = useTranslation()
  const draft = useManualRecipeDraft({ initialRecipe, onCollectionChange })
  const submission = useManualRecipeSubmission({
    values: draft.values,
    canSubmitRecipe: draft.canSubmitRecipe,
    initialRecipe,
    selectedCollectionId,
    onEditComplete,
    resetForm: draft.resetForm,
  })
  const {
    dietaryPreferences: supportedDietaryPreferences,
    customDietaryPreferences,
    cuisines: supportedCuisines,
    customCuisines,
    difficulties: supportedDifficulties,
    loading: metadataLoading,
    error: metadataError,
  } = useRecipeMetadataQuery()
  const { values } = draft
  const nutritionIngredients = useMemo(
    () => toRecipeIngredientInputs(values.ingredients),
    [values.ingredients],
  )
  const nutritionEstimate = useRecipeNutritionEstimate(
    nutritionIngredients,
    Number(values.servings) || null,
    draft.setNutrition,
  )

  return (
    <ManualRecipeLayout
      component="form"
      direction="column"
      align="stretch"
      gap={2.5}
      onSubmit={submission.handleSubmit}
    >
      <WriteYourOwnRecipeFields
        photoResetKey={draft.photoResetKey}
        basics={{
          title: values.title,
          description: values.description,
          onTitleChange: draft.setTitle,
          onDescriptionChange: draft.setDescription,
        }}
        ingredients={{
          ingredients: values.ingredients,
          setIngredients: draft.setIngredients,
        }}
        method={{ steps: values.steps, setSteps: draft.setSteps }}
        photo={{
          photo: values.photo,
          existingPhotoUrl:
            initialRecipe?.photoBase64 && initialRecipe.photoContentType
              ? `data:${initialRecipe.photoContentType};base64,${initialRecipe.photoBase64}`
              : (initialRecipe?.imageUrl ?? null),
          onPhotoChange: draft.setPhoto,
          cropCopy: {
            apply: t('profile.cropApply'),
            cancel: t('common.cancel'),
            zoom: t('profile.cropZoom'),
            failed: t('profile.cropFailed'),
          },
          cropAspect: 16 / 9,
          cropShape: 'rect',
          onCroppingChange: draft.setCroppingPhoto,
        }}
        details={{
          prepTime: values.prepTime,
          servings: values.servings,
          mealType: values.mealType,
          onPrepTimeChange: draft.setPrepTime,
          onServingsChange: draft.setServings,
          onMealTypeChange: draft.setMealType,
        }}
        nutrition={{
          values: values.nutrition,
          status: nutritionEstimate.status,
          errorMessage: nutritionEstimate.errorMessage,
          incompleteMessage: nutritionEstimate.incompleteMessage,
          onChange: draft.setNutrition,
        }}
        preferences={{
          dietaryPreferences: values.dietaryPreferences,
          supportedDietaryPreferences,
          customDietaryPreferences,
          supportedCuisines,
          customCuisines,
          supportedDifficulties,
          metadataLoading,
          metadataError: Boolean(metadataError),
          cuisine: values.cuisine,
          difficulty: values.difficulty,
          onDietaryPreferencesChange: draft.setDietaryPreferences,
          onCuisineChange: draft.setCuisine,
          onDifficultyChange: draft.setDifficulty,
        }}
        collection={{
          value: selectedCollectionId,
          onChange: onCollectionChange,
        }}
      />

      {values.croppingPhoto && (
        <ManualSectionHint role="status">
          {t('recipeCreate.cropPending')}
        </ManualSectionHint>
      )}
      <RecipeSubmissionActions
        isEditing={submission.isEditing}
        canSubmitRecipe={draft.canSubmitRecipe}
        croppingPhoto={values.croppingPhoto}
        creating={submission.loading}
        updating={submission.updating}
        submitting={submission.submitting}
        feedback={submission.feedback}
        onFeedbackClose={submission.clearFeedback}
      />
    </ManualRecipeLayout>
  )
}
