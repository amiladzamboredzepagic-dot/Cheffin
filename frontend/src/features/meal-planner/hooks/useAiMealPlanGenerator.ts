import { useState } from 'react'
import { dateKey } from '../calendarDates'
import type { Meal, MealPlannerRecipe } from '../mealPlanner.data'
import {
  useAiMealPlanMutations,
  type AiMealPlanPreferences,
  type AiMealPlanSuggestion,
} from './useAiMealPlanMutations'

export function useAiMealPlanGenerator(week: Date[]) {
  const [preferences, setPreferences] = useState<AiMealPlanPreferences>({
    breakfastStyle: null,
    lunchPreference: null,
    dinnerPreference: null,
    allergies: [],
    dietaryPattern: null,
  })
  const [previewPreferences, setPreviewPreferences] = useState<
    AiMealPlanPreferences | undefined
  >()
  const [generationError, setGenerationError] = useState(false)
  const [applicationError, setApplicationError] = useState(false)
  const [regenerationError, setRegenerationError] = useState<
    'failed' | 'no-alternative' | null
  >(null)
  const [removedSuggestions, setRemovedSuggestions] = useState<
    Record<string, string>
  >({})
  const [suggestions, setSuggestions] = useState<AiMealPlanSuggestion[] | null>(
    null,
  )
  const [previewWeek, setPreviewWeek] = useState<{
    startDate: string
    endDate: string
  } | null>(null)
  const [generatedMealCount, setGeneratedMealCount] = useState<number | null>(
    null,
  )
  const {
    previewAiMealPlan,
    applyAiMealPlan,
    preferenceOptions,
    preferenceOptionsLoading,
    preferenceOptionsError,
    previewLoading,
    applyLoading,
  } = useAiMealPlanMutations()

  async function handleGenerate(): Promise<boolean> {
    const selectedPreferences =
      preferences.breakfastStyle ||
      preferences.lunchPreference ||
      preferences.dinnerPreference ||
      preferences.allergies.length > 0 ||
      preferences.dietaryPattern
        ? preferences
        : undefined
    setGenerationError(false)
    setApplicationError(false)
    setRegenerationError(null)
    setRemovedSuggestions({})
    setGeneratedMealCount(null)
    try {
      const startDate = dateKey(week[0])
      const endDate = dateKey(week[6])
      const result = await previewAiMealPlan(startDate, endDate, {
        preferences: selectedPreferences,
      })
      setPreviewPreferences(selectedPreferences)
      setPreviewWeek({ startDate, endDate })
      setSuggestions(result)
      return true
    } catch (error) {
      console.error('Failed to generate an AI meal plan:', error)
      setGenerationError(true)
      return false
    }
  }

  async function handleApply() {
    if (!previewWeek || !suggestions?.length) return
    setApplicationError(false)
    try {
      const addedCount = await applyAiMealPlan(
        previewWeek.startDate,
        previewWeek.endDate,
        suggestions.map(({ date, meal, recipeId }) => ({
          date,
          meal,
          recipeId,
        })),
      )
      setSuggestions(null)
      setGeneratedMealCount(addedCount)
    } catch (error) {
      console.error('Failed to apply the AI meal plan:', error)
      setApplicationError(true)
    }
  }

  function removeSuggestion(recipeId: string, date: string, meal: string) {
    setRegenerationError(null)
    setRemovedSuggestions((current) => ({
      ...current,
      [`${date}:${meal}`]: recipeId,
    }))
    setSuggestions(
      (current) =>
        current?.filter(
          (suggestion) =>
            suggestion.recipeId !== recipeId ||
            suggestion.date !== date ||
            suggestion.meal !== meal,
        ) ?? null,
    )
  }

  function addManualSuggestion(
    date: Date,
    meal: Meal,
    recipe: MealPlannerRecipe,
  ) {
    const dateString = dateKey(date)
    const slot = `${dateString}:${meal}`
    setRegenerationError(null)
    setSuggestions((current) => {
      if (!current) return current
      return [
        ...current.filter(
          (suggestion) =>
            suggestion.date !== dateString || suggestion.meal !== meal,
        ),
        {
          date: dateString,
          meal,
          recipeId: recipe.id,
          recipeTitle: recipe.title,
          prepTimeMinutes: recipe.prepTimeMinutes,
          servings: recipe.servings,
          imageUrl:
            recipe.photoBase64 && recipe.photoContentType
              ? `data:${recipe.photoContentType};base64,${recipe.photoBase64}`
              : recipe.imageUrl,
        },
      ]
    })
    setRemovedSuggestions((current) => {
      const updated = { ...current }
      delete updated[slot]
      return updated
    })
  }

  async function regenerateSuggestion(date: Date, meal: Meal) {
    const dateString = dateKey(date)
    const slot = `${dateString}:${meal}`
    const recipeId = removedSuggestions[slot]
    if (!previewWeek || previewLoading || applyLoading) return
    setRegenerationError(null)
    try {
      const result = await previewAiMealPlan(
        previewWeek.startDate,
        previewWeek.endDate,
        {
          replacement: {
            date: dateString,
            meal,
            ...(recipeId ? { recipeId } : {}),
          },
          preferences: previewPreferences,
        },
      )
      if (result.length !== 1) {
        if (result.length === 0) {
          setRegenerationError('no-alternative')
          return
        }
        throw new Error(
          'Generating a replacement returned multiple suggestions',
        )
      }
      setSuggestions((current) =>
        current
          ? [
              ...current.filter(
                (suggestion) =>
                  suggestion.date !== dateString || suggestion.meal !== meal,
              ),
              result[0],
            ]
          : current,
      )
      setRemovedSuggestions((current) => {
        const updated = { ...current }
        delete updated[slot]
        return updated
      })
    } catch (error) {
      console.error('Failed to generate a replacement suggestion:', error)
      setRegenerationError('failed')
    }
  }

  function closePreview() {
    if (!applyLoading && !previewLoading) {
      setSuggestions(null)
      setApplicationError(false)
      setRegenerationError(null)
      setRemovedSuggestions({})
      setPreviewPreferences(undefined)
    }
  }

  return {
    preferences,
    setPreferences,
    preferenceOptions,
    preferenceOptionsLoading,
    preferenceOptionsError,
    generationError,
    applicationError,
    regenerationError,
    removedSuggestions,
    suggestions,
    generatedMealCount,
    previewLoading,
    applyLoading,
    handleGenerate,
    handleApply,
    removeSuggestion,
    addManualSuggestion,
    regenerateSuggestion,
    closePreview,
  }
}
